package work.lung.beta;
import android.Manifest;
import android.app.*;
import android.os.*;
import android.content.*;
import android.content.pm.PackageManager;

import android.view.*;
import android.webkit.*;

import java.io.*;
import java.util.*;


public final class MainActivity extends Activity {
 private WebView web;
 private ValueCallback<android.net.Uri[]> picker;
 private int reminderTime;
 private static final String ROOT="https://appassets.androidplatform.net/";
 private void js(String code){runOnUiThread(()->{if(web!=null)web.evaluateJavascript(code,null);});}
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  web=new WebView(this);
  web.setBackgroundColor(0xff071624);
  setContentView(web);
  getWindow().getInsetsController().setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
  WebSettings settings=web.getSettings();
  settings.setMediaPlaybackRequiresUserGesture(false);settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
  settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
  settings.setBlockNetworkLoads(true);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
    String url=r.getUrl().toString();
    if(url.startsWith(ROOT)){
     String file=url.substring(ROOT.length());
     if(file.matches("(assets/)?[A-Za-z0-9_-]+\\.[a-zA-Z0-9]+")){
      String ext=file.substring(file.lastIndexOf('.')+1);
      String type=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
      if(ext.equals("js"))type="text/javascript";
      if(ext.equals("svg"))type="image/svg+xml";
      if(ext.equals("woff2"))type="font/woff2";
      try{return new WebResourceResponse(type,null,getAssets().open(file));}catch(IOException ignored){}
     }
    }
    return new WebResourceResponse("text/plain","utf-8",404,"Not Found",null,new ByteArrayInputStream(new byte[0]));
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView view,ValueCallback<android.net.Uri[]> callback,FileChooserParams params){
    if(picker!=null)picker.onReceiveValue(null);
    picker=callback;
    try{
     Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("audio/*").addCategory(Intent.CATEGORY_OPENABLE);
     startActivityForResult(i,43);
    }catch(ActivityNotFoundException e){picker=null;callback.onReceiveValue(null);}
    return true;
   }
  });
  web.addJavascriptInterface(new Controls(),"Pilot");
  web.loadUrl(ROOT+"index.html");
 }
 @Override protected void onActivityResult(int request,int result,Intent value){
  super.onActivityResult(request,result,value);
  if(request!=43||picker==null)return;
  android.net.Uri uri=result==RESULT_OK&&value!=null?value.getData():null;
  boolean valid=uri!=null&&"content".equals(uri.getScheme())&&String.valueOf(getContentResolver().getType(uri)).startsWith("audio/");
  picker.onReceiveValue(valid?new android.net.Uri[]{uri}:null);picker=null;
 }
 @Override public void onWindowFocusChanged(boolean f){
  super.onWindowFocusChanged(f);
  if(f)getWindow().getInsetsController().hide(WindowInsets.Type.systemBars());
 }
 @Override public void onBackPressed(){js("window.backAction?.()");}
 @Override protected void onResume(){super.onResume();js("window.returnToGame?.()");}
 @Override protected void onPause(){js("window.suspendFlight?.()");super.onPause();}
 @Override protected void onDestroy(){web.destroy();web=null;super.onDestroy();}
 private boolean allowed(String perm){return checkSelfPermission(perm)==PackageManager.PERMISSION_GRANTED;}
 public final class Controls {
  @JavascriptInterface public void awake(boolean on){runOnUiThread(()->{if(web!=null)web.setKeepScreenOn(on);});}
  @JavascriptInterface public void exit(){runOnUiThread(()->moveTaskToBack(true));}
  @JavascriptInterface public int reminder(){return getSharedPreferences("timer",0).getInt("time",-1);}
  @JavascriptInterface public void setReminder(int minutes){runOnUiThread(()->{
   if(minutes< -1||minutes>=1440)return;
   reminderTime=minutes;
   if(minutes>=0&&Build.VERSION.SDK_INT>=33&&!allowed(Manifest.permission.POST_NOTIFICATIONS))requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},2);
   else saveReminder();
  });}
 }
 private void saveReminder(){
  if(reminderTime>=0&&!getSystemService(NotificationManager.class).areNotificationsEnabled()){js("window.reminderStatus(false)");return;}
  getSharedPreferences("timer",0).edit().putInt("time",reminderTime).apply();Reminder.schedule(this);js("window.reminderStatus(true)");
 }
 @Override public void onRequestPermissionsResult(int req,String[] p,int[] results){
  super.onRequestPermissionsResult(req,p,results);

  if(req==2)saveReminder();
 }
}
