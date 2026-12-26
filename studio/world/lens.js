import * as T from 'three'
import {createWorld} from '../../src/world.js'
import {HALL,DUNGEON} from '../../src/layout.js'
import {navigation} from '../../src/world/nav.js'
for (const zone of ['hall','dungeon']){
 const scene=new T.Scene(),start=performance.now(),w=createWorld(scene,zone)
 scene.updateMatrixWorld(true)
 console.log(zone,'load ms',Math.round(performance.now()-start))
 const positions=zone==='hall'?[HALL.start,HALL.bed,[0,13],[0,17],[4,18],[-3.514,19.7],...['merchant','cook','smith','reader','trainee','tender','mage','tank'].map(r=>HALL[r]),[-8.7,-9.65],[9.1,8.97],[1.661,-11.51],[-8.556,-1.271]]:
 [DUNGEON.start,...DUNGEON.packs,[0,-47],[-3.61,-51.37],[2.96,-86.8],[18,-75],[-13.88,-197.59],[54.72,-76],[-3.11,-299],[0,-341.51],[2.828,-91],DUNGEON.slip,DUNGEON.shop,[-1,-143],[.41,-143],[-.94,-141],DUNGEON.ferry,[-47.16,-151],[-50.92,-143],[-48,-135],[-45,-141.27],[-49,-153]]
 const ray=new T.Raycaster(),pivot=new T.Vector3(),desired=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),U=new T.Vector3(),V=new T.Vector3()
 let zoom=0,n=0,under=0,blocked=0,short=0
 let times=[]
 for(const [x,z] of positions){
  if(!w.walkable(x,z)){console.log('outside route',x,z);continue}
  pivot.set(x,1.04,z)
  const visible=w.root.children.filter(m=>m.isMesh&&m.name.includes(' / ')&&m.geometry.boundingSphere.distanceToPoint(pivot)<11.5)
  for(const [pitch,r] of [[.325,6],[.019,8.4],[.944,11]])for(let i=0;i<12;i++){
   const a=i*Math.PI/6;desired.set(x+Math.sin(a)*r*Math.cos(pitch),pivot.y+Math.sin(pitch)*r,z+Math.cos(a)*r*Math.cos(pitch))
   let t=performance.now()
   const pos=w.cameraLimit(pivot,desired)
   t=performance.now()-t;times.push(t)
   let len=pos.distanceTo(pivot)
   ray.set(pivot,desired.clone().sub(pivot).normalize());ray.far=len-.001
   const hits=ray.intersectObjects(visible,false)
   const hit=hits.find(h=>{
     const p=h.object.geometry.attributes.position
     A.fromBufferAttribute(p,h.face.a);B.fromBufferAttribute(p,h.face.b);C.fromBufferAttribute(p,h.face.c)
     return U.subVectors(B,A).cross(V.subVectors(C,A)).lengthSq()>.013
   })
   if(hit){if(blocked<10)console.log('occlusion',x,z,i,pitch,hit.object.name,hit.distance.toFixed(3),len.toFixed(3));blocked++}
   zoom+=len/r;n++
   if(len<1.1)under++
   if(len<r-.05)short++
  }
 }
 times.sort((a,b)=>a-b)
 console.log('rays',n,'blocked',blocked,'average boom %',(100*zoom/n).toFixed(1),'shortened',short,'under 1.1m',under,'solver p95 ms',times[Math.floor(.95*times.length)].toFixed(3))
 w.dispose()
}
