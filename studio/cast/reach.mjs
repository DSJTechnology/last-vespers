import {createActor} from '../../src/cast.js';
import fs from 'node:fs';
import {Vector3} from 'three';
const goals={smith:[.78,.94,-.78],cook:[1.12,1.07,-.78],tender:[1.45,.39,-1.03],reader:[3.65,.97,-.78],trainee:[1.05,1.2,-.875],merchant:[2.24,1.09,-.4],knight:[.65,1.1,-1.81],brute:[.65,1.1,-1.84],warden:[.65,1.3,-2.15],sovereign:[.65,1.4,-2.36],shade:[.65,1.1,-1.3],tank:[.65,1.1,-1.55],duelist:[.65,1.1,-1.55]};
const points={};
for(const [role,[t,y,z]] of Object.entries(goals)){
 const a=createActor(role);
 for(let i=0;i<=60;i++)a.update(1/60,{action:t===.65?'attack':'work',time:t+(i-60)/60,progress:t*i/60});
 const pt=a.tip.getWorldPosition(new Vector3());
 const pos=a.root.getObjectByName('palm1').getWorldPosition(new Vector3());
 points[role]={t,goal:[0,y,z],tip:pt.toArray(),wrist:pos.toArray()};
 console.log(role,pt.toArray().map(k=>k.toFixed(3)).join(' '),'wrist',pos.toArray().map(k=>k.toFixed(3)).join(' '));
 a.dispose();
}
fs.writeFileSync('review/cast/reach.json',JSON.stringify(points,null,2));
