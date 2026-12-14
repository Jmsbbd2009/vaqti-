const {withMainApplication,withAndroidManifest,withDangerousMod}=require('expo/config-plugins')
const fs=require('fs'),path=require('path')
module.exports=config=>{
 withAndroidManifest(config,c=>{
 const app=c.modResults.manifest.application[0]
 app.receiver=(app.receiver||[]).filter(r=>r.$['android:name']!=='.TasbehReceiver')
 app.receiver.push({$:{'android:name':'.TasbehReceiver','android:exported':'false'}})
 return c})
 withMainApplication(config,c=>{
 const a=c.modResults
 if(!a.contents.includes('add(TasbehPackage())')) a.contents=a.contents.replace('PackageList(this).packages.apply {','$&\n          add(TasbehPackage())')
 if(!a.contents.includes('add(TasbehPackage())'))throw Error('Package registration failed')
 return c})
 return withDangerousMod(config,['android',async c=>{
 const dir=path.join(c.modRequest.platformProjectRoot,'app/src/main/java/uz/booleanteam/vaqti3')
 fs.mkdirSync(dir,{recursive:true})
 const raw=path.join(c.modRequest.platformProjectRoot,'app/src/main/res/raw')
 fs.mkdirSync(raw,{recursive:true})
 fs.writeFileSync(path.join(raw,'beadtap.wav'),beadTap())
 fs.copyFileSync(path.join(__dirname,'Tasbeh.kt'),path.join(dir,'Tasbeh.kt'))
 return c}])
}

// Two short contacts with damped resonances, mono 16-bit PCM.
function beadTap(){
 const hz=44100,n=4410,b=Buffer.alloc(44+n*2)
 b.write('RIFF'); b.writeUInt32LE(b.length-8,4); b.write('WAVEfmt ',8)
 b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22)
 b.writeUInt32LE(hz,24); b.writeUInt32LE(hz*2,28); b.writeUInt16LE(2,32)
 b.writeUInt16LE(16,34); b.write('data',36); b.writeUInt32LE(n*2,40)
 function contact(t){
   if(t<0)return 0
   const wave=(f,d)=>Math.sin(2*Math.PI*f*t)*Math.exp(-t/d)
   return (1-Math.exp(-t*9500))*(.5*wave(1320,.012)+.34*wave(2930,.007)+.23*wave(4762,.003)+.18*wave(720,.01))
 }
 for(let i=0;i<n;i++){
   const t=i/hz
   b.writeInt16LE(Math.round(25500*(.28*contact(t*1.12)+contact(t-.013))),44+i*2)
 }
 return b
}
