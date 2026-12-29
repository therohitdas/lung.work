const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:844,height:390}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const open=()=>page.goto(process.env.GAME_URL||pathToFileURL(path.resolve('app/index.html')).href)
  await open()
  const tap=k=>page.locator('[data-action="'+k+'"]:visible').last().click({timeout:3500})
  const check=async()=>page.evaluate(()=>[state.sessions,state.coins,state.map,...maps.map((_,i)=>unlocked(i))])
  assert.deepEqual(await check(),[0,0,0,true,false,false])
  await tap('maps');await tap('map:2')
  assert.equal(await page.locator('[data-action=route]').isDisabled(),true)
  await tap('map:0');await tap('route')
  for(let i=1;i<=7;i++){
   await page.evaluate(async()=>{await start();finish();finish()})
   assert.deepEqual(await check(),[i,8*i-(i>1?7:0),i>3?1:0,true,i>=3,i>=7])
   if(i===1){
    await tap('shop');await tap('item:3')
    assert.match(await page.locator('[data-action=buy]').innerText(),/7 coins/)
    await tap('buy');await tap('equip')
    assert.deepEqual(await page.evaluate(()=>[state.ride,state.coins,price(1),price(4)]),[3,1,48,24])
    await page.reload()
    assert.deepEqual(await page.evaluate(()=>[state.ride,state.coins]),[3,1])
   }else if(i===3||i===7){
    await tap('unlock');await tap('route')
    assert.equal(await page.evaluate(()=>state.map),i===3?1:2)
   }else await tap('close')
  }
  await page.reload()
  assert.deepEqual(await check(),[7,49,2,true,true,true])
  assert.equal(await page.evaluate(()=>{
   const canvas=document.createElement('canvas')
   canvas.width=W;canvas.height=H;ctx=canvas.getContext('2d')
   for(const map of [0,1,2]){
    state.map=map
    const strip=(t,reduced)=>{state.reduced=reduced;ctx.clearRect(0,0,W,H);terrain(t);return canvas.toDataURL()}
    const idle=strip(0,false)
    if(idle===strip(2,false)||idle!==strip(2,true))return false
   }
   return true
  }),true)
  await page.evaluate(()=>localStorage.setItem(saveKey,JSON.stringify({revision:3,sessions:1,map:2,owned:[0,1],coins:23})))
  await page.reload();assert.deepEqual(await check(),[1,23,2,true,false,true])
  assert.deepEqual(errors,[])
  console.log('Progression, first purchase, route migration, scrolling and reduced motion OK')
 }finally{await browser.close()}
})()
