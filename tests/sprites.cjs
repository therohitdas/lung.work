const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:850}})
  page.setDefaultTimeout(4000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const open=file=>page.goto(pathToFileURL(path.resolve(file)).href)
  await open('designs/flight-05/review.html')
  const frame=page.frameLocator('iframe')
  await frame.locator('.port').nth(2).click()
  await page.waitForSelector('#routes button[value="2"][aria-pressed=true]')
  await frame.locator('footer button').click()
  await page.locator('#play').click()
  await page.waitForSelector('#play:text("Play")')
  for(const look of ['wide','islands','close']){
   await page.locator('#looks [value='+look+']').click()
   await page.waitForSelector('#looks [value='+look+'][aria-pressed=true]')
   assert.equal(await frame.locator('#field').count(),1)
  }
  await page.locator('[value="hangar"]').click()
  for(const i of [0,1,2,3,4,5,6]){
   if(i===4||i===5)await frame.locator('[data-action="tab:'+(i-3)+'"]').click()
   await frame.locator('[data-action="item:'+i+'"]').click()
   const images=await frame.locator('.hero canvas').evaluate(async canvas=>{
    const frames=new Set()
    for(let n=0;n<7;n++){
     frames.add(canvas.toDataURL())
     await new Promise(res=>setTimeout(res,94))
    }
    return frames.size
   })
   assert.ok(images>=2,'No motion for item '+i)
   if(i){
    await frame.locator('[data-action="buy"]').click()
    await frame.locator('[data-action="equip"]').click()
   }
  }
  await page.locator('[value="night"]').click()
  await frame.locator('.night canvas.portrait[data-ride="3"][data-gear="4"][data-trail="6"]').waitFor()
  await open('app/index.html')
  await page.locator('[data-action="night"]').click()
  for(const [width,height] of [[844,390],[640,360],[740,320],[960,400],[800,480]]){
   await page.setViewportSize({width,height})
   for(const ride of [0,1,2,3]){
    const rect=await page.evaluate(ride=>{
     state.ride=ride;home()
     const portrait=$('.portrait').getBoundingClientRect()
     return [portrait.x+portrait.width/2,portrait.bottom,$('.landmark').getBoundingClientRect().top,portrait.right]
    },ride)
    assert.ok(rect[0]>=width*.72&&rect[1]<rect[2]&&rect[3]<=width,JSON.stringify({rect,width,height,ride}))
   }
  }
  await page.evaluate(()=>{state.reduced=true;home()})
  const data=()=>page.locator('.portrait').evaluate(canvas=>canvas.toDataURL())
  const before=await data()
  await page.waitForTimeout(340)
  assert.equal(await data(),before)
  assert.deepEqual(errors,[])
  console.log('Route review, 7 animated previews, night layout on 5 viewports and reduced motion OK')
 }finally{await browser.close()}
})()
