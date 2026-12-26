import voiceLines from '../studio/lines.json'
import * as T from 'three'
import {face,dist,set,byId,clamp} from './util.js'
const V=(...args)=>new T.Vector3(...args)
const heights={priest:1.59,tank:1.76,mage:1.62,duelist:1.54,ranger:1.65,merchant:1.56,trainee:1.59,smith:1.73,cook:1.55}
export function scenes(g){
 const root=byId('scene'),actor=id=>g.people().find(a=>a.id===id)||g.c.p
 let saved=null,focus=null,framing=null,past=null
 function run(lines,options=[],after=null,required=false){
  if(!g.talk){
   g.release();g.c.cancel();saved=new Map(g.people().map(a=>[a,[a.yaw,a.mood]]))
   past={eye:g.v.cam.position.clone(),rot:g.v.cam.quaternion.clone()};focus=null;framing=null
  }
  const voiced=lines.every(([id,t])=>!actor(id)?.reserve&&id!=='duelist'&&voiceLines[id]?.includes(t))
  g.audio.quiet?.();g.talk={lines,options,after,required,index:0,voiced};line()
 }
 function line(){
  let t=g.talk,[id,text,mood='neutral',other='priest']=t.lines[t.index],a=actor(id),b=actor(other)
  t.speaker=id;t.listener=other;t.text=text;t.name=a.name;t.progress=0;t.done=false;t.last=t.index===t.lines.length-1
  if(a===b)b=g.c.party[1]
  for(let v of g.people()){
   if(v.npc||v.friendly){
    v.mood=v===a?mood:'neutral'
    if(!v.seated&&!v.dead&&dist(v,a)<4.7&&v!==a&&!v.npc)v.yaw=face(v,a)
    if(!v.npc){v.moving=false;v.speed=0}
   }
  }
  if(!a.seated)a.yaw=face(a,b);if(!b.seated)b.yaw=face(b,a)
  if(t.lines[t.index][4]==='bell')g.audio.play('toll',null,.61,1.43)
  t.started=g.time;t.duration=t.voiced?g.audio.speak?.(id,text)||0:0;t.until=g.time+t.duration
  if(id!==focus||g.altar){
   const phi=a.yaw,h=heights[id]||1.59
   const places=[]
   for(let off of [.55,-.55,.92,-.92,1.25,-1.25,.25,-.25]){
    let an=phi+off,r=2.34
    let pivot=V(a.x,h-.08,a.z),want=V(a.x+Math.sin(an)*r,h+.03,a.z+Math.cos(an)*r)
    let camera=g.w.cameraLimit(pivot,want)
    let score=camera.distanceTo(pivot)-Math.abs(off)*.35
    for(let m of g.people()){
     if(m===a||m.dead)continue
     let near=(m.x-a.x)*Math.sin(an)+(m.z-a.z)*Math.cos(an)
     let side=Math.abs((m.x-a.x)*Math.cos(an)-(m.z-a.z)*Math.sin(an))
     if(near>.01&&near<r+.3&&side<.47+.13*near)score-=2.6
    }
    let side=off>0?-1:1
    let aim=V(a.x+side*.32*Math.cos(an),h-.35,a.z-side*.32*Math.sin(an))
    places.push({eye:camera,aim,score})
   }
   framing=places.sort((a,b)=>b.score-a.score)[0]
   if(a.seated){
    let near=a.z> -9.6,side=a.x> -5?-1:1
    let [width,depth,height,bias,level,off]=({
     merchant:[.65,1.645,1.419,.214,.94,.055],
     tank:t.last?[.943,1.682,1.556,.54,.949,.086]:[1.169,2.106,1.623,1.169,.871,.036],
     duelist:[1.279,1.623,1.454,.241,.926,.071],ranger:[.462,1.673,1.491,.111,.923,.073],mage:[1.023,1.694,1.544,.441,.912,.064]
    })[id]
    framing={eye:V(a.x+side*width,height,a.z+(near?-depth:depth)),aim:V(a.x+side*bias,level,a.z+(near?-off:off))}
   }
   if(g.altar){
    const shots={
     mage:[[53.56,1.66,-76.05],[53.09,1.28,-78.17]],
     duelist:[[53.15,1.61,-76.42],[55.48,1.26,-76.96]],
     ranger:[[53.58,1.70,-76.17],[53.63,1.30,-73.96]],
     tank:[[53.06,1.77,-76.24],[54.49,1.35,-74.25]]
    }
    const [eye,aim]=shots[id]
    framing={eye:V(...eye),aim:V(...aim)}
    for(let a of g.c.party){let model=g.v.actors.get(a.id);if(model)model.dir=a.yaw}
   }else if(id==='tank'&&/^(Give me your hand|It’s shaking)/.test(t.text)){
    const angle=phi-.923,aim=V((a.x+b.x)*.5,1.397,(a.z+b.z)*.5)
    const eye=g.w.cameraLimit(aim,V(a.x+Math.sin(angle)*1.906,1.68,a.z+Math.cos(angle)*1.906))
    if(eye.distanceTo(aim)>1.18)framing={eye,aim}
   }
   framing.from=focus||a.seated||g.altar?null:past;framing.at=g.time;focus=id
  }
  root.innerHTML='<div id="letters" class="'+(g.settings.large?'large':'')+'"><div class="speaker">'+t.name+'</div><div class="lineText"></div><div class="options"></div></div>'
  update(0)
 }
 function update(dt){
  const t=g.talk;if(!t)return
  const node=root.querySelector('.lineText')
  if(!t.done)t.progress+=dt*(t.duration&&g.settings.cps===38?t.text.length/Math.max(.6,t.duration-.24):(g.settings.cps||10000))
  if(g.settings.cps===0||t.progress>=t.text.length)t.done=true
  let msg=t.done?t.text:t.text.slice(0,Math.floor(t.progress))
  if(node.textContent!==msg)node.textContent=msg
  let buttons=t.done&&t.last&&t.options.length?t.options.map(([name],i)=>'<button data-choice="'+i+'"><kbd>'+(i+1)+'</kbd> '+name+'</button>').join(''):'<button data-choice="-1">'+(t.done?t.last?'Continue':'Next':'Reveal')+' &nbsp; ›</button>'
  set(root.querySelector('.options'),buttons)
 }
 function stop(){
  if(!g.talk)return
  for(let [a,[yaw,mood]] of saved){a.yaw=yaw;a.mood=mood}
  g.audio.quiet?.();g.talk=null;root.innerHTML='';g.release()
 }
 function advance(n=-1){
  let t=g.talk;if(!t)return
  if(!t.done){t.done=true;update(0);return}
  if(!t.last){if(n===-1){t.index++;line()}return}
  const opt=t.options[n]
  if(t.options.length&&!opt)return
  if(opt){let fn=opt[1];fn();if(g.talk!==t)return}
  stop();t.after?.();g.save?.()
 }
 function key(k){
  if(k==='Escape'){if(!g.talk.required)stop();else advance();return}
  if(['Space','Enter','KeyE'].includes(k))advance()
  if(/^Digit[1-9]$/.test(k)&&g.talk.done&&g.talk.last)advance(+k.slice(-1)-1)
 }
 root.addEventListener('click',e=>{let b=e.target.closest('[data-choice]');advance(b?+b.dataset.choice:-1)})
 function camera(cam){
  if(!framing||!g.talk)return
  let {eye,aim,from,at}=framing
  const u=clamp((g.time-at)/.38,0,1)
  cam.position.copy(eye);cam.lookAt(aim)
  if(from&&!g.settings.reduced){let ease=1-u*u*(3-2*u);cam.position.lerp(from.eye,ease);cam.quaternion.slerp(from.rot,ease)}
 }
 return {run,advance,key,camera,stop,update}
}
