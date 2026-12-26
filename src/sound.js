// Edits are offsets into the original Sound recordings. No synthesised audio.
import text from '../studio/lines.json'
const cuts={
 cut:[[.13,1.79,3.37],.48,.32],door:[[.55],4.8,.68],linen:[[.83,3.28],.75,.6],spray:[[.01],.95,.9],chorus:[[.06],2.9,3.2],
 steel:[[.54,3.1,5.51],.72,.32], block:[[1.33,2.92,4.47],.64,.74],
 bow:[[.62,3.31],.7,.36],stone:[[.61,.92,1.23,1.53,1.83,2.15,2.48,3.07,3.92,4.22,4.84,5.45],.238,1.03],
 wood:[[.25,.90,1.50,2.11,2.70,3.34,3.97,4.59],.49,.55],
 hammer:[[.43,1.44,2.65,3.35,3.83,4.98],.43,1.9],
 satchel:[[.19,1.83,2.74,5.36],.36,.54],draught:[[.12],.52,.7],
 toll:[[.12],4.6,.62],ward:[[.56],1.65,.38],spell:[[.13],2.16,3],
 rift:[[3.38],2.36,.39],
 cleanse:[[2.16],1.42,.64,'ward'],ivy:[[3.84],1.18,2.2,'ward'],
 bloom:[[2.18],1.57,2.7,'spell'],chain:[[.66],.73,.35,'ward'],fail:[[2.96],.38,.42,'draught'],
 frost:[[2.51],.7,.16,'rift'],hush:[[.22],1.32,.54,'rift']
}
export function sound(settings){
 const ctx=new AudioContext(),bank={},history={},layers={},music=['depths','strife','supper','regent','reunion'],amb=['water','fire'];
 const master=ctx.createGain(),compress=ctx.createDynamicsCompressor(),groups={}
 compress.threshold.value=-10;compress.ratio.value=5;master.connect(compress).connect(ctx.destination)
 for(const k of ['music','effects','voice','room']){groups[k]=ctx.createGain();groups[k].connect(master)}
 function volume(){for(let k in groups)groups[k].gain.setTargetAtTime(settings[k]/100,ctx.currentTime,.08);master.gain.setTargetAtTime(settings.mute?0:.87,ctx.currentTime,.05)}
 volume()
 const names=[...music,...amb,...new Set(Object.entries(cuts).map(([k,v])=>v[3]||k))]
 const load=async k=>{let r=await fetch('assets/audio/'+k+'.ogg');bank[k]=await ctx.decodeAudioData(await r.arrayBuffer());return bank[k]}
 const ready=Promise.all([...names.map(load),...Object.entries(text).flatMap(([id,lines])=>lines.map(async(_,i)=>{let r=await fetch('assets/voice/'+id+i+'.ogg');bank[id+i]=await ctx.decodeAudioData(await r.arrayBuffer())}))]).catch(e=>console.error('Audio',e))
 let last='',vo=null,casting=null,listener={x:0,z:0},rightX=1,rightZ=0;
 function play(k,at,amp=1,rate=1,length=null){
  let cut=cuts[k];if(!cut)return
  let [starts,duration,level,file=k]=cut;if(!bank[file])return
  let i=Math.floor(Math.random()*starts.length)
  if(i===history[k])i=(i+1)%starts.length;history[k]=i
  const node=ctx.createBufferSource(),gain=ctx.createGain(),st=ctx.createStereoPanner()
  node.buffer=bank[file];node.connect(gain).connect(st).connect(groups.effects)
  if(at){let dx=at.x-listener.x,dz=at.z-listener.z,d=Math.hypot(dx,dz)
   st.pan.value=Math.max(-.87,Math.min(.87,(dx*rightX+dz*rightZ)/Math.max(4,d)))
   amp*=1/(1+.08*Math.max(0,d-3))}
  let speed=length?duration/length:rate*(starts.length>1?.98+Math.random()*.04:1),end=duration/speed,now=ctx.currentTime
  node.playbackRate.value=speed;gain.gain.value=0
  gain.gain.linearRampToValueAtTime(level*amp,now+.008)
  gain.gain.setValueAtTime(level*amp,now+end*.72);gain.gain.linearRampToValueAtTime(0,now+end)
  node.start(now,starts[i],duration)
  return ()=>{try{gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setTargetAtTime(0,ctx.currentTime,.016);node.stop(ctx.currentTime+.09)}catch{}}
 }
 function blend(hall,battle,talking,climax,reunion,still){
  let key=[hall,battle,talking,climax,reunion,still].join();if(key===last||[...music,...amb].some(k=>!bank[k]))return;last=key
  for(let k of [...music,...amb]){
   let active=hall?[reunion?'reunion':'supper','fire']:still?['water']:['water',battle?(climax?'regent':'strife'):'depths']
   if(!layers[k]&&active.includes(k)){
    let n=ctx.createBufferSource(),g=ctx.createGain();n.buffer=bank[k];n.loop=true;n.connect(g).connect(groups[music.includes(k)?'music':'room']);g.gain.value=0;n.start();layers[k]=g
   }
   let g=layers[k];if(!g)continue;
   let level={fire:.65,water:.58,strife:.28,supper:.33,depths:.52,regent:.31,reunion:.33}[k]
   g.gain.setTargetAtTime(active.includes(k)?level*(talking?.4:1):0,ctx.currentTime,talking?.11:.45)
  }
 }
 function event(e,a,b){
  if(e.type==='windup'&&['slash','chop','crush','strike'].includes(e.key))play('cut',a,.9,.45/e.total)
  if(e.type==='damage'&&e.key==='frost')play('spray',b,.48)
  if(e.type==='cancel'&&e.source==='priest'){casting?.();casting=null;play('fail',null,.67,.91)}
  if(e.type==='windup'&&e.source==='priest'&&e.total>.05){casting?.();casting=play(e.key==='drink'?'draught':'spell',null,.59,1,e.key==='drink'?.6:e.total)}
  if(e.type==='release'){
   if(e.source==='priest'){
    const spells={ward:'ward',hot:'ivy',quick:'bloom',slow:'bloom',cleanse:'cleanse',choir:'bloom',bless:'ward',bolt:'rift',bell:'toll',chains:'chain',flower:'ivy',rez:'bloom'}
    if(spells[e.key])play(spells[e.key],b,.88,({slow:.82,quick:1.2,choir:.71,bless:1.26,rez:.65})[e.key]||1)
    if(e.key==='choir')play('chorus',null,.95,.91)
   }else if(e.key==='shot')play('bow',a,1.43)
   else if(['frost','control','curse'].includes(e.key))play('frost',a,.95,e.key==='curse'?.78:1.2)
   else if(['pulse','toll','shatter'].includes(e.key))play('toll',a,1,.78)
  }
  if(e.type==='damage'&&['strike','chop','slash','crush','cleave','shot'].includes(e.key)){
   const shield=e.blocked||e.absorbed>0;
   play(shield?'block':'steel',b,shield?1:.77,e.key==='crush'?.79:1)
   if(shield)play('steel',b,.6,.87)
  }
  if(e.type==='hazard')play('hush',e,.59)
  if(e.type==='consume')play(e.key==='bread'?'satchel':'draught')
  if(e.type==='fall')play('toll',b,.9,.68)
  if(e.type==='victory')play('satchel')
 }
 function quiet(){if(vo){vo.stop();vo=null}}
 function speak(id,line,optional=false){
  if(id==='duelist')return 0
  let index=text[id]?.indexOf(line),clip=bank[id+index]
  if(!optional)quiet()
  if(!clip)return
  quiet();let n=ctx.createBufferSource();n.buffer=clip;n.connect(groups.voice);n.start();vo=n;n.onended=()=>{if(vo===n)vo=null};return clip.duration
 }
 function stop(){casting?.();casting=null;quiet()}
 return {ctx,ready,volume,speak,quiet,play,blend,event,stop,wake(){ctx.resume()},listen(p,yaw){listener=p;rightX=Math.cos(yaw);rightZ=Math.sin(yaw)}}
}
