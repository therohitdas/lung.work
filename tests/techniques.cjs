// Exercise each guide against the real game's link parser and timing.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const guides=require('../scripts/routines.json').filter(g=>g.preset!=='box')
const base=process.env.SITE_URL||'http://127.0.0.1:8151'
const fields=['inhale','hold','exhale','rest']
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
  const context=await browser.newContext({viewport:{width:390,height:844}})
  const page=await context.newPage(), game=await context.newPage()
  const errors=[]
  context.setDefaultTimeout(5000)
  for(const tab of [page,game])tab.on('pageerror',e=>errors.push(e.message))
  await game.setViewportSize({width:844,height:390})
  await game.goto(base+'/play/')
  const parse=url=>game.evaluate(url=>{
   const config=FlightLinks.parse(new URL(url,location).search,defaults)
   return [...config.routine.slice(1),config.night,config.muted]
  },url)
  const target=()=>page.locator('#box-play').getAttribute('href')
  let checked=0
  for(const guide of guides){
   const path='/guides/'+guide.slug+'/'
   await page.goto(base+path)
   await page.evaluate(()=>document.fonts.ready)
   const data=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())
   assert.equal(data.headline,guide.search_title)
   assert.equal(data.video.name,guide.video_title)
   assert.ok(data.citation.length>=2)
   assert.doesNotMatch(await page.locator('article').textContent(),/coins?|berries|unlock/i)
   const original=await target(),timing=await parse(original)
   const parts=timing.slice(0,4)
   assert.equal(data.video.duration,'PT'+parts.reduce((a,b)=>a+b,0)+'S')
   await page.locator('#edit-time').click()
   for(const width of [320,390,768,1280]){
    await page.setViewportSize({width,height:844})
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('h1,h2,h3,summary,button,.timer-card')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.innerText))
    assert.deepEqual(overflow,[],guide.preset+' at '+width+': '+JSON.stringify(overflow))
   }
   await page.setViewportSize({width:390,height:844})
   for(const [n] of guide.sessions){
    await page.locator('[data-count="'+n+'"]').click()
    assert.deepEqual(await parse(await target()),[...parts,n,false,false])
   }
   const edited=parts.slice()
   for(const [i,field] of fields.entries()){
    await page.locator('#'+field+' + button').click()
    edited[i]+=.5
    assert.deepEqual(await parse(await target()),[...edited,guide.sessions.at(-1)[0],false,false])
   }
   await page.locator('#inhale').fill('1.3')
   assert.equal(await target(),null)
   assert.ok(await page.locator('#box-copy').isDisabled())
   await page.locator('#reset-time').click()
   assert.equal(await target(),original)
   await page.locator('#edit-time').click()
   await page.evaluate(()=>document.querySelectorAll('details').forEach(el=>el.open=true))
   for(const link of await page.locator('[data-flight]').all()){
    const expected=await parse(await link.getAttribute('href'))
    await page.locator('#reset-time').evaluate(el=>el.click())
    await link.evaluate(el=>el.click())
    assert.deepEqual(await parse(await target()),expected)
    checked++
   }
   await page.locator('#night').check()
   await page.locator('#muted').check()
   for(const card of await page.locator('.timer-card').all()){
    const link=await card.locator('.timer-play').getAttribute('href')
    assert.deepEqual((await parse(link)).slice(-2),[true,true])
    await card.locator('[data-flight]').evaluate(el=>el.click())
    assert.deepEqual(await parse(await target()),await parse(link))
   }
   await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}}))
   await page.locator('#box-copy').click()
   assert.equal(await page.evaluate(()=>window.copied),'https://lung.work'+await target())
   await page.locator('#edit-time').click()
   await page.locator('#inhale + button').click()
   const custom=await target()
   await game.goto(base+custom)
   await game.locator('[data-action=fly]').click()
   await game.waitForFunction(()=>playing)
   assert.deepEqual(await game.evaluate(()=>[...flight.slice(1),state.night,state.muted]),await parse(custom))
   await game.goto(base+'/play/')
   if(guide===guides[0])await page.clock.install()
   await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+1200))
   await page.locator('#box-follow').press('Enter')
   for(const [i,seconds] of parts.entries()){
    if(!seconds)continue
    assert.equal(await page.locator('#box-cue').textContent(),['Breathe in','Hold','Breathe out','Rest'][i])
    await page.clock.fastForward(seconds*1000+15)
   }
   assert.equal(await page.locator('#box-cue').textContent(),'Round complete')
   await page.clock.resume()
   console.log(guide.preset,'OK')
  }
  assert.deepEqual(errors,[])
  console.log(checked,'shortcuts, 5 animated lessons, custom links, copy, timer cards and real starts OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
