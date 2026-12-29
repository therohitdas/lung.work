'use strict'
// Base frames from the original Pip, ride, berry and star SVG pixel grids.
const Sprites=(()=>{
const palette={"A":"#10182c","B":"#ff932d","C":"#ffd260","D":"#fff8d9","E":"#e85327","F":"#5cf2de","G":"#137695","H":"#121d33","I":"#fff5d2","J":"#d83f2c","K":"#ffbd3b","L":"#66f1f4","M":"#307bb5","N":"#f68038","O":"#19957b","P":"#604ca6","Q":"#ace660","R":"#102338","S":"#fff5ca","T":"#ffcb4e","U":"#ff8b37"}
const tiles=[[
'..........AAA......AA...',
'..........ABCA....ACBA..',
'..........ABDEAAAAEDBA..',
'.........AEBBCCCCCCCBA..',
'.........ABBCDDCCCCCCBA.',
'.........ABCCCBBCCCBCBA.',
'........ABBAAAAABBAAAAA.',
'...AAAA.AEBAFDFFAAFDFFA.',
'...ADDAAEEEAFFGGAAFFGGA.',
'..ADDDDBAEBAAAAACCAAAAA.',
'..ADCBBBEEEBDDDDDDDDDDDA',
'...ACBBBEABDDDDDDDDDAADA',
'....AEBEAGGDDDDDDDDDDAA.',
'.AAAAAAGFFFGGGGGGGGGGA..',
'AFFFFFGGABBFFGGGGGFA....',
'AAGAAAFAEBCCBDDDDBCCA...',
'.AAA..ABEABBADDDAEBA....',
'.......AA.AA.AAA.AA.....'
],
[
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'......................................H.....',
'......................................I.....',
'..JJ..................................K.....',
'..JIJ.......................HHH.......K.....',
'..JIIJ..........HHHHH......HLLH.......K.....',
'..JJJJJHHHHHHHHHIIIIIHHHHHHLMMHHHH....H.....',
'.HKKKKKKKKKKKKKKJJJJJJJKKKKKKKKKKKH...H.....',
'.HIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIHHKKKH....',
'..HJJJJJJJJJJJJJJJJJJJJJJJJNNNNNJJHHNKH.....',
'...HHHJJJJJJJHHHKKKKKKKKKKKHHJJJHHH...H.....',
'......HHHHHHHHIIIIIIIIIIIHHNHHHH......K.....',
'.............HKKKKKKKKKKH...H.........K.....',
'............HHHHHHHHHHHH...HHH........K.....',
'.................HHH.......HIH........I.....',
'...........................HHH........H.....'
],
[
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'...................................HHHHKKH..',
'...HH...........................HHHOOOOOOH..',
'...HKKH..........HHH........HHHHOIIOOOOOH...',
'...HKOOH........HIIIH.....HHOIIIOOOOOOOH....',
'....HKOOHH.....HOOOOOHHHHHOIIOOOOOOOOOH.....',
'..HHHOOOOOHHHHHOIIIIIOOOOOOOOOOOOOOOOH......',
'...HHKKOOOOOOOOOKKKKKKKKKKKKKKKKKKKKH.......',
'.....HHHOOOOOOOOOOOOOOOOOOOOOOOOOOHH........',
'........HHHHHOHHHHIIIIIIIIIIHHHHHH..........',
'.............HOOOKKKKKKOOOHH................',
'..............HOOOOOOOOOHH..................',
'..............HOOOOOOHHH....................',
'.............HOOOOHHH.......................',
'.............HHHHH..........................',
'............................................'
],
[
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'............................................',
'....HH...............................HHH....',
'....HLH.............................HMLH....',
'....HLLH.........HHHHH.............HMLLH....',
'....HLLLHH......HIIILLH...........HMLLH.....',
'....HLLLLHHHHHHHLIILLLLHHHHHHHHHHHMLLH......',
'.HHHHMMLLLLLLLLLLLLLLLLLLLLLLLMMMMMMHH......',
'.HKKHHHHHHHHHHMMMMMMMMMMMMMMHHHHHHHHHKKHH...',
'.HIIPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPIIIIH....',
'.HKKHHHHHHHHHHIIIMMMMMMMMMMMHHHHHHHHHHH.....',
'.HHHHLLLLLLLLLLLLLPPPPPLLLLLLLLLLLH.........',
'.....HHHHHHHLLLLLLLLLLLLLLLLLHHHHH..........',
'............HHHHHHPIIIIPHHHHH...............',
'.................HPPPPPPH...................',
'..................HHHHHHHH..................',
'............................................'
],
[
'..AA.AA.',
'..AQQQA.',
'...AQA..',
'.AAEAAA.',
'AEDEEEBA',
'AEEEEBBA',
'.AEEBBA.',
'..ABBA..',
'...AA...'
],
[
'....R....',
'...RSR...',
'...RSR...',
'.RRSTSRR.',
'RSTTTTTTR',
'.RUTTTUR.',
'..RTUTR..',
'..RR.RR..'
]]
const frames=new Map()
const swish=[0,1,1,2,2,1,0,0,-1,-1,-2,-2,-1,0,0,0]
function frame(ride,gear,trail,t){
 const pose=Math.floor(t*12)%48
 const key=[ride,!!gear,trail,pose].join('/')
 if(frames.has(key))return frames.get(key)
 const sheet=document.createElement('canvas')
 const icon=ride>=5,vehicle=ride>0&&!icon
 sheet.width=icon?20:vehicle?54:34;sheet.height=icon?20:vehicle?34:24
 const c=sheet.getContext('2d')
 function box(x,y,w,h,p){
  c.fillStyle=palette[p]||p
  c.fillRect(Math.round(x),Math.round(y),w,h)
 }
 const pixel=(x,y,p)=>box(x,y,1,1,p)
 function grid(tile,x0,y0){
  tile.forEach((line,y)=>[...line].forEach((p,x)=>{if(p!=='.')pixel(x+x0,y+y0,p)}))
 }
 if(icon){
  const drift=swish[pose%16]
  grid(tiles[ride===5?5:4],6,6+drift)
  for(let j=0;j<3;j++){
   const a=pose*Math.PI/12+j*2.094
   pixel(9+8*Math.cos(a),9+8*Math.sin(a),ride===5?'F':'E')
  }
 }else{
  const x0=vehicle?15:6,y0=vehicle?2:3
  // Wag from the base, let the scarf wave independently and blink behind the lenses.
  const wave=swish[pose%16],glint=pose%24
  tiles[0].forEach((line,y)=>[...line].forEach((p,x)=>{
   if(p==='.')return
   const tail=x<8&&y>=7&&y<13
   const scarf=x<7&&y>=13
   const ear=y<3&&(x<15||x>17)
   const lens=y>=7&&y<=8&&x>=12&&p!=='A'
   let offset=0
   if(tail)offset=-Math.round(Math.max(0,wave+1)*(8-x)/7)
   if(scarf)offset=Math.round(swish[(pose+Math.floor(x/2))%16]*(7-x)/9)
   if(ear&&(pose===19||pose===20)&&x>17)offset=1
   if(!vehicle&&y>=15&&x>12)offset=Math.max(0,Math.sign(wave))
   if(gear&&['F','G'].includes(p))p=p==='F'?'#ff92ad':'#b22868'
   if(lens){
    if(pose===35||pose===36)p=y===7?'A':gear?'#ff789a':'G'
    else if(glint===x-10+(y-7))p='D'
   }
   pixel(x0+x,y0+y+offset,p)
  }))
  if(vehicle){
   const bob=ride===2?Math.round(wave/2):0
   const ox=7,oy=2+bob
   if(ride===3){
    const len=[8,6,9,7,5,8][pose%6]
    box(ox+2-len,oy+21,len,1,'L')
    box(ox+4-len,oy+20,len-2,3,'M')
    box(ox+6-len,oy+21,len-2,1,'D')
    pixel(ox+1-len,oy+19+(pose%4),'F')
   }
   tiles[ride].forEach((line,y)=>[...line].forEach((p,x)=>{
    if(p==='.')return
    if(ride===1&&x===38&&Math.abs(y-21)>1)return
    let off=0
    if(ride===2&&y>=23)off=Math.round((y-22)*swish[(pose*2)%16]/6)
    if(ride===3&&y===21&&x>=5&&x<33&&((x+pose*2)%13)<4)p='L'
    pixel(ox+x+off,oy+y,p)
   }))
   if(ride===1){
    const h=[7,5,2,0,3,6][pose%6]
    if(h>1)for(const dir of [-1,1]){
     box(ox+38,oy+21+(dir===1?1:-h),1,h,'K')
     pixel(ox+38,oy+21+dir*h,'H')
     pixel(ox+38,oy+21+dir*(h-1),'I')
    }
    box(ox+38,oy+20,2,3,'H');pixel(ox+39,oy+21,'K')
   }
   if(ride===2){
    const leaf=swish[(pose*2)%16]
    for(let i=0;i<5;i++){
     const y=oy+20-i+Math.round(leaf*i/5)
     pixel(ox+36+i,y,'Q');pixel(ox+35+i,y,'Q')
    }
    pixel(ox+2,oy+18+leaf,'Q');pixel(ox,oy+16-leaf,'O')
   }
  }
  if(trail){
   for(let j=0;j<6;j++){
    const k=(pose+j*3)%17,x=(vehicle?13:9)-k*.74,y=(vehicle?24:16)+swish[(k+j)%16]*1.7
    if(k>13)continue
    pixel(x,y,trail===5?'F':'#ff82a6')
    if(k%5===0){box(x-1,y,3,1,trail===5?'D':'E');box(x,y-1,1,3,trail===5?'D':'E')}
   }
  }
 }
 if(frames.size>384)frames.delete(frames.keys().next().value)
 frames.set(key,sheet)
 return sheet
}
function markup(ride,gear=0,trail=0,cls='',name=''){
 return '<canvas class="sprite '+cls+'" data-ride="'+ride+'" data-gear="'+gear+'" data-trail="'+trail+'" '+(name?'role="img" aria-label="'+name+'"':'aria-hidden="true"')+'></canvas>'
}
let timer=0
function refresh(){
 clearTimeout(timer)
 const nodes=document.querySelectorAll('canvas.sprite')
 if(!nodes.length||document.hidden)return
 for(const node of nodes){
  const {ride,gear,trail}=node.dataset
  const seconds=state.reduced?0:performance.now()/1000
  const img=frame(+ride,+gear,+trail,seconds)
  const extra=+trail&&node.closest('.hero')?(+ride?18:14):0
  if(node.width!==img.width+extra||node.height!==img.height){node.width=img.width+extra;node.height=img.height}
  const dest=node.getContext('2d')
  dest.clearRect(0,0,node.width,node.height)
  if(extra){
   const pose=Math.floor(seconds*12)
   for(let j=0;j<20;j++){
    const z=((pose+j*7)%22)/22
    const x=Math.round((extra+7)*(1-z)),y=Math.round((+ride?23:16)+swish[(j+pose)%16]*(1+2*z))
    dest.globalAlpha=1-z*.76
    dest.fillStyle=j%4===0?'#fff3d3':+trail===5?'#76faff':'#ff6584'
    dest.fillRect(x,y,1,1)
    if(j%5===0){dest.fillRect(x-1,y,3,1);dest.fillRect(x,y-1,1,3)}
   }
   dest.globalAlpha=1
  }
  dest.drawImage(img,extra,0)
 }
 if(!state.reduced)timer=setTimeout(refresh,83)
}
document.addEventListener('visibilitychange',refresh)
return {frame,markup,refresh}
})()
