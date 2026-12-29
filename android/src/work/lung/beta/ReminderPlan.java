package work.lung.beta;

import java.time.*;
import java.util.*;

// Local calendar arithmetic lives here so it can run against a fixed clock on the JVM.
final class ReminderPlan {
 static final int OPEN=8*60, CLOSE=22*60, GAP=60, MAX=4;
 static final long MIN=60_000L;
 static final int[] DEFAULTS={540,780,1020,1260};
 final long now,day;
 final ZoneId zone;
 final int minute;
 long lastFlight,lastPost,later;
 boolean snoozed;
 int posted;
 final Set<String> seen=new HashSet<>();

 ReminderPlan(long now,ZoneId zone){
  this.now=now;
  this.zone=zone;
  ZonedDateTime local=Instant.ofEpochMilli(now).atZone(zone);
  day=local.toLocalDate().toEpochDay();
  minute=local.getHour()*60+local.getMinute();
 }
 static boolean open(int m){return m>=OPEN&&m<CLOSE;}
 static boolean valid(int[] times){
  if(times.length<1||times.length>MAX)return false;
  for(int i=0;i<times.length;i++)
   if(!open(times[i])||(i>0&&times[i]-times[i-1]<GAP))return false;
  return true;
 }
 long at(long date,int m){
  return LocalDate.ofEpochDay(date).atTime(m/60,m%60).atZone(zone).toInstant().toEpochMilli();
 }
 private boolean recent(long at,long prior,int gap){
  return prior>0&&at>=prior&&at-prior<gap*MIN;
 }
 boolean eligible(long when,boolean retry){
  if(when<at(day,OPEN)||when>=at(day,CLOSE)||recent(when,lastFlight,90))return false;
  if(retry)return !snoozed;
  return posted<MAX&&!recent(when,lastPost,GAP);
 }
 long snoozeTime(){
  long when=now+20*MIN;
  return open(minute)&&eligible(when,true)?when:0;
 }
 // The returned alarm always points forward. A delayed alarm can never cause a catch-up burst.
 static final class Slot {
  final long time;
  final int anchor; // User-selected minute, or -1 for an explicit snooze.
  Slot(long t,int a){time=t;anchor=a;}
 }
 Slot next(int[] anchors,int[] times){
  Slot best=new Slot(at(day+1,times[0]),anchors[0]);
  if(later>now&&eligible(later,true))return new Slot(later,-1);
  for(int i=0;i<times.length;i++){
   long when=at(day,times[i]);
   if(when>now&&when<best.time&&!seen.contains(""+anchors[i])&&eligible(when,false))
    best=new Slot(when,anchors[i]);
  }
  return best;
 }
 boolean canDeliver(long due,int anchor){
  return open(minute)&&due>=at(day,OPEN)&&due<=now&&now-due<GAP*MIN
    &&eligible(now,anchor==-1)&&!seen.contains(""+anchor);
 }

 // At most one sample per anchor per local date. No app-usage permissions or device history.
 static final class Sample {
  final long date;
  final int anchor,value;
  Sample(long d,int a,int v){date=d;anchor=a;value=v;}
  @Override public String toString(){return date+","+anchor+","+value;}
 }
 List<Sample> read(Set<String> raw){
  List<Sample> out=new ArrayList<>();
  for(String s:raw){
   String[] parts=s.split(",");
   if(parts.length!=3)continue;
   try{
    Sample sample=new Sample(Long.parseLong(parts[0]),Integer.parseInt(parts[1]),Integer.parseInt(parts[2]));
    if(sample.date>day-14&&sample.date<=day&&open(sample.value))out.add(sample);
   }catch(NumberFormatException ignored){}
  }
  return out;
 }
 Set<String> record(int[] anchors,Set<String> raw){
  int nearest=anchors[0];
  for(int m:anchors)if(Math.abs(minute-m)<Math.abs(minute-nearest))nearest=m;
  Set<String> out=new HashSet<>();
  boolean add=open(minute)&&Math.abs(minute-nearest)<=75;
  for(Sample sample:read(raw)){
   out.add(sample.toString());
   if(sample.date==day&&sample.anchor==nearest)add=false;
  }
  if(add)out.add(new Sample(day,nearest,minute).toString());
  return out;
 }
 int[] adapt(int[] anchors,Set<String> raw){
  int[] result=anchors.clone();
  List<Sample> history=read(raw);
  for(int i=0;i<anchors.length;i++){
   int base=anchors[i];
   List<Integer> values=new ArrayList<>();
   for(Sample s:history)if(s.anchor==base)values.add(s.value);
   if(values.size()<3)continue;
   Collections.sort(values);
   int n=values.size(),median=(values.get((n-1)/2)+values.get(n/2))/2;
   // Reserve half of each spare gap for its neighbor, so fixed slots never move.
   int lo=i==0?OPEN:base-(base-anchors[i-1]-GAP)/2;
   int hi=i==anchors.length-1?CLOSE-1:base+(anchors[i+1]-base-GAP)/2;
   result[i]=Math.max(Math.max(lo,base-30),Math.min(Math.min(hi,base+30),median));
  }
  return result;
 }
}
