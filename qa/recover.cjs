// File damage is confined to copies in a newly created, dedicated QA profile.
const {open}=require('./open.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [tag,build]=process.argv.slice(2),dir='review/'+tag,profile='backup-'+tag
const data=path.resolve('qa/profiles',profile,'FifthTable')
assert.ok(/^[a-zA-Z0-9-]+$/.test(tag));assert.ok(!fs.existsSync(data));fs.mkdirSync(dir,{recursive:true})
let p,app,trace=[]
const wait=ms=>p.waitForTimeout(ms),key=async k=>{await p.keyboard.press(k);await wait(165)}
const pick=async k=>{await p.locator('[data-pick="'+k+'"]').click({timeout:2500});await wait(160)}
async function boot(){
 ;({p,app}=await open(build,profile));await wait(2400)
}
async function snap(name){
 let str=await p.locator('#menu').innerText()
 trace.push({name,header:str.replace(/\s+/g,' ').slice(0,122),footer:str.replace(/\s+/g,' ').slice(-110),text:str})
 console.log(name,trace.at(-1).footer);await p.screenshot({path:dir+'/'+name+'.jpg',quality:91})
 return str
}
;(async()=>{
 try{
  await boot()
  await key('l');await pick('gift1');let initial=await p.locator('#menu main').innerText();await snap('patience')
  await key('Escape');await key('Control+F5');await key('Control+F5');await pick('yes');await key('Escape')
  await key('j');const first=await snap('initial');await key('Escape')
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].minimize());await wait(650)
  await app.evaluate(({BrowserWindow})=>{let w=BrowserWindow.getAllWindows()[0];w.restore();w.focus()});await wait(580)
  let blurred=await snap('blur')
  if(!blurred)await key('Escape')
  await pick('fresh');await snap('restart');await pick('yes');await wait(1060)
  await key('l');let reset=await p.locator('#menu main').innerText();await snap('newStory');assert.notEqual(initial,reset)
  await key('Escape');await key('F9');await pick('yes');await wait(1290)
  await key('l');await snap('chapterRestored');await key('Escape')
  await key('j');await key('Escape')
  await app.close();app=null
  for(const base of ['manual','journey']){
   const f=path.join(data,base+'.json')
   assert.ok(fs.existsSync(f+'.bak'));fs.copyFileSync(f,f+'.test-copy')
   fs.writeFileSync(f,'{"incomplete":');fs.writeFileSync(f+'.new','{"incomplete":')
  }
  await boot();await key('j');let checkpoint=await snap('backupRead');await key('Escape')
  await key('F9');await pick('yes');await wait(920);await key('j')
  let manual=await snap('manualRead');await key('l');let result=await p.locator('#menu main').innerText();await snap('recovered')
  const summary={blurShowsPause:blurred.includes('Return to play'),checkpoint:first===checkpoint,manual:first===manual,rebuilt:initial===result}
  trace.push(summary);console.log(summary)
  assert.ok(Object.values(summary).every(Boolean))
 }catch(e){console.error(e);if(p&&!p.isClosed())await snap('failure');process.exitCode=1}
 finally{if(app)await app.close();fs.writeFileSync(dir+'/trace.json',JSON.stringify(trace,null,2))}
})()
