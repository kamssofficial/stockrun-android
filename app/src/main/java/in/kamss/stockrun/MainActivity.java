package in.kamss.stockrun;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.*;
import org.json.JSONObject;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Iterator;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * StockRun shell. The whole web app is bundled in the APK (assets) and served from a fixed
 * https origin, so it opens with no signal and localStorage (his data) survives every update.
 * When online it fetches version.json from the live site; if newer it downloads every file,
 * checks the SHA-256 of each, then swaps the folder in one step. Nothing is wiped on failure.
 */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String HOME = "https://" + HOST + "/index.html";
    WebView web;
    File www;
    long started, lastCheck;
    volatile boolean pendingReload;
    final AtomicBoolean updating = new AtomicBoolean(false);

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        started = SystemClock.elapsedRealtime();
        www = new File(getFilesDir(), "www");
        reconcile();
        web = new WebView(this);
        web.setBackgroundColor(0xFF05060B);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true);
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface public String v() { return String.valueOf(currentV()); }
        }, "StockRunApp");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String h = r.getUrl().getHost();
                if (HOST.equals(h)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception e) {}
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                if (!HOST.equals(r.getUrl().getHost())) return null;
                return local(r.getUrl());
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        if (b != null) web.restoreState(b); else web.loadUrl(HOME);
        web.postDelayed(this::checkUpdate, 1500);
    }

    // ---- local files: downloaded copy first, bundled copy as fallback ----
    WebResourceResponse local(Uri u) {
        String p = u.getPath();
        if (p == null || p.equals("/") || p.isEmpty()) p = "/index.html";
        String name = p.substring(1);
        if (!name.matches("[A-Za-z0-9._-]+")) return notFound();
        try {
            InputStream in;
            File f = new File(www, name);
            if (f.isFile()) in = new FileInputStream(f); else in = getAssets().open(name);
            return new WebResourceResponse(mime(name), "utf-8", in);
        } catch (Exception e) { return notFound(); }
    }
    WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
    }
    static String mime(String n) {
        if (n.endsWith(".html")) return "text/html";
        if (n.endsWith(".js")) return "application/javascript";
        if (n.endsWith(".css")) return "text/css";
        if (n.endsWith(".json")) return "application/json";
        if (n.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }

    // ---- versions ----
    int readV(InputStream in) {
        try { return new JSONObject(readAll(in)).getInt("v"); } catch (Exception e) { return -1; }
    }
    int bundledV() { try { return readV(getAssets().open("version.json")); } catch (Exception e) { return 0; } }
    int fileV() { try { return readV(new FileInputStream(new File(www, "version.json"))); } catch (Exception e) { return -1; } }
    int currentV() { return Math.max(bundledV(), fileV()); }
    // a newer APK carries a newer bundle than the downloaded copy: drop the stale download
    void reconcile() { if (www.exists() && bundledV() >= fileV()) del(www); }

    static String readAll(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] buf = new byte[8192]; int n;
        while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
        in.close();
        return o.toString("UTF-8");
    }
    static void del(File f) {
        File[] k = f.listFiles();
        if (k != null) for (File c : k) del(c);
        f.delete();
    }

    // ---- auto update ----
    byte[] get(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(10000); c.setReadTimeout(20000);
        c.setUseCaches(false);
        if (c.getResponseCode() != 200) throw new IOException("http " + c.getResponseCode());
        InputStream in = c.getInputStream();
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] buf = new byte[8192]; int n;
        while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
        in.close();
        return o.toByteArray();
    }
    static String sha(byte[] b) throws Exception {
        StringBuilder sb = new StringBuilder();
        for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) sb.append(String.format("%02x", x));
        return sb.toString();
    }
    void checkUpdate() {
        lastCheck = SystemClock.elapsedRealtime();
        if (!updating.compareAndSet(false, true)) return;
        new Thread(() -> {
            try {
                String base = BuildConfig.UPDATE_BASE, q = "?t=" + System.currentTimeMillis();
                byte[] mb = get(base + "version.json" + q);
                JSONObject m = new JSONObject(new String(mb, "UTF-8"));
                if (m.getInt("v") <= currentV()) return;
                File tmp = new File(getFilesDir(), "www_new");
                del(tmp); tmp.mkdirs();
                JSONObject files = m.getJSONObject("files");
                for (Iterator<String> it = files.keys(); it.hasNext();) {
                    String n = it.next();
                    if (!n.matches("[A-Za-z0-9._-]+")) throw new IOException("bad name");
                    byte[] d = get(base + n + q);
                    if (!sha(d).equals(files.getString(n))) throw new IOException("hash " + n);
                    try (FileOutputStream o = new FileOutputStream(new File(tmp, n))) { o.write(d); }
                }
                try (FileOutputStream o = new FileOutputStream(new File(tmp, "version.json"))) { o.write(mb); }
                File old = new File(getFilesDir(), "www_old");
                del(old);
                if (www.exists()) www.renameTo(old);
                if (!tmp.renameTo(www)) { if (old.exists()) old.renameTo(www); throw new IOException("swap"); }
                del(old);
                runOnUiThread(() -> {
                    if (SystemClock.elapsedRealtime() - started < 8000) web.reload(); else pendingReload = true;
                });
            } catch (Exception ignored) {
                del(new File(getFilesDir(), "www_new"));
            } finally { updating.set(false); }
        }).start();
    }

    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
    @Override protected void onResume() {
        super.onResume(); web.onResume();
        if (pendingReload) { pendingReload = false; web.reload(); }
        else if (SystemClock.elapsedRealtime() - lastCheck > 60000) checkUpdate();
    }
    @Override protected void onPause() { web.onPause(); CookieManager.getInstance().flush(); super.onPause(); }
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }
}
