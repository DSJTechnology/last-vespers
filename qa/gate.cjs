const {open}=require('./open.cjs'),fs=require('fs')
;(async()=>{
 const started=Date.now(),[tag='base',build='app']=process.argv.slice(2),{p,app}=await open(build,process.argv[4]||'gate')
 let dir='review/'+tag;fs.mkdirSync(dir,{recursive:true})
 const wait=ms=>p.waitForTimeout(ms),key=k=>p.keyboard.press(k)
 const size=(process.env.SCREEN||'').match(/^(\d+)x(\d+)$/)
 if(size)await app.evaluate(({BrowserWindow},xy)=>BrowserWindow.getAllWindows()[0].setContentSize(...xy),size.slice(1).map(Number))
 const aim=async (x,y,patient)=>{
  if(!size)return p.mouse.move(x,y)
  const hud=await require('./healer.cjs').read(p)
  let spot=patient?hud.team.find(a=>a.name===patient):hud.safe
  return p.mouse.move(spot.x,spot.y)
 }
 const measure=process.env.PERF?await require('./measure.cjs').measure(app,p,started,dir+'/performance.json'):null
 const start=Date.now(),trace=[]
 async function sample(name,photo=true){
  let s=await p.evaluate(()=>['unit','party','casting','enemy','readout','denial','talkback'].map(id=>document.getElementById(id)?.innerText.replace(/\s+/g,' ')))
  trace.push({name,t:Date.now()-start,s});console.log(name,s.slice(0,5).join(' | '))
  if(photo)await p.screenshot({path:dir+'/'+name+'.jpg',quality:91,scale:'css'})
 }
 try{
  let rec=process.env.FILM?await require('./record.cjs').record(app,p,dir+'/live.webm'):null;await wait(1350);await sample('entry');await aim(827,628,'Kit')
  await p.keyboard.down('w');await wait(Number(process.env.WALK||3410));await p.keyboard.up('w')
  await wait(250);await key('3');await aim(1280,151);await wait(1320);await sample('ivy')
  await key('2');await wait(870);await sample('slow')
  await wait(1660);await sample('landed',false)
  await aim(825,633,'Kit');await key('1');await wait(520);await aim(1220,300);await sample('lock')
  await wait(1090);await sample('received',false)
  await wait(1230);await key('5');await wait(1340);await sample('choir')
  if(process.env.STAND){
   await wait(1430);await sample('finished');await wait(770);await sample('hit')
   await aim(827,631,'Kit');await key('6');await wait(310);await sample('clean')
   await wait(1020);await aim(1200,320);await key('4');await wait(460);await sample('covered')
   await wait(3780);await sample('after');if(rec)await rec();return
  }
  await p.keyboard.down('d');await wait(125);await sample('break')
  await wait(450);await p.keyboard.up('d')
  await aim(827,631,'Kit');await key('6');await wait(330);await sample('clean')
  await wait(1100);await aim(1200,320);await key('5');await wait(1500);await sample('retry')
  await wait(1400);await sample('after');await wait(1450);await sample('settle');if(rec)await rec()
 }finally{if(measure)await measure();fs.writeFileSync(dir+'/trace.json',JSON.stringify(trace,null,2));await app.close()}
})()
