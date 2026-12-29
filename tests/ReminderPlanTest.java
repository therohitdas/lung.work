package work.lung.beta;

import java.time.*;
import java.util.*;

public final class ReminderPlanTest {
 private static final ZoneId UTC=ZoneId.of("UTC");
 private static final int[] BASE=ReminderPlan.DEFAULTS;
 private static ReminderPlan at(int h,int m){
  return new ReminderPlan(LocalDate.of(2026,1,2).atTime(h,m).toInstant(ZoneOffset.UTC).toEpochMilli(),UTC);
 }
 private static void check(boolean pass,String label){
  if(!pass)throw new AssertionError(label);
 }
 private static void validation(){
  check(ReminderPlan.valid(BASE),"defaults");
  check(ReminderPlan.valid(new int[]{480,540,1319}),"day boundaries");
  for(int[] bad:new int[][]{{},{0},{479},{1320},{1420},{900,900},{540,599},{900,510},{480,580,680,780,880}})
   check(!ReminderPlan.valid(bad),"invalid selection "+Arrays.toString(bad));
 }
 private static void delivery(){
  for(int minute=0;minute<1440;minute++){
   ReminderPlan q=at(minute/60,minute%60);
   boolean open=minute>=480&&minute<1320;
   check(q.canDeliver(q.now,minute)==open,"quiet hour "+minute);
   check((q.snoozeTime()!=0)==(open&&minute<1300),"snooze boundary "+minute);
   ReminderPlan.Slot next=q.next(BASE,BASE);
   check(next.time>q.now,"next alarm is in future");
   check(next.anchor==BASE[0]||next.anchor==BASE[1]||next.anchor==BASE[2]||next.anchor==BASE[3],"selected slot");
   long expected=q.at(q.day+1,540);
   for(int m:BASE)if(m>minute){expected=q.at(q.day,m);break;}
   check(next.time==expected,"next slot "+minute);
  }
  ReminderPlan q=at(9,28);
  long nine=q.at(q.day,540);
  check(q.canDeliver(nine,540),"delayed delivery");
  check(!q.canDeliver(q.now-60*ReminderPlan.MIN,540),"stale");
  check(!q.canDeliver(q.now+1,540),"early");
  check(!at(22,1).canDeliver(at(21,57).now,1317),"late at night");
  q.seen.add("540");
  check(!q.canDeliver(nine,540),"duplicate alarm");
  q.seen.clear();
  q.lastPost=nine;
  check(!q.canDeliver(nine,540),"cooldown");
  q.later=q.snoozeTime();
  check(q.next(BASE,BASE).time==q.later&&q.next(BASE,BASE).anchor==-1,"snooze beats regular");
  q.snoozed=true;
  check(q.snoozeTime()==0&&q.next(BASE,BASE).anchor==780,"one snooze per day");
  q.lastFlight=q.now;
  check(!q.canDeliver(nine,540),"recent completion");
  q.posted=4;
  check(q.next(BASE,BASE).time==q.at(q.day+1,540),"daily cap");
  q=at(8,4);q.lastFlight=q.now;
  check(q.next(BASE,BASE).anchor==780,"90 min after flight");
  q=at(7,30);q.lastFlight=q.now;
  check(q.next(BASE,BASE).anchor==540,"90 min expiry");
 }
 private static void travel(){
  ZoneId zone=ZoneId.of("America/New_York");
  for(LocalDate date:new LocalDate[]{LocalDate.of(2026,3,7),LocalDate.of(2026,10,31)}){
   ReminderPlan q=new ReminderPlan(date.atTime(20,55).atZone(zone).toInstant().toEpochMilli(),zone);
   q.posted=4;
   long next=q.next(BASE,BASE).time;
   ZonedDateTime local=Instant.ofEpochMilli(next).atZone(zone);
   check(local.toLocalDate().equals(date.plusDays(1))&&local.toLocalTime().equals(LocalTime.of(9,0)),"DST date change");
   ReminderPlan india=new ReminderPlan(q.now,ZoneId.of("Asia/Kolkata"));
   check(Instant.ofEpochMilli(india.next(BASE,BASE).time).atZone(india.zone).getHour()==9,"travel");
  }
 }
 private static void learning(){
  ReminderPlan q=at(9,46);
  Set<String> samples=q.record(BASE,Collections.emptySet());
  check(q.record(BASE,samples).size()==1,"one observation per day");
  samples.add((q.day-1)+",540,562");
  check(q.adapt(BASE,samples)[0]==540,"at least three days");
  samples.add((q.day-2)+",540,564");
  samples.add((q.day-14)+",540,502");
  samples.add("bad,input,here");
  check(q.adapt(BASE,samples)[0]==564,"14 day median");
  check(q.record(BASE,samples).size()==3,"prune malformed and stale");
  check(at(0,30).record(BASE,Collections.emptySet()).isEmpty(),"quiet observation");
  check(at(11,0).record(BASE,Collections.emptySet()).isEmpty(),"distant observation");
  int[] anchors={480,550,1140,1319};
  Set<String> tight=new HashSet<>();
  for(int i=0;i<3;i++){
   tight.add((q.day-i)+",480,510");
   tight.add((q.day-i)+",550,525");
   tight.add((q.day-i)+",1140,1080");
   tight.add((q.day-i)+",1319,1319");
  }
  int[] adapted=q.adapt(anchors,tight);
  check(Arrays.equals(adapted,new int[]{485,545,1110,1319}),"spare-gap and 30 min clamps");
  check(ReminderPlan.valid(adapted),"safe learned schedule");
 }
 public static void main(String[] args){
  validation();delivery();travel();learning();
  System.out.println("Reminder plan OK • 1,440 local minutes, delayed alarms, caps, snooze, DST, travel and learning");
 }
}
