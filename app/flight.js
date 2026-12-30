'use strict'
const W=844,H=365,art={}
let ctx,playing=false,paused=false,flight,elapsed,total,period,origin,raf,plan=[],loot=[],cueID,hitIndex,starting=false,wake,awardTimer
for(let name of ['coin','berry','star']){
 const img=art[name]=new Image();img.src='assets/'+name+'.svg'
}
async function awake(on){
 if(native)return native.awake(on)
 if(!on){wake?.release();wake=null;return}
 try{const w=await navigator.wakeLock.request('screen');if(playing&&!paused)wake=w;else w.release()}catch{}
}
function text(str,x,y,size,color='#fff5d6',align='center'){
 ctx.font=size+'px Pixel';ctx.textAlign=align;ctx.lineJoin='round';ctx.strokeStyle='#062034';ctx.lineWidth=size>.1*H?6:4;ctx.strokeText(str,x,y+2);ctx.fillStyle=color;ctx.fillText(str,x,y)
}
function spark(x,y,r,color,cross=false){
 ctx.fillStyle=color;ctx.fillRect(x-r/2,y-r/2,r,r)
 if(cross){ctx.fillRect(x-r*1.45,y-r*.22,r*2.9,r*.44);ctx.fillRect(x-r*.22,y-r*1.45,r*.44,r*2.9)}
}
function burst(x,y,age,level,index){
 const dur=[.38,.69,1.65][level]
 if(age<0||age>dur)return
 let z=age/dur
 ctx.globalAlpha=Math.min(1,(1-z)*2.7)
 for(let j=0;j<(state.reduced?4:[14,38,114][level]);j++){
  let n=index*54+j,a=rand(n)*6.283,d=(.35+.65*rand(n+15))*(state.reduced?32:[62,112,310][level])*(1-(1-z)**2)
  ctx.save();ctx.translate(x+Math.cos(a)*d,y+Math.sin(a)*d+z*z*[19,63,155][level]-level*z*48);ctx.rotate(a+z*6)
  spark(0,0,3+rand(n+6)*4,['#ffd162','#f8736d','#fff5d6','#80ffdd','#aff1ff'][j%5],j%5===0);ctx.restore()
 }
 ctx.globalAlpha=1
}
// Roll once per climb. Keep at least one cluster, and some clear air on longer flights.
function makeLoot(r,random=Math.random){
 const items=[],gap=.32,stop=r[1]-.74,room=stop-.68,max=Math.min(11,1+Math.floor(room/gap))
 if(max<5)return items
 const climbs=Array.from({length:r[5]},()=>study||random()<.68)
 if(!climbs.some(Boolean))climbs[Math.floor(random()*r[5])]=true
 if(!study&&r[5]>=3&&climbs.every(Boolean))climbs[Math.floor(random()*r[5])]=false
 for(let round=0;round<r[5];round++){
  if(!climbs[round])continue
  const type=study?(round%2?'coin':'berry'):random()<.5?'berry':'coin'
  const count=study?Math.min(7,max):5+Math.floor(random()*(max-4))
  // Work backwards from the summit. Reserve the last .74s for YUM and the
  // first .68s for the inhale cue. Extra spacing cannot eat into either.
  const spare=study?0:room-(count-1)*gap
  const early=spare?random()*Math.min(.38,spare*.35):0
  const jitter=Math.min(.22,(spare-early)/(count-1))
  let t=round*cycle(r)+stop-early
  const cluster=[]
  for(let i=count-1;i>=0;i--){
   cluster.push({t,i,type,last:i===count-1})
   if(i)t-=gap+(jitter?jitter*random():0)
  }
  items.push(...cluster.reverse())
 }
 return items
}
function phaseAt(t,scale=1){
 if(t<=0)return {i:0,y:265*scale,left:flight[1],round:0}
 if(t>=total)return {i:2,y:265*scale,left:0,round:flight[5]-1}
 const round=Math.floor(t/period),local=t-round*period,q=plan.find(p=>local<p.end)
 const f=(local-q.start)/q.len
 return {i:q.i,round,y:(265-151*[f,1,1-f,0][q.i])*scale,left:q.end-local}
}
function terrain(t){
 Scenery.paint(ctx,state.map,state.reduced?0:Math.max(0,t))
}
function draw(t){
 // Fit the route to the viewport while retaining square sprite pixels.
 const height=ctx.canvas.height/2,scale=height/H,at=time=>phaseAt(time,scale)
 const unit=W*3.2/Math.max(period,21),cx=W*.385,p=at(t),cy=p.y,time=Math.max(t,0)
 ctx.clearRect(0,0,W,height)
 ctx.save();ctx.translate(0,height-H);terrain(t);ctx.restore()
 for(let i=0;i<35&&!state.reduced;i++){
  const x=((rand(i)*W-time*unit*(.1+rand(i+11)*.38))%W+W)%W
  ctx.globalAlpha=.55;spark(x,(67+rand(i+200)*254)*scale,1+rand(i+130)*2,'#ffedbf',i%7===0)
 }
 ctx.globalAlpha=1
 for(let future of [false,true]){
  let left=future?cx:-5,right=future?W+5:cx
  ctx.beginPath();ctx.moveTo(left,at(t+(left-cx)/unit).y)
  const a=t+(left-cx)/unit,b=t+(right-cx)/unit
  for(let round=Math.max(0,Math.floor(a/period));round<=Math.min(flight[5]-1,Math.floor(b/period));round++)
   for(let part of plan){const q=round*period+part.start;if(q>a&&q<b)ctx.lineTo(cx+(q-t)*unit,at(q).y)}
  ctx.lineTo(right,at(b).y);ctx.strokeStyle='#02182c99';ctx.lineWidth=7;ctx.stroke()
  ctx.lineWidth=3;ctx.strokeStyle=future?'#c4f9f2':'#79ffdf';ctx.setLineDash(future?[9,8]:[]);ctx.stroke();ctx.setLineDash([])
 }
 const tail=state.trail===6?'#ff807a':state.trail===5?'#9dfffd':'#ffdf77'
 for(let i=0;i<(state.reduced?10:90);i++){
  let z=(rand(i)+time*.75)%1,x=cx-31-z*unit*1.86,y=at(t-z*1.86).y+10+(rand(i+44)-.5)*(14+40*z)+Math.sin(10*z+i)*6
  ctx.globalAlpha=1-z;spark(x,y,2+rand(i)*4,i%3?tail:'#fff7d2',i%6===0)
 }
 ctx.globalAlpha=1
 for(let i=Math.max(0,hitIndex-5);i<loot.length;i++){
  const q=loot[i],d=q.t-t,x=cx+unit*d+29,y=at(q.t).y
  if(x>W+35)break
  if(d>0){
   const s=Math.min(32,unit*.274)
   ctx.drawImage(art[q.type],x-s/2,y-s/2,s,s*1.08)
  }else{
   burst(x,y,-d,0,i)
   if(q.last&&d>-.7){burst(cx+26,cy,-d,1,i);text('YUM!',cx+111,cy+28+d*14,43,'#ffd162')}
  }
 }
 const vehicle=Sprites.frame(state.ride,state.gear,state.trail,state.reduced?0:time)
 ctx.save();ctx.translate(cx,cy);ctx.rotate(t<0?0:[-.12,0,.09,0][p.i])
 if(state.ride)ctx.drawImage(vehicle,-63,-41,112,71)
 else ctx.drawImage(vehicle,-51,-36,96,68)
 ctx.restore()
 if(t<0)text(String(Math.max(1,Math.floor(t)+4)),W/2,235+(height-H)/2,185,'#ffd162')
}
function remaining(t){
 const step=flight.slice(1,5).some(n=>n%1)?2:1
 return Math.ceil(t*step)/step
}
function frame(){
 if(!playing||paused)return
 elapsed=(performance.now()-origin)/1000
 if(elapsed>=total)return finish()
 const t=elapsed,p=phaseAt(t),id=t<0?'c'+Math.floor(t):p.round+'-'+p.i
 if(cueID!==id){
  cueID=id
  if(t<0){haptic('beat');fx('thud',1,.98,0,'guide')}
  else{haptic(['inhale','hold','exhale','hold'][p.i]);phaseSfx(p.i,flight[p.i+1])}
 }
 while(hitIndex<loot.length&&loot[hitIndex].t<=t){
  const q=loot[hitIndex++]
  if(t-q.t<.12){haptic(q.last?'yum':'tick');pickupSfx(q)}
 }
 const label=t<0?'':names[p.i]+' <b>'+remaining(p.left)+'s</b>'
 if($('#cue').innerHTML!==label)$('#cue').innerHTML=label
 $('#timer').textContent=duration(remaining(total-Math.max(t,0)))
 $('#count').textContent='ROUND '+(p.round+1)+' / '+flight[5]
 if(study)window.audition.tick(t)
 draw(t);raf=requestAnimationFrame(frame)
}
async function start(r=state.routines[state.index]){
 if(playing||starting)return
 starting=true;audioOn()
 await Promise.all([soundsReady,...Object.values(art).map(img=>img.decode())])
 starting=false;if(suspended||document.hidden)return
 stopHits();closePanel();flight=r.slice();period=cycle(r);total=period*r[5]
 let end=0
 plan=flight.slice(1,5).map((len,i)=>({i,len,start:end,end:end+=len})).filter(p=>p.len)
 loot=state.items?makeLoot(r):[];hitIndex=0;cueID=''
 main.className='flight';main.style.setProperty('--art','url(assets/flight.png)')
 main.innerHTML='<canvas id="field" width="1688" height="730"></canvas><header><div class="clock"><span id="timer"></span><small id="count"></small></div>'+toolsBar(true)+'</header><div id="cue"></div>'
 ctx=$('#field').getContext('2d');ctx.scale(2,2);ctx.imageSmoothingEnabled=false
 window.FlightDisplay?.fit(ctx.canvas)
 elapsed=-3;playing=true;paused=false;origin=performance.now()+3000;awake(true);audioOn();frame()
}
function pause(){
 if(!playing||paused)return
 paused=true;cancelAnimationFrame(raf);stopHits();stopHaptics();song?.pause();awake(false)
 panel('pause','Paused','<div class="pauseBody"><div class="big">'+duration(Math.ceil(total-Math.max(0,elapsed)))+' left</div><p>End early to leave without coins or route progress.</p><div class="row">'+button('End session','end')+button('Resume','resume','gold')+'</div></div>')
}
function resume(){
 if(!paused||!playing||suspended)return
 closePanel();paused=false;origin=performance.now()-elapsed*1000;awake(true);audioOn();frame()
}
function finish(){
 if(!playing)return
 playing=false;cancelAnimationFrame(raf);awake(false)
 const today=date(),fresh=!state.days.includes(today)
 if(fresh)state.days.push(today)
 state.coins+=reward
 state.sessions++;save()
 if(!study)native?.completed?.()
 const next=unlocks.indexOf(state.sessions)
 results(next===state.legacyMap?-1:next)
}
