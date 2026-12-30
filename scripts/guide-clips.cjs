// node scripts/guide-clips.cjs [easy box even grc 478 669 night box3 box5 box-night]
// Capture a complete silent round from a real shared link, after the countdown.
'use strict'
const {chromium}=require('playwright-core')
const {spawn,execFileSync}=require('node:child_process')
const {once}=require('node:events')
const {mkdirSync}=require('node:fs')
const assert=require('node:assert/strict')
const {installClock,view,game,sampleSave,width,height,fps}=require('./capture.cjs')
const routes={
 easy:[0,0,0],box:[1,1,6],even:[2,2,5],grc:[0,3,5],
 '478':[2,0,5],'669':[1,2,6],night:[0,0,0],
 box3:[0,0,0],box5:[1,2,5],'box-night':[1,1,6]
}
const queries={
 night:'preset=easy&night=1&mute=1',
 'box-night':'preset=box&night=1&mute=1',
 box3:'inhale=3&hold=3&exhale=3&rest=3&rounds=5',
 box5:'inhale=5&hold=5&exhale=5&rest=5&rounds=3'
}
async function capture(browser,key){
 const page=await view(browser)
 await page.addInitScript(installClock,{})
 await page.goto(game+'?'+(queries[key]||'preset='+key))
 const [seconds,inhale,rounds]=await page.evaluate(async({sampleSave,route})=>{
  const [map,ride,trail]=route
  Object.assign(state,sampleSave,{map,ride,trail,sessions:42,owned:[0,1,2,3,4,5,6]})
  await document.fonts.ready
  if(!linkedRoutine)throw Error('Missing preset')
  // Record a flight whose first climb demonstrates a cluster.
  const random=Math.random
  Math.random=()=>.55
  try{await start(linkedRoutine)}finally{Math.random=random}
  if(!playing)throw Error('Flight did not start')
  return [period,flight[1],flight[5]]
 },{sampleSave,route:routes[key]})
 const file='flight-'+key
 const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate',String(fps),'-vcodec','png','-i','-',
   '-an','-c:v','libx264','-threads','3','-crf','23','-preset','fast','-vf','scale=out_color_matrix=bt709,format=yuv420p',
   '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart','media/'+file+'.mp4'],
   {stdio:['pipe','inherit','inherit']})
 const done=once(ff,'close')
 const cdp=await page.context().newCDPSession(page)
 try{
  for(let i=0;i<seconds*fps;i++){
   await page.evaluate(ms=>advance(ms),3000+i*1000/fps)
   const {data}=await cdp.send('Page.captureScreenshot',{format:'png',optimizeForSpeed:true,clip:{x:0,y:0,width,height,scale:1}})
   const bytes=Buffer.from(data,'base64')
   if(!i)assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[width,height])
   if(i===Math.round(inhale*.56*fps)){
    const png='test-results/presets/'+file+'.png'
    await page.screenshot({path:png})
    execFileSync('cwebp',['-quiet','-m','6','-q','89','-resize','1080','0',png,'-o','site/images/'+file+'.webp'])
   }
   if(!ff.stdin.write(bytes))await once(ff.stdin,'drain')
  }
  assert.equal(await page.evaluate(()=>playing&&elapsed<period&&hitIndex===loot.filter(item=>item.t<period).length&&hitIndex>=5),true)
 }finally{ff.stdin.end();await page.close()}
 assert.equal((await done)[0],0)
 console.log(key,seconds+'s',rounds+' rounds')
}
;(async()=>{
 mkdirSync('test-results/presets',{recursive:true})
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
  for(const key of process.argv.length>2?process.argv.slice(2):Object.keys(routes))await capture(browser,key)
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
