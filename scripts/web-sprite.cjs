// Export the game's four-second Kito loop for a CSS animation on the landing page.
const {chromium}=require('playwright-core')
const fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try {
  const page=await browser.newPage()
  await page.addScriptTag({path:'app/sprites.js'})
  const png=await page.evaluate(()=>{
   const strip=document.createElement('canvas')
   strip.width=34*48
   strip.height=24
   const ctx=strip.getContext('2d')
   for(let i=0;i<48;i++)ctx.drawImage(Sprites.frame(0,0,0,(i+.5)/12),34*i,0)
   return strip.toDataURL().split(',')[1]
  })
  fs.writeFileSync('site/images/kito.png',Buffer.from(png,'base64'))
 }finally{await browser.close()}
})()
