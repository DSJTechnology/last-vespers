import {createActor} from '../../src/cast.js';
import {Vector3} from 'three';
import fs from 'node:fs';

const report=[];
for(const role of ['priest','tank','duelist','ranger','mage','knight']) {
  const a=createActor(role),ankle=[a.root.getObjectByName('foot-1'),a.root.getObjectByName('foot1')];
  for(const fps of [30,60,120])for(const speed of [0,1.7,2.05,3.9,5.35,5.6])for(const heading of speed===5.35?[0,Math.PI/2,3*Math.PI/4,Math.PI]:[0]){
    const dt=1/fps;
    let stance=0,drift=0,peak=0,min=100,max=0,prev=[null,null];
    let steps=[];
    for(let i=0;i<fps*3;i++){
      a.root.position.z=-speed*i*dt*Math.cos(heading);
      a.root.position.x=speed*i*dt*Math.sin(heading);
      a.update(dt,{speed,strafe:Math.sin(heading),backwards:Math.cos(heading)<0,time:i*dt,action:speed>0?'run':'idle',onStep:s=>steps.push([i*dt,s])});
      a.root.updateMatrixWorld(true);
      for(const [j,bone] of ankle.entries()){
        const heel=bone.localToWorld(new Vector3(0,-.081,.039)),toe=bone.localToWorld(new Vector3(0,-.081,-.182));
        const y=Math.min(heel.y,toe.y);
        if(i>fps){
          min=Math.min(min,y);max=Math.max(max,y);
          if(prev[j]&&Math.max(heel.y,toe.y)<.004&&Math.abs(y)<.002){
            const err=Math.hypot(heel.z-prev[j].z,heel.x-prev[j].x);
            drift+=err;peak=Math.max(peak,err);stance++;
          }
        }
        prev[j]=Math.max(heel.y,toe.y)<.004&&Math.abs(y)<.002?heel:null;
      }
    }
    report.push({role,fps,speed,heading,stance,meanWorldSlipMm:drift/Math.max(1,stance)*1000,peakWorldSlipMm:peak*1000,lowestY:min,highestY:max,steps:steps.length});
  }
  a.dispose();
}
fs.writeFileSync('review/cast/stride.json',JSON.stringify(report,null,2));
for(let row of report.filter(q=>q.fps===60&&q.role==='priest'))console.log(JSON.stringify(row));
console.log('Min sole y metres',Math.min(...report.map(q=>q.lowestY)),'peak slip mm',Math.max(...report.map(q=>q.peakWorldSlipMm)));
