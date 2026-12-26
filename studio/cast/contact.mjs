import {createActor} from '../../src/cast.js';
import {Vector3} from 'three';
import fs from 'node:fs';
const report=[];
for(const [role,reach,wind,tail] of [['knight',1.81,.72,.6],['brute',1.84,1.2,.9],['warden',2.15,1.2,.9]]){
 const a=createActor(role),b=createActor('tank');
 a.root.position.z=reach;
 b.root.rotation.y=Math.PI;
 const track=[],fps=100;
 for(let i=0;i<=Math.round(fps*(wind+tail));i++){
  const t=i/fps,pr=t<=wind?.65*t/wind:.65+.35*(t-wind)/tail;
  const brace=t>=wind-.42&&t<wind,block=t>=wind&&t<wind+.38;
  a.update(1/fps,{time:t,combat:true,action:'attack',progress:pr,intoShield:brace||block,reach});
  b.update(1/fps,{time:t,combat:true,impact:Math.abs(t-wind)<.001,action:block?'block':'idle',hit:block?1-(t-wind)/.38:0,brace});
  const tip=a.tip.getWorldPosition(new Vector3());
  const handle=a.root.getObjectByName('palm1').getWorldPosition(new Vector3());
  const shield=b.root.getObjectByName('carry-1');
  const pt=shield.worldToLocal(tip.clone());
  const w=.318*(1-(1-Math.min(1,Math.max(0,(pt.y+.555)/1.097)))**2.34);
  const gap=pt.z+.096+.132*(1-Math.abs(pt.x/w));
  const depth=Math.abs(pt.x)<w&&pt.y>-.55&&pt.y<.55?gap:null;
  track.push({t,pr,xyz:tip.toArray(),wrist:handle.toArray(),depth});
 }
 const speed=track.slice(1).map(({t,xyz},i)=>({t,v:fps*new Vector3(...xyz).distanceTo(new Vector3(...track[i].xyz))}));
 const peak=speed.reduce((a,b)=>a.v>b.v?a:b);
 console.log(role,'peak clapper velocity',peak);
 for(let i=Math.round((wind-.18)*fps);i<track.length;i+=6){
   const {t,pr,xyz,wrist,depth}=track[i];
   const nice=v=>v.toFixed(2).padStart(5);
   console.log(t.toFixed(2),pr.toFixed(2),xyz.map(nice).join(' '),wrist.map(nice).join(' '),depth?.toFixed(3)||'-');
 }
 report.push({role,reach,wind,tail,peak,track});
 a.dispose();b.dispose();
}
fs.writeFileSync('review/cast/contact.json',JSON.stringify(report,null,2));
