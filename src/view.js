import * as T from 'three'
import {caches} from './finds.js'
import {prayers} from './prayers.js'
import {createWorld} from './world.js'
import {createActor} from './cast.js'
import {byId,dist,delta,face,clamp,lerp,element,roles} from './util.js'
const vec=(x,y,z)=>new T.Vector3(x,y,z),up=vec(0,1,0)
function seal(color,width=.025){
 const m=new T.Mesh(new T.RingGeometry(1-width,1,72),new T.MeshBasicMaterial({color,transparent:true,opacity:.94,depthWrite:false,side:T.DoubleSide,toneMapped:false}))
 m.rotation.x=-Math.PI/2;return m
}
export function view(g){
 const gl=new T.WebGLRenderer({canvas:byId('view'),antialias:true,powerPreference:'high-performance'})
 gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.05;gl.outputColorSpace=T.SRGBColorSpace
 const cam=new T.PerspectiveCamera(53,1,.055,300),ray=new T.Raycaster(),flat=new T.Plane(up,0)
 const v={cam,gl,scene:null,actors:new Map(),yaw:0,pitch:.325,zoom:6,frames:[],hazards:new Map(),effects:[],aim:null}
 v.fx=prayers(v,g);const chests=caches(g)
 function resize(){
  gl.setPixelRatio(Math.min(1.75,devicePixelRatio)*(g.settings.render||1));gl.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  g.scale=Math.min(innerWidth/1440,innerHeight/810)
  Object.assign(byId('screen').style,{width:innerWidth/g.scale+'px',height:innerHeight/g.scale+'px',transform:'scale('+g.scale+')'})
 }
 addEventListener('resize',resize);resize()
 function init(){
  chests.reset()
  for(let m of [v.gold,v.mint,v.red,...Array.from(v.hazards.values()).flatMap(o=>o.children)])if(m){m.geometry.dispose();m.material.dispose()}
  for(let a of v.actors.values())a.dispose();g.w?.dispose();v.scene?.clear();v.actors.clear();v.hazards.clear();v.effects.length=0
  v.scene=new T.Scene();v.fx.reset();g.w=createWorld(v.scene,g.s.zone)
  v.fill=new T.PointLight(0xffdfcc,0,5,2);v.scene.add(v.fill)
  v.gold=seal(0xffce6c,.065);v.mint=seal(0x80fff1,.04);v.red=seal(0xff7352,.038)
  v.scene.add(v.gold,v.mint,v.red)
  v.high=0;v.yaw=g.s.yaw||0;v.pitch=g.hall?.325:.27;v.zoom=g.hall?6:7.32
 }
 function project(x,y,z){
  const n=vec(x,y,z).project(cam);if(n.z>1||n.z< -1)return null
  return {x:(.5+.5*n.x)*innerWidth,y:(.5-.5*n.y)*innerHeight}
 }
 function pick(x,y){
  let found=null,best=2.4;
  for(let a of g.people()){
   if(!v.actors.get(a.id)?.root.visible||a.dead&&!a.friendly)continue
   let top=project(a.x,a.dead?.52:a.boss?3.2:1.96,a.z),low=project(a.x,0,a.z);if(!top||!low)continue
   let w=clamp((low.y-top.y)*.27,17,125)
   let score=Math.hypot((x-top.x)/w,(y-clamp(y,top.y,low.y))/w)
   if(score<1.2&&score<best){found=a;best=score}
  }
  return found
 }
 function point(x,y){ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},cam);let h=ray.ray.intersectPlane(flat,vec())
  return h&&dist(g.c.p,h)<55?g.w.constrain(h.x,h.z):{x:g.c.p.x,z:g.c.p.z}}
 function update(dt){
  const c=g.c,p=c.p,yaw=v.yaw,pitch=v.pitch,time=g.time;
  // Give the tall crown space below the cast bar when the company closes in.
  const sovereign=c.enemies.find(a=>a.role==='sovereign'&&!a.dead)
  let demand=sovereign?clamp((22-dist(sovereign,p))/10,0,1):0
  v.high+=(demand-v.high)*(g.settings.reduced?1:1-Math.exp(-4*dt))
  let reach=v.zoom+.62*v.high
  const pivot=vec(p.x,(g.hall?1.04:.765)+g.y*.46+.42*v.high,p.z),len=reach*Math.cos(pitch)
  let requested=pivot.clone().add(vec(-Math.sin(yaw)*len,reach*Math.sin(pitch),Math.cos(yaw)*len))
  let dest=g.w.cameraLimit(pivot,requested)
  cam.position.copy(dest);cam.rotation.order='YXZ';cam.rotation.set(-pitch-(g.hall?.028:.04)+v.high*.088,-yaw,0)
  if(g.talk)g.dialogueCamera?.(cam,dt)
  cam.updateMatrixWorld()
  v.fill.position.copy(cam.position).add(vec(-.23,.65,0));v.fill.intensity=g.talk?(g.hall?.93:3.85):0
  const atBell=g.talk?.speaker==='merchant'&&g.s.last?.kept&&c.party[1].seated
  const isRing=atBell&&g.talk.lines[g.talk.index][4]==='bell'
  const liftBell=atBell&&g.talk.text.startsWith('Let me ring it')
  const age=g.talk?time-g.talk.started:0
  const bellPose=liftBell?clamp(age/.8,0,1):isRing?clamp(1-(age-.86)/.9,0,1):0
  const bellRing=isRing&&age<.46?Math.sin(Math.PI*age/.46)**2:0
  const brace=c.enemies.some(e=>e.action?.target==='tank'&&!e.action.hit&&e.action.windup-e.action.t<=.42)
  for(let a of g.people()){
   let actor=v.actors.get(a.id)
   if(dist(a,p)>46||(!a.friendly&&a.dead&&a.deathTime!=null&&time-a.deathTime>8)){
    if(actor)actor.root.visible=false;continue
   }
   if(!actor){actor=createActor(a.bench||a.role,a.reserve);actor.dir=a.yaw;v.actors.set(a.id,actor);v.scene.add(actor.root)}
   if(a===p&&!g.talk){let d=cam.position.distanceTo(pivot);v.hidden=d<(v.hidden?1.48:1.15)}else if(a===p)v.hidden=false
   actor.root.visible=!(a===p&&v.hidden||g.talk?.private&&a.friendly&&a!==p&&a.id!==g.talk.private)
   const d=delta(a.yaw-actor.dir),r=1-Math.exp(-dt*(a===p?(g.y?8:12):a.dashing?22:11));actor.dir+=d*r
   let act=a.action,action=a.moving?'run':'idle',pr=0
   if(a.npc||a.doing){action=a.doing||'work';pr=(time*.44+a.phase)%1}
   if(act){action=a===p?(act.key==='drink'?'drink':act.hit?'heal':'cast'):'attack';pr=a===p?(act.hit?(act.progress-.65)/.35:act.progress/.65):act.progress}
   if(a.block>0&&!act){action='block';pr=1-a.block/.38}
   if(a===p&&g.y>0)action='jump'
   if(a.dead){if(a.deathTime==null)a.deathTime=time;action='down';pr=clamp((time-a.deathTime)*1.4,0,1)}else a.deathTime=null
   let speaking=g.talk?.speaker===a.id
   if(g.talk&&(speaking||a.friendly&&!a.dead||g.talk.listener===a.id))action=speaking?'talk':'listen'
   actor.root.position.set(a.x,a===p?g.y:0,a.z);actor.root.rotation.y=actor.dir+Math.PI
   let listener=a.seated&&g.people().find(m=>m.id===g.talk?.speaker)
   let gaze=listener&&listener!==a?delta(face(a,listener)-a.yaw):null
   const examineHand=(a===p||a.role==='tank')&&g.talk?.speaker==='tank'&&/^(Give me your hand|It’s shaking)/.test(g.talk.text)
   actor.update(dt,{rest:a.rest,restProgress:a.restProgress,inspect:a.inspect,dashing:a.dashing,dashProgress:a.dashProgress,wandPhase:a.wandPhase,bellPose:a.id==='merchant'?bellPose:0,bellRing:a.id==='merchant'?bellRing:0,examineHand,handDistance:examineHand?dist(c.p,c.party[1]):null,lookAt:gaze,impact:!!a.struck,combat:c.active&&(a.friendly||a.active),phase:a.phase||1,seated:!!a.seated,speed:a.speed||0,time,action,charm:g.s.worn[a.id]?.[4],hall:g.hall,dinner:g.hall&&!!g.s.ending,brace:a.role==='tank'&&brace,spell:act?.key,reach:act&&c.get(act.target)?dist(a,c.get(act.target)):null,intoShield:act?.target==='tank'&&(brace||c.party[1].block>0),onStep:a===p?()=>g.audio.play(g.w.surface?.(p.x,p.z)||(g.hall?'wood':'stone'),p):null,progress:clamp(pr||0,0,1),mood:a.mood||'neutral',turn:d*r/(dt||.016),strafe:a.speed>.4?Math.sin(actor.dir-a.yaw):0,backwards:a.speed>.4&&Math.cos(actor.dir-a.yaw)<0,air:a===p&&g.y?g.vy:null,talk:speaking&&(!g.talk.done||g.time<g.talk.until),hit:clamp((a.hit||0)/.24,0,1)})
   a.struck=false
  }
  const coin=v.actors.get('merchant')?.bellGrip
  const lifted=bellPose&&coin?{loc:coin.getWorldPosition(vec()),bellPose,bellRing}:null
  g.w.update(time,cam,p,dt,{hazards:c.hazards,reduced:g.settings.reduced,lifted,talking:!!g.talk,lift:g.altar?.start!=null?time-g.altar.start:null,wrapped:!!g.s.flags.kept,keepsake:g.s.flags.keepsake,effects:g.s.flags.effects,phase:c.enemies.find(e=>e.role==='sovereign')?.phase||1,victory:c.cleared.has(7),relic:!!g.s.flags.side,home:!!g.s.ending,kept:!!g.s.last?.kept});g.audio.listen(p,yaw)
  function target(m,a,size){m.visible=!!a&&!g.talk;if(m.visible){m.position.set(a.x,.03,a.z);m.scale.setScalar(size)}}
  target(v.gold,c.get(g.target),.64);target(v.mint,g.hover,.72);target(v.red,g.foe(),1.06)
  for(let [h,o] of v.hazards)if(!c.hazards.includes(h)){v.scene.remove(o);v.hazards.delete(h);for(let m of o.children){m.geometry.dispose();m.material.dispose()}}
  for(let h of c.hazards){
   let o=v.hazards.get(h);if(!o){o=new T.Group();o.add(seal(0xff583a,.04),seal(0xff4b32,1),seal(0xffb276,.025));o.children[1].material.opacity=.18;v.scene.add(o);v.hazards.set(h,o)}
   o.position.set(h.x,.046,h.z);o.scale.setScalar(h.r);o.children[2].scale.setScalar(1-h.left/h.total)
  }
  chests.update();v.fx.draw(g.menu||g.talk?0:dt);gl.render(v.scene,cam)
 }
 return Object.assign(v,{resize,init,update,project,pick,point})
}

