package app.makoria;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;

/** Shows the Makoria website full screen. It finds the site by itself: nobody has to type an address. */
public class MainActivity extends Activity {
    private static final String ADDRESS_FILE = "https://raw.githubusercontent.com/Adventuretimecoder/gamewebsite/main/site-address.txt";
    private WebView web;
    private FrameLayout root;
    private View panel;
    private SharedPreferences prefs;
    private ValueCallback<Uri[]> picker;
    private boolean playing;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("makoria", MODE_PRIVATE);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#191B21"));
        setContentView(root);
        root.setOnApplyWindowInsetsListener((v, in) -> {
            int l, t, r, b;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                l = i.left; t = i.top; r = i.right; b = i.bottom;
            } else {
                l = in.getSystemWindowInsetLeft(); t = in.getSystemWindowInsetTop(); r = in.getSystemWindowInsetRight(); b = in.getSystemWindowInsetBottom();
            }
            v.setPadding(playing ? 0 : l, playing ? 0 : t, playing ? 0 : r, playing ? 0 : b);
            return in;
        });
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#111216"));
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setUserAgentString(s.getUserAgentString() + " MakoriaApp/2.0");
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
                Uri u = q.getUrl(), home = Uri.parse(prefs.getString("url", ""));
                String scheme = u.getScheme();
                if (("http".equals(scheme) || "https".equals(scheme)) && home.getHost() != null && home.getHost().equalsIgnoreCase(u.getHost())) return false;
                if ("http".equals(scheme) || "https".equals(scheme) || "mailto".equals(scheme)) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                }
                return true;
            }

            @Override
            public void onPageStarted(WebView v, String url, android.graphics.Bitmap icon) {
                setPlaying("play".equals(param(url)));
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                CookieManager.getInstance().flush();
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest q, WebResourceError e) {
                if (q.isForMainFrame()) { setPlaying(false); v.loadUrl("about:blank"); showPanel("Can't reach Makoria", "Check your internet connection, then try again.", true); }
            }

            @Override
            public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
                recreate();
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picker != null) picker.onReceiveValue(null);
                picker = cb;
                try { startActivityForResult(p.createIntent(), 1); } catch (Exception e) { picker = null; return false; }
                return true;
            }
        });
        web.setDownloadListener((url, agent, disp, mime, len) -> new AlertDialog.Builder(this).setMessage("Downloads work in your browser. Open the site there to save this file.").setPositiveButton("Open browser", (d, w) -> {
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(prefs.getString("url", "")))); } catch (Exception ignored) { }
        }).setNegativeButton("Cancel", null).show());
        if (state == null || web.restoreState(state) == null) start();
    }

    /** Opens the last known site right away, and checks in the background whether it has moved. */
    private void start() {
        String known = prefs.getString("url", "");
        if (known.isEmpty()) { known = getString(R.string.site_address).trim(); if (!known.isEmpty()) prefs.edit().putString("url", known).apply(); }
        final String first = known;
        if (first.isEmpty()) showPanel("Makoria", "Connecting", false); else open(first);
        new Thread(() -> {
            final String now = lookUp();
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                if (!now.isEmpty() && !now.equals(first)) { prefs.edit().putString("url", now).apply(); open(now); }
                else if (first.isEmpty()) showPanel("Can't connect yet", "Makoria isn't online right now. Check your internet connection, or try again later.", true);
            });
        }).start();
    }

    private static String lookUp() {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(ADDRESS_FILE).openConnection();
            c.setConnectTimeout(7000); c.setReadTimeout(7000); c.setUseCaches(false);
            if (c.getResponseCode() != 200) return "";
            try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"))) {
                String line;
                while ((line = r.readLine()) != null) { line = line.trim(); if (line.matches("(?i)^https?://[a-z0-9.\\-]+(:\\d+)?(/[a-z0-9._~/\\-]*)?$")) return line; }
            }
        } catch (Exception ignored) { } finally { if (c != null) c.disconnect(); }
        return "";
    }

    /** Loads the site, or the game that a "Play in the app" link on the website asked for. */
    private void open(String base) {
        if (panel != null) { root.removeView(panel); panel = null; }
        Uri d = getIntent().getData();
        String id = d != null && "makoria".equals(d.getScheme()) ? d.getLastPathSegment() : null;
        if (!base.endsWith("/")) base += "/";
        web.loadUrl(id != null && id.matches("\\d{1,9}") ? base + "?p=game&id=" + id : base);
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (i.getData() == null) return;
        setIntent(i);
        String url = prefs.getString("url", "");
        if (!url.isEmpty()) open(url);
    }

    private static String param(String url) {
        try { return Uri.parse(url).getQueryParameter("p"); } catch (Exception e) { return null; }
    }

    /** Games get the whole screen, sideways, and keep the screen awake. */
    private void setPlaying(boolean on) {
        if (playing == on) return;
        playing = on;
        setRequestedOrientation(on ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        bars();
        root.requestApplyInsets();
    }

    @SuppressWarnings("deprecation")
    private void bars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c == null) return;
            if (playing) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); } else c.show(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(playing ? View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION : View.SYSTEM_UI_FLAG_VISIBLE);
        }
    }

    private void showPanel(String title, String text, boolean retry) {
        if (panel != null) root.removeView(panel);
        int pad = (int) (24 * getResources().getDisplayMetrics().density);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setPadding(pad, pad, pad, pad);
        box.setBackgroundColor(Color.parseColor("#191B21"));
        box.setClickable(true);
        TextView h = new TextView(this);
        h.setText(title); h.setTextSize(24); h.setTextColor(Color.WHITE); h.setGravity(Gravity.CENTER); h.setTypeface(null, android.graphics.Typeface.BOLD);
        TextView t = new TextView(this);
        t.setText(text); t.setTextSize(16); t.setTextColor(Color.parseColor("#A4A9B5")); t.setGravity(Gravity.CENTER); t.setPadding(0, pad / 3, 0, pad / 2);
        box.addView(h); box.addView(t);
        if (retry) {
            Button b = new Button(this);
            b.setText("Try again"); b.setAllCaps(false);
            b.setOnClickListener(v -> start());
            box.addView(b, new LinearLayout.LayoutParams(-2, -2));
        }
        panel = box;
        root.addView(box, new FrameLayout.LayoutParams(-1, -1));
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == 1 && picker != null) { picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data)); picker = null; }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (panel == null && playing) { web.evaluateJavascript("window.mkSession&&mkSession.pause()", null); return; }
        if (panel == null && web.canGoBack()) { web.goBack(); return; }
        new AlertDialog.Builder(this).setMessage("Close Makoria?").setPositiveButton("Close", (d, w) -> finish()).setNegativeButton("Cancel", null).show();
    }

    @Override
    public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has) bars(); }

    @Override
    protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); CookieManager.getInstance().flush(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    protected void onDestroy() { root.removeView(web); web.destroy(); super.onDestroy(); }
}
