package com.cdl.familycolonyv5d;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.PermissionRequest;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;
import android.widget.Toast;
import android.view.View;

public class MainActivity extends Activity {
    private WebView webView;
    private WebViewAssetLoader assetLoader;
    private ValueCallback<Uri[]> filePathCallback;
    private static final int FILE_CHOOSER_REQUEST = 4107;
    private static final int MICROPHONE_PERMISSION_REQUEST = 4108;
    private PermissionRequest pendingWebPermissionRequest;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(android.graphics.Color.rgb(7, 16, 30));
        getWindow().setNavigationBarColor(android.graphics.Color.rgb(7, 16, 30));

        assetLoader = new WebViewAssetLoader.Builder()
                .setDomain("appassets.androidplatform.net")
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView = new WebView(this);
        webView.setBackgroundColor(android.graphics.Color.rgb(6, 22, 56));
        // Babylon.js requires a hardware-accelerated WebView surface for WebGL.
        // Keep the standard Android hardware compositor; CSS/SVG home content remains supported.
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        // The bundled landing page loads sibling HTML assets through a local iframe. Keep file-origin access enabled for these trusted app assets; universal file access remains disabled below.
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                Log.i("FCWebView", "PAGE_START " + url);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                Log.i("FCWebView", "PAGE_FINISHED " + url);
                if ("https://appassets.androidplatform.net/assets/index.html".equals(url)) {
                    Log.i("FCWebView", "EVAL_REQUESTED");
                    view.post(() -> {
                        view.requestLayout();
                        view.invalidate();
                        view.postInvalidateOnAnimation();
                        view.evaluateJavascript("(function(){var f=document.querySelector('iframe.bee-home-frame');if(!f)return 'RENDER_NUDGE_NO_FRAME';try{f.contentWindow.dispatchEvent(new Event('resize'));var d=f.contentDocument;if(d){d.documentElement.style.transform='translateZ(0)';d.body.style.transform='translateZ(0)';var w=d.querySelector('.world-art');if(w)w.style.transform='translateZ(0) scale(1.012)'}}catch(e){return 'RENDER_NUDGE_ERROR '+e.message}return 'RENDER_NUDGE_OK'})()", value -> Log.i("FCWebView", value));
                        view.evaluateJavascript("(function(){var f=document.querySelector('iframe.bee-home-frame'),l=document.querySelector('#landing'),d=null;try{d=f&&f.contentDocument}catch(e){};var fs=f&&getComputedStyle(f),ls=l&&getComputedStyle(l),bs=d&&getComputedStyle(d.body),w=d&&d.querySelector('.world-art'),wr=w&&w.getBoundingClientRect();return 'DIAG body='+document.body.className+' frame='+(!!f)+' world='+(!!w)+' height='+(f?Math.round(f.getBoundingClientRect().height):0)+' frameDisplay='+(fs&&fs.display)+' frameVisibility='+(fs&&fs.visibility)+' frameOpacity='+(fs&&fs.opacity)+' landingDisplay='+(ls&&ls.display)+' landingVisibility='+(ls&&ls.visibility)+' landingOpacity='+(ls&&ls.opacity)+' childBg='+(bs&&bs.backgroundColor)+' worldRect='+(wr?Math.round(wr.width)+'x'+Math.round(wr.height):'none')})()", value -> Log.i("FCWebView", "DIAG_RESULT " + value));
                    });
                }
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, android.webkit.WebResourceError error) {
                Log.e("FCWebView", "LOAD_ERROR main=" + request.isForMainFrame() + " url=" + request.getUrl() + " error=" + error.getDescription());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                // Keep trusted remote 3D-world frames inside the app; only top-level links leave the WebView.
                if (!request.isForMainFrame()) return false;
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() == null ? "" : uri.getScheme();
                if ("file".equalsIgnoreCase(scheme) || "about".equalsIgnoreCase(scheme) ||
                        "appassets.androidplatform.net".equalsIgnoreCase(uri.getHost())) {
                    return false;
                }
                if ("https".equalsIgnoreCase(scheme) || "http".equalsIgnoreCase(scheme)) {
                    Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                    try {
                        startActivity(intent);
                    } catch (ActivityNotFoundException ignored) {
                        Toast.makeText(MainActivity.this, "Tidak ada aplikasi untuk membuka tautan ini", Toast.LENGTH_SHORT).show();
                    }
                    return true;
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(android.webkit.ConsoleMessage message) {
                Log.i("FCWebView", "CONSOLE " + message.message() + " @" + message.lineNumber());
                return true;
            }

            @Override
            public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> {
                    boolean asksForAudio = false;
                    for (String resource : request.getResources()) {
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) {
                            asksForAudio = true;
                        } else {
                            // Deny resources the current HTML application does not need.
                            request.deny();
                            return;
                        }
                    }
                    if (!asksForAudio) {
                        request.deny();
                        return;
                    }
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                    } else if (pendingWebPermissionRequest == null) {
                        pendingWebPermissionRequest = request;
                        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MICROPHONE_PERMISSION_REQUEST);
                    } else {
                        request.deny();
                    }
                });
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(intent, "Pilih file"), FILE_CHOOSER_REQUEST);
                } catch (ActivityNotFoundException e) {
                    filePathCallback = null;
                    Toast.makeText(MainActivity.this, "Pengelola file tidak tersedia", Toast.LENGTH_SHORT).show();
                    return false;
                }
                return true;
            }
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            // The explicit fc_test_scene intent is used only by the CI emulator smoke test to open the bundled Babylon scene directly. Normal launches always open the home screen.
            String initialUrl = getIntent().getBooleanExtra("fc_test_scene", false) ? "https://appassets.androidplatform.net/assets/bee-kingdom-3d.html" : "https://appassets.androidplatform.net/assets/index.html";
            webView.loadUrl(initialUrl);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == MICROPHONE_PERMISSION_REQUEST && pendingWebPermissionRequest != null) {
            PermissionRequest request = pendingWebPermissionRequest;
            pendingWebPermissionRequest = null;
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            } else {
                request.deny();
                Toast.makeText(this, "Izin mikrofon diperlukan untuk merekam pesan suara.", Toast.LENGTH_SHORT).show();
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && filePathCallback != null) {
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (filePathCallback != null) {
            filePathCallback.onReceiveValue(null);
            filePathCallback = null;
        }
        if (pendingWebPermissionRequest != null) {
            pendingWebPermissionRequest.deny();
            pendingWebPermissionRequest = null;
        }
        if (webView != null) {
            webView.stopLoading();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
