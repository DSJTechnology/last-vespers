// Intersect large scenery faces against several horizontal slices through
// the actor capsule. A vertex check alone misses tall thin walls.
import * as T from 'three'
import {createWorld} from '../../src/world.js'
for(let zone of ['dungeon','hall']){
 const w=createWorld(new T.Scene(),zone)
 let count=0,checked=0,pts=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
 w.root.updateMatrixWorld()
 w.root.traverse(mesh=>{
  if(!mesh.geometry?.index||!mesh.name.includes(' / ')||mesh.name.startsWith('The road home'))return
  let p=mesh.geometry.attributes.position,ix=mesh.geometry.index.array,bins={}
  for(let i=0;i<ix.length;i+=3){
   for(let j=0;j<3;j++)pts[j].fromBufferAttribute(p,ix[i+j]).applyMatrix4(mesh.matrixWorld)
   let [a,b,c]=pts
   for(let h of [.36,1.06,1.38,1.778]){
    if(Math.min(a.y,b.y,c.y)>h||Math.max(a.y,b.y,c.y)<=h)continue
    let ends=[]
    for(let j=0;j<3;j++){
     let u=pts[j],v=pts[(j+1)%3]
     if((u.y>h)!==(v.y>h))ends.push(u.clone().lerp(v,(h-u.y)/(v.y-u.y)))
    }
    let [e,f]=ends,n=Math.ceil(e.distanceTo(f)*8)
    for(let j=0;j<n;j++){
     const x=e.x+(f.x-e.x)*j/n,z=e.z+(f.z-e.z)*j/n
     checked++
     if(w.walkable(x,z)){
       const key=[Math.round(x),Math.round(z)]
       bins[key]=(bins[key]||0)+1
       count++
     }
    }
   }
  }
  if(Object.keys(bins).length)console.log(mesh.name,JSON.stringify(bins).slice(0,223))
 })
 console.log(zone,'slices tested',checked,'walkable collision points',count)
 w.dispose()
}
