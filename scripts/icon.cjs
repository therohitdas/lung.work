// Kito, drawn as a mirrored pixel grid. One palette for browser and launcher.
const fs=require('node:fs')
const half=[
'..##..........',
'..#oo#........',
'..#ofo#.......',
'..#offo#......',
'..#ofpfh######',
'..#opfhhyyyyyy',
'..#ohhyyyhhhhy',
'..#ohyyhhhhhhh',
'.##ohhhoohhhho',
'.#ro##########',
'.###ggggggggg#',
'.##gwwwaaaaatg',
'.##gwwaaaddatg',
'.##gaaaa##ddtg',
'.##gtaad##ddtg',
'.#roggttttttgo',
'##ohh#######hw',
'#wwppwwwwwwwww',
'.#wwwwwwwwww##',
'..#wwwwwwwww##',
'...##wwwwwwww#',
'.....##wwww##w',
'.......##wwwww',
'......#tt#####',
'......#gaaattt',
'.....#gaaggggg',
'.....###ggtttt',
'.......#######'
]
const colors={'.':'#07394b','#':'#161932',r:'#cc3c30',o:'#f36620',h:'#ff9c2a',y:'#ffd15a',f:'#fff0ca',p:'#ff8e78',w:'#fff7dd',a:'#74ede2',d:'#2bbfc7',t:'#1685a2',g:'#0b4e74'}
const paths=new Map()
function rect(color,x,y,w,h){
 paths.set(color,(paths.get(color)||'')+'M'+x+','+y+'h'+w+'v'+h+'h-'+w+'Z')
}
rect('.',0,0,36,36)
for(const [y,row] of half.entries()){
 if(row.length!==14)throw new Error(row)
 for(const match of (row+[...row].reverse().join('')).matchAll(/(.)\1*/g)){
  if(match[1]!=='.')rect(match[1],match.index+4,y+4,match[0].length,1)
 }
}
for(const [x,y] of [[4,17],[26,6],[30,27]]){rect('y',x-1,y,3,1);rect('y',x,y-1,1,3)}
const svg=[...paths].map(([k,d])=>'<path fill="'+colors[k]+'" d="'+d+'"/>').join('\n')
fs.writeFileSync('app/assets/fox.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" shape-rendering="crispEdges">\n'+svg+'\n</svg>\n')
const vector=(n,content)=>'<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="'+n+'" android:viewportHeight="'+n+'">\n'+content+'\n</vector>\n'
const android=([k,d])=>'<path android:fillColor="'+colors[k]+'" android:pathData="'+d+'"/>'
fs.writeFileSync('android/res/drawable/icon.xml',vector(36,[...paths].map(android).join('\n')))
fs.writeFileSync('android/res/drawable/kito.xml',vector(54,'<group android:translateX="9" android:translateY="9">'+[...paths].slice(1).map(android).join('\n')+'</group>'))
fs.mkdirSync('android/res/mipmap-anydpi-v26',{recursive:true})
fs.writeFileSync('android/res/mipmap-anydpi-v26/launcher.xml','<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/sea"/><foreground android:drawable="@drawable/kito"/></adaptive-icon>\n')
fs.mkdirSync('android/res/values',{recursive:true})
fs.writeFileSync('android/res/values/colors.xml','<resources><color name="sea">'+colors['.']+'</color></resources>\n')
