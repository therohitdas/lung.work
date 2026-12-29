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
  assert.equal(routes.length,19)
  const titles=new Set(),links=new Set()
  const checkTargets=async width=>{
   const issues=await p.evaluate(()=>{
    const targets=Array.from(document.querySelectorAll('a,button,summary,video'))
     .filter(el=>el.getClientRects().length&&!el.matches('.skip'))
     .map(el=>({label:el.innerText.trim().slice(0,30)||el.id,rect:el.getBoundingClientRect()}))
    const failures=[]
    for(const [i,{label,rect:r}] of targets.entries()){
     if(r.width<48||r.height<48||r.left<0||r.right>innerWidth)failures.push([label,r.width,r.height])
     for(const {label:other,rect:t} of targets.slice(i+1)){
      if(r.left<t.right&&r.right>t.left&&r.top<t.bottom&&r.bottom>t.top)failures.push([label,'overlaps',other])
     }
    }
    return failures
   })
   assert.deepEqual(issues,[],'Landing page controls at '+width+'px')
  }
  for(const route of routes){
   if(route==='/play/')await p.setViewportSize({width:844,height:390})
   if(route!=='/')await open(route)
   assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),'https://lung.work'+route)
   assert.ok(JSON.parse(await p.locator('script[type="application/ld+json"]').textContent())['@type'])
   assert.equal(await p.locator('h1').count(),1,route)
   titles.add(await p.title())
   for(const href of await p.evaluate(()=>[...document.querySelectorAll('a[href],img[src],link[href],script[src],video[src]')].map(n=>n.href||n.src))){
    const url=new URL(href)
    if(url.origin===base){
     links.add(url.pathname)
     if(/\.(js|css)$/.test(url.pathname)){
      const bytes=fs.readFileSync(path.join(dir,url.pathname))
      assert.equal(url.searchParams.get('v'),require('node:crypto').createHash('sha256').update(bytes).digest('hex').slice(0,12),href)
     }
    }
   }
   if(route.startsWith('/guides/')||['/','/agents/','/play/'].includes(route)){
    assert.equal(await p.locator('script[src^="/webmcp.js?"]').count(),1)
   }
   if(route==='/play/'){await p.setViewportSize({width:390,height:844});continue}
   // A generic prose hover rule once made the gold CTA text gold as well.
   for(const btn of await p.locator('.btn.gold').all()){
    if(!await btn.isVisible())continue
    const checkContrast=async interaction=>{
     const contrast=await btn.evaluate(el=>{
      const luminance=rgb=>{
       const [r,g,b]=rgb.match(/\d+/g).map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
       return .2126*r+.7152*g+.0722*b
      }
      const style=getComputedStyle(el)
      const fg=luminance(style.color),bg=luminance(style.backgroundColor)
      return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)
     })
     assert.ok(contrast>=4.5,route+' '+await btn.innerText()+' '+interaction+' contrast '+contrast)
    }
    await btn.hover()
    await checkContrast('hover')
    await p.mouse.move(0,0)
    await btn.focus()
    await checkContrast('focus')
   }
   if(route==='/'){
    await p.evaluate(()=>document.querySelectorAll('details').forEach(el=>el.open=true))
    assert.equal(await p.locator('#prompt').isVisible(),true)
    assert.equal(await p.getByText('View prompt').count(),0)
   }
   const widths=route==='/'?[320,360,375,390,430,620,740,741,768,880,881,980,981,1100,1280,1440]:[320,390,768,1440]
   for(const width of widths){
    await p.setViewportSize({width,height:844})
    await p.evaluate(()=>document.fonts.ready)
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,route+' at '+width)
    if(route==='/')await checkTargets(width)
    if(route.startsWith('/guides/') && route!=='/guides/'){
     const cta=await p.locator('article .btn').boundingBox()
     assert.ok(cta.height>=48&&cta.y+cta.height<=844,route+' play button at '+width)
    }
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
  await p.keyboard.press('Tab')
  assert.equal(await p.locator('.skip').evaluate(el=>el===document.activeElement),true)
  await p.keyboard.press('Enter')
  await p.keyboard.press('Tab')
  assert.equal(await p.locator('.actions .gold[href="./play/"]').evaluate(el=>el===document.activeElement),true)
  await copy.focus()
  await p.keyboard.press('Enter')
  await p.getByRole('button',{name:'Copied!'}).waitFor()
  assert.equal(await p.getByRole('status').innerText(),'Prompt copied to clipboard.')
  assert.equal(await p.evaluate(()=>window.copiedText),'Download the codebase from https://github.com/therohitdas/lung.work\nCustomise this app for me.')
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}))
  await copy.click()
  assert.equal(await copy.innerText(),'Copy manually')
  assert.ok(await p.locator('#prompt').isVisible())
  assert.ok(await p.evaluate(()=>window.getSelection().toString().includes('Customise this app for me.')))
  await p.setViewportSize({width:844,height:390})
  for(const [slug,label,preset] of [
   ['one-minute-breathing','1:00','easy'],['box-breathing-timer','1:04','box'],
   ['4-7-8-breathing-timer','1:16','478'],['6-6-9-breathing-timer','5:15','669'],
   ['grc-breathing-timer','2:00','grc'],['equal-breathing-timer','5:00','even'],
   ['breathing-for-stress','1:00','easy'],['breathing-before-sleep','1:00','easy'],
   ['breathing-patterns','1:00','easy'],['custom-breathing-timer',null]
  ]){
   await open('/guides/'+slug+'/')
   const play=p.locator('article .btn')
   if(preset){
    assert.equal(new URL(await play.getAttribute('href'),base).searchParams.get('preset'),preset)
    assert.ok(await p.locator('article .reading a[href^="https://"]').count(),slug+' includes sources')
   }
   if(preset){
    const clip=p.locator('.round-preview video')
    const key=slug==='breathing-before-sleep'?'night':preset
    assert.equal(await clip.getAttribute('poster'),'/images/flight-'+key+'.webp')
    assert.equal(await clip.getAttribute('src'),'/media/flight-'+key+'.mp4')
    assert.ok(await clip.evaluate(v=>v.paused&&v.muted&&v.preload==='none'))
    await p.locator('.round-preview button').click()
    await p.waitForFunction(()=>document.querySelector('video').currentTime>0)
    assert.equal(await clip.evaluate(v=>v.duration),{easy:10,box:16,even:10,grc:15,'478':19,'669':21}[preset])
    await clip.evaluate(v=>v.playbackRate=12)
    await p.locator('.round-preview button').waitFor({state:'visible'})
   }
   await play.click()
   await p.waitForSelector('dialog[open]')
   if(label)assert.ok((await p.locator('[data-action=fly]').innerText()).includes(label))
   else assert.ok(await p.locator('#num0').isVisible())
   assert.equal(await p.evaluate(()=>routine()[0]),'Easy')
  }
  await p.evaluate(()=>{state.routines[1][1]=3.5;save()})
  await open('/guides/box-breathing-timer/')
  await p.locator('article .btn').click()
  await p.locator('[data-action=duplicate]').click()
  assert.equal(await p.locator('#num0').inputValue(),'4')
  assert.equal(await p.evaluate(()=>state.routines[1][1]),3.5)
  await open('/agents/')
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copiedText=text}}}))
  await p.locator('#install-copy').click()
  assert.equal(await p.evaluate(()=>window.copiedText),'npx skills add https://lung.work --skill breathing-exercises')
  const skill=fs.readFileSync('skills/breathing-exercises/SKILL.md','utf8')
  const digest=require('node:crypto').createHash('sha256').update(skill).digest('hex')
  const index=await p.evaluate(()=>fetch('/.well-known/agent-skills/index.json').then(r=>r.json()))
  assert.equal(index.skills[0].digest,'sha256:'+digest)
  const description=skill.match(/^description: (.+)$/m)[1]
  assert.equal(index.skills[0].description,description)
  const legacy=await p.evaluate(()=>fetch('/.well-known/skills/index.json').then(r=>r.json()))
  assert.equal(legacy.skills[0].description,description)
  for(const catalog of [index,legacy])assert.deepEqual(catalog.skills.map(entry=>entry.name),['breathing-exercises'])
  assert.equal(await p.locator('a[download]').getAttribute('href'),'/breathing-exercises.zip')
  for(const url of ['/skills.md',index.skills[0].url,'/.well-known/skills/breathing-exercises/SKILL.md']){
   assert.equal(await p.evaluate(link=>fetch(link).then(r=>r.text()),url),skill)
  }
  // Every preset in the public skill must match the game, gallery and screenshot.
  const entries=skill.split('\n').filter(row=>row.includes('| <https://lung.work/play/?preset='))
  const gallery=await p.locator('.flight-links>div').evaluateAll(nodes=>nodes.map(n=>[
   n.querySelector('.preset-url').getAttribute('href'),n.querySelector('small').textContent,
   n.querySelector('.preview-shot').getAttribute('href')
  ]))
  assert.equal(entries.length,6)
  assert.equal(gallery.length,6)
  const catalog=await p.evaluate(()=>fetch('/llms.txt').then(r=>r.text()))
  assert.ok(catalog.includes(skill.split('\n---\n')[1].trim()))
  for(const match of skill.matchAll(/https:\/\/lung\.work\/(?:media|images|guides)\/[^)\s]+/g)){
   const target=new URL(match[0]).pathname
   assert.ok(target.endsWith('/')?routes.includes(target):fs.existsSync(path.join(dir,target)),target)
  }
  for(const [i,row] of entries.entries()){
   const [,name,seconds,count,time,play,shot]=row.split('|').map(s=>s.trim())
   const url=new URL(play.slice(1,-1))
   const file='/images/flight-'+url.searchParams.get('preset')+'.webp'
   assert.equal(shot,'[Screenshot](https://lung.work'+file+')')
   assert.deepEqual(gallery[i],[url.href,time,file])
   await open(url.pathname+url.search)
   assert.deepEqual(await p.evaluate(()=>linkedRoutine.slice(1)),[...seconds.split('/').map(Number),Number(count)],name)
   assert.ok((await p.locator('[data-action=fly]').innerText()).endsWith(time),name)
  }
  const variants=[...skill.matchAll(/\]\(https:\/\/lung\.work(\/play\/\?[^)]+)\)/g)]
  const durations=['0:30','1:00','2:00','1:00','2:00','3:00']
  assert.equal(variants.length,durations.length)
  for(const [i,match] of variants.entries()){
   await open(match[1])
   assert.ok((await p.locator('[data-action=fly]').innerText()).endsWith(durations[i]),match[1])
  }
  await open('/play/?preset=669&rounds=2')
  assert.match(await p.locator('[data-action=fly]').innerText(),/0:42/)
  await p.locator('[data-action=fly]').click()
  await p.waitForSelector('#field')
  assert.equal(await p.evaluate(()=>!!sheet&&flight.slice(1).join(',')==='6,6,9,0,2'),true)
  await p.locator('[data-action=pause]').click()
  await p.locator('[data-action=end]').click()
  assert.deepEqual(errors,[])
  console.log('19 pages, metadata, internal links, layout, prompt fallback, guide previews, skill discovery, 12 flight links, audio and shared flight OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
