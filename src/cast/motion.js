import * as T from 'three';
import {techniques} from './techniques.js';
import {soles} from './gait.js';
import {floorMotion} from './ground.js';
import {workshop,reach,supper,examine} from './reach.js';
import {V,mix,ease,sat,tau} from './atelier.js';

export function skeleton(p){
  const bones=[],index={},at={},joint={};
  function add(id,parent,x,y,z){
    const b=new T.Bone();
    b.name=id;
    at[id]=V(x,y,z);
    b.position.copy(at[id]);
    if(parent){joint[parent].add(b);b.position.sub(at[parent])}
    joint[id]=b;index[id]=bones.length;bones.push(b);
    return id;
  }
  add('pelvis',null,0,.905,0);
  add('chest','pelvis',0,1.13,0);
  add('head','chest',0,1.473,0);
  add('jaw','head',0,1.555,.022);
  add('smile','head',0,1.532,-.08);
  add('plait','head',0,1.605,.127);
  if(p.role==='tank'||p.role==='duelist'||p.role==='priest')add('carry1','chest',p.xElbow,1.104,-.374);
  if(p.role==='tank'||p.role==='ranger'||p.role==='mage')add('carry-1','chest',-p.xElbow,1.104,-.374);
  if(p.role==='ranger'){
    add('string','carry-1',-p.xElbow,1.104,-.24);
    add('arrow','string',-p.xElbow,1.104,-.24);
  }
  add('ribbon','plait',0,1.32,.189);
  add('skirt','pelvis',0,.91,0);
  for(const s of [-1,1]){
    add('eye'+s,'head',s*.044,1.597,-.084);
    add('brow'+s,'head',s*.04,1.624,-.087);
    add('upper'+s,'chest',s*p.xArm,1.375,0);
    add('fore'+s,'upper'+s,s*p.xElbow,1.104,-.012);
    add('palm'+s,'fore'+s,s*p.xElbow,1.104,-.297);
    if(p.role==='tank')add('digits'+s,'palm'+s,s*(p.xElbow+.025),1.104,-.376);
    add('thigh'+s,'pelvis',s*.094,.905,0);
    add('shin'+s,'thigh'+s,s*.094,.493,-.016);
    add('foot'+s,'shin'+s,s*.094,.083,0);
    add('fold'+s,'pelvis',s*.095,.905,0);
    add('mantle'+s,'pelvis',s*.126,1.065,.133);
  }
  if(p.role==='warden'){
    add('wheel','chest',0,1.495,.226);
    add('maw','palm1',p.xElbow,1.739,-.374);
    for(const s of [-1,1])add('face'+s,'palm1',p.xElbow,1.739,-.374+s*.124);
  }
  if(p.role==='sovereign'){
    add('hymn','head',0,1.557,0);
    add('chorus','chest',0,1.193,0);
    for(const s of [-1,1])add('stole'+s,'chest',s*.187,1.421,.117);
  }
  if(['priest','tank','duelist','ranger','mage'].includes(p.role)){
    add('bottle','palm-1',-p.xElbow+.025,1.104,-.372);
    add('loaf','palm-1',-p.xElbow+.036,1.137,-.381);
  }
  return {joint,at,index,bones};
}

const sin=Math.sin,cos=Math.cos,PI=Math.PI,clamp=T.MathUtils.clamp;
const dmp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt));
// Physical half-stride, lateral offset beyond the hips, pelvic drop, stance
// lean and shoulder yaw in combat. Negative step plants the weapon foot.
const footing={
  priest:  [.131,.054,.027,.034,-.047],
  tank:    [.312,.116,.132,.227,-.371],
  duelist: [-.332,.093,.126,.284,.307],
  ranger:  [.213,.113,.068,.102,-.243],
  mage:    [.167,.062,.052,.071,-.154],
  knight:  [.227,.15,.061,.181,.148],
  brute:   [.218,.126,.096,.202,.174],
  warden:  [.206,.121,.089,.166,.148],
  cantor:  [.161,.061,.043,.093,-.161],
  shade:   [.117,.047,.015,.132,-.09]
};
const eul=new T.Euler(),Q=new T.Quaternion(),identity=new T.Quaternion();
export function director(rig,p){
  const {joint:B}=rig,r=p.role,tank=r==='tank',duel=r==='duelist',ranger=r==='ranger',mage=r==='mage',heavy=p.heavy||0,w=p.male?.92:1;
  const [step,spread,drop,crouch,angle]=footing[r]||[.057,.038,0,0,0];
  let battle=0,blow=1,impactLatch=false,lastHit=0,gaze=0,listening=0,attend=0;
  let offered=0,release=0,separation=1.24,gesturing=0;
  let gearTime=0,split=0,glory=0,caught=0,shieldHit=false,seat=0,smile=0,stance=0,work=0,brace=0,sip=0,phase=p.seed,run=0,cast=0,talk=0,greet=0,fall=0,land=0,air=0,airV=0,wasAir=false,turn=0,trailed=0;
  function rot(id,x=0,y=0,z=0){B[id].rotation.set(x,y,z,'YXZ')}
  function grip(s,rx,ry,rz){
    // Cancel upper-chain rotation so the staff remains plumb as she moves.
    const q=B['palm'+s].quaternion;
    q.copy(B.pelvis.quaternion).multiply(B.chest.quaternion).multiply(B['upper'+s].quaternion).multiply(B['fore'+s].quaternion).invert();
    q.multiply(Q.setFromEuler(eul.set(rx,ry,rz,'YXZ')));
  }
  function followHand(s){
    const tool=B['carry'+s];
    const q=tool.quaternion;
    tool.position.set(0,0,-.077);q.identity();tool.scale.setScalar(1);
    for(const j of ['palm','fore','upper']){
      const b=B[j+s];
      tool.position.applyQuaternion(b.quaternion).add(b.position);
      q.premultiply(b.quaternion);
    }
  }
  const feet=soles(rig,p),floor=floorMotion(B,p),moves=techniques(B,p);
  let leading=1,landing=1,flight=0,yawRate=0,bank=0,accel=0,pace=0;
  let travel=0,pivot=0,pressed=0;
  function leg(s,stride,contact,down,side,back,alt){
    const q=(phase+(s===1?.5:0))%1;
    const hip=B['thigh'+s].position,offset=hip.clone().applyQuaternion(B.pelvis.quaternion).sub(hip);
    const stanceZ=mix(.057+.073*cast+.074*stance+.062*(r==='knight'),step,battle);
    const stanceX=mix(.038+.021*cast+.041*stance+.097*(r==='knight'),spread,battle);
    const foot=feet.plant(s,q,stride,contact,run,alt,side,back,stanceX,stanceZ,s*step>0?battle:0,turn,air);
    const replant=pivot*Math.max(0,s*sin(phase*tau))**1.3;
    const dz=mix(foot.z,-.414+s*.041,seat)-offset.z-B.pelvis.position.z*battle+.044*replant;
    const dx=mix(foot.x-s*.094,s*(p.male?.078:.029),seat)-B.pelvis.position.x-offset.x;
    const dy=.824+down-foot.h-.075*replant+offset.y;
    const d=Math.min(.82261,Math.hypot(dy,dx,dz));
    const a=.4123105,b=.41031208;
    const knee=Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1));
    const thigh=-Math.atan2(dz,Math.hypot(dy,dx))+Math.atan2(b*sin(knee),a+b*cos(knee))-.038815;
    const bent=s===(duel||mage||r==='knight'?-1:1);
    const tuck=bent?(ranger?.365:.533):.103;
    const lead=s===leading,coil=ease(flight/.44),open=ease((flight-.48)/.52);
    // Take off over the planted leg, tuck the other knee, reach down for
    // the floor before landing. The free heel follows half a beat later.
    const jumpPitch=lead?.69+.421*coil-.79*open:-.362+.596*coil-.276*open;
    const fold=lead?-.68-.825*coil+1.138*open:-.322-.731*coil+.738*open;
    const pitch=mix(mix(thigh,jumpPitch,air),tuck-.039,fall);
    const shin=mix(mix(.07782-knee,fold,air),.058-2*tuck,fall);
    const roll=mix(mix(Math.atan2(dx,dy),s*(lead?.122:.152),air),s*(bent?.213:.137),fall);
    const openCloth=(.78+.13*alt)*Math.max(0,pitch-.064)*run;
    rot('fold'+s,.86*seat+openCloth+(lead?.616:.136)*air+.209*cast+.19*stance+.035*sin(tau*phase+s),.035*s,.058*s*run);
    const thighQ=B['thigh'+s].quaternion;
    thighQ.setFromEuler(eul.set(pitch,0,roll,'ZXY'));
    rot('shin'+s,shin);
    const footQ=B['foot'+s].quaternion;
    const ankle=mix(foot.pitch,(lead?-.19:-.714)+.247*coil-(lead?.169:.054)*open,air);
    footQ.copy(thighQ).multiply(B['shin'+s].quaternion).invert()
      .multiply(Q.setFromEuler(eul.set(ankle,foot.yaw-s*.186*fall,0,'YXZ')));
    if(fall<.999)thighQ.premultiply(Q.copy(B.pelvis.quaternion).invert().slerp(identity,fall));
  }
  return function update(dt,state={}){
    const {time=0,mood='neutral',progress:pr=0,speed=0,hit=0}=state;
    const action=state.rest==='bread'||state.rest==='drink'?'idle':state.action||'idle';
    for(const id of ['skirt','fold1','fold-1'])B[id].scale.y=1;
    dt=Math.max(.00001,Math.min(.1,dt));
    const t=time+p.seed*7,st=state.strafe||0,back=state.backwards?-1:1;
    seat=state.seated?1:dmp(seat,0,12,dt);
    // A private exchange can be interrupted by leaving dialogue. No part of
    // the paired performance carries over to a held weapon or a seated pose.
    const aside=(tank||r==='priest')&&!state.seated&&!state.combat&&(action==='talk'||action==='listen');
    if(aside&&state.examineHand){
      offered+=dt;release=0;
      if(Number.isFinite(state.handDistance))separation=clamp(state.handDistance,1,1.35);
    }else if(aside&&offered>0&&release<.61)release+=dt;
    else {offered=0;release=0}
    const accept=ease(offered/.6)*(1-ease(release/.58));
    const active=state.combat&&footing[r]&&!state.hall&&!state.seated&&!['talk','listen','down'].includes(action);
    battle=dmp(battle,active?1:0,12,dt);
    const tracking=state.seated&&Number.isFinite(state.lookAt);
    const focus=tracking?clamp(state.lookAt,-1.56,1.56):0;
    gaze=dmp(gaze,focus,8+4*p.seed,dt);
    attend=dmp(attend,.263*focus,5.2+1.43*p.seed,dt);
    listening=dmp(listening,tracking?1:0,11,dt);
    const walking=Math.min(6.95,Math.abs(speed)/p.scale);
    const ground=state.air==null&&action!=='jump';
    if(!ground){
      if(!wasAir)leading=phase<.5?1:-1;
      airV=state.air||0;wasAir=true;
      flight=sat(.5-airV/12.5);
    }
    if(ground&&wasAir){landing=0;wasAir=false;phase=leading<0?0:.5}
    landing+=dt;
    land=ease(landing/.093)*(1-ease((landing-.096)/.211));
    air=dmp(air,ground?0:1,ground?31:14,dt);
    yawRate=dmp(yawRate,clamp(state.turn||0,-7,7),19,dt);
    turn=dmp(turn,clamp(state.turn||0,-4,4),11,dt);
    bank=dmp(bank,yawRate,6,dt);
    accel=dmp(accel,(walking-pace)*.43,9,dt);
    pace=dmp(pace,walking,11,dt);
    const fast=ease((pace-1.67)/3.38);
    const stride=mix(1.47,3.052,fast)*(1+.045*heavy-.019*duel-.053*mage+.029*(p.seed-.5))*clamp(walking/.95,.33,1);
    const prev=phase;
    pivot=dmp(pivot,sat((Math.abs(yawRate)-.86)/3)*(1-sat(walking/1.27))*(1-seat),15,dt);
    phase=(phase+(ground?walking*dt/stride+.905*pivot*dt:0))%1;
    if(state.onStep&&ground&&walking>.38&&action!=='down'&&
       (phase<prev||prev<.5&&phase>=.5))state.onStep(phase<.5?-1:1);
    const a=phase*tau;
    run=dmp(run,ground?sat(walking/.89):0,ground?13:12,dt);
    const contact=.476-.259*fast;
    feet.start(dt,speed);
    const push=cos(a-PI*contact);
    const beat=sin(a-(.5*PI)*contact);
    travel=dmp(travel,run,9,dt);
    pressed=dmp(pressed,Math.max(0,-accel),13,dt);
    const recoil=action==='heal'?1-ease(pr):0;
    cast=dmp(cast,action==='cast'?1:recoil,action==='cast'?17:16,dt);
    const chant=action==='cast'?pr:0;
    const speaking=state.talk??(action==='talk');
    talk=dmp(talk,speaking?1:0,14,dt);
    gesturing=dmp(gesturing,speaking&&!(aside&&state.examineHand)?1:0,14,dt);
    greet=dmp(greet,speaking||action==='talk'||action==='listen'?1:0,10,dt);
    fall=0;
    const kick=action==='hit'?Math.sin(pr*Math.PI):hit;
    const attack=action==='attack',block=action==='block';
    caught=dmp(caught,kick,18,dt);
    // A single impact drives the shoulder back, sinks the hips, then releases
    // the pressure. Grounded feet keep their world anchors during the catch.
    const incoming=!!state.impact;
    if(tank&&action!=='down'&&!state.hall&&
       ((incoming&&!impactLatch)||(kick>lastHit+.21&&blow>.11)))blow=0;
    impactLatch=incoming;lastHit=kick;
    const load=ease(blow/.073)*(1-ease((blow-.092)/.178));
    const rebound=ease((blow-.166)/.113)*(1-ease((blow-.291)/.197));
    const shock=load-.226*rebound;
    if(tank)brace=dmp(brace,block||state.brace||blow<.216?1:0,19,dt);
    blow=Math.min(1,blow+dt);
    const sentry=r==='knight',key=state.spell;
    const litany=attack&&(key==='pulse'||key==='toll');
    const special=attack&&((r==='brute'||r==='warden')&&(key==='shatter'||key==='crush')||tank&&key==='charge'||duel&&key==='lunge');
    const start=duel?.45:sentry?.438:.481,turning=ease((pr-start)/(.65-start));
    const draw=attack?ease(pr/.34)*(1-(ranger?ease((pr-.675)/.31):turning)):0;
    const strike=attack&&!ranger?turning*(1-ease((pr-.665)/.335)):0;
    const follow=attack&&!ranger?Math.sin(PI*sat((pr-.65)/.35)):0;
    const latch=draw+strike;
    stance=dmp(stance,block?1:latch,12,dt);
    const giant=r==='brute'||r==='warden',armored=sentry||giant,queen=r==='sovereign',shade=r==='shade',cantor=r==='cantor';
    const breath=sin(t*2.42+sin(t*.87)*.45);
    if(queen||r==='warden'){
      split=dmp(split,state.phase>=2?1:0,4.6,dt);
      glory=dmp(glory,state.phase>=3?1:0,4.4,dt);
      if(queen){
        B.hymn.scale.setScalar(.013+split*(.987+.047*sin(t*4.71)));
        B.chorus.scale.setScalar(.013+glory*(.987+.044*cos(t*4.71)));
        B.chorus.position.y=.089+.028*sin(3.021*t);
        rot('chorus',.044*sin(3.66*t),t*.76,.061*cos(1.48*t));
        for(const s of [-1,1])rot('stole'+s,-.107-.146*run+.048*sin(t*2.71+s*1.98),.017*s,.01*s+.121*s*split+.087*s*glory+.041*sin(t*1.97));
      }else{
        gearTime=(gearTime+dt*split*.491)%tau;
        rot('wheel',0,0,gearTime+.03*sin(t*1.81));
        B.maw.scale.setScalar(Math.max(.001,split));
        for(const s of [-1,1])B['face'+s].position.z=-.077+s*(.124+.107*split);
      }
    }
    const ready=battle*(1-run),drive=ready*(1-.625*strike);
    const lean=crouch*drive+.096*brace-.29*shock+(.06+.13*fast+.069*duel-.02*tank)*run+.11*strike-.085*draw+.067*follow+.13*air-.075*cast+.212*land+.076*accel+.029*pressed-.038*mage*run;
    const travelBob=-drop*ready-.062*load-.022*brace-.017-.049*sentry*(1-run)-(.016+.024*fast)*run*cos(2*(a-PI*contact))-(.084+.016*fast)*run-.046*pressed-.026*pivot-.041*cast-.115*land-.073*latch-(tank?.043:.014)*accept;
    const bob=mix(mix(queen?travelBob*.37+.027:travelBob,.447/p.scale+.093-.905,seat),armored?.003:-.014,fall);
    const sway=cos(a-.222)*run;
    const foot=r=>leg(r,stride,contact,bob,-st,back*Math.sqrt(Math.max(0,1-st*st)),fast);

    const lunge=ready*((duel?.169:tank?.109:.054)*strike+.045*brace);
    B.pelvis.position.set(.019*beat*run-.012*bank*run-.024*cast-.041*brace+.053*shock,.905+bob-.763*fall+(shade?.157+.087*sin(t*2.43):0),.035*fall-(shade?.296:.043)*strike-lunge+.097*shock);
    rot('pelvis',1.494*fall,-.126*sway-.022*bank*(1-seat)-.09*cast-.128*draw+.14*strike+.279*angle*drive+.087*shock,.037*beat*run+.044*brace);
    foot(1);foot(-1);
    rot('chest',-lean+.017*breath+(tank?.042:.18)*kick-.06*talk+.083*fall,.286*sway+.042*yawRate*(1-seat)+.22*cast+(tank?-.052:-.23)*kick-.32*draw+.253*strike+.23*follow+.721*angle*drive+.166*shock,turn*.051*run+.036*cast+.019*breath-.154*shock+.054*brace);
    rot('head',.48*lean-.035*breath+.038*sin(t*8)*talk-.16*cast-.14*kick-.13*(mood==='sad'),-.19*sway-.13*cast+.26*draw-.25*strike+.095*sin(t*1.27)*(1-greet)+.045*turn*(1-seat),.04*sin(1.66*t)+talk*.069*sin(t*3.82));
    const syllable=(.36+.26*sin(time*24)+.24*sin(time*38)+.12*sin(time*11))*ease((sin(t*3.78)+1)*1.5);
    smile=dmp(smile,mood==='happy'?1:mood==='sad'?-.84:mood==='angry'?-.65:0,9,dt);
    B.smile.position.y=.059+.0034*smile+.0008*talk*sin(time*4.32);
    rot('jaw',-.128*talk*syllable-.031*cast-.009*Math.max(0,smile));
    B.head.rotation.y+=fall*(duel?-.32:.273)-.79*angle*drive;
    B.head.rotation.x+=.182*shock+.336*crouch*drive;
    const blink=1-ease((Math.abs((t%4.47)-2.18)-.023)/.078);
    for(const s of [-1,1]){
      const h=B['brow'+s];
      h.position.y=.151+(mood==='sad'?.005:mood==='angry'?-.006:.002*breath)+talk*(s>0?.005:.002)*sin(t*5.73);
      h.rotation.z=s*((mood==='sad'?-.22:mood==='angry'?.173:.008)+.084*cast);
      B['eye'+s].scale.y=Math.max(.035,(1-blink)*(action==='down'?0:1)*(1-.1*cast-.17*(mood==='happy')));
    }
    // Free arm gathers slowly; a release pushes the heel of the hand forward.
    
    const drift=sin(t*3.2)*.04;
    rot('upper-1',-.62*sway+.48*talk+.23*air,-.13*talk,-.163-.2*talk-.21*air+drift);
    rot('fore-1',-1.265+.654*run+.16*sway+.60*talk+.19*sin(t*5)*talk,-.26*talk,0);
    rot('palm-1',.08+.46*cast+.15*sin(3.7*t)*talk,0,.09+.19*cast+.31*talk);
    rot('upper1',.105+.317*sway-.18*cast-.17*air-.632*greet,-.20-.08*cast,.186+.128*run+.14*cast);
    rot('fore1',-.473+.226*run+.16*cast-.115*sway-.062*breath-.213*greet,-.17,0);
    grip(1,-.064-.42*run+.15*cast-.11*air+1.52*fall+.948*greet,-.16+.16*sin(t*1.13),-.116+.174*run-.044*cast-.032*sway-.419*greet);
    if(r==='priest'){
      const free=(1-cast)*(1-greet)*(1-fall);
      const liftArm=air*(.72+.28*sin(PI*flight));
      const cycle=cos(a-.436);
      const strideWeight=run*free;
      const bend=-1.018+.731*fast;
      const load=(.42+.28*fast)*cycle;
      B['upper-1'].rotation.x=mix(B['upper-1'].rotation.x,-.141-load,strideWeight);
      B['upper-1'].rotation.z+=free*(-.068*sway-.122*run*fast-.066*pressed);
      B['fore-1'].rotation.x=mix(B['fore-1'].rotation.x,bend-(.166+.135*fast)*cos(a-.75),strideWeight);
      B['palm-1'].rotation.x+=free*(run*(.17*sin(a-.59)+.074*fast)+.038*turn);
      B['upper-1'].rotation.x+=liftArm*(leading>0?.54:-.34)-.214*land;
      B['upper-1'].rotation.z-=liftArm*(.946-.356*flight);
      B['fore-1'].rotation.x+=.604*liftArm-.107*land;
      B.upper1.rotation.x=mix(B.upper1.rotation.x,.149+.329*cycle,strideWeight)+.164*liftArm-.144*land;
      B.upper1.rotation.z+=.206*liftArm;
      B.fore1.rotation.x=mix(B.fore1.rotation.x,-.281+.155*fast-.156*cycle,strideWeight)+.282*liftArm+.27*land;
      const reachOut=(.39+.306*fast)*travel+.077*sway+.069*accel;
      grip(1,-.064-reachOut+.15*cast-.499*liftArm-.21*land+1.52*fall+.948*greet,
        -.16+.16*sin(t*1.13)+.104*beat*run-.047*bank,
        -.116-.121*travel-.044*cast-.07*sway-.419*greet-.211*liftArm);
      // An intake, a sustained lift and a clear release. Instant heals launch
      // off the hip, committed heals finish with a straightened elbow.
      const finish=ease((chant-.76)/.24),sun=key==='choir'||key==='flower';
      const lift=ease(chant/.39)*(1-.18*finish),flare=sun?.12:0;
      const amount=Math.max(cast,recoil);
      if(amount>.001){
        const circle=sin(chant*tau)*cast;
        let x=-.347-(.168+flare)*lift+.043*recoil;
        let y=1.24+(.328+flare)*lift+.23*recoil;
        let z=-.372-.122*lift-.297*recoil;
        let tilt=.15+.61*lift-.26*recoil;
        if(sun){x-=.158*circle;y-=.087*circle;z-=.082*(1-Math.cos(chant*tau))}
        if(key==='slow'){x+=.28*(1-chant);y-=.156*circle;z+=.136*circle;tilt+=.21*circle}
        if(key==='quick'){x+=.17*lift;y-=.079*lift;z-=.163*lift}
        if(key==='ward'||key==='bless'){x-=.089;y+=.144;tilt+=.211}
        if(key==='hot'||key==='cleanse'){x+=.086;y-=.17;tilt-=.31}
        if(key==='bolt'||key==='chains'||key==='bell'){x+=.174*lift;y-=.237*lift;z-=.197*lift;tilt-=.93*lift}
        if(key==='rez'){x+=.122;y-=.667*(1-chant);z-=.091;tilt+=.33}
        const q=new T.Quaternion().setFromEuler(eul.set(tilt,.27+.14*lift,1.06+.27*lift,'YXZ'));
        reach(B,p,-1,V(x,y,z),V(0,.007,-.15),q,amount);
      }
    }
    if(tank||duel||armored){
      const flash=duel?1:.46;
      rot('upper1',.18+.26*sway+.17*draw+1.12*strike+.38*follow,-.18+.39*strike,.185+.41*draw+.09*run);
      rot('fore1',-.81+.22*run+1.67*draw-.58*strike-.25*follow,-.12-.43*draw+.24*strike,.01);
      if(sentry){
        // The clapper is lifted first. The weight carries the right shoulder
        // across the body after impact, then the forearm draws the haft back.
        const set=sin(t*1.82);
        rot('upper1',.071+.149*sway+.856*draw+1.302*strike+.297*follow,-.224+.51*strike,.242+.663*draw+.09*run);
        rot('fore1',-.593+.28*run+1.001*draw-.724*strike-.617*follow,-.053-.561*draw+.155*strike,.016);
        grip(1,-.172+.072*set+1.077*draw-1.716*strike-.722*follow+1.06*fall,-.146+.131*strike+.364*follow,-.037+.604*draw-.11*strike);
        B.chest.rotation.x+=.084*draw-.117*strike-.073*follow;
        B.chest.rotation.y+=-.128*draw+.128*strike+.121*follow;
      }else if(giant){
        rot('upper1',.202+.126*sway+.633*draw+1.16*strike,-.17+.32*strike,.307+.48*draw);
        rot('fore1',.047+1.025*draw-1.47*strike-.288*follow,-.21+.29*strike,.01);
        grip(1,.417+.072*run+.196*draw-2.11*strike-.49*follow+.91*fall,.34-.363*strike+.302*follow,-.24+.48*draw);
      }else{
        const poised=ready*(1-latch);
        B.upper1.rotation.x+=.225*poised-.314*shock;
        B.upper1.rotation.z+=.183*poised+.199*shock;
        B.fore1.rotation.x+=.325*poised;
        grip(1,-2.13+.21*run+2.76*draw+.523*strike-.28*follow+2.04*fall+(duel?1.278:.576)*poised-.36*shock,-.32+.28*strike+.53*follow+.48*poised,.04+flash*.56*draw-.274*poised);
      }
      if(tank){
        const ward=.16+.19*kick+.21*draw+.29*ready+.497*brace;
        rot('upper-1',.135+.64*ward-.11*sway,.14,-.216+.094*ward);
        rot('fore-1',-.43+.21*ward,.22-.65*ward,0);
        grip(-1,-.11+.17*ward+1.51*fall,.93-.835*ward-.13*ready,.071*sway-.16*ward);
      }else{
        rot('upper-1',-.57*sway-.43*strike+.29*draw+.37*talk,.19*draw,-.177-.518*latch-.247*talk-.206*sentry);
        rot('fore-1',-1.223+.65*run+.28*draw+.58*talk,.225*strike+.11*run,-.022);
      }
    }
    if(ranger){
      rot('upper-1',.258+.99*latch-.13*sway,-.058,-.169-.032*latch);
      rot('fore-1',-.811-.324*latch+.19*run,.17-.37*latch,0);
      grip(-1,-.226+.241*latch,0,.114-.132*latch);
      rot('upper1',.17+.5*sway-.285*draw+.51*strike,-.26*latch,.167+.74*latch);
      rot('fore1',-1.044+.33*run+1.17*latch-.61*strike,.16+1.11*latch,.014);
    }
    if(cantor||queen){
      const majesty=queen?.57:.0;
      rot('upper-1',.068+.491*draw+1.042*strike,.19,-.43-majesty*.64-.517*draw);
      rot('fore-1',-.47+majesty*.84+.44*draw-.519*strike,.197,-.064);
      rot('palm-1',-.073,0,-1.5*queen);
      rot('upper1',.144+.056*sway+.85*strike,-.239,.33+majesty*.414+.239*draw);
      rot('fore1',-.443+.55*majesty+.574*draw-.417*strike,-.24,.097);
      grip(1,-.078-.75*strike+.166*draw,-.179+.667*strike,-.141-.236*draw+.469*strike);
    }
    if(shade)for(const s of [-1,1]){
      rot('upper'+s,.516-.284*draw+.78*strike+.157*sin(t*2.86+.83*s),-.141*s,s*(.245+.38*draw));
      rot('fore'+s,-.76+.45*draw-.59*strike-.089*sin(t*2.27),s*.18,0);
      rot('palm'+s,-.427+.42*strike,0,-s*1.25);
    }
    if(mage){
      rot('upper-1',.234-.19*sway+1.08*strike-.25*draw,.26,-.278-.18*draw);
      rot('fore-1',-.247+.79*draw-.91*strike,.035,0);
      grip(-1,.057,0,0);
      rot('upper1',.021+.44*sway+.45*draw+.71*strike+.49*talk,-.11,.178+.36*strike+.11*draw);
      rot('fore1',-1.226+.34*run+1.26*draw+.24*strike+.68*talk,.473*draw,.029);
    }
    shieldHit=!!(armored&&attack&&!litany&&!special&&(state.intoShield||shieldHit&&pr>.48));
    if((tank||armored||duel)&&!litany&&!special&&(strike>.001||shieldHit&&pr>.451)){
      // A melee sweep becomes a placed contact only for the last part of the stroke.
      const foe=armored,reachDefault=tank||duel?1.55:r==='warden'?2.15:giant?1.84:1.81;
      const dist=clamp(state.reach||reachDefault,reachDefault-(shieldHit?.31:.135),reachDefault+.17);
      const pre=sat((.65-pr)/.178),backArc=ease((pr-.673)/.302);
      const dx=shieldHit?.139+.67*pre:.052;
      const z=-dist+(shieldHit?(sentry?.775:.866)+.708*pre**2:giant?.143:.06);
      const y=foe?1.173+giant*.052+(shieldHit?1.47*pre:0):1.22-duel*.097;
      const pitch=shieldHit?(sentry?-2.14:-2.12)+1.49*pre:sentry?-1.94:giant?-1.884:-1.66;
      const yaw=shieldHit?.61-.322*pre:sentry?.263:giant?.215:.112;
      const aim=new T.Quaternion().setFromEuler(eul.set(pitch,yaw,-.026,'YXZ'));
      const offset=V(duel?.124:0,sentry?.769:giant?(r==='warden'?.896:.796):duel?.961:.911,-.077);
      const weight=shieldHit?ease((pr-.451)/.111)*(1-ease((pr-.968)/.032)):ease(strike)*.92;
      const goal=V(dx,y,z);
      if(shieldHit&&pr>.65){
        // Recoil follows the hand. The clapper clears the shield to the side
        // before it rises, so it cannot strike a second time on the return.
        goal.sub(offset.applyQuaternion(aim).multiplyScalar(p.scale));
        const rest=sentry?V(.53,.936,-.233):V(.51,1.218,-.291);
        goal.lerp(rest.multiplyScalar(p.scale),backArc);
        goal.z+=(sentry?.235:.218)*sin(Math.pow(backArc,.58)*PI)-.043*sin(PI*ease((pr-.65)/.079));
        aim.setFromEuler(eul.set(mix(pitch,sentry?-.186:.417,backArc),mix(yaw,sentry?-.132:.34,ease((pr-.673)/.196)),mix(-.026,sentry?-.03:-.24,backArc),'YXZ'));
        offset.set(0,0,0);
      }
      reach(B,p,1,goal,offset,aim,weight,'sweep');
    }
    if(tank&&brace>.001){
      const q=new T.Quaternion().setFromEuler(eul.set(.026-.264*shock,.058+.496*shock,-.109+.283*shock,'YXZ'));
      reach(B,p,-1,V(-.149-.091*shock,1.177-.079*load-.024*caught,-.532+.198*shock),V(0,0,-.077),q,brace,true);
    }
    if(queen&&!litany&&strike>.001){
      const q=new T.Quaternion().setFromEuler(eul.set(-1.95,.375,.04,'YXZ'));
      reach(B,p,1,V(.106,1.359,-2.361),V(0,.906,-.077),q,ease(strike));
    }
    if(litany){
      // The free hand calls the chorus. A toll raises the weapon instead,
      // then cuts downward sharply, away from the party's melee line.
      const hymn=key==='pulse';
      const intone=ease(pr/.186)*(1-ease((pr-.793)/.207));
      const hit=ease((pr-.518)/.132)*(1-ease((pr-.693)/.267));
      const circle=sin(pr*PI*2.2);
      B.chest.rotation.y=mix(B.chest.rotation.y,.042*circle,intone);
      B.chest.rotation.x=mix(B.chest.rotation.x,.143-.261*hit,intone);
      B.head.rotation.x=mix(B.head.rotation.x,-.018-.086*hit,intone);
      for(const s of [-1,1]){
        const high=hymn||s>0;
        const x=s*(high?.414+.091*circle:.461);
        const y=high?(queen?1.31:1.49)-.31*hit:1.131+.284*hit;
        const z=-.414-.137*hit+.061*circle;
        const wrist=V(x,y,z).multiplyScalar(p.scale);
        const angle=s>0?(hymn?-.162:.296)-1.067*hit:.286+.119*circle;
        const q=new T.Quaternion().setFromEuler(eul.set(angle,s<0?.203:-.146,s<0?-1.22:-.158,'YXZ'));
        reach(B,p,s,wrist,V(0,0,-.036),q,intone,true);
      }
    }
    moves.update(dt,state,attack,split);
    floor.update(dt,state);
    if(r==='priest'){
      followHand(1);
      B.carry1.scale.setScalar(state.seated?.001:1);
    }else if(B.carry1||B['carry-1']){
      const stowed=!!state.hall||!!state.seated||action==='rest'||action==='talk'||action==='listen';
      if(stowed){
        const talk=gesturing;
        const dinner=action==='rest'||!!state.dinner||!!state.seated;
        const w=sin(time*1.28+p.seed*19);
        const raised=ease((w-.36)/.63)*dinner;
        const openPalm=mage?1:0;
        const light=duel?.26:ranger?.06:0;
        rot('upper1',.032+.201*sway+.238*talk+.28*raised,.115*raised,.169+.053*breath+.201*light+.09*talk);
        rot('fore1',-1.32+.14*breath+.641*light+.617*talk+.879*raised,.13+.31*raised+.35*talk,.031);
        rot('palm1',.18-.15*w,0,-.19-openPalm*.54);
        rot('upper-1',.011-.244*sway+.286*talk+.18*light,-.28*light,-.176-.11*talk);
        rot('fore-1',-1.21+.265*light+.68*talk+.14*sin(t*1.69),-.27-.41*talk,0);
        rot('palm-1',.184,0,.17+.268*talk);
        // Nessa speaks with a turning palm. Bram makes a smaller promise
        // against his breastplate. Kit never extends a hand far from his chest.
        const considerate=mood==='sad',intense=mood==='angry';
        const beat=talk*(.45+.55*ease((sin(time*3.08+p.seed*5)+.52)/1.41))*(1-accept);
        B.chest.rotation.y+=talk*(duel?.18:-.087)*sin(.87*time+.7);
        B.head.rotation.x+=talk*(.046*sin(5.4*time)+.023*sin(8.23*time))-.045*considerate;
        B.head.rotation.z+=talk*(duel?-.077:.049)*(1+.63*w);
        if(beat>.001){
          const s=duel?-1:1;
          const turnPalm=new T.Quaternion().setFromEuler(eul.set(.27+.37*beat,.41*s,s*(-1.19+.7*beat),'YXZ'));
          const qx=duel?-.172:tank?.06:ranger?.191:.276;
          const h=1.25+.095*beat+.043*sin(3.41*time);
          const z=(tank?-.254:-.396)-.064*intense+.031*considerate;
          reach(B,p,s,V(qx,h,z).multiplyScalar(p.scale),V(0,0,-.094),turnPalm,beat);
        }
        if(B.carry1){
          B.carry1.position.set(.25,-.104,.025);
          B.carry1.rotation.set(2.565,.13,0);
          B.carry1.scale.setScalar(dinner?.001:1);
        }
        if(B['carry-1']){
          B['carry-1'].position.set(.0,-.003,.261);
          B['carry-1'].rotation.set(0,Math.PI,ranger?.428:.102);
          B['carry-1'].scale.setScalar(mage||dinner?.001:1);
        }
      }else{
        if(B.carry1)followHand(1);
        if(B['carry-1'])followHand(-1);
        if(mage)B['carry-1'].scale.setScalar(Math.max(.001,1-2.6*fall));
      }
      if(ranger){
        const drawLength=attack&&!stowed?ease(pr/.57)*(1-ease((pr-.605)/.045)):0;
        // Anchor the nock alongside the dominant cheek, clear of the hood.
        B.string.position.set(.108*drawLength,.057*drawLength,.134+.35*drawLength);
        B.arrow.scale.setScalar(drawLength>.432?1:.001);
        B.arrow.rotation.set(-.102*drawLength,.19*drawLength,0,'YXZ');
        const settle=ease((pr-.699)/.269);
        const drawHand=attack&&!stowed?ease(ease(pr/.57)*2.2)*(1-settle):0;
        if(drawHand>.001){
          const release=ease((pr-.605)/.103);
          const nock=B.string.position.clone();
          // The fingers let go before the string accelerates. The hand
          // continues behind the cheek, then relaxes down to his side.
          if(pr>.605)nock.set(.108,.057,.484);
          for(let b=B['carry-1'];b?.isBone;b=b.parent)nock.applyQuaternion(b.quaternion).add(b.position);
          const q=new T.Quaternion().setFromEuler(eul.set(.15,.813-.36*release,0));
          const point=nock.multiplyScalar(p.scale).lerp(V(.183,1.417-.183*moves.crouch,.068),release);
          reach(B,p,1,point,V(.009,0,-.073),q,drawHand,'sweep');
        }
      }
    }
    if(p.tip){
      work=dmp(work,action==='work'?1:0,11,dt);
      if(work>.001)workshop(B,p,time,work);
    }
    if(tank)for(const s of [-1,1]){
      const fingers=B['digits'+s];
      fingers.rotation.y=0;
      fingers.scale.set(1,1,1);
    }
    if(offered>0)examine(B,p,time,offered,release,separation,accept);
    if(seat>.001)supper(B,p,time,talk,seat,gaze,attend,listening,state);
    trailed=dmp(trailed,turn,5,dt);
    rot('skirt',-.592*seat-(.232+.185*fast)*travel-(.286-.02*airV)*air-.081*run*push+.044*sin(t*2.4)-.078*land,.141*sway+.08*sin(t*1.85),.063*trailed+.023*sin(t*2.29));
    if(r==='priest'||mage){
      const gather=.106*travel+.181*air+.056*land;
      B.skirt.scale.y=1-gather*(1+.18*sin(a*2-.24));
      for(const s of [-1,1])B['fold'+s].scale.y=1-gather*(.9+s*.34*sin(a+.21));
    }
    rot('plait',.61*lean-(.196+.151*fast)*travel+.089*cast-(.129+.248*flight)*air+.032*breath+.057*run*beat,-.06*sin(t),-.091*trailed-.156*sway+.045*sin(t*2.94));
    if(r==='priest'&&offered>0)B.plait.rotation.x+=.178*ease((offered-.37)/.72)*(1-ease(release/.464));
    rot('ribbon',-.155*travel-.163*air+.031*sin(t*2.28)-.14*run*cos(2*a-1.12),.06*sin(t*1.11),.198*beat*run+.148*sin(2.75*t)-.08*trailed);
    for(const s of [-1,1]){
      const flutter=travel*(.077*sin(a*2+s*.771)+.093*s*beat+.04*sin(12.13*t+3*s));
      rot('mantle'+s,-.42*seat-(.179+.181*fast)*travel-.196*shock-.12*drive+.067*sin(t*2.67+s)-.093*cast-(.28+.26*flight)*air+flutter,
        .158*sway+.07*sin(t+s),-trailed*.088+s*(.104*travel+.088*cast)+.04*sin(t*1.89+s));
    }
    floor.finish();
  };
}
