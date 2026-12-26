import {mix,ease,sat,tau} from './atelier.js';

const {sin,cos,PI,abs,hypot}=Math;

// Position and tangent at the two toe-off / heel-strike boundaries must
// match the moving floor. The ankle travels further back while the folded
// shin comes through. It only rises high when already behind the knee.
function hermite(u,a,b,da,db){
  const v=1-u;
  return a+(b-a)*u*u*(3-2*u)+u*v*(v*da-u*db);
}
export function soles(rig,p){
  let X=0,Z=0,Y=0,cosY=1,sinY=0,travelled=false;
  const supports=[{},{},{}];
  const scale=p.scale;
  function start(dt,speed){
    const root=rig.joint.pelvis.parent.parent;
    const d=hypot(root.position.x-X,root.position.z-Z);
    travelled=speed>.03&&d>dt*speed*.34&&d<dt*speed*2.2+.02;
    X=root.position.x;Z=root.position.z;Y=root.rotation.y;
    cosY=cos(Y);sinY=sin(Y);
  }
  function plant(s,q,period,contact,run,fast,side,back,stanceX,stanceZ,anchor,turn,air){
    const grounded=q<contact;
    const t=grounded?q/contact:(q-contact)/(1-contact);
    const span=period*contact,pass=period*(1-contact);
    const length=fast*.044+.023;
    const mid=.5+.118*fast;
    const travel=grounded?(t-.5)*span:t<mid?
      hermite(t/mid,.5*span,.006,pass*mid,-mid*period*.741):
      hermite((t-mid)/(1-mid),.006,-.5*span,-(1-mid)*period*.741,pass*(1-mid));
    const forward=sat(back);
    const pushForward=forward*run;
    const push=grounded?ease((t-.68)/.32):1-ease(t/.623);
    const heel=grounded?1-ease(t/.164):ease((t-.675)/.325);
    const ankle=-(.258+.35*fast)*push+(.192-.097*fast)*heel;
    const toe=-(.071+.41*fast)*sin(PI*sat(t/.724))**1.5;
    const pitch=(ankle+(grounded?0:toe))*pushForward;
    const toePivot=pitch<0?-.2:.052;
    const rollHeight=.081*(cos(pitch)-1)+toePivot*sin(pitch);
    const rollTravel=.081*sin(pitch)+toePivot*(1-cos(pitch));
    const arc=grounded?0:sin(t*PI)**1.53;
    const lift=arc*(.074+.135*fast)*run*(1+.71*fast-.95*fast*ease(t/.57));
    // A slight inward sweep clears the other knee. Keep a wider lane when
    // moving sideways to avoid crossing the hips.
    const width=length*.5*s*run*(.62+.88*abs(side)-arc*.89);
    let x=s*(.094+stanceX*(1-run))+width+travel*side*run;
    let z=travel*back*run+s*stanceZ*(1-run);
    let yaw=-s*(.109+.338*anchor*(1-run))-.53*side*run;
    let h=rollHeight+lift;
    const pad=supports[s+1];
    const lock=travelled&&grounded&&air<.02&&run>.37;
    const release=!grounded&&pad.lock&&q>=pad.q&&travelled;
    if(grounded)pad.drift=null;
    if((lock||release)&&pad.lock&&q>=pad.q){
      const dx=(pad.x-X)/scale,dz=(pad.z-Z)/scale;
      const cx=dx*cosY-dz*sinY,cz=dx*sinY+dz*cosY;
      const reach=hypot(cx-s*.094,cz);
      if(reach<.425&&hypot(cx-x,cz-z)<.222){
        const aligned=Math.atan2(sin(pad.yaw-Y),cos(pad.yaw-Y));
        if(release)pad.drift={x:cx-x,z:cz-z,angle:aligned-yaw};
        else {x=cx;z=cz;yaw=aligned}
      }
    }
    if(pad.drift&&t<.3){
      const k=1-ease(t/.3);
      x+=k*pad.drift.x;z+=k*pad.drift.z;yaw+=k*pad.drift.angle;
    }
    pad.lock=lock;pad.q=q;
    pad.x=X+scale*(x*cosY+z*sinY);pad.z=Z+scale*(-x*sinY+z*cosY);pad.yaw=Y+yaw;
    if(!grounded)yaw+=turn*.048*arc*run;
    // Roll about the contacted end of the shoe rather than its centre.
    x+=rollTravel*sin(yaw);
    z+=rollTravel*cos(yaw);
    return {x,z,h,yaw,pitch};
  }
  return {start,plant};
}
