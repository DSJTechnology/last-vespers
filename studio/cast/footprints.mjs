import {createActor} from '../../src/cast.js';
import {Vector3} from 'three';
import fs from 'node:fs';
const batch=process.argv[2];
if(!/^[a-zA-Z0-9-]+$/.test(batch))throw new Error('Choose review folder');
const reports=[];
for(const role of ['priest','duelist','tank','ranger','mage','knight']){
  const a=createActor(role);
  const feet=['foot-1','foot1'].map(id=>a.root.getObjectByName(id));
  for(const fps of [30,60,120])for(const speed of [0,1.5,2.05,3.1,4.1,5.35,5.6])for(const yaw of speed===5.35?[0,Math.PI/2,Math.PI*.75,Math.PI]:[0]){
    const dt=1/fps,prev=[null,null],events=[];
    const frame={role,fps,speed,yaw,floor:1000,high:-1000,plant:0,slip:0,peak:0,bothAir:0};
    for(let i=0;i<fps*3;i++){
      a.root.position.set(speed*dt*i*Math.sin(yaw),0,-speed*dt*i*Math.cos(yaw));
      a.update(dt,{time:i*dt,speed,action:speed?'run':'idle',strafe:Math.sin(yaw),backwards:Math.cos(yaw)<0,onStep:id=>events.push({id,t:i*dt})});
      if(i<fps)continue;
      let air=true;
      for(const [j,bone] of feet.entries()){
        const heel=bone.localToWorld(new Vector3(0,-.081,.052)),toe=bone.localToWorld(new Vector3(0,-.081,-.2));
        const low=heel.y<toe.y?heel:toe;
        const landed=Math.abs(low.y)<.002;
        if(landed)air=false;
        frame.floor=Math.min(frame.floor,low.y);frame.high=Math.max(frame.high,low.y);
        const p=prev[j];
        if(landed&&p){
          const slip=1000*Math.min(Math.hypot(p.heel.x-heel.x,p.heel.z-heel.z),Math.hypot(p.toe.x-toe.x,p.toe.z-toe.z));
          if(slip>frame.peak)frame.worst={i,j,heel,toe,p};
          frame.plant++;frame.slip+=slip;frame.peak=Math.max(frame.peak,slip);
        }
        prev[j]=landed?{toe,heel}:null;
      }
      if(air)frame.bothAir++;
    }
    frame.slip/=Math.max(frame.plant,1);frame.steps=events.length;reports.push(frame);
  }
  a.dispose();
}
fs.writeFileSync('review/refit/cast/'+batch+'/footprints.json',JSON.stringify(reports,null,2));
console.table(reports.filter(r=>r.role==='priest'&&r.fps===60).map(r=>({speed:r.speed,yaw:r.yaw.toFixed(1),floor:r.floor.toFixed(4),high:r.high.toFixed(3),pairs:r.plant,slip:r.slip.toFixed(1),peak:r.peak.toFixed(1),air:r.bothAir})));
console.log('peak slip mm',Math.max(...reports.map(r=>r.peak)), 'min y',Math.min(...reports.map(r=>r.floor)));
