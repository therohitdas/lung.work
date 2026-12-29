const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:844,height:390}})
  p.setDefaultTimeout(4000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(process.env.GAME_URL||pathToFileURL(path.resolve('app/index.html')).href)
  const tap=k=>p.locator('[data-action="'+k+'"]:visible').last().click()
  // Simulate a prior install with 6-6-9 pinned and the original two-minute Easy.
  await p.evaluate(()=>{
   const previous=JSON.parse(localStorage.getItem(saveKey))
   previous.index=0
   previous.routines[2][5]=12
   localStorage.setItem(saveKey,JSON.stringify(previous))
  })
  await p.reload()
  assert.match(await p.locator('[data-action=start]').innerText(),/Start 5:15/)
  assert.deepEqual(await p.evaluate(()=>state.routines[2]),['Easy',4,0,6,0,12])
  await tap('settings');await tap('alerts')
  assert.match(await p.locator('.onPhone a').getAttribute('href'),/lung-work.apk$/)
  await tap('back');await tap('music')
  await p.locator('#track').setInputFiles('android/res/raw/flight_ping.wav')
  await p.waitForFunction(()=>state.music==='local')
  await p.reload()
  await p.waitForFunction(()=>musicKey==='local'&&song.readyState>0)
  assert.equal(await p.evaluate(()=>song.title),'flight_ping.wav')
  await tap('settings');await tap('music');await tap('track:off')
  assert.equal(await p.evaluate(()=>trackStore('get')),undefined)
  await p.reload()
  assert.equal(await p.evaluate(()=>state.music),'off')
  assert.deepEqual(errors,[])
  console.log('Browser APK prompt and device-only music persistence OK')
 }finally{await browser.close()}
})()
