// Run npm run build first. SITE_URL may point at a deployed copy for a smoke test.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const base=process.env.SITE_URL||'http://127.0.0.1:8151'
const dir=path.resolve('dist/site')
const folder='test-results/site'
fs.mkdirSync(folder,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
  p.setDefaultTimeout(9000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const open=async url=>assert.equal((await p.goto(base+url,{waitUntil:'domcontentloaded'})).status(),200,url)
  await open('/')
  const sitemap=await p.evaluate(()=>fetch('/sitemap.xml').then(r=>r.text()))
  const routes=[...sitemap.matchAll(/<loc>https:\/\/lung\.work(.*?)<\/loc>/g)].map(m=>m[1])
  assert.equal(routes.length,11)
  const titles=new Set(),links=new Set()
  for(const route of routes){
   if(route==='/play/')await p.setViewportSize({width:844,height:390})
   if(route!=='/')await open(route)
   assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),'https://lung.work'+route)
   assert.ok(JSON.parse(await p.locator('script[type="application/ld+json"]').textContent())['@type'])
   assert.equal(await p.locator('h1').count(),1,route)
   titles.add(await p.title())
   for(const href of await p.evaluate(()=>[...document.querySelectorAll('a[href],img[src],link[href],script[src],video[src]')].map(n=>n.href||n.src))){
    const url=new URL(href)
    if(url.origin===base)links.add(url.pathname)
   }
   if(route==='/play/'){await p.setViewportSize({width:390,height:844});continue}
   for(const width of [320,390,768,1440]){
    await p.setViewportSize({width,height:844})
    await p.evaluate(()=>document.fonts.ready)
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,route+' at '+width)
    if(route==='/'&&(width===390||width===1440)){
     await p.locator('#source').scrollIntoViewIfNeeded()
     await p.screenshot({path:folder+'/footer-'+width+'.png'})
    }
    if(route==='/guides/box-breathing-timer/'&&width===390)await p.screenshot({path:folder+'/box.png'})
   }
  }
  assert.equal(titles.size,routes.length)
  for(const link of links)assert.ok(link.endsWith('/')?routes.includes(link):fs.existsSync(path.join(dir,link)),link)
  await open('/')
  const copy=p.locator('#copy')
  // A disposable test page records the write without touching the user's clipboard.
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.copiedText=text}}}))
  await copy.click()
  assert.equal(await copy.innerText(),'Copied!')
  assert.equal(await p.evaluate(()=>window.copiedText),'Download the codebase from https://github.com/therohitdas/lung.work\nCustomise this app for me.')
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}))
  await copy.click()
  assert.equal(await copy.innerText(),'Copy manually')
  assert.ok(await p.locator('#prompt').isVisible())
  await p.setViewportSize({width:844,height:390})
  for(const [slug,label] of [['one-minute-breathing','1:00'],['box-breathing-timer','1:04'],['custom-breathing-timer',null]]){
   await open('/guides/'+slug+'/')
   await p.locator('article .btn').click()
   await p.waitForSelector('dialog[open]')
   if(label)assert.ok((await p.locator('[data-action=fly]').innerText()).includes(label))
   else assert.ok(await p.locator('#num0').isVisible())
   assert.equal(await p.evaluate(()=>routine()[0]),'Easy')
  }
  await p.evaluate(()=>{state.routines[1][1]=3.5;save()})
  await open('/guides/box-breathing-timer/')
  await p.locator('article .btn').click()
  assert.equal(await p.locator('#num0').inputValue(),'4')
  assert.equal(await p.evaluate(()=>state.routines[1][1]),3.5)
  assert.deepEqual(errors,[])
  console.log('11 pages, metadata, internal links, layout, prompt fallback, guide previews and pins OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
