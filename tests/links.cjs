// Keep these tests isolated from the desktop clipboard and the user's browser saves.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const http=require('node:http')
const {pathToFileURL}=require('node:url')
const root=path.resolve(__dirname,'../app')
const fixture=http.createServer((req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname.replace(/^\/play\//,'')||'index.html'
 if(!/^(assets\/)?[\w-]+\.\w+$/.test(file)||!fs.existsSync(path.join(root,file))){
  res.writeHead(404).end()
  return
 }
 const mime={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',png:'image/png',mp3:'audio/mpeg',woff2:'font/woff2'}
 res.setHeader('content-type',mime[path.extname(file).slice(1)]||'application/octet-stream')
 fs.createReadStream(path.join(root,file)).pipe(res)
})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
  await new Promise(resolve=>fixture.listen(0,'127.0.0.1',resolve))
  const p=await browser.newPage({viewport:{width:844,height:390},reducedMotion:'reduce'})
  p.setDefaultTimeout(4000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{
   configurable:true,value:{writeText:async value=>{window.copied=value}}
  }))
  const action=k=>p.locator('[data-action="'+k+'"]:visible').last()
  const tap=k=>action(k).click()
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)))
  for(const base of [pathToFileURL(path.join(root,'index.html')).href,'http://127.0.0.1:'+fixture.address().port+'/play/']){
   const open=async query=>{await p.goto(base+query,{waitUntil:'domcontentloaded'});await p.waitForSelector('main.home')}
   await open('')
   await p.evaluate(()=>{
    state.routines[1][1]=3.5
    state.routines.push(['Private name',3.5,0,6.5,0,5])
    state.index=state.routines.length-1
    save()
   })
   const before=await read()
   await open('?preset=box&rounds=2&mute=1&night=1&ref=private')
   assert.deepEqual(await p.evaluate(()=>[playing,state.muted,state.night,selectedRoutine(),rounds]),
    [false,true,true,['Box',4,4,4,4,2],2])
   assert.match(await action('fly').innerText(),/0:32/)
   await tap('plus')
   await tap('copyLink')
   assert.equal(await p.evaluate(()=>window.copied),'https://lung.work/play/?preset=box&rounds=3')
   await tap('duplicate')
   assert.equal(await p.locator('#num4').inputValue(),'3')
   await tap('back')
   await tap('fly')
   await p.waitForSelector('#field')
   assert.deepEqual(await p.evaluate(()=>flight),['Box',4,4,4,4,3])
   // A real completion should save rewards, but never save the link's temporary flags.
   await p.evaluate(()=>{origin=performance.now()-50000})
   await p.waitForSelector('main.result')
   const after=await read()
   assert.equal(after.sessions,before.sessions+1)
   for(const key of ['index','routines','muted','night'])assert.deepEqual(after[key],before[key])
   await open('?inhale=3.5&exhale=4&rounds=8')
   assert.match(await action('fly').innerText(),/1:00/)
   assert.deepEqual(await p.evaluate(()=>[state.night,state.muted]),[false,false])
   await tap('routines')
   await tap('copyLink')
   assert.equal(await p.evaluate(()=>window.copied),'https://lung.work/play/?inhale=3.5&hold=0&exhale=6.5&rest=0&rounds=5')
   await tap('minus')
   await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}))
   await tap('copyLink')
   assert.equal(await p.locator('dialog.manualCopy input').inputValue(),'https://lung.work/play/?inhale=3.5&hold=0&exhale=6.5&rest=0&rounds=4')
   await p.locator('dialog.manualCopy button').click()
   await open('?preset=box&inhale=5')
   await p.waitForSelector('.linkError')
   assert.equal(await p.evaluate(()=>playing),false)
   assert.deepEqual(await read(),after)
   await open('?night=1&mute=1')
   await tap('night')
   await tap('night')
   assert.equal((await read()).night,true)
   assert.equal((await read()).muted,false)
   await tap('sound')
   await tap('sound')
   await open('?mute=0&night=0')
   assert.deepEqual(await p.evaluate(()=>[state.muted,state.night]),[true,true])
   // Navigate to the guide links from other pages, as a reader would.
   for(const hash of ['#easy','#box','#custom']){
    await p.goto('about:blank')
    await open(hash)
    if(hash==='#easy')assert.match(await action('fly').innerText(),/1:00/)
    else assert.equal(await p.locator('#num0').inputValue(),'4')
    assert.equal(await p.evaluate(()=>routine()[0]),'Private name')
   }
  }
  const presets=['easy','box','even','669','478','grc']
  const phases=await p.evaluate(keys=>keys.map(k=>FlightLinks.parse('?preset='+k,defaults).routine.slice(1)),presets)
  assert.deepEqual(phases,[[4,0,6,0,6],[4,4,4,4,4],[5,0,5,0,30],[6,6,9,0,15],[4,7,8,0,4],[5,3,5,2,8]])
  const bad=['preset=bad','preset=','preset=easy&preset=box','rounds=1','inhale=4','exhale=6','preset=box&rest=0',
   'inhale=2&exhale=4&hold=-1','exhale=1&inhale=1&rest=30.5','preset=box&night=1&night=0','x'.repeat(1025),
   ...['0','0.1','1.25','31','NaN','Infinity','1e1','2%20','+5','-4',''].map(v=>'exhale=6&inhale='+v),
   ...['','0','-1','2.5','101','1e1','3&rounds=4'].map(v=>'preset=box&rounds='+v)]
  const result=await p.evaluate(bad=>bad.filter(q=>!FlightLinks.parse('?'+q,defaults).error),bad)
  assert.deepEqual(result,[])
  assert.deepEqual(await p.evaluate(()=>FlightLinks.parse('?inhale=0.5&exhale=30&rest=30&hold=0&rounds=100',defaults).routine),
   ['Custom flight',.5,0,30,30,100])
  assert.deepEqual(await p.evaluate(()=>FlightLinks.parse('?inhale=4&exhale=6',defaults).routine),['Custom flight',4,0,6,0,6])
  assert.deepEqual(errors,[])
  console.log('Timer links on HTTP and file, validation, private copy, manual fallback, mode overrides and guide links OK')
 }finally{await browser.close();fixture.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
