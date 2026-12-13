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
 fs.copyFileSync(path.join(__dirname,'Tasbeh.kt'),path.join(dir,'Tasbeh.kt'))
 return c}])
}
