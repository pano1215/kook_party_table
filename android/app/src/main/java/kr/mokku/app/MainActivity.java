package kr.mokku.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Message;
import android.view.ViewGroup;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.Toast;

public final class MainActivity extends Activity {
    private static final String LIVE = "https://mokku-party.vercel.app/";
    private WebView web;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setBackgroundColor(Color.rgb(250,246,239));
        LinearLayout bar = new LinearLayout(this);
        Button reload = new Button(this); reload.setText("새로고침");
        Button browser = new Button(this); browser.setText("브라우저에서 열기");
        bar.addView(reload,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));
        bar.addView(browser,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));
        layout.addView(bar);
        web = new WebView(this);
        WebSettings ws = web.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setAllowFileAccess(false);
        ws.setAllowContentAccess(false);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        ws.setSupportMultipleWindows(true);
        ws.setJavaScriptCanOpenWindowsAutomatically(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req){
                if (!req.isForMainFrame()) return false;
                Uri uri = req.getUrl();
                if ("https".equals(uri.getScheme()) && "mokku-party.vercel.app".equals(uri.getHost())) return false;
                openExternal(uri);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onCreateWindow(WebView view, boolean dialog, boolean gesture, Message result){
                if (!gesture) return false;
                WebView popup = new WebView(MainActivity.this);
                popup.setWebViewClient(new WebViewClient(){
                    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req){
                        if (!req.isForMainFrame()) return false;
                        openExternal(req.getUrl()); v.post(v::destroy); return true;
                    }
                    @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap icon){
                        if (url != null && !url.equals("about:blank")) {
                            v.stopLoading(); openExternal(Uri.parse(url)); v.post(v::destroy);
                        }
                    }
                });
                WebView.WebViewTransport transport = (WebView.WebViewTransport)result.obj;
                transport.setWebView(popup); result.sendToTarget(); return true;
            }
        });
        reload.setOnClickListener(v -> web.reload());
        browser.setOnClickListener(v -> openExternal(Uri.parse(web.getUrl() == null ? LIVE : web.getUrl())));
        layout.addView(web,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,0,1));
        setContentView(layout);
        if (state == null || web.restoreState(state) == null) web.loadUrl(LIVE);
    }
    private void openExternal(Uri uri){
        String scheme=uri.getScheme();
        if (!"https".equals(scheme) && !"kakaotalk".equals(scheme)) {
            Toast.makeText(this,"브라우저에서 링크를 확인해 주세요.",Toast.LENGTH_SHORT).show(); return;
        }
        try { startActivity(new Intent(Intent.ACTION_VIEW,uri)); }
        catch(Exception e){Toast.makeText(this,"연결할 앱이 없어요. 링크 복사를 이용해 주세요.",Toast.LENGTH_LONG).show();}
    }
    @Override protected void onSaveInstanceState(Bundle state){super.onSaveInstanceState(state); if(web!=null)web.saveState(state);}
    @Override public void onBackPressed(){if(web!=null && web.canGoBack())web.goBack();else super.onBackPressed();}
    @Override protected void onDestroy(){if(web!=null){web.stopLoading();web.destroy();web=null;}super.onDestroy();}
}
