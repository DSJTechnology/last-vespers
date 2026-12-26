import * as T from 'three'
import {inventory,remember,equip,chapters} from './estate.js'
import {dist} from './util.js'
export function take(g,drop,who=null,auto=false){
 const bag=g.s.spoils||[],ix=bag.indexOf(drop)
 if(ix<0)return false
 bag.splice(ix,1)
 const name=inventory[drop.item][0]
 g.s.bag.push(drop.item)
 let note=who?equip(g,who,g.s.bag.length-1):name+(auto?' · Collected by the company':' · In the satchel')
 if(!who)g.audio.play('satchel',null,.77)
 remember(g,chapters[drop.pack]+'   /   '+note)
 g.ui.toast(note);if(g.loot===drop)g.loot=null
 return true
}
export function salvage(g,all=false){
 for(let drop of [...(g.s.spoils||[])])if(all||dist(drop,g.c.p)>22)take(g,drop,null,true)
}
export function finds(g,place){
 salvage(g)
 for(let drop of g.s.spoils||[]){
  const item=inventory[drop.item][0]
  place(drop,item,()=>{g.loot=drop;g.open('loot')},6.5,'Loot · '+item,'quest')
 }
}
export function caches(g){
 const pieces=new Map()
 function destroy(m){m.removeFromParent();m.traverse(p=>{p.geometry?.dispose();p.material?.dispose()})}
 function create(a){
  const root=new T.Group(),gold=0xf7ac46
  function mesh(geo,mat,x,y,z){
   const m=new T.Mesh(geo,mat);root.add(m);m.position.set(x,y,z);return m
  }
  function box(x,y,z,w,h,d,color){
   let m=mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.53,metalness:.36}),x,y,z);m.castShadow=true;return m
  }
  box(0,.19,0,.68,.37,.44,0x713725);box(0,.385,0,.73,.13,.48,0x9a502f)
  for(let x of [-.26,.26])box(x,.244,0,.063,.454,.50,gold)
  for(let y of [.065,.33,.45])box(0,y,0,.75,.033,.49,gold)
  box(0,.31,.26,.105,.14,.04,gold)
  const glow=mesh(new T.CylinderGeometry(.024,.19,1.36,12,1,true),new T.MeshBasicMaterial({color:0xffbe61,transparent:true,opacity:.19,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}),0,1.11,0)
  mesh(new T.TorusGeometry(.52,.013,6,48),new T.MeshBasicMaterial({color:0xffde8b}),0,.043,0).rotation.x=Math.PI/2
  const gem=mesh(new T.OctahedronGeometry(.13),new T.MeshBasicMaterial({color:0xffedac}),0,1.0,0);gem.scale.y=1.73
  root.position.set(a.x,.02,a.z);root.rotation.y=.34;g.v.scene.add(root)
  return {root,gem,glow}
 }
 function update(){
  const list=g.hall?[]:g.s.spoils||[]
  for(const [a,m] of pieces)if(!list.includes(a)){destroy(m.root);pieces.delete(a)}
  for(const a of list){
   if(!pieces.has(a))pieces.set(a,create(a))
   const {root,gem,glow}=pieces.get(a)
   root.visible=!g.talk;gem.position.y=1.12+.08*Math.sin(g.time*2.8);gem.rotation.y=g.time*1.8;glow.material.opacity=.16+.055*Math.sin(3*g.time)
  }
 }
 function reset(){for(let m of pieces.values())destroy(m.root);pieces.clear();g.loot=null}
 return {update,reset}
}
