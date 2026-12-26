const {open}=require('./open.cjs'),fs=require('fs')
;(async()=>{
 const [tag='hall',build='app']=process.argv.slice(2),profile='walk-'+tag,{p,app}=await open(build,profile)
 let dir='review/'+tag;fs.mkdirSync(dir,{recursive:true})
 const wait=ms=>p.waitForTimeout(ms),key=k=>p.keyboard.press(k),walk=async(keys,ms)=>{for(const k of keys)await p.keyboard.down(k);await wait(ms);for(const k of keys)await p.keyboard.up(k);await wait(200)}
 const start=Date.now(),trace=[]
 async function sample(name){
  let s=await p.evaluate(()=>['near','mission','letters','denial','talkback'].map(id=>document.getElementById(id)?.innerText.replace(/\s+/g,' ')))
  trace.push({name,t:Date.now()-start,s});console.log(name,s.filter(Boolean).join(' | '))
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:92,scale:'css'})
 }
 try{
  let rec=process.env.FILM?await require('./record.cjs').record(app,p,dir+'/live.webm'):null
  await wait(4350);await sample('entry');await walk('wd',565);await sample('near')
  await key('e');await wait(1700);await sample('greet')
  await wait(4260);await p.mouse.click(824,621);await wait(1200);await sample('reply')
  for(let j=0;j<7;j++){await key('Space');await wait(190)}
  await sample('choice');await key('2');await wait(1250);await sample('react')
  await key('Space');await wait(220);await key('Space');await wait(1100);await sample('resume')
  await walk('a',410);await walk('w',2920);await sample('door');await key('e');await wait(1500);await sample('plan')
  await key('Space');await wait(100);await key('1');await wait(2600);await sample('foundry')
  if(rec)await rec()
 }finally{fs.writeFileSync(dir+'/trace.json',JSON.stringify(trace,null,2));await app.close()}
})()
