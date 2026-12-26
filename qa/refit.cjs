const {open}=require('./open.cjs'), fs=require('fs')
const [tag,build='app',mode='hall',profile='fit-'+tag]=process.argv.slice(2)
const dir='review/refit/'+tag
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const {p,app}=await open(build,profile)
 const wait=n=>p.waitForTimeout(n),key=async(k,n=175)=>{await p.keyboard.press(k);await wait(n)},step=async(ks,n)=>{for(let k of ks)await p.keyboard.down(k);await wait(n);for(let k of ks)await p.keyboard.up(k);await wait(150)}
 let rec,trace=[],start
 const shoot=async name=>{trace.push({name,t:Date.now()-start,labels:await p.evaluate(()=>Object.fromEntries(['menu','unit','party','enemy','focus','casting','near','readout','mission','tooltip','command','talkback','denial','notices','scene'].map(k=>[k,document.getElementById(k)?.innerText?.replace(/\s+/g,' ')])))});console.log(name,trace.at(-1).labels.near||trace.at(-1).labels.denial||trace.at(-1).labels.menu?.slice(-100));await p.screenshot({path:dir+'/'+name+'.jpg',quality:92})}
 const click=async id=>{await p.locator('[data-pick="'+id+'"]').click({timeout:1800});await wait(140)}
 const drag=async(from,to)=>{const a=await p.locator(from).first().boundingBox(),b=await p.locator(to).first().boundingBox();await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:14});await wait(150);await p.mouse.up();await wait(200)}
 try{
  await wait(1600)
  if(process.env.FILM)rec=await require('./record.cjs').record(app,p,dir+'/live.webm')
  start=Date.now()
  if(mode==='hall'){
    await wait(1200);await shoot('hall');await p.keyboard.down('w');await wait(560);await shoot('run');await key('Space',310);await shoot('jump');await wait(440);await p.keyboard.up('w');await wait(340);await step('a',360);await step('s',500);await wait(260);await shoot('turn')
    await key('i');await shoot('bag');await key('b');await shoot('spells');await key('l');await shoot('tree');await key('n');await shoot('map');await key('Escape');await wait(220)
    await key('v',2100);await shoot('drink');await key('w');await shoot('cancel')
  }
  if(mode!=='hall')await require('./refit-tests.cjs')({p,shoot,key,step,click,drag,mode,wait,dir})
 }catch(e){console.error(e);await shoot('trouble');process.exitCode=1}
 finally{fs.writeFileSync(dir+'/trace.json',JSON.stringify(trace,null,2));try{if(rec)await rec()}finally{await app.close()}}
})()
