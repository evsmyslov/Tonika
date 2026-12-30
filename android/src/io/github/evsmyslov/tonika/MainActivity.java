package io.github.evsmyslov.tonika;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Arrays;

/** Tonika is packaged as one offline document. No remote pages or JavaScript bridge. */
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String PAGE = "https://" + HOST + "/index.html";
    private static final int RECORD = 101;
    private static final int PICK = 102;
    private WebView web;
    private PermissionRequest waitingForMic;
    private ValueCallback<Uri[]> waitingForFile;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xff101012);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        web = new WebView(this);
        web.setBackgroundColor(0xff101012);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setGeolocationEnabled(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new LocalDocument());
        web.setWebChromeClient(new PhoneFeatures());
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        web.loadUrl(PAGE);
    }

    private final class LocalDocument extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !PAGE.equals(request.getUrl().toString());
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            if (request.isForMainFrame() && "GET".equals(request.getMethod())
                    && PAGE.equals(request.getUrl().toString())) {
                try {
                    return new WebResourceResponse("text/html", "UTF-8", getAssets().open("Tonika.html"));
                } catch (IOException ex) {
                    throw new IllegalStateException("Bundled Tonika.html is missing", ex);
                }
            }
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null,
                    new ByteArrayInputStream(new byte[0]));
        }
    }

    private final class PhoneFeatures extends WebChromeClient {
        @Override
        public void onPermissionRequest(PermissionRequest request) {
            Uri origin = request.getOrigin();
            if (!"https".equals(origin.getScheme()) || !HOST.equals(origin.getAuthority())
                    || !PAGE.equals(web.getUrl()) || waitingForMic != null
                    || !Arrays.asList(request.getResources()).contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) {
                request.deny();
                return;
            }
            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            } else {
                waitingForMic = request;
                requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, RECORD);
            }
        }

        @Override
        public void onPermissionRequestCanceled(PermissionRequest request) {
            if (request == waitingForMic) waitingForMic = null;
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> result, FileChooserParams params) {
            if (!PAGE.equals(view.getUrl()) || waitingForFile != null) return false;
            waitingForFile = result;
            Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            pick.addCategory(Intent.CATEGORY_OPENABLE);
            pick.setType("*/*");
            if (Arrays.asList(params.getAcceptTypes()).contains("audio/*")) {
                pick.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"audio/*", "video/*"});
            }
            try {
                startActivityForResult(pick, PICK);
            } catch (ActivityNotFoundException ex) {
                waitingForFile = null;
                result.onReceiveValue(null);
                Toast.makeText(MainActivity.this, "Не удалось открыть выбор файла", Toast.LENGTH_LONG).show();
            }
            return true;
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code != RECORD || waitingForMic == null) return;
        PermissionRequest pending = waitingForMic;
        waitingForMic = null;
        if (results.length == 1 && results[0] == PackageManager.PERMISSION_GRANTED
                && PAGE.equals(web.getUrl())) {
            pending.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        } else pending.deny();
    }

    @Override
    protected void onActivityResult(int code, int resultCode, Intent data) {
        super.onActivityResult(code, resultCode, data);
        if (code != PICK || waitingForFile == null) return;
        Uri uri = resultCode == RESULT_OK && data != null ? data.getData() : null;
        ValueCallback<Uri[]> pending = waitingForFile;
        waitingForFile = null;
        pending.onReceiveValue(uri != null && "content".equals(uri.getScheme()) ? new Uri[]{uri} : null);
    }

    private void handleBack() {
        String js = "(()=>{const d=document.querySelector('dialog[open]');"
                + "if(d){d.requestClose?d.requestClose():d.querySelector('header button').click();return true;}"
                + "if(document.querySelector('main.focus')){window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));return true;}"
                + "const home=document.querySelector('nav button');"
                + "if(home&&!home.hasAttribute('aria-current')){home.click();return true;}return false})()";
        web.evaluateJavascript(js, handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    @Override
    public void onBackPressed() {
        handleBack();
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (waitingForMic != null) waitingForMic.deny();
        if (waitingForFile != null) waitingForFile.onReceiveValue(null);
        web.setWebChromeClient(null);
        web.destroy();
        super.onDestroy();
    }
}
