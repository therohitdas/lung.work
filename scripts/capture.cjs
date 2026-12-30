'use strict'
// Requires Chrome, playwright-core and ffmpeg with libx264. Run from the repo root:
//   node scripts/capture.cjs                       # all PNGs and MP4s
//   node scripts/capture.cjs --stills              # all PNGs
//   node scripts/capture.cjs cherry full-session   # selected runs
// Files come from isolated browser profiles, never a player's save or microphone.
const {chromium}=require('playwright-core')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {pathToFileURL}=require('node:url')
const {spawn,execFileSync}=require('node:child_process')
const {once}=require('node:events')
const assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..'), out=path.join(root,'media')
const game=pathToFileURL(path.join(root,'app/index.html')).href
const args=new Set(process.argv.slice(2)), stills=args.delete('--stills')
const want=name=>!args.size||args.has(name)
const fps=24, rate=48000, width=844,height=390
const runs={
  mill:{map:0,ride:0,trail:0,fruit:false},
  cherry:{map:1,ride:1,trail:6,fruit:true},
  lake:{map:2,ride:2,trail:5,fruit:false},
  night:{map:2,ride:3,trail:5,fruit:true,night:true},
  'full-session':{map:0,ride:0,trail:0,fruit:true,full:true}
}
const shot=name=>path.join(out,name+'.png')
const sampleSave={
  // Thirteen completed flights, then Sunwing (first), Rose visor and Stardust.
  coins:41,sessions:13,owned:[0,1,4,5],ride:0,gear:0,trail:0,
  days:Array.from({length:11},(_,i)=>'2025-1-'+(i+1))
}
async function view(browser){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,reducedMotion:'no-preference'})
  page.setDefaultTimeout(5000)
  page.on('pageerror',err=>{throw err})
  return page
}
async function menus(browser){
  const p=await view(browser)
  await p.goto(game)
  async function snap(name){
    await p.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all([...document.images].map(img=>img.decode()))
    })
    await p.waitForTimeout(420)
    await p.screenshot({path:shot(name)})
  }
  const tap=action=>p.locator('[data-action="'+action+'"]:visible').last().click()
  await tap('maps');await tap('map:1')
  assert(await p.locator('[data-action=route]').isDisabled())
  await snap('routes-locked')
  await p.evaluate(save=>{Object.assign(state,save);home()},sampleSave)
  await snap('home')
  await tap('night');await snap('night-home');await tap('night')
  await tap('maps');await tap('map:1');await snap('routes')
  await tap('back');await p.waitForTimeout(220)
  await tap('shop');await tap('item:1');await snap('hangar')
  for(const [i,label] of [[2,'leaf-skiff'],[3,'arc-jet']]){
    await tap('item:'+i);await snap(label)
  }
  await tap('tab:1');await snap('gear')
  await tap('tab:2');await tap('item:5');await snap('collectibles')
  await tap('item:6');await snap('berry-breeze')
  await tap('back');await p.waitForTimeout(220)
  await tap('routines');await snap('routines')
  await p.close()
  console.log('Menu captures ready')
}

async function guides(browser){
  const p=await view(browser)
  const tap=action=>p.locator('[data-action="'+action+'"]:visible').last().click()
  const snap=async name=>{
    await p.waitForTimeout(440)
    await p.screenshot({path:shot('guide-'+name)})
  }
  await p.goto(game)
  await p.evaluate(()=>Promise.all([soundsReady,document.fonts.ready]))
  await tap('routines');await tap('choose:1');await snap('box')
  await tap('new');await p.locator('#title').fill('Quick glide')
  for(const [i,val] of [3.5,0,4,0,8].entries())await p.locator('#num'+i).fill(String(val))
  await p.locator('#title').blur()
  await p.locator('#num4').blur()
  assert.match(await p.locator('#length').innerText(),/1:00/)
  await snap('editor')
  await p.reload();await tap('start')
  await p.waitForFunction(()=>playing&&elapsed>=1.7)
  await snap('easy')
  await p.close()
}

async function receipt(p){
  // Continue from the real victory screen in the same disposable profile.
  assert.deepEqual(await p.evaluate(()=>[state.sessions,state.coins]),[1,8])
  const tap=action=>p.evaluate(k=>{
    const node=document.querySelector('[data-action="'+k+'"]')
    if(!node||node.disabled)throw Error('Unavailable action '+k)
    node.click()
    advance(performance.now())
    advance(performance.now()+480)
  },action)
  await tap('shop');await tap('item:1')
  await p.screenshot({path:shot('first-pick')})
  await tap('buy')
  assert.deepEqual(await p.evaluate(()=>[state.coins,state.owned.includes(1)]),[1,true])
  await p.screenshot({path:shot('one-left')})
}

// Advance the game's actual frame callbacks at fixed times. This keeps movement,
// particles, UI labels, audio cues and the victory sequence in sync on slow hosts.
function installClock({rate,duration}){
  let ms=0,id=0
  const tasks=new Map(),frames=new Map(),animations=new WeakMap()
  performance.now=()=>ms
  window.requestAnimationFrame=fn=>{frames.set(++id,fn);return id}
  window.cancelAnimationFrame=i=>frames.delete(i)
  window.setTimeout=(fn,t=0,...params)=>{tasks.set(++id,{at:ms+t,fn:()=>fn(...params)});return id}
  window.clearTimeout=i=>tasks.delete(i)
  window.advance=target=>{
    ms=target
    for(const [i,t] of [...tasks])if(t.at<=ms&&tasks.delete(i))t.fn()
    for(const [i,fn] of [...frames])if(frames.delete(i))fn(ms)
    for(const a of document.getAnimations()){
      if(!animations.has(a)){a.pause();animations.set(a,ms)}
      a.currentTime=ms-animations.get(a)
    }
  }
  // Use the game's SFX graph and actual shipped music file for the complete
  // session. Render the graph offline so encoding cannot stretch its timing.
  if(duration){
    window.AudioContext=function(){
      const audio=new OfflineAudioContext(2,rate*duration,rate)
      Object.defineProperties(audio,{currentTime:{get:()=>ms/1000,configurable:true},state:{value:'running',configurable:true}})
      const level=audio.createGain()
      level.connect(audio.destination)
      window.Audio=class {
        set volume(value){level.gain.setValueAtTime(value,ms/1000)}
        play(){this.paused=false;return Promise.resolve()}
        pause(){this.paused=true}
      }
      window.renderAudio=async bytes=>{
        const music=audio.createBufferSource()
        music.buffer=await audio.decodeAudioData(Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)).buffer)
        music.connect(level);music.start(0)
        level.gain.setValueAtTime(state.mix/100,duration-.45)
        level.gain.linearRampToValueAtTime(0,duration)
        delete audio.currentTime;delete audio.state
        const mix=await audio.startRendering(),l=mix.getChannelData(0),r=mix.getChannelData(1)
        const pcm=new Int16Array(mix.length*2)
        for(let i=0;i<l.length;i++){
          pcm[2*i]=32767*Math.max(-1,Math.min(1,l[i]))
          pcm[2*i+1]=32767*Math.max(-1,Math.min(1,r[i]))
        }
        let data=''
        const raw=new Uint8Array(pcm.buffer)
        for(let n=0;n<raw.length;n+=8192)data+=String.fromCharCode(...raw.subarray(n,n+8192))
        return btoa(data)
      }
      return audio
    }
  }
}

async function capture(browser,tmp,name,run){
  const p=await view(browser)
  const length=run.full?27:6
  await p.addInitScript(installClock,{rate,duration:run.full&&!stills?length:0})
  await p.goto(game)
  await p.evaluate(async ({run,sampleSave})=>{
    if(!run.full){
      const {map,ride,trail,night=false}=run
      Object.assign(state,sampleSave,{map,ride,trail,night,sessions:42,owned:[0,1,2,3,4,5,6]})
    }
    colors()
    await document.fonts.ready
    // Repeat a possible playthrough instead of letting the number of pickups
    // change on each take. The game still creates, positions and scores them.
    const random=Math.random
    // Both rolls keep the first climb populated. They land on opposite sides
    // of the berry/coin split and reproduce the same spacing on each take.
    Math.random=()=>run.fruit?.37:.57
    try{await start([...defaults[0].slice(0,5),run.full?1:15])}
    finally{Math.random=random}
    if(!playing)throw Error('Could not start flight')
  },{run,sampleSave})
  const photos=new Map([[Math.round((run.full?26.21:2.25)*fps),run.full?'complete':name]])
  if(name==='cherry'){
    photos.set(Math.round(3.80*fps),'pickups')
    photos.set(Math.round(5.55*fps),'yum')
  }
  const time=i=>1000*(i/fps+(run.full?0:3))
  if(stills){
    // Visit each game frame, including pickup triggers and the finish callback.
    for(const [index,label] of photos){
      await p.evaluate(({index,step,start})=>{
        for(let i=window.nextFrame||0;i<=index;i++)advance(start+step*i)
        window.nextFrame=index+1
      },{index,step:1000/fps,start:time(0)})
      await p.screenshot({path:shot(label)})
    }
    if(run.full)await receipt(p)
    await p.close()
    return
  }
  const video=path.join(tmp,name+'.mp4')
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','png','-i','-',
    '-c:v','libx264','-threads','3','-preset','fast','-crf','18','-vf','scale=out_color_matrix=bt709,format=yuv420p',
    '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',video],{stdio:['pipe','inherit','inherit']})
  const finish=once(ff,'close')
  const cdp=await p.context().newCDPSession(p)
  try{
    for(let i=0;i<length*fps;i++){
      await p.evaluate(t=>advance(t),time(i))
      const {data}=await cdp.send('Page.captureScreenshot',{
        format:'png',optimizeForSpeed:true,clip:{x:0,y:0,width,height,scale:2}
      })
      const bytes=Buffer.from(data,'base64')
      if(!i)assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[2*width,2*height])
      if(photos.has(i))await p.screenshot({path:shot(photos.get(i))})
      if(!ff.stdin.write(bytes))await once(ff.stdin,'drain')
    }
  }finally{ff.stdin.end()}
  assert.equal((await finish)[0],0)
  const file=path.join(out,name+'.mp4')
  if(run.full){
    assert.equal(await p.evaluate(()=>main.classList.contains('result')&&hitIndex===loot.length&&hitIndex>=5),true)
    const songFile=await p.evaluate(()=>urls[state.music]+'.mp3')
    const music=fs.readFileSync(path.join(root,'app/assets',songFile)).toString('base64')
    const pcm=Buffer.from(await p.evaluate(song=>renderAudio(song),music),'base64')
    assert.equal(pcm.length,length*rate*4)
    execFileSync('ffmpeg',['-v','error','-y','-i',video,'-f','s16le','-ar',String(rate),'-ac','2','-i','-',
      '-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',file],{input:pcm})
    await receipt(p)
  }else fs.copyFileSync(video,file)
  await p.close()
  console.log(name,'ready')
}

module.exports={installClock,view,game,sampleSave,width,height,fps}
if(require.main===module)(async()=>{
  fs.mkdirSync(out,{recursive:true})
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lung-capture-'))
  try{
    if(want('guides'))await guides(browser)
    if(want('menus'))await menus(browser)
    for(const [name,run] of Object.entries(runs))if(want(name))await capture(browser,tmp,name,run)
  }finally{
    await browser.close()
    fs.rmSync(tmp,{recursive:true,force:true})
  }
})().catch(err=>{console.error(err);process.exitCode=1})
