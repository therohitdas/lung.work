'use strict'
const live=new Set()
let ac,effectsOut,soundsReady
let sheet,focus=false,suspended=false,duckTimer,localUrl='',musicKey='',song=null
function openOutput(){
 if(ac)return
 ac=new AudioContext()
 effectsOut=ac.createGain()
 const limiter=ac.createDynamicsCompressor()
 limiter.threshold.value=-7;limiter.ratio.value=8;limiter.attack.value=.003
 effectsOut.connect(limiter).connect(ac.destination)
}
function prepareSound(){
 if(soundsReady)return
 // Decoding needs no live audio output and can finish before the first tap.
 const decoder=ac||new OfflineAudioContext(1,1,44100)
 const bytes=fxData ? Promise.resolve(Uint8Array.from(atob(fxData),c=>c.charCodeAt()).buffer)
   : fetch('assets/effects.wav',{priority:'low'}).then(res=>res.arrayBuffer())
 soundsReady=bytes.then(data=>decoder.decodeAudioData(data)).then(buf=>sheet=buf).catch(()=>null)
}
// The browser's portrait prompt needs no audio. Warm the cues once ready to fly.
if(fxData){openOutput();prepareSound()}
else{
 const wide=matchMedia('(orientation: landscape)')
 function warm(){if(wide.matches)prepareSound()}
 window.addEventListener('load',warm,{once:true})
 wide.addEventListener('change',warm)
}
const tracks={propeller:'Propeller Club',drift:'Windmill Drift',run:'Cloudberry Run',off:'Off'}
const urls={propeller:'propeller',drift:'windmill-drift',run:'cloudberry-run'}
function stopHits(){
 for(const s of live)s.stop()
 live.clear()
}
function playCut(buffer,index,key,rate=1,vol=1,delay=0,max=.0){
 if(!ac||!buffer||state.muted||suspended||!focus||vol<=0)return
 const src=ac.createBufferSource(),g=ac.createGain(),[at,len]=index[key]
 const t=ac.currentTime+delay,d=max?Math.min(len/rate,max):len/rate
 src.buffer=buffer;src.playbackRate.value=rate
 g.gain.setValueAtTime(vol,t);g.gain.setValueAtTime(vol,t+Math.max(0,d-.03));g.gain.linearRampToValueAtTime(0,t+d)
 src.connect(g).connect(effectsOut);live.add(src);src.onended=()=>live.delete(src)
 src.start(t,at,len);src.stop(t+d)
}
function fx(key,pitch=1,vol=1,delay=0,channel='ui',max=0){
 if(channel==='guide'?!state.cues:!state.effects)return
 playCut(sheet,fxIndex,key,pitch,vol*state[channel]/100,delay,max)
}
function uiSfx(key){
 const list={
  back:[['jelly0',.8],['bolt1',.8,.4,.02]],open:[['bolt5'],['jelly1',1.15,.81,.04]],
  select:[['bolt5',1.44],['jelly0',1.46,.66,.025]],buy:[['bolt5'],['bolt3',.85,.75,.09],['jelly5',1.17,.9,.19]],
  equip:[['bolt2',1.18],['jelly1',1.42,.88,.18]],pause:[['jelly0',.83],['bolt5',.65,.8,.2]],
  resume:[['bolt5'],['jelly1',1.38,.92,.07]],save:[['bolt5'],['jelly5',1.15,.85,.08]],
  night:[['jelly1',.68],['jelly2',.58,.6,.12]],day:[['jelly1',1.3],['bolt3',1.27,.6,.09]]
 }
 for(const params of list[key]||[['bolt5',1.22]])fx(...params)
}
function phaseSfx(i,length=1){
 const sounds=[[['jelly1',.86],['jelly1',1.12,.58,.14]],[['bolt5',.84],['bolt5',1,.76,.09]],[['jelly0',.81],['bolt1',.58,.48,.15]],[['jelly0',.6,.85]]]
 if(state.cues)duck(560)
 for(const [id,s,v=1,d=0] of sounds[i])fx(id,s,v,d,'guide',length-d-.045)
}
function pickupSfx(item){
 const fruit=item.type==='berry',rate=(fruit?.92:.73)*2**(item.i/14)
 fx(fruit?'jelly3':'jelly2',rate,.92,0,'pickups',.31)
 fx('bolt5',rate*1.3,.44,.01,'pickups')
 if(item.last){
  fx('jelly6',1.55,.72,.09,'pickups',.43)
  fx('jelly5',1.32,.86,.16,'pickups',.38)
 }
}
function finishSfx(){
 duck(1510)
 for(let i=0;i<3;i++){
  fx(i===2?'slam':'thud',[.89,1.04,1.18][i],.9,i*.32)
  fx(i===2?'jelly5':'jelly2',[.8,1.01,1.19][i],.78,i*.32+.045)
 }
 fx('jelly6',1.1,.86,.83);fx('bolt6',1.03,.66,1.04)
}
function duck(ms){
 if(!song)return
 clearTimeout(duckTimer);song.volume=state.mix*.004
 duckTimer=setTimeout(()=>{if(song)song.volume=state.mix/100},ms)
}
function audioOn(event){
 if(suspended||state.muted||document.hidden)return
 // Chromium manages audio focus for media in this WebView.
 focus=true
 if(ac||event?.isTrusted||navigator.userActivation?.hasBeenActive){
  openOutput()
  prepareSound()
  if(ac.state==='suspended')ac.resume().catch(()=>{})
 }
 if(song&&song.paused&&!(playing&&paused))song.play().catch(e=>{if(e.name!=='NotAllowedError'&&e.name!=='AbortError')showMusicError()})
}
function audioOff(){
 stopHits();song?.pause();focus=false
}
function showMusicError(){if($('#musicInfo'))$('#musicInfo').textContent='Track unavailable. Choose another.'}
function chooseTrack(k,file){
 clearTimeout(duckTimer);song?.pause();song=null
 if(localUrl)URL.revokeObjectURL(localUrl)
 localUrl='';musicKey=k
 if(file)localUrl=URL.createObjectURL(file)
 else{state.music=k;save()}
 if(k==='off')return
 const s=song=new Audio()
 s.loop=true;s.volume=state.mix/100;s.title=file?.name||tracks[k]
 s.onerror=()=>{if(s===song)showMusicError()}
 if(!localUrl&&!window.Pilot)s.preload='none'
 s.src=localUrl||'assets/'+urls[k]+'.mp3'
 audioOn()
}

// One local soundtrack per install. Clone the bytes while the file picker
// grant is live so Android does not need a persistent storage permission.
function trackStore(action,value){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('windmill.audio',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('tracks')
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const db=request.result
   const tx=db.transaction('tracks',action==='get'?'readonly':'readwrite')
   const store=tx.objectStore('tracks')
   const op=action==='put'?store.put(value,'custom'):store[action]('custom')
   tx.oncomplete=()=>{db.close();resolve(op.result)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
let trackVersion=0
async function restoreTrack(){
 if(state.music!=='local'){chooseTrack(state.music);return}
 const v=++trackVersion
 const file=await trackStore('get').catch(()=>null)
 if(v!==trackVersion)return
 if(file)chooseTrack('local',file)
 else chooseTrack('propeller')
}
async function importTrack(file){
 const v=++trackVersion
 chooseTrack('local',file)
 try{
  const copy=new File([await file.arrayBuffer()],file.name,{type:file.type})
  if(v!==trackVersion)return
  await trackStore('put',copy)
  if(v!==trackVersion)return
  state.music='local';save()
  if($('#musicInfo'))$('#musicInfo').textContent=file.name+' · saved on this device'
 }catch{
  if(v===trackVersion&&$('#musicInfo'))$('#musicInfo').textContent='Playing for this session. Could not save this file.'
 }
}
function useBuiltIn(k){
 ++trackVersion
 if(musicKey==='local'||state.music==='local')trackStore('delete').catch(()=>{})
 chooseTrack(k)
}
