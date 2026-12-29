package work.lung.beta;
import android.app.*;
import android.content.*;
import java.util.Calendar;
public class Reminder extends BroadcastReceiver {
 static PendingIntent intent(Context c){return PendingIntent.getBroadcast(c,77,new Intent(c,Reminder.class).setAction("work.lung.DAILY"),PendingIntent.FLAG_IMMUTABLE);}
 static void schedule(Context c){
  AlarmManager am=c.getSystemService(AlarmManager.class);
  int minute=c.getSharedPreferences("timer",0).getInt("time",-1);
  am.cancel(intent(c));
  if(minute<0)return;
  Calendar t=Calendar.getInstance(); t.set(Calendar.HOUR_OF_DAY,minute/60);t.set(Calendar.MINUTE,minute%60);t.set(Calendar.SECOND,0);t.set(Calendar.MILLISECOND,0);
  if(t.getTimeInMillis()<=System.currentTimeMillis())t.add(Calendar.DAY_OF_MONTH,1);
  am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,t.getTimeInMillis(),intent(c));
 }
 public void onReceive(Context c,Intent i){
  schedule(c);
  if(!"work.lung.DAILY".equals(i.getAction())||c.getSharedPreferences("timer",0).getInt("time",-1)<0)return;
  NotificationManager nm=c.getSystemService(NotificationManager.class);
  if(!nm.areNotificationsEnabled())return;
  nm.createNotificationChannel(new NotificationChannel("flight","Daily flight",NotificationManager.IMPORTANCE_DEFAULT));
  PendingIntent open=PendingIntent.getActivity(c,0,new Intent(c,MainActivity.class),PendingIntent.FLAG_IMMUTABLE);
  nm.notify(1,new Notification.Builder(c,"flight").setSmallIcon(work.lung.beta.R.drawable.icon).setContentTitle("Pip is ready to fly").setContentText("Open your breathing routine").setContentIntent(open).setAutoCancel(true).build());
 }
}
