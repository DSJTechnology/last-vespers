const {open}=require('./open.cjs'),fs=require('fs')
;(async()=>{
 const [tag,build,profile]=process.argv.slice(2),{p,app}=await open(build,profile)
 const dir='review/'+tag;fs.mkdirSync(dir,{recursive:true})
 const wait=m=>p.waitForTimeout(m),key=async k=>{await p.keyboard.press(k);await wait(165)}
 const trace=[]
 const snap=async name=>{
  const labels=await p.evaluate(()=>['#focus .line','.hub','.aimed','#talkback','#near','#scene','#menu'].map(k=>document.querySelector(k)?.innerText.replace(/\s+/g,' ')))
  trace.push({name,labels});console.log(name,labels.slice(0,5))
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:92})
 }
 const walk=async(k,m)=>{await p.keyboard.down(k);await wait(m);await p.keyboard.up(k);await wait(100)}
 let rec
 try{
  if(process.env.FILM)rec=await require('./record.cjs').record(app,p,dir+'/live.webm')
  await wait(2900);await walk('w',1120);await key('F4');await p.mouse.move(674,310)
  await key('c');await key('Tab');await key('ArrowUp');await key('ArrowLeft');await snap('mark');await key('Enter');await snap('marked')
  await p.mouse.move(434,402);await key('c');await key('Tab');await key('ArrowUp');await key('ArrowRight');await key('ArrowRight');await snap('point');await key('Enter');await wait(1380);await snap('moved')
  await key('c');await key('ArrowDown');await key('ArrowLeft');await key('ArrowLeft');await snap('hold');await key('Enter');await walk('s',690);await snap('held')
  await key('c');await key('Shift+Tab');await key('Shift+Tab');await key('ArrowUp');await key('ArrowRight');await key('ArrowRight');await key('ArrowRight');await snap('regroup');await key('Enter');await wait(1860);await snap('together')
  await p.mouse.move(614,110);await p.mouse.down({button:'middle'});await p.mouse.move(715,224);await key('Escape');await p.mouse.up({button:'middle'});await snap('cancel')
  await key('m');await wait(320);await key('n');await wait(180)
  let r=p.locator('[data-pick^="route"]').filter({hasText:'Retreat'});await r.click({timeout:2500});await key('Escape');await key('z');await wait(510)
  for(let i=0;i<16;i++){if(/Return home/.test(await p.locator('#near').innerText()))break;await walk('w',209)}
  await snap('turn');await key('e');await wait(1100);await key('Space');await snap('leave');await key('1');await wait(3200);await snap('home')
 }catch(e){console.error(e);await snap('trouble');process.exitCode=1}
 finally{fs.writeFileSync(dir+'/trace.json',JSON.stringify(trace,null,2));try{if(rec)await rec()}finally{await app.close()}}
})()
