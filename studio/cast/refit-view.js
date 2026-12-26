import * as T from 'three';
import {createActor} from '../../src/cast.js';
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,16/9,.02,100);
const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
gl.setSize(832,468);document.body.append(gl.domElement);
gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1;
scene.background=new T.Color('#626879');
const light=(color,intensity,x,y,z)=>{
  const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);
};
light(0xffd5aa,2.42,3,5,4);light(0xa2ddff,2.24,-3,3,3);light(0xffebb3,.86,5,0,-1);
scene.add(new T.HemisphereLight(0xfff3df,0xbaadb7,1.29));
const floor=new T.Mesh(new T.PlaneGeometry(140,140),new T.MeshStandardMaterial({color:0x475362}));
floor.rotation.x=-Math.PI/2;scene.add(floor);
const grid=new T.GridHelper(90,180,0x737988,0x4f5b71);grid.position.y=.004;scene.add(grid);
const V=(...v)=>new T.Vector3(...v);
const sat=x=>Math.max(0,Math.min(1,x)),ease=x=>sat(x)**2*(3-2*sat(x));
const smooth=(a,b,x)=>ease((x-a)/(b-a));
const clock=(peak,wind,tail)=>sat(peak<wind?.65*peak/wind:.65+.35*(peak-wind)/tail);
const party=['priest','tank','duelist','ranger','mage'];
const n=(start,delta,count=12)=>Array.from({length:count},(_,i)=>start+i*delta);
const walk=n(.8,.059),run=n(.8,.047);
const jump=[.23,.32,.38,.434,.544,.633,.76,.861,.951,1.033,1.142,1.302];
const contact=[.03,.147,.29,.389,.49,.56,.595,.632,.699,.753,.814,.93];
const rest=[0,.42,.72,1.08,1.5,2.25,3.54,4.86,6.66,7.19,7.49,7.94];
const bite=rest.map(t=>t*3/8);
const falling=[0,.106,.188,.293,.374,.46,.547,.676,.802,.971,1.13,1.48];
const scenes={
 run:[['priest','duelist'],run],walk:[['priest','ranger'],walk],rear:[['priest'],run],leap:[['priest'],jump],
 turn:[['ranger'],n(.31,.085)],jump:[['priest','duelist'],jump],
 lineup:[party,n(.18,.463)],reserve:[['tank','duelist','ranger','mage','trainee','hawker'],[0,.83,1.375,2,2.625,3.17]],
 rest:[party,bite],meal:[party,rest],drink:[['priest'],rest],inspect:[party,n(0,.35)],
 charge:[['tank','knight'],contact],lunge:[['duelist','knight'],contact],shatter:[['warden','tank'],contact],
 crush:[['brute','tank'],contact],defense:[['knight','tank'],contact],
 drift:[['mage'],n(.016,.128)],frost:[['mage'],contact],shot:[['ranger'],contact],counter:[['mage'],contact],spell:[['mage','cantor'],contact],peel:[['ranger'],contact],wand:[['priest'],contact],
 fall:[party,falling],dead:[['knight','brute','cantor','shade','warden','sovereign'],falling],
 knight:[['knight'],falling],defeat:[['warden','sovereign'],falling],hero:[['priest','mage'],falling],boot:[['duelist','ranger'],falling],mortal:[['priest','tank'],falling],
 feast:[['tank','duelist','ranger','mage'],n(.1,.47)],town:[['trainee','hawker'],n(.16,.36)],
};
window.scenes=Object.keys(scenes);
window.study=(key)=>{
 const [roles,marks]=scenes[key],reserve=['reserve','feast'].includes(key);
 const actors=roles.map((r,i)=>{const a=createActor(r,reserve&&i<4?'trainee':null);scene.add(a.root);return a});
 let next=0;
 const paper=document.createElement('canvas'),w=416,h=234,cols=marks.length===6?2:3;paper.width=w*cols;paper.height=h*Math.ceil(marks.length/cols);
 const ctx=paper.getContext('2d'),dt=1/60;
 const track=[];
 const camera=(x,y,z,u=0,v=1,r=0)=>{cam.position.set(x,y,z);cam.lookAt(u,v,r)};
 const states=[];
 function tick(time){
  const t=Math.max(time,0);
  for(const [i,a] of actors.entries()){
    const s={time:time+2,action:'idle',speed:0};
    const x=(i-(actors.length-1)*.5);
    const p=a.root.position;
    if(key==='drift'){
      s.combat=true;s.speed=4.74*smooth(0,.21,t)*(1-smooth(.804,1.122,t));s.action='run';
      p.z-=s.speed*dt;camera(3.42,1.38,p.z-2.39,0,1.1,p.z);
    }else if(['run','walk','jump','rear','turn','leap'].includes(key)){
      const speed=key==='walk'?2.05:5.35;
      const direction=key==='turn'?Math.PI*smooth(.46,.91,t):0;
      const delta=direction-a.root.rotation.y;
      a.root.rotation.y=direction;s.turn=delta/dt;
      s.speed=time<0?0:speed*smooth(0,.16,t)*(1-smooth(1.14,1.39,t));
      s.action=s.speed?'run':'idle';
      p.x-=Math.sin(direction)*s.speed*dt;p.z-=Math.cos(direction)*s.speed*dt;
      let air=t-.32;
      if((key==='jump'||key==='leap')&&air>0&&air<.694){s.action='jump';s.air=6.25-18*air;p.y=air*(6.25-9*air)}
      else p.y=0;
      if(i===1)p.z=actors[0].root.position.z-1.67;
      if(key==='turn')camera(p.x+3.91,1.75,p.z+.55,p.x,.94,p.z);
      else if(key==='leap')camera(-1.21,1.79,p.z+5.58,0,1.41,p.z);
      else if(key==='rear')camera(.24,1.91,p.z+3.59,0,.95,p.z);
      else {
       const z=actors[0].root.position.z-.81;
       const d=key==='jump'?6:4.61;
       camera(d,1.34,z+.75,0,key==='jump'?1.45:.946,z);
      }
    } else if(['lineup','reserve','rest','meal','drink','inspect','fall','dead','knight','defeat','hero','boot','mortal','feast','town'].includes(key)){
      const solo=actors.length===1,duo=actors.length===2;
      p.x=x*(key==='defeat'?3.716:key==='dead'?3.24:key==='fall'?2.11:1.47);
      a.root.rotation.y=key==='reserve'?t*Math.PI*.5:key==='drink'?.24:duo?.38:0;
      const dist=key==='defeat'?9:key==='knight'?5.34:key==='dead'?20:key==='fall'?10.7:solo?3.25:duo?5.92:key==='reserve'?9.7:7.9;
      camera(solo?2.8:duo?2.24:.65,key==='defeat'?3.11:key==='dead'?5:key==='fall'?3.7:key==='mortal'?2.85:1.73,-dist,0,solo&&key==='drink'?.782:.927);
      if(['drink','meal','rest'].includes(key)){
        s.action=key==='drink'?'drink':'idle';s.rest=key==='rest'?'bread':'drink';
        s.restProgress=s.progress=t/(key==='rest'?3:8);
      } else if(key==='lineup'){
        s.speed=smooth(0,.88,t)*4.84;
        s.action='run';
        p.z-=s.speed*dt;
        camera(.87,1.99,p.z-8.75,0,1,p.z);
      } else if(['fall','dead','mortal','knight','defeat','hero','boot'].includes(key)){
        s.action=time>=0?'down':i===1?'attack':'idle';s.combat=true;s.progress=sat(t*1.4);
      } else if(key==='inspect')s.inspect=['','watch','patrol','crouch','read'][i];
      else if(key==='town'||i>=4&&key==='reserve')s.action='work';
      else if(key==='feast'){s.seated=true;s.hall=true;s.action='rest';s.dinner=true}
    } else {
      const heavy=key==='shatter'||key==='crush',ranged=['spell','peel','wand'].includes(key),melee=['charge','lunge'].includes(key);
      const d=key==='shatter'?2.15:key==='crush'?1.84:key==='defense'?1.81:ranged?3.12:1.55;
      const rush=melee?2.1*(1-smooth(.01,.301,t)):0;
      a.root.rotation.y=i?Math.PI:0;
      p.z=i?-d*.5:d*.5+rush;
      if(actors.length===1)p.z=0;
      const fov=heavy?7.79:melee?6.41:ranged?5.71:5.09;
      camera(fov,1.51,.61,.01,heavy?1.834:1.061,melee?1.08:0);
      if(actors.length===1)camera(2.8,1.48,-2.63,0,1,0);
      s.combat=true;
      if(!i){
        if(time>=0&&t<1){
          s.progress=melee?clock(Math.max(t-.301,0),.299,.4):clock(t,.6,.4);
          s.action=key==='wand'?'idle':'attack';
          if(key==='wand')s.wandPhase=s.progress;
          s.spell=key==='spell'?'counter':key;
          s.reach=d+rush;s.intoShield=roles[1]==='tank';
          s.dashing=melee&&t<.301;s.dashProgress=smooth(.01,.301,t);
          if(s.dashing){s.action='run';s.speed=9.1}
          if(key==='peel')s.inspect='crouch';
        }
      }else{
        s.brace=t>.19&&t<.6;s.impact=t>=.6&&t<.614;
        s.hit=t<.6?0:1-sat((t-.6)/.24);
        if(roles[1]==='tank'&&s.hit)s.action='block';
      }
    }
    states[i]=s;a.update(dt,s);
  }
 }
 for(let frame=-72;next<marks.length;frame++){
  const time=frame*dt;tick(time);
  if(time<marks[next]-.0001)continue;
  gl.render(scene,cam);
  ctx.drawImage(gl.domElement,(next%cols)*w,Math.floor(next/cols)*h,w,h);
  track.push({time,poses:actors.map((a,i)=>({role:roles[i],...states[i],
    points:[a.tip,a.hand,...['foot-1','foot1','pelvis','head','palm-1','palm1'].map(id=>a.root.getObjectByName(id))].map(b=>b.getWorldPosition(V()).toArray())
  }))});
  next++;
 }
 for(const a of actors)a.dispose();
 return {strip:paper.toDataURL('image/png').split(',')[1],track};
};
