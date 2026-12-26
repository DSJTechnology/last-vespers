// Parent-process QA only. Sample actual animation-frame spacing and RSS.
// No game clock access. No hidden game variables. Keep performance and video trials separate.
const fs=require('node:fs'),os=require('node:os')
exports.measure=async (app,p,start,out)=>{
 const initial=await p.evaluate(async()=>{
  const wait=()=>new Promise(r=>requestAnimationFrame(r))
  while(!document.querySelector('#party .plate'))await wait()
  await wait();await wait()
  const canvas=document.querySelector('#view'),gl=canvas.getContext('webgl2')
  const res=[innerWidth,innerHeight],pixels=[canvas.width,canvas.height]
  const device=gl.getExtension('WEBGL_debug_renderer_info')
  const groups={},t0=performance.now()
  let last=null,kind='hud',prior=-100
  function sample(t){
   if(t-prior>120){
    const text=s=>document.querySelector(s)?.innerText?.trim()
    kind=text('#menu')?'reading':text('#scene')?'talking':text('#enemy .plate')&&!text('#help')?'fighting':'travel'
    prior=t
   }
   if(last!==null){
    const ms=Math.round((t-last)*100)/100
    if(ms>0)(groups[kind]??=[]).push(ms)
   }
   last=t
   requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
  window.qaFrameStats=()=>Object.fromEntries(Object.entries({...groups,total:Object.values(groups).flat()}).map(([k,values])=>{
   let a=[...values].sort((x,y)=>x-y),n=a.length,q=u=>a[Math.floor((n-1)*u)]
   return [k,{n,median:q(.50),p95:q(.95),p99:q(.99),peak:q(1),over50:a.filter(x=>x>50).length,over100:a.filter(x=>x>100).length,seconds:+(a.reduce((x,y)=>x+y,0)/1000).toFixed(3)}]
  }))
  return {res,pixels,renderer:device?gl.getParameter(device.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),sinceDocument:t0}
 })
 const system={processor:os.cpus()[0].model,ramGiB:+(os.totalmem()/1073741824).toFixed(1),system:os.version()+' '+os.release(),...initial,launchToHUDms:Date.now()-start}
 const rss=[]
 async function meter(){
  const readings=await app.evaluate(({app})=>app.getAppMetrics().map(m=>[m.type,m.memory.workingSetSize||0]))
  rss.push({at:Date.now()-start,MiB:Math.round(readings.reduce((n,m)=>n+m[1],0)/1024)})
 }
 await meter()
 const timer=setInterval(()=>meter().catch(()=>{}),1500)
 return async()=>{
  clearInterval(timer);await meter()
  const result={...system,capture:!!process.env.FILM,framesMs:await p.evaluate(()=>window.qaFrameStats()),sampledPeakMiB:Math.max(...rss.map(m=>m.MiB)),rss}
  fs.writeFileSync(out,JSON.stringify(result,null,2))
  console.log('Frame samples',result.framesMs,'Summed working sets',result.sampledPeakMiB)
 }
}
