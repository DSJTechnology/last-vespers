import * as T from 'three';
import {V,mix,sat,ease,tau} from './atelier.js';

// Solve from the shoulder to a world-space grip point in the actor's frame.
// Clamps prevent elbow inversion at the ends of a swing. The prop socket is
// part of the same skin as the hand, so contacts use the animated weapon.
export function reach(B,p,s,target,offset,orientation,weight=1,steady=false){
  const upper=B['upper'+s],fore=B['fore'+s],palm=B['palm'+s];
  const Q=(new T.Quaternion()).copy(B.pelvis.quaternion).multiply(B.chest.quaternion);
  const shoulder=upper.position.clone().applyQuaternion(Q)
    .add(B.chest.position.clone().applyQuaternion(B.pelvis.quaternion)).add(B.pelvis.position);
  const wrist=target.clone().multiplyScalar(1/p.scale).sub(offset.clone().applyQuaternion(orientation));
  const dir=wrist.sub(shoulder).applyQuaternion(Q.clone().invert());
  const u=fore.position.length(),l=palm.position.length();
  const blendWrist=steady==='sweep'&&weight<1;
  let drawn;
  if(blendWrist){
    // Follow a continuous wrist trajectory even at close quarters where
    // blending local elbow angles could cross the long quaternion arc.
    drawn=fore.position.clone().applyQuaternion(upper.quaternion);
    const start=palm.position.clone().applyQuaternion(fore.quaternion).applyQuaternion(upper.quaternion).add(drawn);
    dir.lerp(start,1-weight);
  }
  const d=Math.min(u+l-.0002,Math.max(.012,dir.length()));dir.normalize();
  const bend=steady==='sweep'?(p.role==='brute'||p.role==='warden'?V(s*.64,-.76,.924):V(s*.96,-.15,.91)):
    steady==='fallen'?V(.68*s,-.374,-.583).applyQuaternion(Q.clone().invert()):V(s*.832,-.9,.305);
  bend.addScaledVector(dir,-bend.dot(dir)).normalize();
  if(blendWrist){
    drawn.addScaledVector(dir,-drawn.dot(dir)).normalize();
    const turn=Math.atan2(drawn.clone().cross(bend).dot(dir),drawn.dot(bend));
    bend.copy(drawn.applyAxisAngle(dir,turn*weight));
  }
  const along=(d*d+u*u-l*l)/(2*d);
  const elbow=dir.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,u*u-along*along)));
  const forearm=dir.multiplyScalar(d).sub(elbow);
  const shoulderR=new T.Quaternion().setFromUnitVectors(fore.position.clone().normalize(),elbow.normalize());
  const lowerR=new T.Quaternion().setFromUnitVectors(palm.position.clone().normalize(),forearm.normalize());
  const handR=steady?Q.clone().multiply(upper.quaternion).multiply(fore.quaternion).multiply(palm.quaternion).slerp(orientation,weight):Q.multiply(lowerR).invert().multiply(orientation);
  const jointWeight=blendWrist?1:weight;
  upper.quaternion.slerp(shoulderR,jointWeight);
  fore.quaternion.slerp(shoulderR.invert().multiply(lowerR),jointWeight);
  if(steady)palm.quaternion.copy(Q.multiply(upper.quaternion).multiply(fore.quaternion).invert().multiply(handR));
  else palm.quaternion.slerp(handR,weight);
}

const pose=(rx,ry=0,rz=0)=>new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
const beat=(time,period,mark)=>(time%period)-mark;
const window=(x,a,b,c,d)=>ease((x-a)/(b-a))*(1-ease((x-c)/(d-c)));

// At the river, Bram opens his right hand first. His left supports her
// fingers as he raises the wrist to the light. Both actors solve against
// the same point between their roots, measured in metres from Bram.
export function examine(B,p,time,offered,release,distance,accept){
  const bram=p.role==='tank',breath=Math.sin(time*2.18);
  const rise=ease((offered-.88)/.55);
  const inspect=ease((offered-.26)/.61)*(1-ease(release/.43));
  const lift=.076*rise+.006*breath;
  const at=.536*distance,level=1.187+lift;
  const sway=.013*Math.sin(time*1.06);
  B.chest.rotation.x=mix(B.chest.rotation.x,bram?-.232:-.108,accept);
  B.chest.rotation.y=mix(B.chest.rotation.y,bram?.061:-.119,accept);
  B.head.rotation.x=mix(B.head.rotation.x,bram?-.451+.036*rise:-.346,inspect);
  B.head.rotation.y=mix(B.head.rotation.y,bram?-.193:.131,inspect);
  B.head.rotation.z=mix(B.head.rotation.z,bram?-.096+.031*breath:.045,inspect);
  if(!bram){
    // First lift the forearm above his gloves, then move forward. Returning
    // the same way lets her wrist clear the supporting thumb on withdrawal.
    const offer=ease((offered-.33)/.366)*(1-ease((release-.175)/.365));
    const across=ease((offered-.528)/.426)*(1-ease((release-.015)/.244));
    const tremor=rise*(.004*Math.sin(time*36.61)+.002*Math.cos(time*45.17));
    const hand=V(-.254,1.394,-.29).lerp(V(-.114-sway,level+.043+.023*(1-rise)+tremor,at-distance),across);
    reach(B,p,-1,hand,V(0,0,-.078),pose(-.07,-.094,-1.473),offer,true);
    return;
  }
  for(const s of [1,-1]){
    const far=s<0;
    const ready=far?ease((offered-.3)/.55):ease(offered/.47);
    const weight=ready*(1-ease((release-(far?.04:.087))/.484));
    const unfold=ease(ready*1.31)*(1-ease((release-.189)/.37));
    const fingers=B['digits'+s];
    fingers.rotation.y=-s*(1.763-.31*rise)*unfold;
    fingers.scale.set(1+.336*unfold,1,1-.384*unfold);
    const open=1-rise;
    const hand=far?V(.052+sway-.109*open,level-.011-.021*open,-at+.061)
                  :V(.147+sway+.049*open,level+.004-.018*open,-at-.04+.055*open);
    const q=far?pose(.184,-.75,1.389-.253*open):pose(.14,.416,-1.452+.171*open);
    reach(B,p,s,hand,V(.022*s,0,-.077),q,weight,true);
  }
}
export function workshop(B,p,time,active){
  const r=p.role,swing=beat(time,1.62,.78),slash=beat(time,2.18,1.05);
  const {sin,cos,PI}=Math;
  const sway=sin(time*.96);
  let lean=.155,pitch=.30,twist=.09,target,q,off=V(0,p.tip,-.077);
  let second=V(-.214,1.112,-.313),qa=pose(-.17,.17,.15);
  switch(r){
    case 'smith':{
      const up=window(swing,-.70,-.26,-.225,.0);
      const tap=window(swing,.0,.083,.107,.381);
      target=V(.032+.24*up,1.019+.951*up+.077*tap,-.773+.34*up);
      q=pose(-1.924+2.413*up+.24*tap,.214-.36*up,-.094*up);
      lean=.295-.248*up;pitch=.31-.264*up;
      second.set(-.15,1.078,-.592);break;
    }
    case 'cook':{
      const t=beat(time,3.28,1.12),a=t*tau/1.64;
      const lift=window(t,.535,.921,1.196,1.72);
      target=V(.125*sin(a),.989+.302*lift,-.79-.111*cos(a)+.268*lift);
      q=pose(-2.22+.284*lift,.34+.078*cos(a),-.13*lift);
      lean=.206-.179*lift;pitch=.35-.106*lift;
      second.set(-.146,1.128,-.496);break;
    }
    case 'tender':{
      const t=beat(time,3.86,1.45);
      const press=window(t,-1.14,0,.17,.93);
      target=V(.109+.166*sin(3.24*t),.652-.261*press,-.835-.231*press);
      q=pose(-2.333-.094*press,.237,.005*sin(2*t));
      lean=.182+.14*press;pitch=.32+.022*press;
      second.set(-.166,1.098,-.152);break;
    }
    case 'reader':{
      const t=beat(time,6.4,3.65),turn=window(t,-.47,-.16,.34,.71),check=window(t,.61,1.42,1.78,2.52);
      target=V(.108+.081*sin(time*2.63),1.019+.007*sin(18*time)+turn*.148+check*.38,-.621+.124*turn+.366*check+.019*sin(time*3.44));
      q=pose(-2.415+.774*check,.17,-.053);
      lean=.224-.206*check;pitch=.375-.313*check;
      second.set(-.149-.054*turn,1.033+.142*turn,-.572+.022*turn);
      qa=pose(-.088+.31*turn,.016,.12+1.31*turn);break;
    }
    case 'merchant':{
      const t=beat(time,4.55,2.24),show=window(t,-1.944,-1.42,-.634,.0);
      target=V(.056+.112*show,1.083+.416*show,-.424+.146*show);
      q=pose(-.53+.623*show,.291,.12);
      lean=.094-.123*show;pitch=.23-.16*show;twist=-.166*show;
      second.set(-.037,1.052,-.418);qa=pose(.086,.146,-1.25);break;
    }
    case 'trainee':{
      const draw=window(slash,-.946,-.421,-.276,0),hit=window(slash,-.274,-.02,.1,.819);
      target=V(.304+.12*draw-.286*hit,1.047+.865*draw+.201*hit,-.933+.532*draw-.12*hit);
      q=pose(-1.702+2.024*draw,.183-.316*draw,-.31);
      lean=.077+.123*hit-.053*draw;pitch=.021;twist=-.327*draw+.294*hit;
      second.set(-.28,.997+.18*draw,-.273+.167*hit);break;
    }
  }
  B.chest.rotation.x-=lean*active;
  B.chest.rotation.y+=twist*active;
  B.head.rotation.x-=pitch*active;
  B.head.rotation.y+=sway*.073*active;
  reach(B,p,1,target,off,q,active);
  reach(B,p,-1,second,V(0,0,-.124),qa,active);
}

// Vary the listening rhythms and the hand a diner uses while speaking.
// Seat height 447 mm, runner 842 mm, table edge 333 mm from the bench.
export function supper(B,p,time,talk,seat,gaze=0,attend=0,listening=0,state={}){
  const r=p.role,heavy=r==='tank',quick=r==='duelist';
  const t=time+p.seed*13,wave=Math.sin(t*1.66),fidget=Math.sin(t*2.91);
  const speakingArm=r==='duelist'||r==='priest'?-1:1;
  const nod=Math.max(0,Math.sin(t*1.76))**8;
  const lean=heavy?.19:quick?.088:r==='mage'?.056:.13;
  B.chest.rotation.x-=seat*(lean+.028*wave+.038*talk);
  B.chest.rotation.y+=seat*(attend+.056*Math.sin(t*.91)+talk*.11*fidget);
  B.head.rotation.x+=seat*(lean-.022-.042*nod-.081*talk*fidget);
  B.head.rotation.y+=seat*(.241*Math.sin(t*.69)+.061*wave)*(1-.87*talk);
  B.head.rotation.y=mix(B.head.rotation.y,gaze-B.chest.rotation.y+.016*wave,listening);
  const cycle=time%13.8;
  const lift=heavy?(1-talk)*(1-listening)*window(cycle,2.26,3.15,4.93,5.87):0;
  const taste=heavy?lift*window(cycle,3.04,3.92,4.23,5.13):0;
  B.head.rotation.x+=.132*taste-.087*lift;
  // Sabine reaches to her left and lifts straight up until the skirt of
  // the bell clears the pewter cup. The same path puts it down again.
  const bell=r==='merchant'&&state.seated?sat(state.bellPose||0):0;
  const take=ease(bell/.30),raise=ease((bell-.30)/.43),draw=ease((bell-.525)/.475);
  const ring=sat(state.bellRing||0)*draw;
  if(take>0){
    B.chest.rotation.x=mix(B.chest.rotation.x,-.216+.191*raise+.068*ring,take);
    B.chest.rotation.y=mix(B.chest.rotation.y,-.228+.134*draw+.051*ring,take);
    B.chest.rotation.z=mix(B.chest.rotation.z,.092-.128*raise-.039*ring,take);
    B.head.rotation.x=mix(B.head.rotation.x,-.151+.101*raise+.126*ring+.022*wave,take);
    B.head.rotation.y=mix(B.head.rotation.y,.911-.294*draw+.102*ring+.019*wave,take);
    B.head.rotation.z=mix(B.head.rotation.z,-.131+.069*raise-.068*ring,take);
  }
  for(const s of [-1,1]){
    if(s<0&&take>0){
      const grip=V(-.496+.194*draw-.086*ring,1.18+.193*raise+.045*ring,-.52+.149*draw-.051*ring);
      const q=pose(-.069+.057*raise-.16*ring,-.511+.232*draw,-.024+.074*draw-.38*ring);
      const rest=V(-.182,.896,-.424);
      const held=pose(.027,-.334,-.897).slerp(q,take);
      reach(B,p,-1,rest.lerp(grip,take),V(0,.007,-.077),held,1,true);
      continue;
    }
    if(heavy&&s===1){
      const q=pose(.026*lift+1.06*taste,.13*lift,0);
      const r=1/p.scale;
      const mouth=V(.0,.056,-.123);
      for(let b=B.head;b?.isBone;b=b.parent)mouth.applyQuaternion(b.quaternion).add(b.position);
      const rim=V(-.101*r,.063*r,-.077+.058*r);
      const rest=V(.369,.925,-.532).add(rim.clone().sub(V(0,0,-.077)).multiplyScalar(p.scale));
      const held=V(.133,1.222,-.389);
      const goal=rest.lerp(held,lift).lerp(mouth.multiplyScalar(p.scale),taste);
      reach(B,p,1,goal,rim,q,seat,true);
      continue;
    }
    const sign=heavy?1:s*speakingArm;
    const gesture=sign>0;
    const pulse=ease(.642+.41*Math.sin(t*4.7));
    const rise=gesture?talk*(.26+.74*pulse):.15*talk;
    const f=ease((Math.sin(t*.782+sign)-.64)/.36)*(1-talk);
    const x=s*((heavy?.242:.176)+.017*wave-.046*rise-.021*f);
    const y=.882+.009*heavy+.027*f+rise*(quick?.284:.169);
    const z=-.426+.017*wave+.012*sign+.041*f-.038*rise;
    const q=pose(.018+.047*f+.57*rise,.34*s-.084*wave,s*(.986-.126*wave)-(gesture?1:0)*s*2.12*rise);
    const goal=V(x,y,z);
    if(take>0){
      goal.lerp(V(.214,.903+.018*raise-.014*ring,-.392),take);
      q.slerp(pose(.037,.243,1.302),take);
    }
    reach(B,p,s,goal,V(0,0,-.078),q,seat);
  }
}
