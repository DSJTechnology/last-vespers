import {Euler,Quaternion} from 'three';
import {V,sat,mix,ease,SKIN,CLOTH,dye} from './atelier.js';
import {reach} from './reach.js';

const {sin,cos,PI,acos,sqrt,hypot,atan2}=Math;
const rotation=(x,y=0,z=0,order='YXZ')=>new Quaternion().setFromEuler(new Euler(x,y,z,order));
const aim=(b,x,y,z,k)=>b.quaternion.slerp(rotation(x,y,z),k);
const span=(t,a,b)=>ease((t-a)/(b-a));
const arch=(t,a,b,c,d)=>span(t,a,b)*(1-span(t,c,d));
const actorPoints=(b,v)=>{
  for(;b?.isBone;b=b.parent)v.applyQuaternion(b.quaternion).add(b.position);
  return v;
};

export function loaf(m,p){
  const b='loaf',x=-p.xElbow+.036;
  m.oval(CLOTH,b,0xc27228,[x,1.137,-.381],[.057,.079,.049],8,5);
  for(const off of [-.012,.027]){
    m.cord(SKIN,b,0xffcf87,[[x-.046,1.147+off,-.398],[x-.016,1.135+off,-.425],[x+.028,1.127+off,-.417]],t=>.007*sin(PI*t)+.0005,4,3);
  }
}

// Right toe points down behind a bent knee. The other foot stays flat.
export function anchor(B,s,x,y,z,k,toe=0){
  if(k<.0001)return;
  const thigh=B['thigh'+s],shin=B['shin'+s],foot=B['foot'+s];
  const hip=thigh.position.clone().applyQuaternion(B.pelvis.quaternion).add(B.pelvis.position);
  const dx=x-hip.x,dy=hip.y-y,dz=z-hip.z;
  const d=Math.min(.82261,hypot(dx,dy,dz)),a=.4123105,b=.41031208;
  const knee=acos(Math.min(1,Math.max(-1,(d*d-a*a-b*b)/(2*a*b))));
  const pitch=-atan2(dz,hypot(dy,dx))+atan2(b*sin(knee),a+b*cos(knee))-.038815;
  const roll=atan2(dx,dy);
  const q=rotation(pitch,0,roll,'ZXY'),lower=rotation(.07782-knee);
  const local=B.pelvis.quaternion.clone().invert().multiply(q);
  thigh.quaternion.slerp(local,k);
  shin.quaternion.slerp(lower,k);
  foot.quaternion.slerp(q.multiply(lower).invert().multiply(rotation(toe,-s*.186)),k);
}

// Keep equipment beside the wearer as they sit or fall. Targets are in the
// wearer's local ground frame, independent of the sloping spine and shoulder.
function beside(B,s,point,q,k){
  const tool=B['carry'+s];if(!tool||k<.001)return;
  const torso=B.pelvis.quaternion.clone().multiply(B.chest.quaternion).invert();
  const relative=point.sub(B.pelvis.position).applyQuaternion(B.pelvis.quaternion.clone().invert())
    .sub(B.chest.position).applyQuaternion(B.chest.quaternion.clone().invert());
  tool.position.lerp(relative,k);tool.quaternion.slerp(torso.multiply(q),k);
}

function fieldRest(B,p,time,progress,eat,weight){
  const r=p.role,priest=r==='priest',mage=r==='mage',tank=r==='tank',duel=r==='duelist',scout=r==='ranger';
  const low=!eat&&!duel&&!scout;
  const delay=priest?0:.049*p.seed;
  const knee=eat?arch(progress,delay,.224,.725+delay,.998):arch(progress,delay,.105+delay,.842+delay,.989);
  const seat=low?arch(progress,.066+delay,.172+delay,.746+delay,.907+delay):0;
  const t=time+p.seed*9;
  const rate=eat?1.17:1;
  const sip=eat?arch(progress,.192+delay,.364+delay,.532+delay,.74):
    arch(progress,.182+delay,.266+delay,.398+delay,.489)+arch(progress,.525+delay,.621+delay,.724+delay,.801+delay);
  const pose=knee*weight;
  const sit=seat*weight;
  const source=eat?'loaf':'bottle';
  const offer=arch(progress,delay,.19+delay,.774+delay,.943)*weight;
  const move=sip*weight;
  const hand=s=>V(.011*s,0,-.074);
  const take=offer*(1-.156*move);
  const chew=eat?.5-.5*cos(t*14):.24*sin(t*5);
  const lean=.224+.153*tank+.029*sin(t*2.27);
  const restY=mix(.509,.166,seat);
  B.pelvis.position.y=mix(B.pelvis.position.y,restY,pose);
  B.pelvis.position.x+=.028*pose*sin(t*.942);
  B.pelvis.position.z+=pose*(.046-.031*seat);
  aim(B.pelvis,.044+.076*seat,-.186+.061*sin(t*.91),-.026,pose);
  aim(B.chest,-lean+.203*sip-.016*chew,.184+.121*sin(t*.811),.046*cos(t*.716),pose);
  aim(B.head,lean-.151+.047*sin(t*2.1)+(eat?-.014:.169)*sip,.247*sin(t*.997)*(1-sip),.036*cos(t*1.75),pose);
  B.jaw.rotation.x-=offer*(.039+.098*chew)*(1-sat((progress-.727)/.166));
  for(const s of [-1,1]){
    const rear=(s===1)!==duel;
    const X=s*mix(rear?.193:.159,rear?.195:.292,seat);
    const Z=mix(rear?.466:-.383,rear?-.756:-.472,seat);
    const heel=rear?mix(-.826,.526,seat):0;
    const y=rear?mix(.201,.101,seat):.081;
    anchor(B,s,X,y,Z,pose,heel);
  }
  const amount=offer*(eat?1-.476*span(progress,.383,.646):1);
  B[source].scale.setScalar(Math.max(.001,amount));
  if(offer>.001){
    const tilt=eat?.297+.504*sip:.196+(.859+.795*sip)*sip+.093*sin(4*t)*sip;
    const Q=rotation(tilt,.148,.061);
    const start=V(-.229,.883+.157*restY,-.338);
    const mouth=actorPoints(B.head,V(-.011,.054,-.109));
    const offset=eat?V(.036,.033+.079*amount,-.084):V(.025,.129,-.075);
    start.y-=.219*seat;
    const point=start.lerp(mouth,sip);
    reach(B,p,-1,point.multiplyScalar(p.scale),offset,Q,offer,true);
  }
  // An elbow taking weight over a raised knee, or a palm bracing on stone.
  const brace=V(mix(.208,.369,seat),mix(.775,.098,seat),mix(-.419,.129,seat));
  if(duel)brace.set(.322,.326,.111);
  const right=rotation(mix(-.44,-1.28,seat),.43,-.631);
  reach(B,p,1,brace.multiplyScalar(p.scale),hand(1),right,pose,true);
  return {pose,sit};
}

function fall(B,p,clock,k){
  const r=p.role,enemy=['knight','warden','brute','shade','cantor','sovereign'].includes(r);
  const armored=['knight','warden','brute'].includes(r),mass=armored||r==='tank'||r==='sovereign';
  const forward=armored||r==='shade'||r==='cantor';
  const side=(r==='duelist'||r==='mage'||r==='brute')?-1:1;
  const t=clock*(armored?.826:r==='shade'?1.37:r==='duelist'?1.134:r==='sovereign'?.731:1)*(.947+p.seed*.142);
  const recoil=arch(t,0,.121,.129,.365);
  const falter=span(t,.086,.417),falling=span(t,.335,.739),settle=span(t,.633,.877);
  const buckle=falter*(1-falling);
  const pitch=(forward?-1:1)*(1.52*falling)+.149*recoil+(forward?-.27:.083)*buckle;
  const bounce=arch(t,.721,.782,.782,.925);
  const impact=arch(t,.634,.71,.71,.796);
  const bed=armored?.253:r==='sovereign'?.20:mass?.178:.167;
  const angle=(side*(.223*buckle+.387*falling)+.058*sin(4.11*t)*bounce);
  const lead=(s)=>s===side;
  const height=mix(.835-.039*recoil,.485,falter);
  const goals=V(side*(.034*recoil-.047*buckle+.073*falling),
    mix(height,bed,falling)+.053*bounce-.024*impact,
    .106*recoil+(forward?-.176:.112)*falling);
  B.pelvis.position.lerp(goals,k);
  aim(B.pelvis,pitch-.132*bounce,-.094*side+.288*side*falling,angle,k);
  aim(B.chest,.267*recoil-.31*buckle+(armored?-.086:forward?.031:mass?.166:.019)*falling+.112*bounce,
    side*(.272*recoil-.372*buckle+.176*falling),side*(.158*recoil+.082*buckle-.288*falling),k);
  aim(B.head,.214*recoil-.33*buckle-.14*settle+.15*bounce,
    side*(.122-.614*falling),side*(.168*recoil+.119*falling),k);
  for(const s of [-1,1]){
    const rear=lead(s),tip=rear?.126:0;
    const start=rear?.157:-.242;
    anchor(B,s,s*(.135+.042*falter),.081+tip*falter,mix(start,rear?.407:-.467,falter),k,rear?-.64*falter:0);
    // The trailing foot folds under the knee a beat before the body rolls.
    const end=span(t,rear?.339:.421,rear?.671:.769)*k;
    const bent=forward?(rear?.04:.105):(rear?.18:.47);
    const tipOut=forward?(armored?.019:-.061):mass?-.079:-.042;
    aim(B['thigh'+s],bent+tipOut+.102*bounce,-s*.089,s*(rear?.208:.249),end);
    aim(B['shin'+s],-.036-1.89*bent-.217*bounce,0,0,end);
    aim(B['foot'+s],-.21+.19*settle,-s*.426,-s*.061,end);
    const flare=rear?.732:.326;
    const swing=(rear?-.264:.821)*recoil+flare*buckle;
    aim(B['upper'+s],swing+.043*falling,s*.26,s*(.26+.392*recoil+.28*buckle+(rear?.38:.67)*falling),k);
    aim(B['fore'+s],-.867+.584*recoil-.486*settle+.073*bounce,s*.211,0,k);
    const q=rotation((forward?-1:1)*1.536,s*.62,-s*.07);
    const elbow=V(s*(rear?.546:.628),forward?.088:.111,forward?-.433:.281);
    if(s>0&&armored){
      elbow.set(.572,r==='knight'?.159:.308,-.404);
      q.copy(rotation(r==='knight'?-1.497:-1.526,.58,0));
    }
    reach(B,p,s,elbow.multiplyScalar(p.scale),V(0,0,-.074),q,falling*k,'fallen');
  }
  // The Sovereign's hoop skirt stays around the legs. Her shoulders fold
  // over its rim and the fallen staff comes to rest outside the circle.
  if(r==='sovereign'){
    const bow=span(t,.318,.693)*k;
    B.pelvis.position.lerp(V(.018,.21+.041*bounce,-.031),bow);
    aim(B.pelvis,-.064,.137,.029,bow);
    aim(B.chest,-1.446+.139*bounce,.205,.156,bow);
    aim(B.head,-.618+.209*bounce,-.264,.226,bow);
    for(const s of [-1,1]){
      anchor(B,s,s*.163,.111,.491,bow,-.81);
      const q=rotation(s>0?-1.543:-.072,s>0?-.098:.22,0);
      reach(B,p,s,V(s*.556,.163,-.527).multiplyScalar(p.scale),V(0,0,-.077),q,bow,true);
    }
  }
  return {prone:forward,falling:falling*k,drop:falter*k,spin:side*falling*k};
}

export function floorMotion(B,p){
  const r=p.role;
  let clock=0,weight=0,dining=0,eat=false,restTime=0;
  let fallen=null,rest=null;
  function update(dt,state){
    const down=state.action==='down';
    if(down){
      if(weight<.001)clock=0;
      clock+=dt;
    }
    weight=down?ease(clock/.199):Math.max(0,weight-dt*2.23);
    if(weight===0)clock=0;
    const field=B.loaf&&!state.seated&&!state.combat&&!down&&
      (state.rest==='bread'||state.rest==='drink'||state.action==='drink');
    if(field){
      eat=state.rest==='bread';restTime=sat(state.restProgress??state.progress??0);
      dining=Math.min(1,dining+dt*9);
    }else dining=Math.max(0,dining-dt*7);
    if(B.loaf)B.loaf.scale.setScalar(.001);
    if(B.bottle)B.bottle.scale.setScalar(.001);
    rest=dining>0?fieldRest(B,p,state.time||0,restTime,eat,dining):null;
    fallen=weight>0?fall(B,p,clock,weight):null;
  }
  function finish(){
    const down=fallen?.falling||0,off=fallen?.drop||0;
    const pose=rest?.pose||0,sit=rest?.sit||0;
    const low=Math.max(pose,off);
    if(low<=.001)return;
    const kneel=pose-sit;
    const long=r==='priest'||r==='mage'||r==='sovereign';
    aim(B.skirt,-.538*kneel-.81*sit,0,0,pose);
    B.skirt.scale.y=mix(B.skirt.scale.y,.575-.336*sit,pose);
    if(down){
      if(r==='sovereign'){
        aim(B.skirt,.052,0,0,down);
        B.skirt.scale.y=mix(1,.238,down);
      }else aim(B.skirt,fallen.prone?-.43:long?.65:.37,.17,0,down);
      aim(B.plait,.37,.16,.88*Math.sign(fallen.spin),down);
      aim(B.ribbon,.059,.26,.337,down);
    }
    for(const s of [-1,1]){
      const fold=B['fold'+s],cape=B['mantle'+s];
      aim(fold,1.07+.263*sit,.05*s,.15*s,pose);
      fold.scale.y=mix(fold.scale.y,.625+.151*sit,pose);
      aim(cape,-.443-.572*sit,.11*s,.256*s,pose);
      if(down){
        aim(cape,fallen.prone?.076:long?.54:.362,0,.29*s,down);
        aim(fold,fallen.prone?-.291:.18,0,s*.025,down);
        if(B['stole'+s])aim(B['stole'+s],.463,0,s*.421,down);
      }
    }
    const lay=Math.max(off,pose);
    if(r==='tank'){
      beside(B,-1,V(-.497,.15,.01),rotation(PI*.5,.112,.001),lay);
      beside(B,1,V(.482,.044,.132),rotation(-1.57,.27,0),lay);
    }else if(r==='priest'||r==='duelist'){
      beside(B,1,V(.434,.04,.034),rotation(-1.569,r==='priest'?.096:.325,0),lay);
    }else if(r==='ranger'){
      beside(B,-1,V(-.47,.084,.17),rotation(-PI*.5,.162,1.451),lay);
    }else if(r==='mage'){
      B['carry-1'].scale.setScalar(Math.max(.001,1-lay*1.29));
    }
  }
  return {update,finish};
}
