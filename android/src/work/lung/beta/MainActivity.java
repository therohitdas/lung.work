package work.lung.beta;
import android.Manifest;
import android.app.*;
import android.os.*;
import android.content.*;
import android.content.pm.PackageManager;

import android.view.*;
import android.webkit.*;

import java.io.*;
import android.provider.Settings;
import android.net.Uri;
import android.widget.Toast;


public final class MainActivity extends Activity {
 private WebView web;
 private ValueCallback<android.net.Uri[]> picker;
 private boolean ready,resumed,flightRequested,learn;
 private String pendingTimes;
 private static final String ROOT="https://appassets.androidplatform.net/";
 private void js(String code){runOnUiThread(()->{if(web!=null)web.evaluateJavascript(code,null);});}
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  if(state!=null){
   pendingTimes=state.getString("pendingTimes");
   learn=state.getBoolean("learn");
   flightRequested=state.getBoolean("flightRequested");
  }
  flightRequested|=Reminder.takeFlight(this,getIntent());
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
 @Override protected void onSaveInstanceState(Bundle state){
  state.putString("pendingTimes",pendingTimes);
  state.putBoolean("learn",learn);
  state.putBoolean("flightRequested",flightRequested);
  super.onSaveInstanceState(state);
 }
 @Override protected void onNewIntent(Intent intent){
  super.onNewIntent(intent);
  setIntent(intent);
  flightRequested|=Reminder.takeFlight(this,intent);
  launchWhenReady();
 }
 private void launchWhenReady(){
  if(!resumed||!ready||!flightRequested||web==null)return;
  flightRequested=false;
  js("window.flyFromReminder?.()");
 }
 @Override protected void onResume(){
  super.onResume();
  resumed=true;
  Reminder.schedule(this);
  js("window.returnToGame?.()");
  launchWhenReady();
 }
 @Override protected void onPause(){
  resumed=false;
  js("window.suspendFlight?.()");
  super.onPause();
 }
 @Override protected void onDestroy(){
  Reminder.setFlying(this,false);
  web.destroy();
  web=null;
  super.onDestroy();
 }
 private void openExternal(Intent intent){
  try{startActivity(intent);}
  catch(ActivityNotFoundException|SecurityException unavailable){
   Toast.makeText(this,"No app could open this link.",Toast.LENGTH_SHORT).show();
  }
 }
 public final class Controls {
  @JavascriptInterface public void ready(){runOnUiThread(()->{ready=true;launchWhenReady();});}
  private final SharedPreferences player=getSharedPreferences("player",MODE_PRIVATE);
  @JavascriptInterface public String loadPlayer(){return player.getString("save",null);}
  @JavascriptInterface public void savePlayer(String json){
   player.edit().putString("save",json).apply();
  }
  // Android chooses the actuator effect and respects system touch feedback settings.
  @JavascriptInterface public void haptic(String kind){
   if(kind==null)return;
   final int effect;
   switch(kind){
    case "tick":effect=HapticFeedbackConstants.CLOCK_TICK;break;
    case "tap":effect=HapticFeedbackConstants.KEYBOARD_TAP;break;
    case "hold":case "beat":effect=HapticFeedbackConstants.VIRTUAL_KEY;break;
    case "inhale":case "exhale":effect=HapticFeedbackConstants.CONTEXT_CLICK;break;
    case "yum":case "win":effect=HapticFeedbackConstants.CONFIRM;break;
    default:return;
   }
   runOnUiThread(()->{
    if(resumed&&web!=null&&web.hasWindowFocus())web.performHapticFeedback(effect);
   });
  }
  @JavascriptInterface public void awake(boolean on){
   runOnUiThread(()->{
    if(web==null)return;
    web.setKeepScreenOn(on);
    Reminder.setFlying(MainActivity.this,on);
   });
  }
  @JavascriptInterface public void exit(){runOnUiThread(()->moveTaskToBack(true));}
  @JavascriptInterface public void completed(){Reminder.completed(MainActivity.this);}
  @JavascriptInterface public int reminder(){return Reminder.firstTime(MainActivity.this);}
  @JavascriptInterface public void setReminder(int minute){
   if(minute==-1||ReminderPlan.open(minute))setReminders(minute!=-1,"["+minute+"]",false);
  }
  @JavascriptInterface public String reminders(){return Reminder.settings(MainActivity.this);}
  @JavascriptInterface public boolean testReminder(){return Reminder.test(MainActivity.this);}
  @JavascriptInterface public void setReminders(boolean enabled,String times,boolean adaptive){
   runOnUiThread(()->{
    if(enabled&&(times==null||Reminder.parse(times)==null)){js("window.reminderStatus?.(false)");return;}
    if(enabled&&Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
     if(pendingTimes!=null)return;
     pendingTimes=times;
     learn=adaptive;
     requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},2);
    }else{
     pendingTimes=null;
     saveReminder(enabled,times,adaptive);
    }
   });
  }
  @JavascriptInterface public void notificationSettings(){
   runOnUiThread(()->{
    Reminder.ensureChannel(MainActivity.this);
    boolean global=getSystemService(NotificationManager.class).areNotificationsEnabled();
    Intent i=new Intent(global?Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS:Settings.ACTION_APP_NOTIFICATION_SETTINGS)
      .putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName());
    if(global)i.putExtra(Settings.EXTRA_CHANNEL_ID,Reminder.CHANNEL);
    openExternal(i);
   });
  }
  @JavascriptInterface public void openLink(String url){
   // Never navigate the JS-enabled offline WebView to arbitrary remote content.
   if("https://x.com/therohitdas".equals(url)||
      "https://x.com/intent/post?text=%40therohitdas%20lung.work%20feedback%3A%20".equals(url))
    runOnUiThread(()->openExternal(new Intent(Intent.ACTION_VIEW,Uri.parse(url))));
  }
 }
 private void saveReminder(boolean on,String times,boolean adaptive){
  boolean ok=Reminder.save(this,on,times,adaptive);
  js("window.reminderStatus?.("+ok+")");
 }
 @Override public void onRequestPermissionsResult(int req,String[] p,int[] results){
  super.onRequestPermissionsResult(req,p,results);
  if(req==2&&pendingTimes!=null){
   String requested=pendingTimes;
   pendingTimes=null;
   if(results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED)saveReminder(true,requested,learn);
   else js("window.reminderStatus?.(false)");
  }
 }
}
