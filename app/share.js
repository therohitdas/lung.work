'use strict'
// Public links describe timing only. They never carry a player name, routine title,
// saved ID, tracking parameters, map progress or the path of a local file.
window.FlightLinks=(()=>{
 const presets=['669','box','easy','even','grc','478']
 const phases=['inhale','hold','exhale','rest']
 const fields=['preset',...phases,'rounds','night','mute']
 const overrides=new Map()

 function parse(search,patterns){
  if(search.length>1024)return {error:'This link is too long. Ask for a fresh copy.'}
  const q=new URLSearchParams(search)
  if(fields.some(k=>q.getAll(k).length>1))return {error:'Use each timer setting just once.'}
  const custom=phases.some(key=>q.has(key))
  const options={night:q.get('night')==='1',muted:q.get('mute')==='1'}
  const rounds=q.get('rounds')
  if(rounds!==null&&!/^(?:[1-9]\d?|100)$/.test(rounds))return {error:'Choose 1 to 100 whole rounds.'}
  if(q.has('preset')){
   const at=presets.indexOf(q.get('preset').toLowerCase())
   if(at<0)return {error:'Unknown routine. Choose a timer from My routines.'}
   if(custom)return {error:'Choose either a preset or custom times.'}
   // Always preview the original timings, even if that preset has been edited.
   options.routine=patterns[at].slice()
   if(rounds!==null)options.routine[5]=Number(rounds)
  }else if(custom){
   const times=phases.map((key,i)=>{
    const value=q.get(key)??(i%2?'0':'')
    return /^(?:\d{1,2}(?:\.[05])?|\.5)$/.test(value)?Number(value):NaN
   })
   if(times.some((n,i)=>!Number.isFinite(n)||n>30||n<(i%2?0:.5))){
    return {error:'Enter 0.5 to 30 seconds for each breath in and out. Hold and Rest can be 0 to 30 seconds. Use half-second steps.'}
   }
   options.routine=['Custom flight',...times,Number(rounds??6)]
  }else if(rounds!==null)return {error:'Choose a preset or include both inhale and exhale times.'}
  return options
 }

 // A link may turn red mode or mute on for this page. It cannot turn either off.
 // Until the player explicitly toggles a setting, save its original value.
 function apply(options,player){
  for(const key of ['night','muted']){
   if(!options[key])continue
   overrides.set(key,player[key])
   player[key]=true
  }
 }
 function forSave(player){
  return overrides.size?{...player,...Object.fromEntries(overrides)}:player
 }
 function changed(key){overrides.delete(key)}

 function url(routine,rounds,patterns){
  const result=new URL('https://lung.work/play/')
  const at=patterns.findIndex(candidate=>phases.every((_,i)=>candidate[i+1]===routine[i+1]))
  if(at>=0&&presets[at])result.searchParams.set('preset',presets[at])
  else phases.forEach((key,i)=>result.searchParams.set(key,routine[i+1]))
  result.searchParams.set('rounds',rounds)
  return result.href
 }

 function manualCopy(link){
  const modal=document.createElement('dialog')
  modal.className='manualCopy'
  modal.setAttribute('aria-label','Copy link manually')
  modal.innerHTML='<form method="dialog"><label>Copy this timing link<input readonly type="text" autocomplete="off"></label><button class="gold">Done</button></form>'
  document.body.append(modal)
  modal.addEventListener('close',()=>modal.remove(),{once:true})
  const field=modal.querySelector('input')
  field.value=link
  field.onclick=()=>field.select()
  modal.showModal()
  field.select()
 }
 async function copy(button,link){
  button.disabled=true
  try{
   await navigator.clipboard.writeText(link)
   button.textContent='Copied!'
   setTimeout(()=>{button.textContent='Copy link';button.disabled=false},1600)
  }catch{
   button.disabled=false
   if(button.isConnected)manualCopy(link)
  }
 }
 return {parse,apply,forSave,changed,url,copy}
})()
