// Rebuild Kito's short sound from two existing, non-musical game effects.
// Requires Node and ffmpeg. Run from the repository root.
const fs=require('node:fs'),{execFileSync}=require('node:child_process')
const source=fs.readFileSync('app/effects.js','utf8')
const index=JSON.parse(source.match(/const fxIndex=(\{.*\})/)[1])
const sound=Buffer.from(source.match(/const fxData="([^"]+)"/)[1],'base64')
const trim=name=>'atrim=start='+index[name][0]+':duration='+index[name][1]+',asetpts=PTS-STARTPTS'
const filters='[0:a]asplit=2[a][b];[a]'+trim('jelly1')+',volume=0.67[x];[b]'+trim('jelly5')+',adelay=145,volume=0.79[y];[x][y]amix=inputs=2:normalize=0,alimiter=limit=0.84:level=0,afade=t=out:st=0.49:d=0.19'
const folder=fs.mkdtempSync(require("node:path").join(require("node:os").tmpdir(),"lung-jelly-"))
try{
 fs.writeFileSync(folder+"/sheet.wav",sound)
 execFileSync('ffmpeg',['-loglevel','error','-y','-i',folder+"/sheet.wav",'-filter_complex',filters,'-ar','32000','-ac','1','android/res/raw/flight_ping.wav'])
}finally{fs.rmSync(folder,{recursive:true})}
