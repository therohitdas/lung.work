'use strict'
const $=s=>document.querySelector(s), main=$('#main'), dialog=$('#dialog')
const native=window.Pilot
const defaults=[
 ['6 · 6 · 9',6,6,9,0,15],['Box',4,4,4,4,4],['Easy',4,0,6,0,6],
 ['Even',5,0,5,0,30],['GRC',5,3,5,2,8],['4 · 7 · 8',4,7,8,0,4]
]
const names=['Breathe in','Hold','Breathe out','Rest']
const maps=['Mill Run','Cherry Orchard','Lantern Lake']
const rides=['Free flight','Sunwing','Leaf Skiff','Arc Jet','Rose visor','Stardust','Berry breeze']
const links=window.LungLinks||{fox:'Kito'}
const prices=[0,48,72,120,24,32,40],reward=8
const unlocks=[0,3,7]
const unlocked=i=>state.sessions>=unlocks[i]||state.legacyMap===i
const firstPurchase=()=>state.owned.length===1
const price=i=>i&&firstPurchase()?reward-1:prices[i]
const coinLabel=n=>n+(n===1?' coin':' coins')
const study=!!window.audition
const saveKey='windmill.1'
let saved={},storageOK=true
// The first Android launch after an update imports the existing WebView save.
if(!study)try{
 const json=native?.loadPlayer?.()??localStorage.getItem(saveKey)
 saved=JSON.parse(json||'{}')||{}
}catch{storageOK=false}
// Start fresh players on Easy. Saved routine arrays and pins keep their original order.
const easyIndex=defaults.findIndex(r=>r[0]==='Easy')
let state={routines:defaults.map(r=>r.slice()),index:easyIndex,coins:0,days:[],sessions:0,legacyMap:0,owned:[0],ride:0,gear:0,trail:0,night:false,map:0,cues:true,effects:true,haptics:true,items:true,muted:false,mix:16,ui:80,pickups:84,guide:90,music:'propeller',reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}
for(const key of Object.keys(state))if(key in saved)state[key]=saved[key]
if((saved.revision||0)<3&&saved.music!=='off')state.music='propeller'
// Keep the route already selected on a beta install without unlocking other routes early.
if(saved.revision&&saved.revision<4)state.legacyMap=state.map
if(!maps[state.map]||!unlocked(state.map))state.map=0
state.revision=4
function save(){
 if(study||!storageOK)return
 try{
  const json=JSON.stringify(window.FlightLinks?.forSave(state)??state)
  if(native?.savePlayer)native.savePlayer(json)
  else localStorage.setItem(saveKey,json)
 }catch{storageOK=false}
}
save()
// Touch feedback is independent of the audio mixer, including in muted night flights.
// Use short individual pulses so a pause or app switch can cancel the exhale echo.
const pulseMs={tick:8,tap:13,hold:21,beat:28,inhale:55,exhale:40,yum:24,win:45}
let echoTimer
function stopHaptics(){
 clearTimeout(echoTimer)
}
function pulse(kind){
 if(!state.haptics||suspended||document.hidden||study)return
 try{
  if(native)native.haptic?.(kind)
  else navigator.vibrate?.(pulseMs[kind])
 }catch{} // A device policy may block vibration. The flight still runs.
}
function haptic(kind='tap'){
 pulse(kind)
 if(kind==='exhale'&&state.haptics){
  const id=cueID
  stopHaptics()
  echoTimer=setTimeout(()=>{if(playing&&!paused&&cueID===id)pulse('exhale')},145)
 }
}
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pad=v=>String(v).padStart(2,'0'),duration=t=>Math.floor(t/60)+':'+pad(Math.floor(t%60))+(t%1?'.5':'')
const roundLabel=n=>n+(n===1?" round":" rounds")
const routine=()=>state.routines[state.index]
const cycle=r=>r.slice(1,5).reduce((n,x)=>n+x,0)
const date=()=>{let d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
const pic=k=>'<img alt="" src="assets/'+k+'.svg">'
const button=(label,action,cls='')=>'<button class="'+cls+'" data-action="'+action+'">'+label+'</button>'
const check=(text,k)=>'<label><input type="checkbox" data-setting="'+k+'" '+(state[k]?'checked':'')+'> '+text+'</label>'
const svgFilters='<svg width="0" height="0" style="position:absolute"><defs><filter id="red" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".75 .3 .2 0 .06  .12 .2 .04 0 0  .075 .16 .03 0 0  0 0 0 1 0"/></filter></defs></svg>'
document.body.insertAdjacentHTML('afterbegin',svgFilters)
const icons={
 fullscreen:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
 compact:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
 settings:'M10 2h4l1 3 3 1 3-1 2 4-3 2v3l2 2-2 4-4-1-2 1v2h-4l-1-3-3-1-3 1-2-4 3-2v-3L2 8l2-4 4 2 2-1ZM16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
 night:'M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12Z',
 day:'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 sound:'M2 9h4l6-5v16l-6-5H2ZM16 8q4 4 0 8m3-11q6 7 0 14',
 quiet:'M2 9h4l6-5v16l-6-5H2ZM16 9l6 6m0-6-6 6',
 back:'M14 5l-7 7 7 7M7 12h15',pause:'M6 4h3v16H6ZM15 4h3v16h-3Z'
}
const icon=(key,name,action=key)=>'<button class="icon" aria-label="'+name+'" title="'+name+'" data-action="'+action+'"><svg viewBox="0 0 24 24" width="25" height="25" stroke="currentColor" fill="none" stroke-width="2" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg></button>'
const toolsBar=inFlight=>'<div class="row controls">'+(window.FlightDisplay?.button()||'')+icon(state.night?'day':'night',state.night?'Day mode':'Night mode','night')+icon(state.muted?'quiet':'sound',state.muted?'Unmute':'Mute','sound')+(inFlight?icon('pause','Pause'):icon('settings','Settings'))+'</div>'
function colors(){
 document.body.classList.toggle('night',state.night)
 document.body.classList.toggle('reduced',state.reduced)
 document.querySelector('meta[name=theme-color]').content=state.night?'#100303':'#062339'
 Sprites.refresh()
 const bar=$('.controls')
 if(bar)bar.outerHTML=toolsBar(playing)
}
let route=0,tab=0,item=0,selected=0,rounds=0,page='',animID=0,backTo='home',lastPress=''
function closePanel(){
 dialog.getAnimations().forEach(a=>a.cancel());dialog.close();dialog.innerHTML='';page=''
}
function motion(el,frames,ms=205){
 if(!state.reduced&&el)el.animate(frames,{duration:ms,easing:'cubic-bezier(.19,.8,.2,1)'})
}
function home(){
 clearTimeout(awardTimer);cancelAnimationFrame(raf);cancelAnimationFrame(animID)
 playing=false;paused=false;awake(false);closePanel()
 const r=routine()
 main.className='home map'+state.map
 main.style.setProperty('--art','url(assets/sky.png)')
 main.innerHTML='<header><span class="badge">'+pic('coin')+state.coins+' &nbsp; · &nbsp; '+state.days.length+(state.days.length===1?' day':' days')+'</span>'+toolsBar(false)+'</header>'+
 Sprites.markup(state.ride,state.gear,state.trail,'portrait',links.fox)+'<div class="homeMenu"><h1>lung<i>.</i>work</h1><p>'+esc(r[0])+' &nbsp; / &nbsp; '+roundLabel(r[5])+'</p>'+
 button('▶ &nbsp; Start '+duration(cycle(r)*r[5]),'start','gold')+'<div class="row">'+button('Routines','routines')+button('Hangar','shop')+'</div></div>'+button('Windmill Isle &nbsp; / &nbsp; '+maps[state.map]+' &nbsp; ›','maps','landmark')
 if(!storageOK)main.insertAdjacentHTML('beforeend','<div class="storageWarning">Storage unavailable. Progress lasts until you close the game.</div>')
 colors();audioOn()
}
function panel(name,title,body,extra='',parent='home'){
 const different=name!==page,reverse=page&&backTo===name
 const scroller=dialog.querySelector('.scroll'),savedTop=scroller?.scrollTop||0
 page=name;backTo=parent
 dialog.className=name;dialog.setAttribute('aria-label',title)
 dialog.innerHTML='<div class="heading">'+(name==='pause'?'':icon('back','Back'))+'<h2>'+title+'</h2>'+extra+'</div>'+body
 Sprites.refresh()
 if(!dialog.open)dialog.showModal()
 if(different)motion(dialog,[{opacity:0,transform:'translateX('+(reverse?-24:24)+'px)'},{opacity:1,transform:'none'}])
 if(!different){
  const target=[...dialog.querySelectorAll('[data-action]')].find(b=>b.dataset.action===lastPress)
  target?.focus({preventScroll:true})
  if($('.scroll'))$('.scroll').scrollTop=savedTop
 }
}
function back(){
 if(playing){if(paused)resume();else pause();return}
 if(page==='routines'||page==='maps'||page==='shop'||page==='settings'){
  if(state.reduced){home();return}
  const target=page
  const a=dialog.animate([{opacity:1},{opacity:0,transform:'translateY(14px)'}],{duration:155})
  a.onfinish=()=>{if(page===target)home()}
 }else if(page==='editor')routines()
 else if(page==='music'||page==='alerts'||page==='notes')settings()
 else if(main.classList.contains('result')){if(study)return window.audition.reset();stopHits();home()}
 else native?.exit()
}
const destinations=['mill','cherry','lake']
const descriptions=['Past the sails and wheat fields','Through the pink canopy','Across the water at dusk']
function mapMenu(){
 const nodes=maps.map((n,i)=>'<button class="dest'+(unlocked(i)?'':' locked')+'" style="left:'+(4+i*32)+'%" data-action="map:'+i+'" aria-pressed="'+(route===i)+'"><img alt="" src="assets/'+destinations[i]+'.png"><span>'+(unlocked(i)?'':'<i aria-label="Locked"></i>')+n+'</span></button>').join('')
 panel('maps','Windmill Isle','<svg class="chart" viewBox="0 0 844 390"><path d="M150 186 Q260 53 424 143 T708 168" fill="none" stroke="#fff8ba" stroke-dasharray="1 11" stroke-linecap="round" stroke-width="4"/></svg>'+nodes+'<div class="plate routePlate"><div><span id="place">'+maps[route]+'</span> &nbsp; <span class="mini" id="description">'+descriptions[route]+'</span></div>'+button('Use this route','route','gold')+'</div>','<span class="mini">'+state.sessions+(state.sessions===1?' flight':' flights')+'</span>')
}
function selectMap(n){
 route=n
 dialog.querySelectorAll('.dest').forEach((el,i)=>el.setAttribute('aria-pressed',i===n))
 $('#place').textContent=maps[n]
 const ready=unlocked(n),remaining=unlocks[n]-state.sessions
 $('#description').textContent=ready?descriptions[n]:remaining+(remaining===1?' more flight':' more flights')
 const use=$('[data-action=route]')
 use.disabled=!ready
 use.textContent=ready?'Use this route':state.sessions+' / '+unlocks[n]+' flights'
}
const slot=n=>n<4?'ride':n===4?'gear':'trail'
function shop(from){
 const n=item,cost=price(n),owned=state.owned.includes(n),on=state[slot(n)]===n
 const tabs=['Vehicles','Gear','Trails'].map((v,i)=>button(v,'tab:'+i,i===tab?'active':'')).join('')
 const vehicle=(i,large=false)=>{
  const ride=i<4?i:i===4?0:large?state.ride:i
  return Sprites.markup(ride,i===4?4:state.gear,i>=5?i:state.trail)
 }
 const tiles=[[0,1,2,3],[4],[5,6]][tab].map(i=>button(vehicle(i)+rides[i]+'<span class="mini">'+(state[slot(i)]===i?'Equipped':state.owned.includes(i)?'Owned':coinLabel(price(i)))+'</span>','item:'+i,i===item?'chosen':'')).join('')
 const cta=owned?(on&&n<4?'<span class="mini">Equipped</span>':button(on?'Remove':'Equip','equip','gold')):state.coins>=cost?button('Buy for '+cost+' coins','buy','gold'):'<span class="mini">Need '+(cost-state.coins)+' more</span>'
 const detail=['Just '+links.fox+' and the sky','Cherry-red prop plane','A leaf on the wind','Blue afterburners','A rose-coloured visor','A trail of blue sparks','A burst of coral'][n]
 panel('shop',firstPurchase()?'First pick · 7 coins':'Windmill Hangar','<div class="tabs">'+tabs+'</div><div class="fleet">'+tiles+'</div><div class="hero">'+vehicle(n,true)+'</div><div class="plate bottom"><div><div class="big">'+rides[n]+'</div><span class="mini">'+detail+'</span></div>'+cta+'</div>','<div class="badge">'+pic('coin')+coinLabel(state.coins)+'</div>')
 if(from){
  const img=$('.hero canvas'),end=img.getBoundingClientRect()
  motion(img,[{transformOrigin:'0 0',transform:'translate('+(from.x-end.x)+'px,'+(from.y-end.y)+'px) scale('+from.height/end.height+')'},{transformOrigin:'0 0',transform:'none'}],300)
 }
}
// Keep incoming timers out of the player's saved routine array.
let linkedRoutine=null
const selectedRoutine=()=>linkedRoutine||state.routines[selected]
function routines(){
 const [name,a,h,e,r]=selectedRoutine(),s=a+h+e+r
 const pts=[]
 for(let i=0;i<2;i++){let x=3+i*167;pts.push([x,64],[x+a/s*167,11],[x+(a+h)/s*167,11],[x+(s-r)/s*167,64],[x+167,64])}
 const tiles=linkedRoutine?'':state.routines.map(([nm,...times],i)=>button(emblem(i)+'<span>'+esc(nm)+'<br><span class="mini">'+(i===state.index?'Pinned':times.slice(0,4).filter(Boolean).join(' · '))+'</span></span>','choose:'+i,i===selected?'chosen':'')).join('')
 const copy=!native&&window.FlightLinks?'<button aria-live="polite" data-action="copyLink" title="Share timing only">Copy link</button>':''
 const actions='<div class="row shareButtons">'+copy+(linkedRoutine?button('My routines','routines'):button('+ New routine','new'))+'</div>'
 const side=linkedRoutine?'<div class="sharedPilot">'+Sprites.markup(state.ride,state.gear,state.trail,'',links.fox)+
  '<p>Your pinned routine stays the same.</p></div>':'<div class="routes scroll">'+tiles+'</div>'
 const trace='<svg class="trace" viewBox="0 0 340 74"><polyline fill="none" stroke="#80ffdd" stroke-linejoin="round" stroke-width="4" points="'+pts.join(' ')+'"/>'+
  pts.map(([x,y])=>'<circle r="4" fill="#ffcd67" cx="'+x+'" cy="'+y+'"/>').join('')+'</svg>'
 const details=linkedRoutine?'<div class="mini sharedTiming">'+[a,h,e,r].map((n,i)=>'<span>'+names[i]+' <b>'+(n?n+'s':'Off')+'</b></span>').join('')+'</div>':
  '<div class="mini">'+['In '+a+'s',h?'Hold '+h+'s':'','Out '+e+'s',r?'Rest '+r+'s':''].filter(Boolean).join(' &nbsp; / &nbsp; ')+'</div>'
 const edit=linkedRoutine?'':button('Edit','edit')
 const pin=linkedRoutine?button('Edit a copy','duplicate'):button(selected===state.index&&rounds===routine()[5]?'Pinned':'Pin to home','pin')
 panel('routines',linkedRoutine?'Flight preview':'My routines',side+
  '<div class="plate routine"><div class="spread"><span class="big">'+esc(name)+'</span>'+edit+'</div>'+trace+details+
  '<div class="spread"><div class="steppers">'+button('−','minus')+roundLabel(rounds)+button('+','plus')+'</div><span class="big">'+duration(s*rounds)+'</span></div>'+
  '<div class="spread">'+pin+button('▶ Start '+duration(s*rounds),'fly','gold')+'</div></div>',actions)
}
function editor(isNew,initial=['',4,0,6,0,6]){
 const r=isNew?initial:state.routines[selected].slice()
 if(!isNew)r[5]=rounds
 const stepper=(k,i)=>{
  const adjust=(name,sign)=>'<button type="button" data-action="'+name+':'+i+'" aria-label="'+(name==='inc'?'Increase ':'Decrease ')+k+'">'+sign+'</button>'
  return '<div class="counter"><label for="num'+i+'">'+k+(i<4?' (s)':'')+'</label><div>'+adjust('dec','−')+'<input id="num'+i+'" name="time" type="number" inputmode="'+(i<4?'decimal':'numeric')+'" required step="'+(i<4?.5:1)+'" min="'+(i===1||i===3?0:i<4?.5:1)+'" max="'+(i===4?100:30)+'" value="'+r[i+1]+'">'+adjust('inc','+')+'</div></div>'
 }
 panel('editor',isNew?'New routine':'Edit routine','<form class="scroll"><div class="spread"><label>Name<input id="title" required maxlength="26" placeholder="Routine name" value="'+esc(r[0])+'"></label><span class="mini">½s steps · 0 skips Hold or Rest.</span></div><div class="inputs">'+names.map(stepper).join('')+'</div><div class="spread">'+stepper('Rounds',4)+'<span id="length" aria-live="polite"></span><button class="gold" type="submit">Save routine</button></div></form>','','routines')
 const form=$('form'),values=()=>[$('#title').value.trim(),...Array.from(form.querySelectorAll('[name=time]'),v=>Number(v.value))]
 const timedName=v=>v.slice(1,5).filter(Boolean).join(' · ')
 let autoName=!isNew&&r[0]===timedName(r)
 form.oninput=e=>{
  if(e?.target===$('#title'))autoName=false
  const v=values(),inputs=Array.from(form.querySelectorAll('[name=time]'))
  for(const field of inputs){
   field.previousElementSibling.disabled=field.value!==''&&+field.value<=+field.min
   field.nextElementSibling.disabled=field.value!==''&&+field.value>=+field.max
  }
  if(autoName&&inputs.every(f=>f.validity.valid))$('#title').value=timedName(v)
  $('#length').innerHTML=inputs.every(f=>f.validity.valid)?duration(cycle(v)*v[5])+' total<br><span class="mini">'+cycle(v)+'s per round</span>':'Check timing'
  $('#title').setCustomValidity(v[0]?'':'Enter a name')
 }
 form.oninput()
 form.onsubmit=e=>{e.preventDefault();uiSfx('save');if(isNew)selected=state.routines.length;linkedRoutine=null;state.routines[selected]=values();rounds=values()[5];save();routines();$('.chosen').scrollIntoView({block:'nearest'})}
}
function notes(key='safety'){
 const entry=window.FlightNotes[key]
 const tabs=Object.keys(window.FlightNotes).map((slug,i)=>
  button(['Safety','Privacy','EULA'][i],'notes:'+slug,key===slug?'chosen':'')).join('')
 const copy=entry.sections.map(([title,text])=>'<h3>'+esc(title)+'</h3><p>'+esc(text)+'</p>').join('')
 panel('notes','About lung.work','<div class="scroll reading" tabindex="0"><h2>'+esc(entry.title)+'</h2>'+copy+'</div>',
  '<div class="row">'+tabs+'</div>','settings')
 $('.reading').scrollTop=0
}
function settings(){
 const alert=native?JSON.parse(native.reminders()):null
 const label=alert?'Reminders · '+(alert.enabled&&alert.allowed?'On':'Off')+' ›':'Reminders on Android ›'
 panel('settings','Sound & play','<div class="settingsGrid scroll"><div>'+
  button('Music & volume &nbsp; ›','music','gold')+check('Cue sounds','cues')+check('Sound effects','effects')+check('Show pickups','items')+
  check('Vibration <small>In ×1 · Out ×2</small>','haptics')+
  '</div><div>'+button(label,'alerts')+check('Red night mode','night')+check('Reduce motion','reduced')+
  '<div class="row social">'+button('Feedback on X','feedback')+button('@therohitdas','profile')+'</div></div></div>','<div class="row">'+button('Safety & terms','notes')+button(state.muted?'Unmute':'Mute sound','sound')+'</div>')
}
const timeValue=m=>pad(Math.floor(m/60))+':'+pad(m%60)
const clockTime=m=>((Math.floor(m/60)+11)%12+1)+':'+pad(m%60)+(m<720?' am':' pm')
function alerts(message=''){
 if(!native){
  panel('alerts','Flight reminders','<div class="scroll onPhone"><img alt="" src="assets/fox.svg"><div><h3>Take '+links.fox+' flying</h3><p>Get up to four daily reminders with the Android app. Quiet hours run from 10 pm to 8 am.</p><p class="mini">This browser and the app save progress separately.</p><a class="gold" download href="../lung-work.apk">Download APK · Android 12+</a></div></div>','','settings')
  return
 }
 const r=JSON.parse(native.reminders()),next=new Date(r.next)
 const status=r.enabled&&r.allowed?'On':r.enabled?'Blocked':'Off'
 const note=message||(r.enabled&&!r.allowed?'Allow alerts in Android settings.':r.next?'Next flight · '+next.toLocaleString(undefined,{weekday:'short',hour:'numeric',minute:'2-digit'}):'Quiet hours · 10 pm to 8 am')
 const unused=[540,780,1020,1260].filter(m=>!r.times.includes(m))
 const chips=Array.from({length:4},(_,i)=>{
  const m=r.times[i],active=m!==undefined
  return '<div class="slot"><label><input type="checkbox" '+(active?'checked':'')+'>'+('Flight '+(i+1))+'</label><input type="time" aria-label="Flight '+(i+1)+'" value="'+timeValue(m??unused.shift())+'" '+(active?'':'disabled')+'><small>'+(r.adaptive&&active&&r.effective[i]!==m?'Now '+clockTime(r.effective[i]):'')+'</small></div>'
 }).join('')
 panel('alerts','Flight reminders · '+status,'<div class="scroll alertBody">'+
  '<div class="slotGrid">'+chips+'</div>'+
  '<div class="adaptive"><label><input id="adapt" type="checkbox" '+(r.adaptive?'checked':'')+'> Learn my flight times</label><span class="mini">Up to 30 min earlier or later, on this phone only.</span></div>'+
  '<div id="notice" role="status">'+esc(note)+'</div><div class="row reminderButtons">'+
  button('Android settings','androidSettings')+(r.enabled?button('Turn off','disable')+button('Test now','testAlert'):'')+button(r.enabled?'Save times':'Turn on','enable','gold')+'</div></div>',
  '<div class="mini">Quiet · 10 pm – 8 am</div>','settings')
 for(const slot of dialog.querySelectorAll('.slot'))slot.querySelector('input').onchange=e=>{slot.querySelector('[type=time]').disabled=!e.target.checked;slot.querySelector('small').textContent=''}
}
function saveAlerts(){
 const times=[]
 for(const input of dialog.querySelectorAll('.slot [type=time]:enabled')){
  const m=input.valueAsNumber/60000
  if(!Number.isInteger(m)||m<480||m>=1320){$('#notice').textContent='Choose a time from 8 am to 9:59 pm.';return}
  times.push(m)
 }
 times.sort((a,b)=>a-b)
 if(!times.length){$('#notice').textContent='Select at least one flight time.';return}
 if(times.some((m,i)=>i>0&&m-times[i-1]<60)){$('#notice').textContent='Keep flight times at least an hour apart.';return}
 native.setReminders(true,JSON.stringify(times),$('#adapt').checked)
}
window.reminderStatus=ok=>{
 if(page!=='alerts')return
 if(ok)alerts()
 else $('#notice').textContent='Reminders blocked. Allow them in Android settings.'
}
window.flyFromReminder=()=>{
 if(playing||starting)return
 cancelAnimationFrame(animID);stopHits();start()
}
function musicMenu(){
 const sliders=Object.entries({mix:'Music',ui:'Menu',pickups:'Pickups',guide:'Cues'}).map(([k,s])=>'<label>'+s+'<input type="range" data-volume="'+k+'" min="0" max="100" value="'+state[k]+'"><output>'+state[k]+'%</output></label>').join('')
 panel('music','Music & volume','<div class="mixer scroll"><div class="row">'+Object.entries(tracks).map(([k,v])=>button(v,'track:'+k,k===musicKey?'active':'')).join('')+'</div><div class="sliders">'+sliders+'</div><div class="row">'+button('Choose local music','file')+'<input type="file" id="track" accept="audio/*" hidden><span id="musicInfo"></span></div></div>','','settings')
 $('#musicInfo').textContent=localUrl?song.title+(state.music==='local'?' · saved on this device':' · this session'):state.muted?'Muted':musicKey==='off'?'Music off':'Music plays throughout the game.'
 $('#track').onchange=e=>{const f=e.target.files[0];if(f){importTrack(f);musicMenu()}}
}
function results(newRoute){
 const cards=[['Time',duration(total)],['Pickups',hitIndex],[flight[5]===1?'Round':'Rounds',flight[5]]]
 const earned='+'+coinLabel(reward)
 const milestone=newRoute>0?maps[newRoute]+' unlocked!':state.sessions===1&&firstPurchase()?'First pick · 7 coins':coinLabel(state.coins)+' saved'
 main.className='result'
 main.style.setProperty('--art','url(assets/sky.png)')
 main.innerHTML='<div class="rays"></div><div class="reward"><div class="medals">'+[0,1,2].map(i=>'<div style="--i:'+i+'">'+pic('star')+'</div>').join('')+'</div><h2>Flight complete!</h2><div class="stats">'+cards.map(([k,v],i)=>'<div style="--i:'+i+'">'+v+'<small>'+k+'</small></div>').join('')+'</div><div class="rewardLine">'+pic('coin')+earned+' &nbsp; · &nbsp; '+milestone+'</div><div class="row">'+(newRoute>0?button('New route','unlock','gold'):button('Island','close'))+button('Hangar','shop')+button('Fly again','again','gold')+'</div></div>'+Sprites.markup(state.ride,state.gear,state.trail,'winner',links.fox)+'<canvas id="party" width="1688" height="730"></canvas>'
 Sprites.refresh()
 finishSfx()
 ctx=$('#party').getContext('2d');ctx.scale(2,2)
 let begin=performance.now(),beat=0
 function confetti(){
  const t=(performance.now()-begin)/1000;ctx.clearRect(0,0,W,H)
  // Match the three medals. Never replay missed beats after backgrounding.
  while(beat<3&&t>=beat*.32){
   if(t-beat*.32<.12)haptic(beat===2?'win':'beat')
   beat++
  }
  for(let i=0;i<3;i++)burst(180+85*i,65,t-i*.32,1,i)
  if(t>=.76){
   for(let i=0;i<3;i++)burst([76,495,682][i],[165,252,158][i],t-.76,2,i)
  }
  if(t<2.65)animID=requestAnimationFrame(confetti)
 }
 confetti()
 if(study)window.audition.finish()
}
window.suspendFlight=()=>{suspended=true;stopHaptics();if(playing)pause();audioOff()}
window.returnToGame=()=>{suspended=false;if(!paused)audioOn()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)window.suspendFlight();else if(!native)window.returnToGame()})
window.backAction=()=>{back();haptic();uiSfx(paused?'pause':'back')}
dialog.oncancel=e=>{e.preventDefault();window.backAction()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open){e.preventDefault();window.backAction()}})
document.addEventListener('input',e=>{
 const k=e.target.dataset.volume
 if(!k)return
 state[k]=+e.target.value;save();e.target.nextElementSibling.textContent=state[k]+'%'
 if(k==='mix'&&song)song.volume=state.mix/100
})
document.addEventListener('change',e=>{
 const k=e.target.dataset.setting,v=e.target.dataset.volume
 if(k){window.FlightLinks?.changed(k);state[k]=e.target.checked;save();colors();fx('jelly0',state[k]?1.4:.75)}
 if(k==='haptics'&&!state.haptics)stopHaptics()
 if(e.target.matches('input:not([type=file])')&&e.isTrusted)haptic()
 if(v==='pickups')pickupSfx({i:1,type:'berry'})
 if(v==='guide')phaseSfx(0)
 if(v==='ui')uiSfx('tap')
})
document.addEventListener('pointerdown',audioOn)
document.addEventListener('keydown',audioOn)
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]')
 // Start already lands on the first countdown beat.
 if(!starting&&e.target.closest('button:not(:disabled),a[href]')&&!['start','fly','again'].includes(b?.dataset.action))
  haptic(b?.dataset.action==='buy'?'win':'tap')
 if(!b||starting)return
 lastPress=b.dataset.action
 const [k,arg]=lastPress.split(':'),n=+arg
 audioOn()
 const sound={settings:'open',music:'open',routines:'open',maps:'open',shop:'open',pin:'save',choose:'select',item:'select',tab:'select',map:'select',route:'save',edit:'open',new:'open',buy:'buy',equip:'equip',resume:'resume',end:'back',close:'back',back:'back',night:state.night?'day':'night'}
 switch(k){
  case 'sound':window.FlightLinks?.changed('muted');state.muted=!state.muted;save();if(state.muted)audioOff();else audioOn();colors();if(page==='settings')settings();break
  case 'night':window.FlightLinks?.changed('night');state.night=!state.night;save();colors();break
  case 'start':case 'again':cancelAnimationFrame(animID);stopHits();start(k==='again'?flight:routine());return
  case 'pause':pause();uiSfx('pause');return
  case 'resume':resume();break
  case 'end':if(paused){if(study)return window.audition.reset();home()}break
  case 'close':if(study)return window.audition.reset();stopHits();home();break
  case 'back':back();break
  case 'settings':settings();break
  case 'notes':notes(arg);break
  case 'music':musicMenu();break
  case 'track':useBuiltIn(arg);musicMenu();break
  case 'file':$('#track').click();break
  case 'alerts':alerts();break
  case 'profile':case 'feedback':{
   const url=k==='profile'?links.x:links.feedback
   if(native)native.openLink(url)
   else window.open(url,'_blank','noopener,noreferrer')
   break
  }
  case 'enable':saveAlerts();break
  case 'disable':native.setReminders(false,'[]',false);break
  case 'androidSettings':native.notificationSettings();break
  case 'testAlert':$('#notice').textContent=native.testReminder()?'Sent. Check your notifications.':'Quiet from 10 pm to 8 am. Check Android permissions.';break
  case 'routines':linkedRoutine=null;selected=state.index;rounds=routine()[5];routines();$('.chosen').scrollIntoView({block:'nearest'});break
  case 'choose':selected=n;rounds=state.routines[n][5];routines();motion($('.trace'),[{opacity:.1},{opacity:1}]);break
  case 'minus':case 'plus':rounds=Math.max(1,Math.min(100,rounds+(k==='plus'?1:-1)));routines();break
  case 'pin':state.index=selected;routine()[5]=rounds;save();routines();break
  case 'fly':start([...selectedRoutine().slice(0,5),rounds]);return
  case 'duplicate':editor(true,[...linkedRoutine.slice(0,5),rounds]);break
  case 'copyLink':FlightLinks.copy(b,FlightLinks.url(selectedRoutine(),rounds,defaults));break
  case 'inc':case 'dec':{
   const f=$('#num'+n)
   if(k==='inc')f.stepUp();else f.stepDown()
   f.dispatchEvent(new Event('input',{bubbles:true}));break
  }
  case 'new':case 'edit':editor(k==='new');break
  case 'unlock':route=unlocks.indexOf(state.sessions);home();mapMenu();selectMap(route);break
  case 'maps':route=state.map;mapMenu();break
  case 'map':selectMap(n);break
  case 'route':if(unlocked(route)){state.map=route;save();home()}break
  case 'shop':cancelAnimationFrame(animID);tab=0;item=state.ride;shop();break
  case 'tab':tab=n;item=[state.ride,4,state.trail||5][n];shop();motion($('.fleet'),[{opacity:.2},{opacity:1}]);break
  case 'item':item=n;shop(b.querySelector('canvas').getBoundingClientRect());break
  case 'buy':if(!state.owned.includes(item)&&state.coins>=price(item)){state.coins-=price(item);state.owned.push(item);save();shop()}break
  case 'equip':if(state.owned.includes(item)){const s=slot(item);state[s]=state[s]===item?0:item;save();shop()}break
 }
 uiSfx(sound[k])
})
// Guide links open a preview. Never start a timer or overwrite a pin on navigation.
function guidePreview(){
 if(native || !['#easy','#box','#custom'].includes(location.hash))return
 selected=state.index;rounds=routine()[5]
 if(location.hash==='#custom'){editor(true);return}
 const preset=defaults[location.hash==='#easy'?easyIndex:1]
 const found=state.routines.findIndex(r=>preset.slice(0,5).every((v,i)=>v===r[i]))
 // A player may have edited the original preset. Offer a new copy without destroying their edit.
 if(found===-1){editor(true,[preset[0]+' (guide)',...preset.slice(1)]);return}
 selected=found;rounds=preset[5]
 routines()
 $('.chosen').scrollIntoView({block:'nearest'})
}
if(!study){
 const request=!native&&window.FlightLinks?.parse(location.search,defaults)
 if(request)FlightLinks.apply(request,state)
 home();restoreTrack()
 if(request?.error){
  panel('routines','Check this link','<div class="linkError"><p>'+esc(request.error)+'</p>'+button('My routines','routines','gold')+'</div>')
 }else if(request?.routine){
  linkedRoutine=request.routine
  rounds=linkedRoutine[5]
  routines()
 }else guidePreview()
 native?.ready?.()
}
// Decode the large transparent route illustrations after the home screen paints.
if(!study)window.addEventListener(native?'load':'pointerdown',()=>{
 const warm=async()=>{
  for(const name of destinations){
   const img=new Image()
   img.src='assets/'+name+'.png'
   try{await img.decode()}catch{} // The picker will retry on demand.
  }
 }
 if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:1400})
 else setTimeout(warm,300)
},{once:true})
