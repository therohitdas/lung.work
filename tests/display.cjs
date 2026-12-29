const {chromium}=require('playwright-core')
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const game=process.env.GAME_URL||pathToFileURL(path.resolve('app/index.html')).href
const folder=process.env.DISPLAY_SHOTS
if(folder)fs.mkdirSync(folder,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const errors=[]
  async function load(width,height,init,options={}){
   const page=await browser.newPage({viewport:{width,height},...options})
   page.on('pageerror',e=>errors.push(e.message))
   page.setDefaultTimeout(4000)
   if(init)await page.addInitScript(init)
   await page.goto(game)
   await page.evaluate(async()=>{await document.fonts.ready;state.reduced=true;state.muted=true;home()})
   return page
  }
  async function snap(page,name){
   if(folder)await page.screenshot({path:path.join(folder,name+'.png')})
  }
  const p=await load(1440,900)
  const toggle='[data-action=fullscreen]'
  const bar=p.locator('header '+toggle)
  await bar.click()
  await p.waitForFunction(()=>!!document.fullscreenElement)
  await p.locator('header [aria-label="Exit fullscreen"]').click()
  await p.waitForFunction(()=>!document.fullscreenElement)
  for(const [width,height] of [[1440,900],[1920,1080],[3440,1440],[1024,768],[844,390],[740,320],[667,290],[568,320],[480,260]]){
   await p.setViewportSize({width,height})
   await p.evaluate(()=>home())
   await snap(p,width+'-home')
   const overlap=await p.evaluate(()=>{
    const rect=s=>$(s).getBoundingClientRect()
    const title=rect('h1'),badge=rect('header .badge'),menu=rect('.homeMenu'),map=rect('.landmark')
    return badge.bottom>title.top||map.x<menu.right||menu.bottom>innerHeight
   })
   assert.ok(!overlap,'Home overlap at '+width+'×'+height)
   await p.evaluate(async()=>{await start(['Preview',6,6,9,0,15]);origin=performance.now()-2270})
   await p.waitForFunction(()=>elapsed>2)
   await snap(p,width+'-flight')
   const result=await p.evaluate(()=>{
    cancelAnimationFrame(raf)
    $('#cue').innerHTML='Breathe out <b>29.5s</b>'
    $('#count').textContent='ROUND 100 / 100'
    $('#timer').textContent='199:59.5'
    const rect=s=>$(s).getBoundingClientRect()
    const canvas=$('#field'),bounds=rect('#field')
    return [rect('.clock').right,rect('#cue').left,rect('#cue').right,rect('.controls').left,rect('.controls').right,
     (bounds.width/bounds.height)/(canvas.width/canvas.height)]
   })
   const [timer,left,right,controls,end,ratio]=result
   assert.ok(timer<left&&right<controls&&end<=width&&Math.abs(ratio-1)<.005,JSON.stringify({width,height,result}))
  }
  await p.setViewportSize({width:390,height:844})
  await p.locator('dialog.rotate').waitFor()
  assert.equal(await p.evaluate(()=>paused),true)
  await snap(p,'rotation')
  await p.setViewportSize({width:844,height:390})
  await p.locator('dialog.rotate').waitFor({state:'hidden'})
  await p.locator('[data-action=resume]').click()
  await p.waitForFunction(()=>playing&&!paused)
  await bar.click()
  await p.waitForFunction(()=>document.fullscreenElement&&playing&&!paused)
  await bar.click()
  await p.waitForFunction(()=>!document.fullscreenElement&&playing&&!paused)
  await p.close()

  const touch={isMobile:true,hasTouch:true}
  const phone=await load(390,844,null,touch)
  await phone.locator('.rotate button').tap()
  await phone.waitForFunction(()=>!!document.fullscreenElement)
  await phone.setViewportSize({width:844,height:390})
  await phone.locator('header [aria-label="Exit fullscreen"]').tap()
  await phone.waitForFunction(()=>!document.fullscreenElement)
  await phone.close()

  const unsupported=await load(390,844,()=>Object.defineProperty(document,'fullscreenEnabled',{value:false}),touch)
  assert.match(await unsupported.locator('.rotate small').innerText(),/unavailable/)
  await snap(unsupported,'portrait-unsupported')
  await unsupported.setViewportSize({width:844,height:390})
  await unsupported.locator('header '+toggle).tap()
  assert.match(await unsupported.locator('#screen-note').innerText(),/unavailable/)
  await snap(unsupported,'landscape-unsupported')
  await unsupported.close()
  const denied=await load(844,390,()=>{
   Element.prototype.requestFullscreen=()=>Promise.reject(new DOMException('Blocked'))
  })
  await denied.locator('header '+toggle).click()
  await denied.locator('#screen-note:not(:empty)').waitFor()
  assert.equal(await denied.locator('header '+toggle).getAttribute('aria-label'),'Enter fullscreen')
  await denied.close()
  const native=await load(820,380,()=>window.Pilot={awake(){},ready(){}})
  assert.equal(await native.locator(toggle).count(),0)
  await snap(native,'android')
  assert.deepEqual(errors,[])
  console.log('Desktop, phone, fullscreen, rotation, unavailable API and native toolbar checks passed')
 }finally{await browser.close()}
})()
