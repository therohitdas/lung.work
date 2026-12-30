const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:844,height:390}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const tap=k=>p.locator('[data-action="'+k+'"]:visible').last().click({timeout:2100})
  await p.goto(pathToFileURL(path.resolve('app/index.html')).href)
  await p.evaluate(()=>{localStorage.setItem(saveKey,JSON.stringify({...state,revision:2,days:['2020-1-1'],coins:34,mic:'bt',music:'drift'}))})
  await p.reload()
  await p.evaluate(()=>soundsReady)
  assert.deepEqual(await p.evaluate(()=>[state.music,state.coins,state.days.length,'mic' in state,song.loop]),['propeller',34,1,false,true])
  await tap('settings');await tap('music')
  await p.waitForFunction(()=>!song.paused)
  await tap('track:off');assert.equal(await p.evaluate(()=>song),null)
  await tap('track:propeller')
  await p.waitForFunction(()=>!song.paused)
  await p.evaluate(()=>{const x=document.querySelector('[data-volume=mix]');x.value=25;x.dispatchEvent(new Event('input',{bubbles:true}))})
  assert.equal(await p.evaluate(()=>song.volume),.25)
  await p.reload()
  assert.equal(await p.evaluate(()=>state.mix),25)
  await tap('sound');assert.equal(await p.evaluate(()=>song.paused&&state.muted),true)
  await tap('sound');await p.waitForFunction(()=>!song.paused)
  await tap('start')
  await p.waitForFunction(()=>playing)
  assert.equal(await p.locator('[data-action=end]').count(),0)
  await p.evaluate(()=>{window.suspendFlight();window.returnToGame()})
  assert.deepEqual(await p.evaluate(()=>[paused,song.paused]),[true,true])
  await tap('resume');await p.waitForFunction(()=>!song.paused)
  await tap('pause');await tap('end')
  const result=await p.evaluate(()=>{
   for(let t=.5;t<=30;t+=.5){
    for(const random of [0,.9,.99999]){
     const r=['h',t,0,4.5,0,4],items=makeLoot(r,()=>random)
     let visible=0
     for(let round=0;round<4;round++){
      const hits=items.filter(q=>Math.floor(q.t/cycle(r))===round)
      if(t<3){if(hits.length)return 'short';continue}
      if(!hits.length)continue
      visible++
      if(hits[0].t<round*cycle(r)+.68-1e-6||hits.some((q,i)=>i&&q.t-hits[i-1].t<.32-1e-6))return 'spacing'
      if(hits.length<5||hits.length>11)return 'size'
      const last=hits[hits.length-1]
      if(!last.last||last.t>round*cycle(r)+t-.74+1e-6||last.t<round*cycle(r)+t-1.12-1e-6||hits.some(q=>q.type!==last.type))return 'timing'
     }
     if(t>=3&&(!visible||visible===4))return 'variety'
    }
   }
   const single=makeLoot(['single',6,6,9,0,1],()=>.99)
   if(single.length!==11)return 'single climb'
   let seed=1
   const items=makeLoot(['long',6,6,9,0,40],()=>((seed=seed*16807%2147483647)/2147483647))
   const last=items.filter(q=>q.last)
   if(new Set(last.map(q=>q.type)).size!==2||!last.some((q,i)=>i&&q.type===last[i-1].type))return 'type'
   if(new Set(items.flatMap((q,i)=>q.i?[(q.t-items[i-1].t).toFixed(2)]:[])).size<5)return 'cadence'
   return 'ok'
  })
  assert.equal(result,'ok')
  await p.evaluate(()=>start(['half',.5,.5,1,1.5,3]))
  assert.deepEqual(await p.evaluate(()=>[total,duration(total),remaining(1.12),phaseAt(.5).i,phaseAt(1).i,phaseAt(2).i,phaseAt(3.5).round]),[10.5,'0:10.5',1.5,1,2,3,1])
  await p.evaluate(()=>{origin=performance.now()-10510})
  await p.waitForFunction(()=>main.classList.contains('result'))
  assert.deepEqual(await p.evaluate(()=>[state.coins,state.sessions]),[42,1])
  await p.evaluate(()=>finish())
  assert.deepEqual(await p.evaluate(()=>[state.coins,state.sessions]),[42,1])
  assert.deepEqual(errors,[]);console.log('Mix, upgrade, pause, half-second phases, 720 pickup windows and rewards OK')
 }finally{await browser.close()}
})()
