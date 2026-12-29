'use strict'
// Native Android already runs edge to edge and locks landscape.
if(!window.Pilot&&!window.audition)window.FlightDisplay=(()=>{
 document.body.classList.add('web')
 const root=document.documentElement
 const turn=document.getElementById('rotate-prompt').content.querySelector('dialog')
 const note=document.getElementById('screen-note')
 const portrait=matchMedia('(orientation: portrait)')
 const enter=root.requestFullscreen||root.webkitRequestFullscreen
 const exit=document.exitFullscreen||document.webkitExitFullscreen
 const available=!!(enter&&exit&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true))
 const active=()=>!!(document.fullscreenElement||document.webkitFullscreenElement)
 const label=()=>active()?'Exit fullscreen':'Enter fullscreen'
 const button=()=>icon(active()?'compact':'fullscreen',label(),'fullscreen')
 const hint='Fullscreen is unavailable here. Try your browser’s fullscreen menu or hide its toolbar.'
 let timer
 function refresh(){
  const b=document.querySelector('main [data-action=fullscreen]')
  if(b){
   b.title=label()
   b.setAttribute('aria-label',label())
   b.querySelector('path').setAttribute('d',active()?icons.compact:icons.fullscreen)
  }
  turn.querySelector('button').textContent=label()
  turn.querySelector('button').hidden=!available
  turn.querySelector('small').textContent=available?'Screen stuck? Check rotation lock.':hint
  note.textContent=''
 }
 function message(text){
  if(turn.open)turn.querySelector('small').textContent=text
  else{
   note.textContent=text
   clearTimeout(timer)
   timer=setTimeout(()=>{note.textContent=''},5600)
  }
 }
 function orient(){
  if(!portrait.matches){
   turn.close()
   turn.remove()
  }else if(!turn.open){
   if(playing&&!paused)pause()
   document.body.append(turn)
   turn.showModal()
  }
  refresh()
 }
 async function toggle(){
  if(!available)return message(hint)
  try{
   if(active()){await exit.call(document);return}
   await enter.call(root)
  }catch{return message(hint)}
  // A touch browser may allow orientation lock only after entering fullscreen.
  if(active()&&matchMedia('(pointer:coarse)').matches){
   try{await screen.orientation?.lock?.('landscape')}catch{ /* Rotation prompt stays visible. */ }
  }
 }
 turn.addEventListener('cancel',event=>event.preventDefault())
 document.addEventListener('click',event=>{
  if(event.target.closest('[data-action=fullscreen]'))toggle()
 })
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&(turn.open||active()))event.stopImmediatePropagation()
 },true)
 document.addEventListener('fullscreenchange',refresh)
 document.addEventListener('webkitfullscreenchange',refresh)
 document.addEventListener('webkitfullscreenerror',()=>message(hint))
 document.addEventListener('DOMContentLoaded',orient)
 portrait.addEventListener('change',orient)
 function fit(canvas){
  if(portrait.matches||!canvas.clientWidth)return
  const height=2*Math.round(W*canvas.clientHeight/canvas.clientWidth)
  if(canvas.height!==height){
   canvas.height=height
   const g=canvas.getContext('2d')
   g.setTransform(2,0,0,2,0,0)
   g.imageSmoothingEnabled=false
  }
 }
 new ResizeObserver(()=>{
  const field=document.getElementById('field')
  if(field&&!portrait.matches)fit(field)
 }).observe(document.getElementById('main'))
 return {button,fit}
})()
