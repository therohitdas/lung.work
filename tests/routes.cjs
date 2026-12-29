const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1100,height:800}})
  page.setDefaultTimeout(4500)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(path.resolve('designs/flight-06/review.html')).href)
  await page.frameLocator('iframe').locator('#field').waitFor()
  const f=page.frames()[1]
  for(const map of [2,0,1]){
   await page.locator('nav button[value="'+map+'"]').click()
   await f.waitForFunction(m=>playing&&state.map===m,map)
   const [idle,scroll,frozen]=await f.evaluate(()=>{
    const canvas=document.createElement('canvas'),previous=ctx
    canvas.width=W;canvas.height=H;ctx=canvas.getContext('2d')
    const strip=(t,reduced)=>{
     state.reduced=reduced
     ctx.clearRect(0,0,W,H)
     terrain(t)
     return canvas.toDataURL()
    }
    try{return [strip(0,false),strip(2,false),strip(2,true)]}finally{ctx=previous}
   })
   assert.ok(idle!==scroll&&idle===frozen)
   await f.evaluate(()=>{state.reduced=false})
  }
  await page.locator('#restart').click()
  await f.waitForFunction(()=>playing&&elapsed>=0&&elapsed<1)
  assert.deepEqual(errors,[])
  console.log('Scrolling routes, preview switching, replay and reduced-motion checks passed')
 }finally{await browser.close()}
})()
