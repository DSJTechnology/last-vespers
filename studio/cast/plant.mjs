import {createActor} from '../../src/cast.js';
import {Vector3,Quaternion} from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const report={plants:[],catches:[],looks:[]};
const V=(...v)=>new Vector3(...v);
const at=(a,id,v=V())=>a.root.getObjectByName(id).localToWorld(v);
const yaw=(a,id)=>{
  const p=at(a,id,V(0,0,-1)).sub(at(a,id));
  return Math.atan2(-p.x,-p.z);
};
function pose(a){
  const feet=[];
  for(const id of ['foot1','foot-1']){
    for(const z of [.039,-.182])feet.push(at(a,id,V(0,-.081,z)));
  }
  const guard=a.root.getObjectByName('carry-1');
  const shield=guard?.getWorldPosition(V()),turn=guard?.getWorldQuaternion(new Quaternion());
  return {feet,shield,turn,head:at(a,'head'),pelvis:at(a,'pelvis')};
}
for(const role of ['tank','knight','duelist','ranger','mage','brute','warden','cantor','priest']){
  const a=createActor(role);
  for(const fps of [30,60,120]){
    const dt=1/fps;
    const fpsReport={role,fps,mmDrift:0,mmMinSole:1e9,mmMaxSole:-1e9};
    let initial=null,brace=null,recoil=null;
    for(let i=-fps;i<=fps*3;i++){
      const time=i*dt,receive=role==='tank'&&time>=.7&&time<1.05;
      const fire=time>=1.5&&time<=2.5;
      const state={time:time+1,combat:true,action:receive?'block':fire?'attack':'idle',
        brace:time>.18&&time<.7,impact:i===.7*fps,hit:receive?Math.max(0,1-(time-.7)/.24):0,
        progress:fire?time-1.5:0,intoShield:fire};
      if(role==='priest'&&fire){state.action='cast';state.spell='choir';}
      a.update(dt,state);
      if(i<0)continue;
      const now=pose(a);
      if(i===0)initial=now;
      if(i===.7*fps)brace=now;
      if(i===Math.round(.783333*fps))recoil=now;
      for(const [j,foot] of now.feet.entries()){
        const drift=foot.distanceTo(initial.feet[j])*1000;
        if(drift>fpsReport.mmDrift){
          fpsReport.mmDrift=drift;
          fpsReport.worst={time,foot:j};
        }
        fpsReport.mmMinSole=Math.min(1000*foot.y,fpsReport.mmMinSole);
        fpsReport.mmMaxSole=Math.max(1000*foot.y,fpsReport.mmMaxSole);
      }
    }
    assert(fpsReport.mmDrift<1,role+' moved a planted foot');
    report.plants.push(fpsReport);
    if(role==='tank'){
      const turnDegrees=180/Math.PI*recoil.turn.angleTo(brace.turn);
      report.catches.push({fps,turnDegrees,shieldBackMm:1000*(recoil.shield.z-brace.shield.z),
        headBackMm:1000*(recoil.head.z-brace.head.z),pelvisDropMm:1000*(brace.pelvis.y-recoil.pelvis.y)});
      assert(turnDegrees>20&&recoil.shield.z>brace.shield.z+.1);
    }
  }
  if(['tank','duelist','mage','ranger','priest'].includes(role)){
    for(const lookAt of [-1.57,-.92,0,1.57,.92]){
      for(let i=0;i<75;i++)a.update(1/60,{time:i/60,action:'listen',hall:true,seated:true,lookAt});
      const face=yaw(a,'head'),chest=yaw(a,'chest');
      const error=Math.abs(face-lookAt);
      report.looks.push({role,lookAt,face,chest,error});
      assert(error<.075);
    }
  }
  a.dispose();
}
fs.writeFileSync('review/cast/plant.json',JSON.stringify(report,null,2));
console.table(report.plants.filter(row=>row.fps===60));
console.table(report.catches);
console.log('Largest error in seated yaw',Math.max(...report.looks.map(r=>r.error)),'radians.');
