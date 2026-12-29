const rand=n=>{const k=Math.sin(n*421.7+3.33)*341.6;return k-Math.floor(k)}
function emblem(i){
 const col=['#ffcd67','#9ff2e0','#ff9d88','#91cefe','#e7abff','#fbaf68'][i%6]
 return '<svg viewBox="0 0 40 40" fill="none" stroke="'+col+'" stroke-width="4" aria-hidden="true"><path d="'+['M2 30 12 10H26L38 30M8 35H32','M6 6H34V34H6ZM15 15H25V25H15Z','M2 24Q10 6 20 20T38 16M2 33Q10 15 20 29T38 25','M2 20 11 8 20 20 29 8 38 20 29 32 20 20 11 32Z','M2 30 12 12H18L28 30H38M20 6H30L38 20','M20 3 24 14 36 15 27 23 30 35 20 29 10 35 13 23 4 15 16 14Z'][i%6]+'"/></svg>'
}

// A small atlas of pixel sprites. Generate each variant once, then scroll the
// layers in world coordinates so spacing never jumps at the edge of a screen.
const Scenery=(()=>{
 const atlas=new Map()
 const mod=(i,n)=>((i%n)+n)%n
 function tile(id,w,h,render){
  if(!atlas.has(id)){
   const canvas=document.createElement('canvas')
   canvas.width=w;canvas.height=h
   const g=canvas.getContext('2d')
   const box=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),a,b)}
   const dot=(x,y,c)=>box(x,y,1,1,c)
   function line(x,y,u,v,c,n=1){
    const steps=Math.max(1,Math.abs(u-x),Math.abs(v-y))
    for(let i=0;i<=steps;i++)box(x+(u-x)*i/steps,y+(v-y)*i/steps,n,n,c)
   }
   function oval(x,y,rx,ry,c){
    for(let dy=-ry;dy<=ry;dy++){
     const dx=Math.round(rx*Math.sqrt(1-dy*dy/(ry+.33)**2))
     box(x-dx,y+dy,2*dx+1,1,c)
    }
   }
   render({g,box,dot,line,oval})
   atlas.set(id,canvas)
  }
  return atlas.get(id)
 }
 function row(t,speed,pitch,visit){
  const shift=t*speed,start=Math.floor(shift/pitch)-1
  for(let i=start;i<start+Math.ceil(844/pitch)+3;i++){
   const x=Math.round((i*pitch-shift+(rand(i+71)-.5)*pitch*.3)*2)/2
   visit(i,x)
  }
 }
 function stamp(c,img,x,y,scale,flip=false){
  const w=Math.round(img.width*scale),h=Math.round(img.height*scale)
  if(flip){c.save();c.translate(x,y);c.scale(-1,1);c.drawImage(img,-Math.round(w/2),-h,w,h);c.restore()}
  else c.drawImage(img,x-Math.round(w/2),y-h,w,h)
 }
 // Curved trunks with lit bark and separate overhanging blossom clusters.
 const pink=[
  ['#572143','#98294f','#cf3965','#f35c83','#ff91a0','#ffbdaf','#ffedce'],
  ['#522051','#8e285f','#c53b77','#eb5485','#ff84a5','#ffb2c1','#fff0d9'],
  ['#662447','#a33456','#d4526d','#ff7883','#ffa58f','#ffd0ae','#fff1cf']
 ]
 function sakura(v){
  return tile('tree'+v,76,48,({box,dot,line,oval})=>{
   const pal=pink[v%3],lean=[0,5,-4,3,-3,2][v]
   let seed=417+v*251
   const roll=n=>Math.floor(rand(++seed)*n)
   function branch(points,size){
    for(let i=1;i<points.length;i++){
     const [x,y]=points[i-1],[u,z]=points[i],n=Math.max(size-i,1)
     line(x,y,u,z,'#341d3e',n+1)
     line(x+1,y,u+1,z,'#673147',n)
     line(x+n,y,u+n,z,'#c15c53')
    }
   }
   branch([[35,46],[34+lean,38],[38+lean,30],[35+lean,25],[40+lean,13]],7)
   branch([[37+lean,34],[29+lean,29],[22,28],[14,20]],4)
   branch([[36+lean,34],[46,28],[55,27],[62,21]],4)
   branch([[32+lean,31],[27,26],[27,18]],3)
   branch([[42,31],[49,25],[50,17]],3)
   branch([[35,43],[31,45],[26,46]],3)
   branch([[38,42],[43,45],[49,46]],3)
   function crown(x,y,r){
    // Overlapping lobes, dark hanging undersides and peach sunlit tips.
    oval(x,y,r,Math.floor(r*.47),pal[0])
    for(let j=0;j<9;j++){
     const dx=Math.round((j-4)*r/4),dy=roll(3)+1-Math.round(3*(dx/r)**2)
     const a=3+roll(3),b=2+roll(3)
     oval(x+dx,y+dy,a,b,pal[1])
     oval(x+dx,y+dy-2,a,b,pal[2])
     if(roll(3))box(x+dx,y+dy+b,2,2,pal[1])
    }
    for(let j=0;j<9;j++){
     const dx=Math.round((j-4)*r/4),dy=roll(3)-Math.round(4*(1-(dx/r)**2))-1
     const a=3+roll(3),b=2+roll(3)
     oval(x+dx,y+dy,a,b,pal[3])
     oval(x+dx+1,y+dy-1,a-1,b-1,pal[4])
     box(x+dx+1,y+dy-b,3,1,pal[5])
     if(roll(3)===0)box(x+dx+2,y+dy-b,1,2,pal[6])
    }
    for(let j=0;j<58;j++){
     const dx=roll(r*2+3)-r-1,dy=roll(7)-3
     box(x+dx,y+dy,roll(2)+1,1,pal[roll(4)+(dy>0?1:2)])
    }
    for(let j=0;j<6;j++){
     const a=x+roll(2*r)-r,b=y+roll(5)-4
     box(a-1,b,3,1,pal[5]);box(a,b-1,1,3,pal[5]);dot(a,b,pal[6])
    }
   }
   crown(15+roll(4),25+roll(4),10)
   crown(58-roll(5),23+roll(4),10)
   crown(25+lean,18+roll(3),11)
   crown(49+lean,17+roll(3),12)
   crown(37+lean,11+roll(3),12+roll(4))
   for(let j=0;j<22;j++)box(19+roll(40),46-roll(2),roll(3)+1,2,['#502448','#be4773','#ff9899'][roll(3)])
  })
 }
 function orchard(c,t){
  row(t,13,73,(i,x)=>{
   c.globalAlpha=.32
   stamp(c,sakura(mod(i,6)),x,370,.64+rand(i+10)*.44,i%2)
  })
  c.globalAlpha=1
  row(t,38,128,(i,x)=>{
   const size=[1.71,1.22,1.49,1.75,1.37,1.64,1.16][mod(i,7)]
   stamp(c,sakura(mod(i,6)),x,369,size,i%2)
  })
  for(let j=0;j<38;j++){
   const u=t*(1+rand(j+13))+.78*j
   const x=mod(rand(j+33)*866-t*(35+rand(j)*39)+6*Math.sin(u),866)-10
   const y=244+mod(rand(j+10)*129+t*12,129)+4*Math.cos(u)
   c.fillStyle=['#ffbcbe','#fff0ca','#ff6891'][j%3]
   c.fillRect(Math.round(x),Math.round(y),Math.sin(u*2)>0?4:2,2)
   if(j%3===0)c.fillRect(Math.round(x)+2,Math.round(y)-2,2,2)
  }
 }
 function post(pair){
  return tile('post'+pair,48,48,({box,line})=>{
   const edge='#251831',wood='#7e3042',light='#dc5540',gold='#ffa747'
   box(20,3,6,45,edge);box(21,5,4,42,wood);box(24,4,1,43,light)
   for(const y of [10,36,41]){
    box(19,y,8,4,edge);box(20,y,6,1,'#984944');box(23,y,3,1,gold)
   }
   box(17,44,12,4,edge);box(18,44,10,1,'#914955');box(19,2,8,4,edge)
   box(21,0,4,3,'#50223a');box(22,0,2,1,gold)
   for(const dir of pair?[-1,1]:[1]){
    line(22,19,23+dir*9,9,edge,2)
    line(23,17,23+dir*9,8,light)
    const start=dir===1?23:2
    box(start,5,22,5,edge);box(start,5,21,2,wood);box(start,5,21,1,light)
    box(start+(dir===1?19:1),4,2,5,gold)
    box(start+(dir===1?19:1),5,2,2,'#ffe4a0')
   }
  })
 }
 function lantern(v){
  return tile('lantern'+v,18,26,({box,oval,line})=>{
   const dark='#371931',orange='#ff7832'
   line(8,0,8,4,dark);line(8,19,8,25,'#f64a31')
   box(7,21,3,2,'#ffc34d');box(7,24,3,2,'#f64a31')
   oval(8,12,8,8,dark);oval(8,12,7,8,'#ba2639')
   oval(8,12,6,8,'#ff492c');oval(8,12,5,8,orange)
   oval(8,12,4,7,v?'#ffb328':'#ffca46')
   oval(8,12,3,6,v?'#fff087':'#fff6ae')
   for(const y of [7,10,14,17]){box(2,y,13,1,'#eb54236e');box(6,y,5,1,'#ffcb55')}
   box(4,3,9,3,dark);box(4,19,9,2,dark);box(6,4,5,1,'#d05932')
   box(6,19,5,1,'#ff8e37')
  })
 }
 const glow=()=>tile('glow',80,80,({g,box})=>{
  const gradient=g.createRadialGradient(40,40,2,40,40,40)
  gradient.addColorStop(0,'#ffb13ada');gradient.addColorStop(.4,'#ff702b62');gradient.addColorStop(1,'#ff463300')
  box(0,0,80,80,gradient)
 })
 function water(){
  return tile('water',844,46,({g,box})=>{
   const gradient=g.createLinearGradient(0,0,0,46)
   gradient.addColorStop(0,'#246483');gradient.addColorStop(.4,'#144161');gradient.addColorStop(1,'#0d2549')
   box(0,0,844,46,gradient)
  })
 }
 function lake(c,t){
  c.fillStyle='#2f164672';c.fillRect(0,0,844,365)
  c.drawImage(water(),0,319)
  for(let j=0;j<100;j++){
   c.fillStyle=j%6?'#579eb67a':'#f6ac786e'
   c.fillRect(Math.round(mod(j*197-t*12,872)-26),320+j*23%44,7+j%17,1+j%2)
  }
  row(t,12,94,(i,x)=>{
   c.globalAlpha=.67
   stamp(c,post(false),x,320,.61,i%2)
   stamp(c,lantern(0),x+(i%2?-8:8),312,.61)
  })
  c.globalAlpha=1
  row(t,38,144,(i,x)=>{
   const pair=mod(i,4)===1,s=[1.36,1.54,1.14,1.28,1.50][mod(i,5)],flip=!pair&&i%2
   const y=343+Math.round(6*(s-1.4))
   stamp(c,post(pair),x,y,s,flip)
   for(const d of pair?[-1,1]:[flip?-1:1]){
    const a=t*1.85+i*1.23+d,b=x+d*13*s
    const top=y-40*s
    c.globalAlpha=.78+.15*Math.sin(a*2)
    c.drawImage(glow(),b-28*s,top-16*s,56*s,56*s)
    c.globalAlpha=1
    c.save();c.translate(b,top);c.rotate(-.088*Math.sin(a))
    stamp(c,lantern(mod(i,2)),0,26*s,s)
    c.restore()
    for(let j=0;j<9;j++){
     const w=4+rand(i+j)*19
     c.fillStyle=['#ff9849cc','#ffce5b','#ff814670'][j%3]
     c.fillRect(Math.round(b-w/2+4*Math.sin(j*4+a*2)),y-2+j*3,Math.round(w),1+j%2)
    }
   }
   c.fillStyle='#091934';c.fillRect(x-8,y,16,2)
  })
  for(let j=0;j<21;j++){
   c.globalAlpha=.55+.44*Math.sin(j*57+2*t)
   c.fillStyle='#ffda73'
   c.fillRect(Math.round(mod(j*197.5-22*t,844)),Math.round(247+rand(j)*78+Math.sin(t+j)*6),3,3)
  }
  c.globalAlpha=1
 }
 function mill(v){
  return tile('mill'+v,82,60,({box,dot,line,oval})=>{
   const shade='#462744',roof=v?'#bb3942':'#bf4430'
   for(let j=0;j<13;j++){
    const r=Math.round(38-j*1.88)
    box(41-r,48+j,2*r,1,j<3?'#488450':'#493454')
    for(let k=-r+1;k<r-3;k+=5)box(41+k,48+j,3,1,j<3?'#859938':rand(k)>.5?'#80525a':'#634056')
   }
   for(const [x,y] of [[14,34],[21,27],[69,33]]){
    box(x-1,y,2,16,shade)
    for(let j=0;j<3;j++){
     const a=y+j*4-4
     for(let k=0;k<8;k++){
      const r=Math.round(k*.55)
      box(x-r,a+k,r*2+1,1,'#114150')
      box(x,a+k,r+1,1,k<5?'#a3bb42':'#418353')
     }
    }
   }
   for(let y=19;y<=46;y++){
    const r=7+Math.floor((y-19)/6)
    box(41-r,y,2*r+1,1,shade);box(42-r,y,2*r-1,1,'#d18b61')
    box(39,y,r+2,1,'#ffdc94');box(43,y,r-4,1,'#fff3bd')
   }
   for(let j=0;j<9;j++){
    box(41-j,9+j,j*2+1,1,shade)
    box(42-j,10+j,j*2,1,roof);box(42,10+j,j,1,'#fc7835')
   }
   box(30,19,23,2,shade);box(31,19,21,1,roof)
   for(let j=0;j<10;j++)box(37+Math.round(rand(j)*9),24+j*2,2,1,'#c78355')
   oval(41,41,3,3,shade);box(38,41,7,6,shade);box(39,41,4,6,'#955043');dot(42,43,'#ffcb68')
   box(42,29,4,5,shade);box(43,30,2,3,'#76c0bf')
   box(4,46,74,2,'#9bbb42')
   for(let j=0;j<86;j++){
    const x=6+Math.floor(rand(j)*69)
    if(Math.abs(x-41)<5)continue
    box(x,44+Math.floor(rand(j+54)*4),2,2,['#97b333','#ffdb64','#47803a','#c3d546'][j%4])
   }
   for(let j=0;j<5;j++)box(40-j,46+j,3+j*2,1,j%2?'#da8650':'#ffdd92')
  })
 }
 // Spin a separate sail assembly, keeping the outline and spars pixel-aligned.
 function rotor(frame){
  return tile('sails'+frame,46,46,({box,dot,oval})=>{
   for(let k=0;k<4;k++){
    const a=frame*Math.PI/64+k*Math.PI/2,u=Math.sin(a),v=Math.cos(a)
    for(let r=1;r<=20;r++)for(let w=r<6?0:-5;w<=1;w++){
     const x=22+r*u+w*v,y=22+r*v-w*u
     const p=w===1||w===-5||r===20||r===6?'#633043':w===0?'#ad5938':r%5===0?'#deb076':'#fff3c5'
     box(x,y,2,2,p)
    }
   }
   oval(23,23,3,3,'#512a42');oval(23,23,2,2,'#bb5835');dot(24,22,'#ffe296')
  })
 }
 function mills(c,t){
  for(const far of [true,false]){
   c.globalAlpha=far?.48:1
   row(t,far?12:38,far?174:208,(i,x)=>{
    const s=far?.66+rand(i)*.28:[1.48,1.13,1.34,1.55,1.19][mod(i,5)]
    const y=far?359:372+Math.round(rand(i+9)*4)
    stamp(c,mill(mod(i,2)),x,y,s)
    const angle=t*(.62+rand(i+1)*.3)+i*2.67
    stamp(c,rotor(mod(Math.floor(angle*64/Math.PI),32)),x,Math.round(y-18*s),s)
   })
  }
 }
 const layers=[mills,orchard,lake]
 function paint(c,map,t){
  c.save()
  c.imageSmoothingEnabled=false
  layers[map](c,t)
  c.restore()
 }
 return {paint}
})()
