import {createActor} from '../../src/cast.js';
import {Vector3} from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const report=[];
for(const [role,reach] of [['knight',1.81],['brute',1.84],['warden',2.15],['tank',1.55],['duelist',1.55]]){
  const a=createActor(role),elbow=a.root.getObjectByName('fore1'),palm=a.root.getObjectByName('palm1');
  const n=100;
  for(const intoShield of role==='tank'||role==='duelist'?[false]:[true,false]){
    for(const shift of [-.31,-.22,-.12,0,.12,.17]){
      for(const offset of [0,.923,2.46]){
        let prev=null;
        const max={role,reach:reach+shift,intoShield,offset,maxElbow:0,maxWrist:0,maxTip:0};
        for(let i=-n;i<=n;i++){
          const progress=i/n;
          a.update(1/n,{combat:true,time:progress+1+offset,action:i<0?'idle':'attack',progress:Math.max(0,progress),reach:max.reach,intoShield});
          const now=[elbow,palm,a.tip].map(b=>b.getWorldPosition(new Vector3()));
          if(prev&&i>0){
            for(const [j,key] of ['maxElbow','maxWrist','maxTip'].entries()){
              const delta=now[j].distanceTo(prev[j]);
              if(delta>max[key]){
                max[key]=delta;
                max[key+'At']=progress;
              }
            }
          }
          prev=now;
        }
        report.push(max);
      }
    }
  }
  a.dispose();
}
fs.writeFileSync('review/cast/sweep.json',JSON.stringify(report,null,2));
console.log('Samples',report.length);
for (const key of ['maxElbow','maxWrist','maxTip']){
  const row=report.reduce((a,b)=>a[key]>b[key]?a:b);
  console.log(key,row[key],row.role,row.reach,row[key+'At']);
  assert(row[key]<(key==='maxTip'?.7:.26),key+' abrupt travel');
}
