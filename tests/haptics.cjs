const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {installClock,game}=require('../scripts/capture.cjs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:844,height:390}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(installClock,{})
  await p.addInitScript(()=>{
   window.pulses=[]
   Object.defineProperty(navigator,'vibrate',{value:ms=>pulses.push(ms),configurable:true})
  })
  await p.goto(game+'?preset=box&mute=1&night=1')
  const result=await p.evaluate(async()=>{
   state.effects=state.cues=false
   await start(['short box',4,4,4,4,1])
   advance(1000);advance(2000);advance(3000)
   for(const item of loot)advance(3001+item.t*1000)
   advance(7000);advance(11000);advance(11145);advance(15000)
   advance(19000);advance(19320);advance(19640)
   return {pulses,hits:hitIndex,settings:[state.night,state.muted,state.haptics],wallet:state.coins}
  })
  assert.deepEqual(result.settings,[true,true,true])
  assert.equal(result.wallet,8)
  assert.ok(result.hits>=5)
  assert.deepEqual(result.pulses,[28,28,28,55,...Array(result.hits-1).fill(8),24,21,40,40,21,28,28,45])
  await p.goto(game)
  const click=selector=>p.locator(selector).evaluate(b=>b.click())
  await click('[data-action=settings]')
  assert.deepEqual(await p.evaluate(()=>pulses),[13])
  await click('[data-setting=haptics]')
  await p.reload()
  await click('[data-action=settings]')
  assert.equal(await p.locator('[data-setting=haptics]').isChecked(),false)
  assert.deepEqual(await p.evaluate(async()=>{
   await start(['quiet',3,0,3,0,1])
   advance(3000);advance(6000);advance(6145);advance(9000)
   return pulses
  }),[])
  await p.reload()
  await click('[data-action=settings]')
  await click('[data-setting=haptics]')
  assert.deepEqual(await p.evaluate(async()=>{
   pulses.length=0
   state.items=false
   await start(['pause',3,0,3,0,1])
   advance(3000);advance(6000);pause();resume();advance(6145)
   window.suspendFlight();haptic()
   return pulses
  }),[28,55,40])
  await p.evaluate(()=>{
   window.returnToGame()
   Object.defineProperty(navigator,'vibrate',{value:undefined})
   haptic()
   Object.defineProperty(navigator,'vibrate',{value:()=>{throw Error('blocked')}})
   haptic()
  })
  // Import the pre-update WebView profile once, then prefer Android's saved copy.
  await p.addInitScript(()=>{
   window.Pilot={
    loadPlayer:()=>localStorage.getItem('test-player'),
    savePlayer:value=>localStorage.setItem('test-player',value),
    haptic:kind=>pulses.push(kind),
    reminders:()=>'{}',awake:()=>{}
   }
  })
  await p.reload()
  assert.equal(await p.evaluate(()=>state.coins),16)
  await click('[data-action=settings]')
  assert.deepEqual(await p.evaluate(()=>pulses),['tap'])
  await click('[data-setting=haptics]')
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>[state.coins,state.haptics]),[16,false])
  assert.deepEqual(errors,[])
  console.log('Muted night cues, pickups, medals, saved vibration switch, interruption and unsupported devices OK')
 }finally{await browser.close()}
})()
