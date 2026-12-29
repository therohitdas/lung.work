package work.lung.beta;

import android.app.*;
import android.content.*;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.net.Uri;
import java.time.ZoneId;
import java.util.*;
import org.json.*;

/** Device-local, opt-in, one-shot alarms. All state transitions are serialized, including JS reads. */
public final class Reminder extends BroadcastReceiver {
 static final String CHANNEL="flight";
 private static final String FIRE="work.lung.DAILY",
     FLY="work.lung.FLY", LATER="work.lung.LATER";
 private static final int ID=1, FLAGS=PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE;
 private static volatile boolean flying;

 private static SharedPreferences prefs(Context c){
  SharedPreferences p=c.getSharedPreferences("timer",Context.MODE_PRIVATE);
  if(p.contains("time")){
   int old=p.getInt("time",-1);
   SharedPreferences.Editor e=p.edit().remove("time");
   if(ReminderPlan.open(old))e.putString("times","["+old+"]").putBoolean("enabled",true);
   e.apply();
  }
  return p;
 }
 static int[] parse(String text){
  if(text==null)return null;
  try{
   JSONArray a=new JSONArray(text);
   if(a.length()<1||a.length()>ReminderPlan.MAX)return null;
   int[] times=new int[a.length()];
   for(int i=0;i<times.length;i++){
    if(!(a.get(i) instanceof Integer))return null;
    times[i]=a.getInt(i);
   }
   Arrays.sort(times);
   return ReminderPlan.valid(times)?times:null;
  }catch(JSONException e){return null;}
 }
 private static int[] times(SharedPreferences p){
  int[] a=parse(p.getString("times","[]"));
  return a==null?ReminderPlan.DEFAULTS.clone():a;
 }
 private static boolean enabled(SharedPreferences p){return p.getBoolean("enabled",false);}
 private static boolean adaptive(SharedPreferences p){return p.getBoolean("adaptive",false);}
 private static Set<String> samples(SharedPreferences p){return p.getStringSet("samples",Collections.emptySet());}
 private static ReminderPlan plan(SharedPreferences p){
  ReminderPlan q=new ReminderPlan(System.currentTimeMillis(),ZoneId.systemDefault());
  q.lastFlight=p.getLong("lastFlight",0);
  q.lastPost=p.getLong("lastPost",0);
  q.later=p.getLong("later",0);
  if(p.getLong("day",-1)==q.day){
   q.snoozed=p.getBoolean("snoozed",false);
   q.posted=p.getInt("posted",0);
   q.seen.addAll(p.getStringSet("seen",Collections.emptySet()));
  }
  return q;
 }
 private static int[] effective(SharedPreferences p,ReminderPlan q,int[] times){
  return adaptive(p)?q.adapt(times,samples(p)):times;
 }

 static void ensureChannel(Context c){
  NotificationManager nm=c.getSystemService(NotificationManager.class);
  if(nm.getNotificationChannel(CHANNEL)!=null)return; // Keep the user's existing sound/importance.
  NotificationChannel ch=new NotificationChannel(CHANNEL,"Kito’s flights",NotificationManager.IMPORTANCE_DEFAULT);
  ch.setDescription("Your scheduled invitations to fly with Kito");
  // Use a stable name rather than an integer resource ID, which can change across updates.
  Uri sound=Uri.parse("android.resource://"+c.getPackageName()+"/raw/flight_ping");
  ch.setSound(sound,new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
  nm.createNotificationChannel(ch);
 }
 static boolean allowed(Context c){
  NotificationManager nm=c.getSystemService(NotificationManager.class);
  NotificationChannel ch=nm.getNotificationChannel(CHANNEL);
  return nm.areNotificationsEnabled()&&(ch==null||ch.getImportance()!=NotificationManager.IMPORTANCE_NONE);
 }
 static synchronized String settings(Context c){
  SharedPreferences p=prefs(c);
  ReminderPlan q=plan(p);
  int[] a=times(p);
  boolean ok=allowed(c);
  try{
   return new JSONObject().put("enabled",enabled(p)).put("allowed",ok)
    .put("times",new JSONArray(a)).put("adaptive",adaptive(p))
    .put("effective",new JSONArray(effective(p,q,a)))
    .put("next",ok&&enabled(p)?p.getLong("next",0):0).toString();
  }catch(JSONException e){throw new IllegalStateException(e);}
 }
 static synchronized int firstTime(Context c){
  SharedPreferences p=prefs(c);
  return enabled(p)?times(p)[0]:-1;
 }
 static synchronized boolean save(Context c,boolean on,String values,boolean learn){
  SharedPreferences p=prefs(c);
  int[] a=parse(values);
  if(on&&(a==null||!allowed(c)))return false;
  if(on)ensureChannel(c);
  SharedPreferences.Editor e=p.edit().putBoolean("enabled",on).putBoolean("adaptive",learn).remove("later");
  if(a!=null)e.putString("times",Arrays.toString(a));
  if(!on||!learn||!Arrays.equals(a,times(p)))e.remove("samples");
  if(!on)e.remove("lastFlight");
  e.apply();
  dismiss(c);
  schedule(c);
  return true;
 }
 static synchronized void setFlying(Context c,boolean on){
  flying=on;
  if(on)dismiss(c);
 }
 static synchronized void completed(Context c){
  SharedPreferences p=prefs(c);
  if(!enabled(p))return;
  ReminderPlan q=plan(p);
  SharedPreferences.Editor e=p.edit().putLong("lastFlight",q.now).remove("later");
  if(adaptive(p))e.putStringSet("samples",q.record(times(p),samples(p)));
  e.apply();
  dismiss(c);
  schedule(c);
 }

 static synchronized void schedule(Context c){
  SharedPreferences p=prefs(c);
  AlarmManager am=c.getSystemService(AlarmManager.class);
  Intent fire=new Intent(c,Reminder.class).setAction(FIRE); // Reuse the 0.3.x request ID.
  if(!enabled(p)||!allowed(c)){
   am.cancel(PendingIntent.getBroadcast(c,77,fire,FLAGS));
   p.edit().remove("next").remove("anchor").apply();
   return;
  }
  ensureChannel(c);
  ReminderPlan q=plan(p);
  int[] a=times(p);
  ReminderPlan.Slot slot=q.next(a,effective(p,q,a));
  p.edit().putLong("next",slot.time).putInt("anchor",slot.anchor).apply();
  PendingIntent pi=PendingIntent.getBroadcast(c,77,fire.putExtra("due",slot.time),FLAGS);
  am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,slot.time,pi);
 }
 private static void dismiss(Context c){
  c.getSystemService(NotificationManager.class).cancel(ID);
  prefs(c).edit().remove("token").remove("expires").apply();
 }
 private static boolean current(SharedPreferences p,Intent i,long now){
  String token=i.getStringExtra("token");
  return token!=null&&token.equals(p.getString("token",null))&&now<p.getLong("expires",0);
 }
 static synchronized boolean takeFlight(Context c,Intent i){
  if(i==null||!FLY.equals(i.getAction())||!current(prefs(c),i,System.currentTimeMillis()))return false;
  dismiss(c);
  return true;
 }
 private static Notification.Action action(String text,PendingIntent pi){
  return new Notification.Action.Builder((Icon)null,text,pi).build();
 }
 private static PendingIntent command(Context c,String action,String token){
  return PendingIntent.getBroadcast(c,23,new Intent(c,Reminder.class).setAction(action).putExtra("token",token),FLAGS);
 }
 static synchronized boolean test(Context c){
  SharedPreferences p=prefs(c);
  ReminderPlan q=plan(p);
  if(!enabled(p)||!allowed(c)||flying||!ReminderPlan.open(q.minute))return false;
  return post(c,p,q);
 }
 private static boolean post(Context c,SharedPreferences p,ReminderPlan q){
  String[] titles={"Kito’s at the window","Kito packed a snack","Take Kito out for a flight?","One last flight with Kito?"};
  String[] messages={"Morning flight? The windmills are turning.","A quick lap before you get back to it?",
    "A few minutes in the clouds before dinner.","A quiet lap before bed."};
  int period=q.minute<11*60?0:q.minute<15*60?1:q.minute<19*60?2:3;
  String token=UUID.randomUUID().toString();
  Intent fly=new Intent(c,MainActivity.class).setAction(FLY).putExtra("token",token)
    .setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
  PendingIntent open=PendingIntent.getActivity(c,0,fly,FLAGS);
  long expires=Math.min(q.now+45*ReminderPlan.MIN,q.at(q.day,ReminderPlan.CLOSE));
  Notification.Builder b=new Notification.Builder(c,CHANNEL)
    .setSmallIcon(R.drawable.notify_fox)
    .setLargeIcon(Icon.createWithResource(c,c.getApplicationInfo().icon))
    .setColor(0xff08746d).setCategory(Notification.CATEGORY_REMINDER)
    .setContentTitle(titles[period]).setContentText(messages[period])
    .setContentIntent(open).setAutoCancel(true).setTimeoutAfter(expires-q.now)
    .addAction(action("Fly now",open));
  if(q.snoozeTime()!=0)b.addAction(action("Later",command(c,LATER,token)));
  try{
   c.getSystemService(NotificationManager.class).notify(ID,b.build());
   p.edit().putString("token",token).putLong("expires",expires).apply();
   return true;
  }catch(SecurityException revoked){return false;}
 }
 @Override public void onReceive(Context c,Intent i){
  synchronized(Reminder.class){
   SharedPreferences p=prefs(c);
   ReminderPlan q=plan(p);
   String action=i.getAction();
   if(FIRE.equals(action)){
    long due=p.getLong("next",0);
    if(due==0||i.getLongExtra("due",0)!=due)return;
    int anchor=p.getInt("anchor",-1);
    if(anchor==-1)p.edit().remove("later").apply();
    boolean canPost=q.canDeliver(due,anchor);
    if(anchor==-1)q.snoozed=true;
    if(enabled(p)&&allowed(c)&&!flying&&canPost&&post(c,p,q)){
     if(anchor!=-1){q.seen.add(""+anchor);q.posted++;}
     p.edit().putLong("day",q.day).putLong("lastPost",q.now)
       .putStringSet("seen",q.seen).putInt("posted",q.posted).putBoolean("snoozed",q.snoozed).apply();
    }
   }else if(LATER.equals(action)){
    if(!enabled(p)||!current(p,i,q.now))return;
    dismiss(c);
    p.edit().putLong("later",q.snoozeTime()).apply();
   }else{
    // A reboot, update, clock adjustment or changed permission invalidates an old snooze.
    dismiss(c);
    p.edit().remove("later").apply();
   }
   schedule(c);
  }
 }
}
