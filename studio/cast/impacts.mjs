import {createActor} from '../../src/cast.js';
import {Vector3} from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const batch=process.argv[2];
if(!/^[a-zA-Z0-9-]+$/.test(batch))throw new Error('Choose review folder');
const dir='review/refit/cast/'+batch;
fs.mkdirSync(dir,{recursive:true});
const jobs=[
  ['warden','shatter',1,1.67,.77,'face-1'],
  ['warden','shatter',2,1.67,.77,'face-1'],
  ['warden','crush',2,1.2,.9,'face-1'],
  ['brute','crush',1,1.2,.9,'palm1'],
  ['tank','charge',1,.44,.56,'carry-1'],
  ['duelist','lunge',1,.28,.38,'carry1']
];
const results=[];
for(const [role,spell,phase,wind,tail,part] of jobs){
  const actor=createActor(role),mesh=actor.root.children[0];
  const pt=new Vector3(),track=[],indices=[];
  const g=mesh.geometry;
  for(let i=0;i<g.attributes.position.count;i++){
    const bone=mesh.skeleton.bones[g.attributes.skinIndex.getX(i)];
    if(bone.name===part)indices.push(i);
  }
  // The contact samples use actual skin vertices, excluding equipment
  // outside this grip. Time zero is the damage frame at progress .65.
  for(let i=-160;i<=Math.round(tail*60);i++){
    const dt=1/60,time=dt*i;
    const progress=Math.max(0,time<=0?.65*(1+time/wind):.65+.35*time/tail);
    actor.update(dt,{action:time<-wind?'idle':'attack',spell,time:time+3,combat:true,phase,progress,intoShield:true});
    if(time< -wind)continue;
    actor.root.updateMatrixWorld(true);
    mesh.skeleton.update();
    const nearest=[0,100,0],forward=[0,0,100];
    for(const vertex of indices){
      mesh.getVertexPosition(vertex,pt).applyMatrix4(mesh.matrixWorld);
      if(pt.y<nearest[1])pt.toArray(nearest);
      if(pt.z<forward[2])pt.toArray(forward);
    }
    track.push({time,progress,nearest,forward,tip:actor.tip.getWorldPosition(pt).toArray()});
  }
  const contact=track.find(t=>!t.time);
  const low=Math.min(...track.map(t=>t.nearest[1]));
  const high=Math.max(...track.map(t=>t.nearest[1]));
  const heavy=role==='warden'||role==='brute';
  if(heavy)assert(Math.abs(contact.nearest[1])<.025,'Hammer misses floor');
  else assert(contact.forward[2]<-1.36,'Strike falls short');
  results.push({role,spell,phase,part,low,high,contact,track});
  console.log(role,spell,phase,'low',low.toFixed(3),'high',high.toFixed(3),'contact Y',contact.nearest[1].toFixed(3),'forward',contact.forward[2].toFixed(3));
  actor.dispose();
}
fs.writeFileSync(dir+'/impacts.json',JSON.stringify(results,null,2),{flag:'wx'});

