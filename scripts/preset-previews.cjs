// npm run build first. Capture exactly what a shared link opens in the browser.
const {chromium}=require('playwright-core')
const {execFileSync}=require('node:child_process')
const {mkdirSync}=require('node:fs')
const base=process.env.SITE_URL||'http://127.0.0.1:8151'
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,reducedMotion:'reduce'})
  const folder='test-results/presets'
  mkdirSync(folder,{recursive:true})
  await page.goto(base+'/')
  const links=await page.locator('.pattern-list a').evaluateAll(nodes=>nodes.map(a=>a.href))
  if(links.length!==6)throw Error('Expected the six preset links')
  for(const href of links){
   const key=new URL(href).searchParams.get('preset')
   if(!/^[a-z0-9]+$/.test(key))throw Error(href)
   await page.goto(href)
   await page.locator('.sharedTiming').waitFor({timeout:5000})
   await page.evaluate(()=>document.fonts.ready)
   await page.waitForTimeout(400)
   const file=folder+'/'+key+'.png'
   await page.screenshot({path:file,animations:'disabled'})
   execFileSync('cwebp',['-quiet','-q','91','-m','6',file,'-o','site/images/preview-'+key+'.webp'])
   console.log(key,await page.locator('[data-action=fly]').innerText())
  }
 }finally{await browser.close()}
})()
