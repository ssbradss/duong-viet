package vn.duongviet.onlaixe;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import android.widget.TextView;
import android.content.res.AssetManager;
import android.util.Base64;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

public final class MainActivity extends Activity {
    private static final String ENTRY = "https://appassets.androidplatform.net/index.html";
    private WebView webView;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(16, 59, 50));
        getWindow().setNavigationBarColor(Color.rgb(16, 59, 50));
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(242, 246, 243));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        webView.addJavascriptInterface(
                new ProgressStore(getSharedPreferences("study", MODE_PRIVATE), getAssets()), "DuongVietProgress");
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleNavigation(request.getUrl());
            }

            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleNavigation(Uri.parse(url));
            }
        });
        setContentView(webView);
        try {
            String html = new String(readAsset(getAssets(), "site/index.html"), "UTF-8");
            webView.loadDataWithBaseURL(ENTRY, html, "text/html", "UTF-8", ENTRY);
        } catch (IOException e) {
            TextView error = new TextView(this);
            error.setText("Không đọc được dữ liệu Đường Việt trong APK.");
            setContentView(error);
        }
    }

    private boolean handleNavigation(Uri uri) {
        if (ENTRY.equals(uri.buildUpon().fragment(null).build().toString())) return uri.getFragment() == null;
        if ("https".equals(uri.getScheme())) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (ActivityNotFoundException e) {
                Toast.makeText(this, "Không tìm thấy trình duyệt để mở tài liệu.", Toast.LENGTH_SHORT).show();
            }
        }
        return true;
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    private static byte[] readAsset(AssetManager assets, String path) throws IOException {
        try (InputStream stream = assets.open(path);
             ByteArrayOutputStream data = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int length;
            while ((length = stream.read(buffer)) != -1) data.write(buffer, 0, length);
            return data.toByteArray();
        }
    }

    public static final class ProgressStore {
        private final SharedPreferences storage;

        private final AssetManager assets;

        ProgressStore(SharedPreferences storage, AssetManager assets) {
            this.storage = storage;
            this.assets = assets;
        }

        @JavascriptInterface
        public String image(String path) {
            if (path == null || !path.matches("(figures|signs)/[A-Za-z0-9._-]+[.]webp") || path.contains("..")) return "";
            try {
                return "data:image/webp;base64," + Base64.encodeToString(readAsset(assets, "site/" + path), Base64.NO_WRAP);
            } catch (IOException e) {
                return "";
            }
        }

        @JavascriptInterface
        public String read() {
            return storage.getString("progress", "");
        }

        @JavascriptInterface
        public void write(String progress) {
            if (progress != null && progress.length() <= 1000000) {
                storage.edit().putString("progress", progress).apply();
            }
        }
    }
}
