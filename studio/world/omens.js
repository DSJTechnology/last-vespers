import * as T from 'three'
import assert from 'node:assert/strict'
import {warnings} from '../../src/world/omens.js'
import {createWorld} from '../../src/world.js'
import {HALL,DUNGEON} from '../../src/layout.js'
import {cover} from '../../src/world/nav.js'
const make=(key='toll',x=-1,z=-22)=>({key,total:2.8,left:2.8,r:key==='toll'?2.75:2.5,x,z})
const cam=new T.PerspectiveCamera(53,16/9,.055,300)
cam.position.set(-1,2.92,-15)
let normal=0
for(const reduced of [false,true]){
 const scene=new T.Scene(),lights=[],draw=warnings(scene,lights)
 let clock=0,count=0
 const active=()=>scene.children.filter(x=>x.visible)
 const tick=(dt,...hazards)=>{
   clock+=dt
   draw(clock,cam,{reduced,hazards})
   count++
 }
 const h=make()
 tick(0,h)
 const [first]=active()
 const bell=first.getObjectByName('Falling bell')
 const wave=first.getObjectByName('Resonance')
 assert.equal(first.position.z,-22)
 assert.ok(bell.visible&&bell.position.y>2.5)
 assert.equal(wave.material.uniforms.power.value,0)
 for(let j=1;j<=166;j++){
   h.left=h.total-j/60
   tick(1/60,h)
   if(h.left>=.595)assert.ok(bell.position.y>1.98)
   if(h.left<.16)assert.ok(bell.position.y<1.13)
   if(reduced)assert.ok(Math.abs(bell.rotation.z)<1e-5)
   assert.equal(wave.material.uniforms.power.value,0)
 }
 const echo=make('cleave',3.5,-21)
 h.left=-1e-8
 tick(2/60,echo)
 const [strike,lightning]=active()
 assert.ok(strike===first&&lightning)
 assert.ok(bell.position.y<.09 && Math.abs(bell.position.x)+Math.abs(bell.position.z)<.001)
 assert.ok(wave.material.uniforms.power.value>.15)
 assert.ok(!lightning.getObjectByName('Falling bell').visible)
 if(!reduced)normal=lights[0].power
 else assert.ok(lights[0].power<normal*.5)
 tick(.29,echo);assert.ok(!bell.visible&&first.visible)
 tick(.32,echo);assert.ok(!first.visible&&lightning.visible)
 echo.left=1.12
 tick(.2)
 assert.equal(active().length,0)
 const again=make()
 tick(1,again)
 assert.equal(active()[0],first)
 again.left=1.99
 tick(.81,again)
 const y=bell.position.y
 tick(0,again);assert.equal(bell.position.y,y)
 tick(.08)
 assert.equal(active().length,0)
 for(let j=0;j<170;j++){
   let a=make(),b=make('cleave',4.55,-20)
   tick(.2,a,b)
   a.left=b.left=0
   tick(2.9);tick(.7)
   assert.equal(active().length,0)
 }
 assert.equal(scene.children.length,2)
 assert.equal(lights.length,2)
 console.log(reduced?'Reduced':'Full',count,'frames inspected. Warning, synchronized impact, echo, interrupt, pause, 170 double-target casts and pooled cleanup passed.')
}
for(let zone of ['hall','dungeon']){
 const w=createWorld(new T.Scene(),zone)
 const q=zone==='hall'?HALL.bed:DUNGEON.shop
 assert.equal(w.surface(...q),'wood')
 assert.ok(w.walkable(...q))
 if(zone==='hall'){
   assert.ok(w.clear(...HALL.start,...q))
   assert.ok(w.sight(...HALL.start,...q))
   assert.equal(w.walkable(2.72,20.4),false)
 }else{
   assert.ok(w.clear(...DUNGEON.slip,...q))
   assert.ok(w.sight(...DUNGEON.slip,...q))
   for(let [x,z] of cover){
     assert.equal(w.walkable(x,z),false)
     assert.equal(w.walkable(x,z+1.15),true)
     assert.equal(w.clear(x,z-2,x,z+1.15),false)
     assert.equal(w.sight(x,z-2,x,z+1.15),true)
   }
 }
 console.log(zone,'navigation, wood surface and unobstructed sight passed')
 w.dispose()
}

// Exercise the real simulation's expiry tick, cancellation and echo against
// the rendered groups, including a dodge on the last frame before contact.
import {updateDanger} from '../../src/combat/foundry.js'
import {STEP} from '../../src/combat/data.js'
for(const action of ['stay','dodge','stun','death','echo','final stun','final chains','final death']){
 const root=new T.Group(),draw=warnings(root,[]),h=make()
 const p={x:h.x,z:h.z,buffs:[],hp:125},source={id:'caster',buffs:[]}
 const model={hazards:[h],party:[p],enemies:[source],flights:[],p,get:()=>source,forecast:(a,d)=>d,damage:(s,a,d)=>a.hp-=d,ev:()=>{}}
 h.damage=49;h.source=source.id;h.echo=action==='echo'
 draw(0,cam,model)
 for(let i=1;i<=168;i++){
   if(i===157 && action==='stun')source.buffs.push({key:'stun'})
   if(i===157 && action==='death')source.dead=true
   if(i===168 && action==='final stun')source.buffs.push({key:'stun'})
   if(i===168 && action==='final chains')source.buffs.push({key:'chains'})
   if(i===168 && action==='final death')source.dead=true
   if(i===168 && action==='dodge')p.x+=2.751
   updateDanger(model)
   draw(i*STEP,cam,model)
   if(i===167)assert.equal(p.hp,125)
 }
 const interrupted=['stun','death'].includes(action)||action.startsWith('final ')
 if(interrupted)assert.equal(h.cancelled,true)
 assert.equal(p.hp,interrupted||action==='dodge'?125:76)
 const [event,echo]=root.children
 assert.equal(event.visible,!interrupted)
 assert.equal(echo.visible,h.echo)
 if(h.echo){
   assert.equal(model.hazards[0].key,'cleave')
   assert.equal(echo.getObjectByName('Falling bell').visible,false)
   for(let j=1;j<=132;j++){updateDanger(model);draw((j+168)*STEP,cam,model)}
   assert.equal(p.hp,37)
   assert.equal(event.visible,false)
   assert.equal(echo.visible,true)
 }
 console.log('Foundry updateDanger',action,'HP',p.hp,'matched expected impact state')
}
