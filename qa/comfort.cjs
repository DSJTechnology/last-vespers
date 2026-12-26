const {open}=require('./open.cjs'),{read,concise}=require('./healer.cjs'),fs=require('fs')
;(async()=>{
 let [tag,build]=process.argv.slice(2),{app,p}=await open(build,'walk-'+tag)
 const dir='review/'+tag;fs.mkdirSync(dir,{recursive:true})
 const wait=ms=>p.waitForTimeout(ms),key=async k=>{await p.keyboard.press(k);await wait(130)},pick=async k=>{await p.locator('[data-pick="'+k+'"]').click({timeout:2800});await wait(130)}
 const walk=async(k,n)=>{await p.keyboard.down(k);await wait(n);await p.keyboard.up(k);await wait(150)}
 const frame=async k=>{let s=await read(p),a=s.team.find(b=>b.name===k);await p.mouse.move(a.x,a.y)}
 let rec,trace=[],start
 const snap=async name=>{
  let s=await read(p)
  const [hover,scene,menu,near]=await p.evaluate(()=>['tooltip','scene','menu','near'].map(q=>document.getElementById(q).innerText.replace(/\s+/g,' ')))
  trace.push({name,t:Date.now()-start,...concise(s),team:s.team?.map(a=>[a.name,a.status]),cast:s.cast,denial:s.denial,hover,scene,menu,near})
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:92})
  console.log(name,s.selected,s.cast,hover.slice(0,55),s.denial,near)
 }
 try{
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720))
  if(process.env.FILM)rec=await require('./record.cjs').record(app,p,dir+'/live.webm')
  start=Date.now()
  await wait(4400);await snap('wide')
  const look=async k=>{let node=p.locator('#markers .sign').filter({hasText:k}).first(),box=await node.boundingBox()
   if(!box)throw Error('Nameplate unavailable '+k)
   await p.mouse.move(box.x+box.width/2,box.y+box.height+39);await wait(110)}
  await key('F4');await look('Nessa');await snap('world')
  await key('1');await wait(430);await frame('Ione');await snap('locked');await wait(1180);await snap('paid')
  await look('Nessa');await p.mouse.down();await p.mouse.up();await wait(110);await snap('selected')
  await key('F2');await frame('Ione');await key('3');await wait(350);await snap('leaf')
  await key('b');await pick('slot0');await pick('each');await snap('singleoff');await key('Escape')
  await wait(1000);await frame('Ione');await key('1');await wait(410);await snap('disabled');await key('x');await wait(430);await snap('cancel')
  await p.mouse.move(902,199);await key('5');await wait(630);await key('Space');await wait(130);await snap('jump');await wait(800);await snap('land')
  await p.mouse.wheel(0,-88);await wait(140);await p.mouse.wheel(0,-88);await wait(200);await snap('zoom')
  await p.mouse.down({button:'right'});await wait(220);await p.mouse.move(1227,274,{steps:18});await wait(240);await p.mouse.up({button:'right'});await wait(160);await snap('orbit')
  await key('z');await wait(600);await snap('align');await key('Escape');await pick('navoptions')
  await pick('optreduced');await pick('optlarge');await pick('opthover');await snap('options');await key('Escape')
  await walk('w',498);await snap('near');await key('e');await wait(1800);await snap('large');await key('Escape')
  await key('b');await pick('bind');await key('m');await snap('reserved');await key('p');await snap('rebound');await key('Escape')
  await key('Control+F5');await wait(480);await key('Control+F5');await snap('confirm');await pick('no');await key('Escape');await key('j');await snap('final')
 }catch(e){console.error(e);await snap('problem');process.exitCode=1}finally{fs.writeFileSync(dir+'/trace.json',JSON.stringify(trace,null,2));try{if(rec)await rec()}finally{await app.close()}}
})()

