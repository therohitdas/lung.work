const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const file=path.resolve(__dirname,'../site/webmcp.js')
const script=new vm.Script(fs.readFileSync(file,'utf8'))
const game=pathToFileURL(path.resolve(__dirname,'../app/index.html')).href

;(async()=>{
 // No storage, player, page URL, network or DOM required.
 const fixture=document=>script.runInNewContext({document,URL})
 await fixture({})
 await fixture({get modelContext(){throw Error('Unavailable')}})
 await fixture({modelContext:{registerTool(){throw Error('Blocked')}}})
 await fixture({modelContext:{async registerTool(){throw Error('Disabled')}}})
 const tools=[]
 await fixture({modelContext:{registerTool:tool=>tools.push(tool)}})
 assert.equal(tools.length,1)
 const [tool]=tools
 assert.equal(tool.name,'create_breathwork_link')
 assert.equal(tool.annotations.readOnlyHint,true)
 assert.equal(tool.inputSchema.additionalProperties,false)
 const presets=['easy','box','even','669','478','grc']
 assert.deepEqual([...tool.inputSchema.properties.preset.enum].sort(),[...presets].sort())
 for(const input of [
  null,[],{},'easy',{preset:'constructor'},{preset:'__proto__'},{preset:'box&night=1'},
  {preset:'box',rest:0},{inhale:4},{hold:2,exhale:4},{inhale:0,exhale:5},
  {inhale:5,exhale:30.5},{inhale:2,exhale:1.25},{inhale:'4',exhale:4},
  {inhale:5,exhale:6,hold:NaN},{inhale:4,exhale:4,rest:-1},
  ...[0,1.5,101,'1',null].map(rounds=>({preset:'478',rounds})),
  {preset:'easy',mute:1},{preset:'box',night:'true'},
  {preset:'box',name:'private text'},{preset:'box',url:'https://example.invalid/'}
 ]){
  const result=await tool.execute(input)
  assert.deepEqual(Object.keys(result),['error'])
  assert.doesNotMatch(result.error,/private text|example\.invalid/)
 }

 const browser=await chromium.launch({channel:'chrome',args:['--enable-features=WebMCP','--mute-audio']})
 try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.goto(game)
  const snapshot=()=>page.evaluate(()=>[location.href,playing,JSON.stringify(state),JSON.stringify(localStorage),main.innerText])
  const before=await snapshot()
  const requests=[]
  page.on('request',req=>requests.push(req.url()))
  await page.addScriptTag({path:file})
  const supported=await page.evaluate(()=>typeof document.modelContext?.executeTool==='function')
  if(supported){
   const list=await page.evaluate(async()=>(await document.modelContext.getTools()).map(t=>[t.name,t.annotations.readOnlyHint]))
   assert.deepEqual(list,[[tool.name,true]])
  }
  for(const input of [
   ...presets.map(preset=>({preset})),
   {preset:'box',rounds:1,night:true,mute:true},
   {inhale:3.5,exhale:4,mute:false},{inhale:0.5,hold:30,exhale:30,rest:2.5,rounds:100}
  ]){
   const expected=JSON.parse(JSON.stringify(await tool.execute(input)))
   if(supported){
    const actual=await page.evaluate(async args=>{
     const [tool]=await document.modelContext.getTools()
     const result=await document.modelContext.executeTool(tool,args)
     return typeof result==='string'?JSON.parse(result):result
    },input)
    assert.deepEqual(actual,expected)
   }
   const url=new URL(expected.url)
   assert.equal(url.origin+url.pathname,'https://lung.work/play/')
   const parsed=await page.evaluate(search=>FlightLinks.parse(search,defaults),url.search)
   assert.equal(parsed.night,!!input.night)
   assert.equal(parsed.muted,!!input.mute)
   const {inhale,hold,exhale,rest,rounds}=expected
   assert.deepEqual(parsed.routine.slice(1),[inhale,hold,exhale,rest,rounds])
   assert.equal(expected.secondsPerRound,inhale+hold+exhale+rest)
   assert.equal(expected.totalSeconds,rounds*expected.secondsPerRound)
   // Check the original defaults as well as the explicit rounds in the returned link.
   if(input.preset&&!input.rounds)assert.equal(rounds,await page.evaluate(preset=>FlightLinks.parse('?preset='+preset,defaults).routine[5],input.preset))
   if(!input.preset)assert.equal(rounds,input.rounds??6)
  }
  assert.deepEqual(await snapshot(),before)
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
  console.log('WebMCP fixtures and playable links passed.',supported?'Native tool executed in Chrome '+browser.version():'Native WebMCP unavailable in this Chrome.')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
