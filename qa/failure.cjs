// Ordinary input commands for focused recovery QA on isolated profiles.
// From project root, node qa/failure.cjs, then enter commands on stdin or write
// plain commands to review/failure-test/next.txt. No engine or profile reads.
// With node qa/failure.cjs Anchor, data and next.txt live in the anchor subfolder.
// Grammar: w:1000 (hold), e (press), wait:500, shot:LABEL, hover:Kit,
// aim (park pointer), passive:LABEL, orders:LABEL, pressure:LABEL, support:LABEL.
const fs=require('fs'),{open}=require('./open.cjs'),{fight,read,concise}=require('./healer.cjs')
const [build='Trial',tag]=process.argv.slice(2),anchor=build==='Anchor'
const dir='review/failure-test'+(tag?'/'+tag:anchor?'/anchor':''),trace=[],start=Date.now()
fs.mkdirSync(dir,{recursive:true})
const file=dir+'/next.txt'
let input=[],closed=false
function record(kind,data) {
  const row={ms:Date.now()-start,kind,...data}
  trace.push(row)
  fs.writeFileSync(dir+'/trace.json',JSON.stringify(trace,null,2))
  console.log(kind,JSON.stringify(data).slice(0,680))
}
;(async()=>{
 const {app,p}=await open(build,'failed-'+(tag||(anchor?'anchor':'trial')))
 const rec=process.env.FILM?await require('./record.cjs').record(app,p,dir+'/live.webm'):null
 p.on('pageerror',err=>record('error',{message:err.message}))
 const sleep=n=>p.waitForTimeout(+n),key=k=>p.keyboard.press(k)
 const snap=async name=>{
   const s=await read(p)
   const near=await p.locator('#near').innerText().catch(()=>null)
   const state={name,...concise(s),near,cast:s.cast,loot:s.loot,denial:s.denial,talk:s.talk}
   await p.screenshot({path:dir+'/'+name+'.jpg',quality:93,scale:'css'})
   record('screen',state)
 }
 const proceed=async()=>{
   const menu=await p.locator('#menu').innerText().catch(()=>'')
   if(/resume|continue|return to (?:play|game)|pause/i.test(menu)){
     await key('Escape');record('unpaused',{menu:menu.slice(0,60)});await sleep(150);return true
   }
   return false
 }
 async function battle(mode,id) {
   const count={},take=async kind=>{
     count[kind]=(count[kind]||0)+1
     await snap(id+'-'+kind+count[kind])
   }
   for(let i=0;i<4;i++){
     await proceed()
     const r=await fight(p,{passive:mode==='passive',orders:mode==='orders',spam:mode==='pressure',
       waitForPull:3200,output:dir+'/'+id+(i?'-continued'+i:'')+'.json',onWheel:()=>take('wheel'),
       onEvent:async e=>{
         if(e.type==='fall')await take('down')
         if(e.type==='order')await take('reply')
         if(e.type==='hud'){
           if(e.hazard?.includes('Step clear') && !count.red)await take('red')
           if(e.cast && !count.commit)await take('commit')
           if((e.mana??500)<60 && !count.low)await take('low')
           if(/trust/i.test((await p.locator('#notices').innerText())) && !count.bond)await take('bond')
         }
       }})
     record('battle',{id,result:r.result,sec:r.seconds,casts:r.casts.length,confirmed:r.confirmed,orders:r.orders,falls:r.falls,selected:r.targetStable,manaMin:r.minMana,end:r.end})
     if(!['not started','scene'].includes(r.result)||!await proceed())break
   }
   await snap(id+'-final')
 }
 async function command(token){
   const [cmd,val]=token.split(':')
   if (!token)return
   if (cmd==='end'){closed=true;return}
   if (cmd==='shot'){await snap(val);return}
   if (cmd==='wait'){await sleep(val);return}
   if (cmd==='resume'){await proceed();return}
   if (cmd==='aim'||cmd==='hover'){
     const s=await read(p),v=cmd==='aim'?s.safe:s.team.find(a=>a.name===val)
     await p.mouse.move(v.x,v.y);await sleep(170);return
   }
   if (['passive','orders','pressure','support'].includes(cmd)) {await battle(cmd,val);return}
   await proceed()
   if (val){
     await p.keyboard.down(cmd)
     try{await sleep(val)}finally{await p.keyboard.up(cmd)}
   }else await key(cmd)
   await sleep(130)
 }
 try {
   await sleep(2400)
   await snap('entry')
   if(process.env.REPLAY)input.push(...JSON.parse(fs.readFileSync('qa/retry.json','utf8')))
   process.stdin.setEncoding('utf8')
   process.stdin.on('data',s=>input.push(s.trim()))
   while(!closed&&!p.isClosed()){
     if(fs.existsSync(file)){
       const line=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'').trim()
       if(line){input.push(line);fs.writeFileSync(file,'')}
     }
     if(!input.length){await sleep(200);continue}
     const line=input.shift()
     record('input',{line})
     for(const token of line.split(/\s+/)){
       try{await command(token)}
       catch(e){record('error',{message:e.message});break}
     }
     record('ready',{})
   }
 }finally{
   try{if(rec)await rec()}finally{await app.close();process.stdin.pause()}
 }
})()

