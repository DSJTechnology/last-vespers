const {open}=require('./open.cjs'),fs=require('fs')
;(async()=>{
 let [tag,build]=process.argv.slice(2),{p,app}=await open(build,'walk-'+tag),dir='review/'+tag;fs.mkdirSync(dir,{recursive:true})
 const wait=m=>p.waitForTimeout(m),key=k=>p.keyboard.press(k),trace=[]
 let start
 async function snap(name){
  let s=await p.evaluate(()=>['near','mission','scene','talkback','menu','denial'].map(k=>document.getElementById(k).innerText.replace(/\s+/g,' ')))
  trace.push({name,at:(Date.now()-start)/1000,s});console.log(name,s.filter(Boolean).join(' ').slice(0,180))
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:94})
 }
 const step=async (keys,ms)=>{for(let k of keys)await p.keyboard.down(k);await wait(ms);for(let k of keys)await p.keyboard.up(k);await wait(170)}
 async function destination(name){
  for(let i=0;i<17;i++){
   let l=await p.locator('.way span').innerText()
   if(l.includes(name))return
   await key('m');await wait(155)
  }
  throw Error('Destination '+name+' missing')
 }
 const direction=async()=>p.evaluate(()=>({angle:parseFloat(document.querySelector('.way i').style.transform.slice(7)),near:document.querySelector('#near').innerText,range:parseInt(document.querySelector('.way span').innerText.split('·')[1])}))
 async function approach(when,meters=1.95){
  for(let i=0;i<24;i++){
   let {near,angle,range}=await direction()
   if(range<=meters||when.test(near))return true
   if(Math.abs(angle)>49){await key('z');await wait(435)}
   else await step(angle>23?'wd':angle< -23?'wa':'w',range>5?485:210)
  }
  throw Error('Approach '+JSON.stringify(await direction()))
 }
 let rec
 try{
  if(process.env.FILM)rec=await require('./record.cjs').record(app,p,dir+'/live.webm')
  start=Date.now()
  await p.evaluate(()=>{let last=0;window.framesSeen=[];let f=ms=>{if(last)framesSeen.push(ms-last);last=ms;requestAnimationFrame(f)};requestAnimationFrame(f)})
  await wait(5100);await snap('idle');await wait(2350);await snap('exchange')
  await destination('Jory');await key('z');await wait(620)
  await approach(/Jory/,5);await key('z');await wait(900);await snap('forge');await wait(2990)
  await approach(/Jory/,2);await snap('notice');await wait(480);await key('e');await wait(1560);await snap('greeting')
  for(let n=0;n<6;n++){
   let s=await p.locator('#scene').innerText()
   if(!s)break
   if(s.includes('Reveal')){await p.mouse.click(720,610);await wait(340)}
   await snap('line'+n);await wait(1550);await key('Space');await wait(1020)
  }
  await step('s',470);await wait(2420);await snap('work')
  await destination('Brass');await key('z');await wait(450);await approach(/expedition/);await snap('door')
  if(rec){await rec();rec=null}
  await key('n');await wait(550);await snap('map');await p.locator('[data-pick^="route"]').filter({hasText:'Sabine'}).click({timeout:1500});await wait(430);await snap('tracked');await key('Escape')
  await wait(370);await key('z');await wait(640);await snap('turn')
  let f=await p.evaluate(()=>framesSeen.slice(10))
  f.sort((a,b)=>a-b);let performance={count:f.length,fps:1000*f.length/f.reduce((a,b)=>a+b),median:f[Math.floor(.5*f.length)],p95:f[Math.floor(.95*f.length)],p99:f[Math.floor(.99*f.length)],over50:f.filter(n=>n>50).length,recording:!!process.env.FILM}
  trace.push(performance);console.log(performance)
 }catch(e){console.error(e);await snap('problem');process.exitCode=1}finally{fs.writeFileSync(dir+'/trace.json',JSON.stringify(trace,null,2));try{if(rec)await rec()}finally{await app.close()}}
})()
