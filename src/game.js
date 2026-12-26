import {replacement} from './house.js'
import {field} from './field.js'
import {sound} from './sound.js'
import {view} from './view.js'
import {createCombat,SPELLS} from './combat.js'
import {hud,spell} from './hud.js'
import {HALL,DUNGEON} from './layout.js'
import {roles,byId,dist,delta,npcs,clamp,pos,face} from './util.js'
import {journey,stats} from './estate.js'
import {menus} from './menus.js'
import {compass} from './needle.js'
import {startAside} from './watch.js'
import {chapter} from './chapter.js'
const ledger=window.ledger
const settings={cps:38,hover:true,each:Array(8).fill(true),keys:Array.from({length:8},(_,i)=>'Digit'+(i+1)),room:60,music:62,effects:78,voice:92,sensitivity:1,render:1,...ledger.read('settings')}
let g={settings,time:0,mx:-1,my:-1,target:'tank',enemy:null,hover:null,orbit:false,menu:null,talk:null,keys:new Set(),v:null,s:null,y:0,vy:0,vx:0,vz:0,stride:0,staff:[],ui:null,wheel:null}
g.people=()=>[...g.c.party,...g.c.enemies,...g.staff]
g.foe=()=>{if(g.noFoe&&g.noFoe===g.c.active+':'+g.c.pack)return null;let e=g.c.get(g.enemy);if(!e||e.dead||g.c.active&&!e.active||dist(e,g.c.p)>30)e=g.c.nearest();return e&&dist(e,g.c.p)<29?e:null}
g.field=field(g);g.audio=sound(settings);g.ui=hud(g);g.v=view(g);Object.assign(g,{init,release});chapter(g);compass(g);Object.assign(g,menus(g));if(settings.full)ledger.display(true)
function emit(e){
 let c=g.c,a=c.get(e.source),b=c.get(e.target)
 g.audio.event(e,a,b);g.v.fx.emit(e,a,b)
 if(e.type==='windup'&&['toll','pulse','shatter'].includes(e.key))g.w?.peal?.(g.time)
 if(e.type==='retry'){g.ui.clear();g.ui.toast('Rallied · choose when to approach again')}
 if(e.type==='error'||e.type==='cancel'&&e.source==='priest')g.ui.err(e.text==='Interrupted'?((spell(e.key)?.name||({drink:'Drink',bread:'Rest'})[e.key]||'Cast')+' cancelled'):e.text)
 if(e.type==='bark'||e.type==='order'){g.ui.bark(a.name,(e.status?e.status.toUpperCase()+' · ':'')+e.text);if(!a.reserve&&a.role!=='duelist')g.audio.speak(a.id,e.text,true)}
 if(e.type==='trust')g.field.trust(b,e)
 if(e.type==='damage'&&b?.role==='tank')b.struck=true
 if(e.type==='damage'&&b.friendly)g.ui.pop(b,e.amount?'−'+Math.ceil(e.amount):'Block',e.amount?'#ffb199':'#94dbff')
 if(e.type==='release'&&e.key==='cleanse'&&b?.friendly){b.cleansed=g.time+1.65;g.ui.absolved(b)}
 if(e.type==='heal'&&e.amount>=.9999999)g.ui.pop(b,'+'+Math.floor(e.amount+.0000001),'#91ffd6')
 if(e.type==='fall')g.ui.toast(b.name+' fell')
 if(e.type==='victory')g.ui.toast('The way is clear')
 if(e.type==='wipe')g.ui.bark('The company has fallen','Press E to rally at the last safe approach')
 if(e.type==='phase')g.ui.bark(a.name,e.text)
 g.event?.(e,a,b)
}
function init(s){
 g.release();g.ui.clear();g.field.reset();g.align=null;g.altar=null;g.s=s;g.hall=s.zone==='hall';g.menu=g.talk=null;g.v.init()
 Object.assign(g,{target:'tank',enemy:null,hover:null,y:0,vy:0,vx:0,vz:0,staff:[]})
 g.c=createCombat({...s,stats:stats(s),hall:g.hall,packs:DUNGEON.packs,world:g.w,emit})
 if(s.snap)g.c.restore(s.snap)
 if(g.hall){
  for(let [role,name] of Object.entries(npcs))g.staff.push({id:role,role,name,npc:true,phase:Math.random()})
  if(s.reserve)Object.assign(g.staff.find(a=>a.id==='trainee'),{name:replacement(s),bench:s.reserve})
  for(let a of [...g.c.party.slice(1),...g.staff]){let anchor=(s.ending&&HALL.home?.[a.role])||HALL[a.role];Object.assign(a,pos(anchor));a.yaw=anchor[2]}
 }else{const [x,z,yaw]=DUNGEON.shop;g.staff.push({id:'hawker',name:'Vale',role:'hawker',x,z,yaw,npc:true,phase:0,doing:'work'})}
 g.audio.stop();g.arrive()
}
function hover(){
 g.hover=null;g.overSlot=g.overUse=null;g.under=g.tool=null
 if(g.orbit||g.mx<0||g.menu||g.talk||g.wheel)return
 let el=document.elementFromPoint(g.mx,g.my)?.closest('[data-ally],[data-slot],[data-use],[data-foe],[data-cmd],[data-other]')
 if(el){g.tool=el;g.under=g.c.get(el.dataset.foe);g.hover=g.c.get(el.dataset.ally);g.overSlot=el.dataset.slot;g.overUse=el.dataset.use}
 else {g.under=g.v.pick(g.mx,g.my);if(g.under?.friendly)g.hover=g.under}
}
function cast(i,click=false){
 hover();let key=g.s.bar[i],s=spell(key),a=g.c.get(g.target)||g.c.p
 if(s.target==='enemy')a=g.foe()
 else if(!click&&settings.hover&&settings.each[i]&&g.hover)a=g.hover
 g.c.use(key,a?.id)
}
function use(k){g.c.use(k,(settings.hover&&g.hover?g.hover.id:g.target))}
function release(){g.movingAlly=null;g.secondary=null;g.keys.clear();g.orders?.finish(false);g.orbit=false;if(document.pointerLockElement)document.exitPointerLock();g.wheel=null}
function move(e){g.mx=e.clientX;g.my=e.clientY}
document.addEventListener('contextmenu',e=>e.preventDefault())
addEventListener('mousedown',e=>{
 g.audio.wake();move(e)
 if(g.talk||g.menu||g.c.wiped||g.staged())return
 if(g.wheel){g.orders.finish(e.button===0);return}
 hover()
 if(g.movingAlly){let who=g.movingAlly;g.movingAlly=null;if(e.button===0&&!g.tool)g.c.order('move',who,null,g.v.point(g.mx,g.my));return}
 if(e.button===1){e.preventDefault();g.orders.start();return}
 if(e.button===2){g.secondary=g.under&&!g.under.npc&&!g.under.friendly?{id:g.under.id,t:performance.now(),d:0}:null;g.orbit=true;byId('view').requestPointerLock().catch(()=>{});return}
 hover()
 if(e.button===0){
  if(g.tool?.dataset.cmd){g.field.execute(g.tool.dataset.cmd);return}
  if(g.tool?.dataset.other)return
  if(g.hover)g.target=g.hover.id
  else if(g.overSlot!=null){if(e.shiftKey)g.bindSlot(+g.overSlot);else cast(+g.overSlot,true)}
  else if(g.overUse)use(g.overUse)
  else if(g.under&&!g.under.npc){g.noFoe=null;g.enemy=g.under.id;if(e.shiftKey||e.detail===2)g.field.execute('focus')}
  else {g.target=null;g.enemy=null;g.noFoe=g.c.active+':'+g.c.pack}
 }
})
addEventListener('mouseup',e=>{if(e.button===1&&g.wheel)g.orders.finish();if(e.button===2){let pick=g.secondary;g.secondary=null;if(pick&&pick.d<6&&performance.now()-pick.t<285&&g.c.active&&!g.menu&&!g.talk){g.enemy=pick.id;g.noFoe=null;g.c.wand?.(g.c.wandTarget===pick.id?null:pick.id)}g.orbit=false;if(document.pointerLockElement)document.exitPointerLock()}})
addEventListener('mousemove',e=>{
 if(g.wheel){g.orders.move(e);return}
 if(g.orbit){
  if(g.secondary)g.secondary.d+=Math.hypot(e.movementX,e.movementY)
  g.align=null;g.v.yaw+=e.movementX*.0033*settings.sensitivity
  g.v.pitch=clamp(g.v.pitch+e.movementY*.003*settings.sensitivity,-.08,1.15)
 }else move(e)
})
addEventListener('wheel',e=>{if(g.wheel){g.orders.cycle(Math.sign(e.deltaY));return}if(!g.menu&&!g.talk)g.v.zoom=clamp(g.v.zoom+Math.sign(e.deltaY)*.64,2.5,11)})
const moving=['KeyW','KeyS','KeyA','KeyD']
addEventListener('keydown',e=>{
 g.audio.wake();let k=e.code,c=g.c
 if(k==='Tab'&&!g.menu||k==='Space'||k==='AltLeft'||k.startsWith('F'))e.preventDefault()
 if(e.repeat)return
 if(g.menu){g.menuKey?.(k);return}
 if(g.talk){g.scene.key(k);return}
 if(g.staged())return
 if(g.wheel){if(k==='Escape')g.orders.finish(false);else if(k==='Tab')g.orders.cycle(e.shiftKey?-1:1);else if(k.startsWith('Arrow'))g.orders.select(k==='ArrowUp'||k==='ArrowLeft'?-1:1);else if(k==='KeyC'||k==='Enter')g.orders.finish();return}
 if(g.movingAlly&&k==='Escape'){g.movingAlly=null;return}
 if(!c.wiped&&e.altKey&&/^Digit[1-5]$/.test(k)){g.field.execute(['special','focus','move','hold','regroup'][+k.slice(-1)-1]);return}
 if(k==='KeyZ'){
  const p=c.p,foe=c.active&&g.foe(),to=foe||g.compass.current()
  const at=foe||g.compass.point(p,to)
  g.align={yaw:Math.atan2(at.x-p.x,p.z-at.z),left:.35}
  return
 }
 if(k==='KeyK'){startAside(g);return}
 if(k==='KeyM'){g.compass.toggle();return}
 if(k==='KeyC'){g.orders.start(true);return}
 if(k==='KeyE'){if(!c.wiped)g.interact();else c.retry();return}
 if(k==='Escape'&&!c.cast&&!c.queue){g.open('pause');return}
 if(k==='F5'&&e.ctrlKey){if(c.active||c.cast||c.wiped||g.y>0)g.ui.err('Wait for safe ground to save.');else if(ledger.read('manual'))g.open('overwrite');else if(g.save('manual'))g.ui.toast('Journal saved');return}
 if(k==='F9'){if(ledger.read('manual'))g.open('reload');else g.ui.err('No manual save yet.');return}
 let nav={KeyI:'bag',KeyB:'spells',KeyJ:'journal',KeyN:'map',KeyL:'gifts',KeyH:'guide'}
 if(nav[k]){g.open(nav[k]);return}
 if(c.wiped){if(k==='KeyE')c.retry();return}
 g.keys.add(k);let i=settings.keys.indexOf(k)
 if(moving.includes(k)){c.cancel();c.p.moving=true}
 else if(k==='Space'&&g.y===0&&g.vy===0){c.cancel();g.vy=5.92;c.p.moving=true}
 else if(k==='Escape'||k==='KeyX')c.cancel()
 else if(/^F[1-5]$/.test(k))g.target=roles[+k[1]-1]
 else if(k==='Tab'){g.noFoe=null;let list=c.enemies.filter(a=>!a.dead&&dist(c.p,a)<29&&(!c.active||a.active));g.enemy=list[(list.indexOf(g.foe())+1)%list.length]?.id}
 else if(i>=0)cast(i)
 else if(k==='KeyR')use('rez')
 else if(k==='KeyV')use('drink')
 else if(k==='KeyT')use('tonic')
 else if(k==='KeyQ')use('potion')
 else if(k==='KeyG')use('bread')
})
addEventListener('keyup',e=>g.keys.delete(e.code))
function unattended(){
 release()
 if(g.c&&!g.menu&&!g.talk&&!g.staged()&&!g.c.wiped){
  if(!g.c.active&&!g.c.cast&&g.y===0)g.save()
  g.open('pause')
 }
}
addEventListener('blur',unattended)
ledger.onRest?.(unattended)
function tick(dt){
 let c=g.c,p=c.p,v=g.v,has=k=>+g.keys.has(k)
 let manual=has('ArrowRight')-has('ArrowLeft')
 if(manual)g.align=null
 if(g.align){
  const r=settings.reduced?1:Math.min(1,dt*12)
  v.yaw+=delta(g.align.yaw-v.yaw)*r;v.pitch+=((g.hall?.325:.27)-v.pitch)*r
  if((g.align.left-=dt)<=0||settings.reduced)g.align=null
 }
 v.yaw+=manual*2.1*dt
 let F=has('KeyW')-has('KeyS'),S=has('KeyD')-has('KeyA'),d=Math.hypot(S,F),a=v.yaw,sp=(has('ShiftLeft')?2.05:5.35)/Math.max(1,d)
 let dx=(Math.sin(a)*F+Math.cos(a)*S)*sp,dz=(-Math.cos(a)*F+Math.sin(a)*S)*sp
 let blend=g.y?.095:d?.225:.37
 g.vx+=(dx-g.vx)*blend;g.vz+=(dz-g.vz)*blend
 if(!d&&Math.hypot(g.vx,g.vz)<.08)g.vx=g.vz=0
 const x=p.x,z=p.z
 let q=g.w.constrain(p.x+g.vx*dt,p.z+g.vz*dt)
 if(!g.hall)q=g.barrier(q.x,q.z)
 if(g.hall)for(let a of g.people().slice(1)){let gap=dist(q,a);if(gap<.79){let an=face(a,q);q=g.w.constrain(a.x+Math.sin(an)*.79,a.z+Math.cos(an)*.79)}}
 p.x=q.x;p.z=q.z
 g.vy-=(g.vy<0?19.5:16.8)*dt;g.y+=g.vy*dt
 if(g.y<=0){if(g.vy< -3)g.audio.play(g.w.surface?.(p.x,p.z)||(g.hall?'wood':'stone'),null,1.6,.83);g.y=g.vy=0}
 p.speed=Math.hypot(x-p.x,z-p.z)/dt;p.moving=!!d||!!g.y
 if(d)p.yaw=Math.atan2(dx,dz)
 else if(c.cast){let recipient=c.cast.key==='choir'||c.cast.key==='flower'?g.foe()||c.party[1]:c.get(c.cast.target);if(recipient&&recipient!==p&&dist(p,recipient)>.45)p.yaw=face(p,recipient)}
 g.s.minutes+=dt/60
 c.tick(dt)
}
let last=performance.now(),acc=0
function frame(now){
 if(g.traveling){last=now;requestAnimationFrame(frame);return}
 let dt=clamp((now-last)*.001,0,.12);last=now
 if(!g.menu)g.time+=dt;acc+=dt
 while(acc>=1/60){if(!g.menu&&!g.talk&&!g.c.wiped)tick(1/60);acc-=1/60}
 g.update(dt);g.v.update(g.menu?0:dt);hover();g.ui.update();g.render();g.compass.update();g.audio.blend(g.hall,g.c.active,!!g.talk,g.c.pack===7,!!g.s.ending,g.c.cleared.has(7)&&!g.c.active)
 requestAnimationFrame(frame)
}
init(ledger.read('journey')||journey());g.sign(g.hall?'The Fifth Table':'The Foundry','XI   /   THE NAMES UNDER BRASS');requestAnimationFrame(frame)
setTimeout(()=>{if(!g.traveling)byId('load').style.opacity=0},380)
console.log('Last Vespers',__BUILD__)

