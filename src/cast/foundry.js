import {V,tau,mix,dye,ease,blend,path,CREAM,LEATHER,GILT,OXIDE,EDGE,IRON,STEEL,INK,CLOTH,SKIN,METAL,LIGHT} from './atelier.js';
import {tabard,body,arms,legs,gown} from './costume.js';
import {backs,plate,hood,sword} from './company.js';

const black=0x141429,brass=0xca8843,night=0x191623;
const metal={male:true,coat:0x302531,robe:0x43333a,mantle:0x453543,trim:brass,plate:0x42363c,bracer:0x5e4740,gem:0xff7024,glove:0x413137,skin:night,boots:0x352936,leftGrip:true,legs:0x382f32,xArm:.227,xElbow:.292,shoulder:1.39,heavy:1};
export const drowned={
 knight:{...metal,height:2.49,xArm:.287,xElbow:.361,shoulder:false,gem:0xff6818,trim:0xe4a148,plate:0x534143,heavy:1.47,robe:0x342334,mantle:0x371d31},
 brute:{...metal,height:2.46,xArm:.283,xElbow:.345,shoulder:1.83,plate:0x755348,trim:0xf0b262,heavy:1.5},
 warden:{...metal,height:2.7,xArm:.264,xElbow:.344,coat:0x263036,mantle:0x144040,plate:0x267778,gem:0xff6327,shoulder:1.74,trim:0xf5aa56,heavy:1.45},
 cantor:{height:2.1,coat:0x1f2447,robe:0x273063,mantle:0x211d4d,gem:0xb974ff,trim:GILT,hair:night,skin:night,shoulder:false,glove:0x878191,legs:black},
 shade:{height:1.9,coat:0x4caf9c,robe:0x43a79a,mantle:0x69d6b8,gem:0x8cffe6,trim:0x91ead3,skin:0x244542,glove:0x9bffe5,hair:0x41af92,shoulder:false,rightOpen:true},
 sovereign:{height:3.3,coat:0x521637,robe:0x500f2c,mantle:0x7e1835,plate:0x472033,bracer:0x8c3047,gem:0xeb4eff,trim:GILT,skin:brass,glove:0xf3b568,shoulder:1.35}
};
function bell(m,b,x,y,z,r,h,c=brass){
  const shell=(a,k,col)=>m.lathe(METAL,b,col,a.map(([v,w,f=1])=>[y+v*h,w*r,w*r,x,z,f]),k);
  shell([[0,1,.68],[.06,.97],[.17,.82],[.37,.68],[.74,.615],[.88,.555],[.967,.335],[1,.015]],15,c);
  shell([[0,1.035],[.062,1.012,1.45],[.084,.949]],15,EDGE);
  shell([[.74,.638],[.808,.602]],15,EDGE);
  m.oval(METAL,b,OXIDE,[x,y+.013*h,z],[r,.048*h,r],15,5);
  m.oval(METAL,b,GILT,[x,y-.031*h,z],[r*.236,h*.156,r*.236],9,6);
}

function bellHelm(m,p){
  const b='head',trim=p.trim,broad=p.role==='brute';
  const sentry=p.role==='knight';
  const w=sentry?.186:broad?.164:.14,h=sentry?.249:broad?.294:.322;
  const F=(u,v)=>{
    const a=u*tau,q=broad?.943+.161*(1-v)**3:1.04-.354*v+.18*(1-v)**8;
    return V(w*q*Math.sin(a),1.439+h*v,-w*q*Math.cos(a));
  };
  const l=(u,v)=>dye(p.plate,.41+.28*v+.28*Math.sin(u*5*tau));
  m.patch(METAL,b,l,40,9,F,true);
  for(const t of [.006,.11,.887,.974])m.cord(METAL,b,trim,u=>F(u,t),t===.006?.014:.008,6,40);
  const C=(u,v)=>V(w*(1-v)*(broad?.977:.706)*Math.sin(u*tau),1.438+h+.068*(1-(1-v)**2),-w*(1-v)*(broad?.977:.706)*Math.cos(u*tau));
  m.patch(METAL,b,(u,v)=>dye(trim,.48+.48*v),20,7,C,true);
  const slots=sentry?11:broad?10:13;
  for(let j=0;j<slots;j++){
    const J=(u,v)=>{
      const t=(j+(u-.5)*.708)/slots;
      const a=F(t,.207+v*(.594+.057*Math.sin(Math.PI*u)));
      a.x*=1.012;a.z*=1.012;return a;
    };
    m.patch(METAL,b,0x0d0b19,8,4,J);
    for(let s of [0,1])m.cord(METAL,b,trim,t=>J(s,t),.0056,5,6);
    for(let s of [0,1])m.cord(METAL,b,GILT,t=>J(t,s),.004,5,6);
    if(j<2||j===slots-1){
      const a=J(.5,.651);
      m.oval(LIGHT,b,p.gem,[a.x, a.y, a.z],[.012,.006,.008],7,4);
    }
  }
  if(broad)m.cord(METAL,b,trim,u=>F(u,.51),.011,6,40);
  if(!sentry)m.cord(METAL,b,GILT,t=>V(.051*Math.cos(tau*t),1.462+h+.05*Math.sin(tau*t),0),.013,7,21);
  m.oval(METAL,b,GILT,[0,1.427+h,0],[.047,.045,.047],10,6);
}


// The first sentry. A hanging toll bell on a shaft, with the striker facing
// forward on the downstroke. Bronze only catches light on raised surfaces.
function bellMace(m,p){
  const b='palm1',x=p.xElbow,z=-.374;
  m.cord(CLOTH,b,LEATHER,[[x,.861,z],[x,1.606,z]],.024,10,4);
  for(const h of [.884,.965,1.247,1.447,1.54])
    m.lathe(METAL,b,GILT,[[h-.024,.023,.023,x,z],[h-.012,.036,.036,x,z],[h+.012,.036,.036,x,z],[h+.021,.024,.024,x,z]],11);
  m.oval(METAL,b,OXIDE,[x,.855,z],[.048,.052,.048],12,8);
  const ring=(u,v)=>{
    const a=u*tau,r=.084+.064*v**3+.011*Math.cos(4*a);
    return V(x+r*Math.sin(a),1.453+v*.332,z-r*Math.cos(a));
  };
  m.patch(METAL,b,(u,v)=>dye(0x764431,.62+.51*Math.sin(4*tau*u)+.43*v),32,9,ring,true);
  for(const h of [.027,.232,.887,1])m.cord(METAL,b,GILT,t=>ring(t,h),.016,6,32);
  for(let j=0;j<8;j++){
    const q=j/8;
    m.cord(METAL,b,EDGE,t=>ring(q,.22+.674*t),.0073,5,7);
    m.cord(METAL,b,p.trim,t=>ring(q+t/8,.897-.244*Math.sin(t*Math.PI)),.0072,5,10);
  }
  m.oval(METAL,b,OXIDE,[x,1.776,z],[.141,.021,.141],16,4);
  m.oval(LIGHT,b,p.gem,[x,1.778,z],[.062,.084,.062],10,7);
  m.oval(METAL,b,GILT,[x,1.841,z],[.048,.032,.048],10,6);
}

function keeper(m,p){
  const b='chest',c=p.plate,dim=0x251e27,gold=0xe4a557;
  const shell=(joint,rows,hue=c)=>m.lathe(METAL,joint,hue,rows,24);
  const cable=(joint,line,r=.012,col=gold,n=19)=>m.cord(METAL,joint,col,line,r,6,n);
  const stud=(joint,pos,r=.014,col=gold)=>m.oval(METAL,joint,col,pos.toArray(),[r,r,r],7,4);
  // Rounded cuirass, reinforced nape, lip and the two tiers of the fauld.
  const chest=(u,v)=>{
    const a=u*tau,arc=Math.sin(v*2.56);
    return V((.224+.082*arc)*Math.sin(a),1.052+.424*v+.072*v*Math.sin(a)**2,-(.189+.058*arc)*Math.cos(a));
  };
  m.patch(METAL,b,(u,v)=>dye(c,.57+.36*v+.19*Math.sin(7*tau*u)),48,12,chest,true);
  for(const y of [0,.075,.916,1])cable(b,t=>chest(t,y),y===1?.018:.011,gold,46);
  shell('pelvis',[[.946,.253,.202],[.983,.236,.195],[1.056,.202,.184],[1.124,.191,.179]],dim);
  for(const y of [.96,1.013,1.07]){
    const x=.222-(y-1)*.38,z=.19-(y-1)*.119;
    shell('pelvis',[[y-.009,x,z],[y+.009,x,z]],gold);
  }
  const Vtor=(u,v,r=1)=>{
    const a=chest(u,v);
    a.x*=r;a.z*=r;return a;
  };
  for(const s of [-1,1]){
    cable(b,t=>Vtor(.164*t*s,.679-.189*Math.sin(t*2.93),1.008),.012);
    cable(b,t=>Vtor(.136*t*s,.623-.292*Math.sin(t*2.85),1.006),.007,EDGE);
    for(let i=0;i<4;i++)stud(b,chest(s*(.033+i*.029),.157),.011);
  }
  m.oval(METAL,b,gold,[0,1.312,-.246],[.058,.095,.021],6,5);
  m.oval(LIGHT,b,p.gem,[0,1.312,-.262],[.035,.063,.022],6,5);
  for(const s of [-1,1]){
    // Overlapping bell-shaped lames flare over the plated upper arms.
    const a='upper'+s,fore='fore'+s,palm='palm'+s,x=p.xArm*s,w=p.xElbow*s;
    for(let j=0;j<2;j++){
      const shoulder=(u,v)=>{
        const t=u*tau,k=.031+.2*(1-v**1.37)-.026*j;
        return V(x+s*(.084+.011*j-k*.223*v)+k*Math.sin(t),1.277+.301*v-.108*j+.058*(1-v)*Math.sin(t)**2,-k*.94*Math.cos(t));
      };
      m.patch(METAL,a,(u,v)=>dye(c,.59+.81*v+.16*Math.cos(4*u*tau)),28,10,shoulder,true);
      for(const h of [0,.09,.95])cable(a,t=>shoulder(t,h),h===0?.017:.007,h===0?gold:EDGE,34);
      if(!j){
        for(let i=0;i<3;i++){
          const start=(i-1.5)/3;
          cable(a,t=>shoulder(start+t/3,.084+.582*Math.sin(t*Math.PI)),.009,gold,16);
          cable(a,t=>shoulder(start+t/3,.086+.353*Math.sin(t*Math.PI)),.006,EDGE,14);
          stud(a,shoulder(start+.167,.702),.016);
        }
        stud(a,shoulder(0,1),.033);
      }
    }
    const guard=(u,v)=>{
      const t=u*tau,h=.073+.043*(1-v)**2+.013*Math.cos(v*6);
      return V(w+h*Math.sin(t),1.104+h*Math.cos(t),-.018-v*.278);
    };
    m.patch(METAL,fore,(u,v)=>dye(c,.8+.29*Math.cos(5*tau*u)),18,9,guard,true);
    for(let j=0;j<4;j++)cable(fore,t=>guard(t,j/3),.011,gold,20);
    m.oval(METAL,palm,c,[w+s*.021,1.105,-.354],[.069,.079,.074],11,7);
    cable(palm,[[w+s*.065,1.145,-.317],[w+s*.085,1.107,-.371],[w+s*.058,1.072,-.413]],.009);
    // Articulated leg guards. Blades of the skirt sit in front of the knee.
    const thigh='thigh'+s,shin='shin'+s,foot='foot'+s,leg=s*.095;
    shell(thigh,[[.479,.091,.097,leg],[.652,.112,.121,leg],[.861,.122,.131,leg]],dim);
    const panels=(u,v)=>{
      const t=(u-.134)*2.66*s,k=.189+.103*(1-v);
      return V(.117*s+k*Math.sin(t),.548+.418*v-.063*(1-v)*Math.sin(u*Math.PI),-k*Math.cos(t));
    };
    m.patch(METAL,thigh,(u,v)=>dye(c,.86+.19*Math.cos(3*tau*u)-v*.32),19,9,panels);
    for(const h of [0,.074,.886])cable(thigh,t=>panels(t,h),.012);
    for(const h of [0,1])cable(thigh,t=>panels(h,t),.009);
    for(const h of [.284,.691]){
      cable(thigh,t=>panels(h-.194+.388*t,.067+.314*Math.sin(t*Math.PI)),.008);
      stud(thigh,panels(h,.422),.014);
    }
    shell(shin,[[.119,.085,.103,leg,-.014],[.203,.084,.095,leg],[.363,.116,.116,leg],[.471,.123,.124,leg,-.009]]);
    shell(shin,[[.438,.128,.124,leg,-.011],[.472,.124,.133,leg,-.014]],gold);
    cable(shin,[[leg,.112,-.126],[leg,.283,-.107],[leg,.471,-.154]],.013);
    m.oval(METAL,foot,c,[leg,.092,-.09],[.092,.075,.163],12,7);
    cable(foot,t=>V(leg+.091*Math.cos(t*3.14),.05+.112*Math.sin(t*3.14),-.106),.014);
  }
  // The upper handle and flared lip give a recognisable bell outline.
  const head='head';
  cable(head,t=>V(.055*Math.cos(tau*t),1.799+.064*Math.sin(tau*t),0),.016,EDGE,23);
  for(const s of [-1,1]){
    const arc=t=>(.03+.267*t)*tau*s;
    cable(head,t=>V(.168*Math.sin(arc(t)),1.591+.029*t,-.168*Math.cos(arc(t))),.018,dim,18);
    const ember=t=>V(.188*Math.sin(s*(.083+.839*t)),1.593+.029*t,-.188*Math.cos(s*(.083+.839*t)));
    m.cord(LIGHT,head,p.gem,ember,t=>.007+.009*Math.sin(Math.PI*t),6,12);
  }
  bellMace(m,p);
}

function forgeHammer(m,p){
  const x=p.xElbow,z=-.374,b='palm1',big=p.role==='warden',y=big?1.739:1.672;
  m.cord(CLOTH,b,LEATHER,[[x,.724,z],[x,y,z]],.033,10,5);
  for(const q of [.745,.891,1.274,1.439,y-.054]){
    m.lathe(METAL,b,brass,[[q-.026,.032,.032,x,z],[q-.013,.047,.047,x,z],[q+.019,.048,.048,x,z],[q+.026,.031,.031,x,z]],10);
  }
  const r=big?.261:.229;
  const F=(u,v)=>V(x+r*Math.sin(tau*u),y+r*Math.cos(tau*u),z-.231+.462*v);
  for(let s of [-1,1]){
    const face=big?'face'+s:b;
    const q=s<0?.067:.933;
    const shell=(u,v)=>F(u,.5+s*v*.5);
    m.patch(METAL,face,(u,v)=>dye(p.plate,.74+.26*Math.cos(Math.PI*v)),20,4,shell,true,s<0);
    m.cord(METAL,face,brass,t=>F(t,q),.031,8,20);
    m.cord(METAL,face,p.trim,t=>F(t,.5+s*.057),.017,7,20);
    for(let j=0;j<10;j++)m.cord(METAL,face,brass,t=>shell(j/10,t),.008,5,5);
    const D=(u,v)=>{
      const radius=(r+.013)*(1-v);
      return V(x+radius*Math.sin(tau*u),y+radius*Math.cos(tau*u),z+s*(.233+.036*v));
    };
    m.patch(METAL,face,p.plate,20,3,D,true);
    for(let j of [0,.18,.71])m.cord(METAL,face,GILT,t=>D(t,j),.012,6,20);
    if(s<0)bell(m,face,x,y-.078,z-.268,.091,.166);
  }
  if(big){
    const slit=(u,v)=>V(x+.266*Math.sin(tau*u),y+.266*Math.cos(tau*u),z-.118+v*.236);
    m.patch(LIGHT,'maw',0xffdf8b,20,3,slit,true);
    for(let j=0;j<6;j++)m.cord(METAL,'maw',OXIDE,t=>slit(j/6,t),.023,6,5);
    m.cord(METAL,'maw',GILT,t=>slit(t,.5),.018,6,24);
    for(const i of [.18,.82])m.cord(LIGHT,'maw',0xffdf8b,t=>slit(t,i),.018,6,21);
  }
}

function regalia(m,p){
  const b=p.role==='warden'?'wheel':'chest';
  if(p.role==='warden'){
    const y=1.495,z=.226;
    const F=(t,r)=>V(r*Math.sin(t*tau),y+r*Math.cos(t*tau),z);
    m.cord(METAL,b,p.plate,t=>F(t,.421),.069,8,52);
    for(let r of [.373,.452])m.cord(METAL,b,GILT,t=>F(t,r).add(V(0,0,-.055)),.009,6,51);
    for(let j=0;j<16;j++){
      const a=j/16;
      m.cord(METAL,b,p.trim,t=>F(a,.431+.1*t),.053,4,3);
      if(j%2===0)m.cord(METAL,b,p.plate,t=>F(a,.112+.27*t),.035,6,3);
    }
  }
  if(p.role==='brute'){
    for(let i=0;i<18;i++){
      const q=i/17,x=.235*Math.cos(q*Math.PI),y=1.435-.244*Math.sin(q*Math.PI);
      m.cord(METAL,b,p.trim,t=>V(x+.038*Math.cos(tau*t),y+.029*Math.sin(tau*t),-.183+.018*(i%2?1:-1)*Math.sin(tau*t)),.008,5,12);
    }
    bell(m,'pelvis',0,.786,-.202,.071,.122);
  }
  const F=(u,v)=>V((u-.5)*(.281-.093*v),.48+.504*v-.085*Math.sin(Math.PI*u)*(1-v),-.206-.089*(1-v)+.016*Math.cos(3*tau*u));
  tabard(m,(u,v,z)=>blend('skirt','pelvis',ease((z.y-.48)/.46)),F,p.mantle,{h:.204,folds:3,n:21});
}

// The gate crew has simpler plates than the sentry, but a much lower,
// heavier centre of mass. The warden wears the jaws of a green foundry die.
function kilnPlate(m,p){
  const c=p.plate,g=p.trim,b='chest',big=p.role==='warden';
  const F=(u,v)=>{
    const t=u*tau,a=.216+.061*Math.sin(v*Math.PI),r=big?a:a+.041;
    return V(r*Math.sin(t),.924+.473*v,-(r-.016)*Math.cos(t));
  };
  const segment=(joint,line,width=.012,col=g,n=16)=>m.cord(METAL,joint,col,line,width,6,n);
  m.patch(METAL,b,(u,v)=>dye(c,.68+.22*Math.cos(tau*u*8)+.29*Math.sin(v*2.71)),40,12,F,true);
  for(let y of [0,.111,.872,.948])segment(b,t=>F(t,y),.017,g,36);
  if(big){
    for(let k=0;k<4;k++){
      const h=.27+k*.143;
      for(const s of [-1,1])segment(b,t=>F(s*t*.25,h+.134*Math.sin(Math.PI*t*.75)),.011,EDGE);
    }
    for(let k=0;k<12;k++){
      const a=k*tau/12;
      m.oval(METAL,'wheel',g,[.417*Math.sin(a),1.495+.417*Math.cos(a),.152],[.029,.029,.021],8,5);
    }
  }else{
    for(let i=0;i<4;i++)segment(b,t=>F(t,.201+i*.172),.017,OXIDE,34);
    for(let j=0;j<12;j++)segment(b,t=>F(j/12,.115+.768*t),.013,g,10);
    for(let j=0;j<14;j++){
      const pt=F(j/14,.132);
      m.oval(METAL,b,EDGE,pt.toArray(),[.018,.018,.018],7,4);
    }
  }
  const stone=F(0,.615);
  m.oval(METAL,b,g,stone.toArray(),[.073,.116,.033],5,5);
  m.oval(LIGHT,b,p.gem,stone.add(V(0,0,-.023)).toArray(),[.05,.091,.027],5,5);
  for(const s of [-1,1]){
    const x=s*p.xElbow,hand='palm'+s,fore='fore'+s,shin='shin'+s,foot='foot'+s;
    const w=s*.103;
    m.oval(METAL,hand,c,[x+.023*s,1.104,-.36],[.059,.067,.064],10,7);
    const A=(u,v)=>V(x+(.08+.044*(1-v)**2)*Math.sin(u*tau),1.104+(.076+.047*(1-v)**2)*Math.cos(u*tau),-.017-v*.262);
    m.patch(METAL,fore,c,15,7,A,true);
    for(const h of [0,.124,.896])segment(fore,t=>A(t,h),.013,g);
    const E=(u,v)=>{
      const a=(u-.108)*2.56*s,k=.221+.075*(1-v);
      return V(.136*s+k*Math.sin(a),.561+.413*v-.111*(1-v)*Math.sin(u*Math.PI),-k*Math.cos(a));
    };
    tabard(m,'thigh'+s,E,c,{arches:1,n:22,h:.53,folds:4,gold:g});
    for(let y of [.63,.72,.81])segment('thigh'+s,t=>E(t,y),.011);
    m.lathe(METAL,shin,c,[[.087,.096,.125,w,-.02],[.184,.094,.115,w],[.375,.118,.12,w],[.457,.092,.095,w,-.016]],14);
    m.oval(METAL,shin,g,[w,.482,-.081],[.095,.11,.068],8,6);
    m.oval(METAL,foot,c,[w,.081,-.076],[.089,.069,.167],11,6);
    segment(foot,t=>V(w+.095*Math.cos(t*3.14),.035+.116*Math.sin(t*3.14),-.108));
    segment(shin,[[w,.119,-.157],[w,.281,-.128],[w,.445,-.159]],.015);
  }
}

function coronation(m,p){
  const h='head',g=p.trim;
  // The pipe organ illuminates when the choir answers.
  for(let j=-5;j<=5;j++){
    const x=j*.065,y=2.104-.062*Math.abs(j),z=.068-.00075*j*j;
    m.cord(LIGHT,'hymn',0xffbada,[[x,1.642,z],[x,y,z]],.012,6,6);
    m.oval(LIGHT,'hymn',0xffdbef,[x,y,z],[.024,.035,.024],7,4);
  }
  for(let i=0;i<15;i++){
    const a=(i/14-.5)*Math.PI;
    const r=.281;
    m.oval(LIGHT,'hymn',0xf9d0ff,[r*Math.sin(a),1.551+r*Math.cos(a),-.02],[.013,.029,.014],7,5);
  }
  for(let i=0;i<9;i++){
    const a=tau*i/9,r=.792;
    const x=r*Math.sin(a),z=r*Math.cos(a),y=1.021+.086*Math.sin(a*4);
    bell(m,'chorus',x,y,z,.075,.14);
    m.oval(LIGHT,'chorus',0xffebff,[x,y-.019,z],[.025,.057,.025],7,5);
    m.cord(LIGHT,'chorus',0xffebff,[[x,y+.153,z],[x,y+.44,z]],t=>.009*(1-t)+.001,6,6);
  }
  for(const s of [-1,1]){
    const b='stole'+s;
    const silk=(u,v)=>{
      const t=1-v,k=Math.cos(tau*u*3);
      return V(s*(.162+.563*t*t+.169*u+.026*k),1.44-t*(1.059+.124*Math.cos(3.14*u)),.065+t*(.463-.197*u)+.016*k);
    };
    tabard(m,b,silk,0xa22548,{arches:1,n:19,h:.221,folds:3});
    for(const j of [0,1])m.cord(METAL,h,g,t=>V(.075*s+.02*s*j+.024*s*t,1.58-.216*t,.008+.031*t),.005,5,7);
    m.oval(LIGHT,h,p.gem,[.111*s,1.358,.042],[.027,.073,.019],5,5);
    for(let v=0;v<3;v++)m.cord(METAL,'chest',g,[[.19*s,1.424,.045],[.184*s,1.363,-.082],[.098*s,1.302-v*.04,-.139],[0,1.282-v*.048,-.177]],.011,6,18);
  }
  for(let i=0;i<12;i++){
    const q=i/12;
    const line=(u,v)=>{
      const a=tau*(q+(u-.5)/12),t=1-v;
      const r=.227+t*(.353+.047*Math.cos(a*12));
      return V(r*Math.sin(a),1.039-t*(.29+.28*Math.sin(Math.PI*u)),-r*Math.cos(a));
    };
    m.patch(CLOTH,'skirt',(u,v)=>dye(p.mantle,.72+.24*Math.cos(2*tau*u)),12,8,line);
    m.cord(METAL,'skirt',g,t=>line(t,0),.011,6,12);
    m.cord(METAL,'skirt',EDGE,t=>line(t,.057),.005,5,14);
    const pos=line(.5,.32);
    m.oval(METAL,'skirt',g,pos.toArray(),[.023,.061,.023],6,4);
  }
}

function sceptre(m,p){
  const x=p.xElbow,z=-.374,b='palm1',queen=p.role==='sovereign',y=queen?1.857:1.704;
  m.cord(CLOTH,b,LEATHER,[[x,.166,z],[x,y-.139,z]],.0175,9,7);
  for(let h of [.189,.32,1.295,y-.197,y-.151]){
    m.lathe(METAL,b,GILT,[[h-.023,.019,.019,x,z],[h-.009,.033,.033,x,z],[h+.011,.031,.031,x,z],[h+.028,.016,.016,x,z]],9);
  }
  for(let s of [-1,1]){
    m.cord(METAL,b,GILT,t=>V(x+s*.146*Math.sin(t*Math.PI),y-.148*Math.cos(t*Math.PI),z),t=>.012+.006*Math.cos(4*tau*t),7,20);
    if(queen)m.cord(METAL,b,EDGE,t=>V(x+s*.181*Math.sin(t*Math.PI),y-.118*Math.cos(t*Math.PI),z+.021*Math.sin(t*tau*3)),.005,5,21);
  }
  bell(m,b,x,y-.065,z,.08,.115);
  m.cord(METAL,b,GILT,[[x,y+.024,z],[x,y+.176,z]],.011,7,3);
  m.oval(LIGHT,b,p.gem,[x,y+.168,z],[.033,.062,.025],6,4);
}
function queen(m,p){
  const b='head';
  const F=(u,v)=>{
    const w=(.194+.44*(1-v)),a=u*tau,r=w*(1+.094*Math.cos(a*12)),y=mix(.214,.998,v);
    return V(r*Math.sin(a),y-.024*Math.cos(a*12),-r*Math.cos(a));
  };
  const BH=(u,v,q)=>blend('skirt','pelvis',ease((q.y-.33)/.61));
  tabard(m,BH,F,p.robe,{arches:12,folds:12,n:108,h:.263,sides:false});
  for(let j=0;j<12;j++){
    const D=(u,v)=>{
      const a=(j+u-.5)/12;
      const pt=F(a,.18+v*.52);
      pt.x*=1.042;pt.z*=1.042;
      pt.y+=.164*Math.sin(u*Math.PI)*(1-v);
      return pt;
    };
    m.cord(METAL,BH,GILT,t=>D(t,0),.012,6,19);
    const pt=F(j/12,.023);
    bell(m,'skirt',pt.x,.086,pt.z,.061,.128);
  }
  for(let i=-5;i<=5;i++){
    const x=i*.065,h=2.12-.062*Math.abs(i),z=.104-.00075*i*i;
    m.lathe(METAL,b,brass,[[1.554,.026,.026,x,z,.67],[h-.068,.031,.032,x,z],[h-.066,.024,.024,x,z],[h-.038,.034,.034,x,z],[h-.007,.034,.034,x,z],[h,.001,.001,x,z]],10);
  }
  const rim=(u,v)=>{
    const a=(u-.5)*Math.PI,r=.397-.278*v;
    return V(Math.sin(a)*r,1.549+r*Math.cos(a),.041-.078*v);
  };
  m.patch(METAL,b,0x432536,24,4,rim);
  for(let j of [0,.11,1])m.cord(METAL,b,GILT,t=>rim(t,j),.014,7,24);
  m.oval(METAL,b,p.trim,[0,1.604,-.016],[.099,.135,.105],12,9,(q)=>{q.x*=.35+.69*ease((q.y-1.47)/.12);return q});
  for(let s of [-1,1]){
    m.cord(METAL,b,EDGE,[[0,1.508,-.088],[s*.068,1.607,-.097],[s*.104,1.667,-.05],[s*.149,1.763,.006]],t=>.002+.018*Math.sin(t*Math.PI),7,11);
    m.oval(LIGHT,b,p.gem,[s*.042,1.6,-.113],[.027,.007,.007],8,6,(q)=>{q.y+=(s*q.x-.042)*.26;return q});
  }
  m.oval(LIGHT,'chest',p.gem,[0,1.306,-.158],[.061,.098,.046],5,4);
  m.oval(METAL,b,GILT,[0,1.696,-.098],[.035,.136,.031],5,4);
  sceptre(m,p);coronation(m,p);
}
function spirit(m,p){
  const b='head',ghost=p.role==='shade';
  const F=(u,v)=>{
    const a=tau*u,w=(.177+.23*(1-v)**2)*(1+.083*Math.cos(a*13));
    return V(w*Math.sin(a),mix(.075+(ghost?.086:.018)*Math.cos(a*8),.998,v),.144*(1-v)**2-w*Math.cos(a));
  };
  const bone=(u,v,q)=>blend('skirt','pelvis',ease((q.y-.222)/.693));
  if(ghost)m.patch(CLOTH,bone,(u,v)=>dye(0x5ce3ae,1-v*.61+.24*Math.sin(u*tau*12)),84,14,F,true);
  else tabard(m,bone,F,p.robe,{arches:9,sides:false,folds:13,n:100,h:.144});
  m.oval(SKIN,b,0x070b1a,[0,1.584,-.011],[.109,.14,.109],16,9);
  hood(m,p,false);
  for(const s of [-1,1])m.oval(LIGHT,b,p.gem,[s*.042,1.601,-.113],[.021,.011,.008],9,6);
  if(ghost){
    for(let j=0;j<13;j++){
      const x=j/6-1,z=Math.cos(j*77)*.053;
      m.cord(CLOTH,j%2?'plait':'ribbon',dye(p.mantle,.77+.33*Math.cos(j*36)),[[x*.093,1.721,.088],[x*.177,1.533,.231],[x*.18,1.382,.377+z],[x*.279+.026,1.234,.482+z],[x*.378,1.066+.168*Math.cos(j*18),.721+z]],t=>.001+.056*(1-t),7,14);
    }
    for(const s of [-1,1])for(let j=0;j<4;j++){
      const x=s*p.xElbow,y=1.109+.023*(1.5-j);
      m.cord(LIGHT,'palm'+s,0x86ecc1,[[x,y,-.396],[x+.023*s,y,-.482],[x+.019*s,y-.076,-.569]],t=>.001+.012*(1-t),6,8);
    }
  } else {
    for(let j=-3;j<=3;j++)m.cord(METAL,b,GILT,[[j*.022,1.568,-.127],[j*.023,1.48,-.132],[j*.03,1.396+Math.abs(j)*.03,-.167]],t=>.013*(1-t*t)+.001,5,7);
    for(const s of [-1,1]){
      const G=(u,v)=>V((.062+.113*u)*s,.493+.913*v-.042*Math.sin(u*Math.PI),-.172-.176*(1-v)**2);
      tabard(m,(u,v,q)=>blend('pelvis','chest',ease((q.y-.86)/.44)),G,CREAM,{n:10,folds:2,h:.112});
    }
    sceptre(m,p);
  }
}
export function monster(m,p){
  const t=p.role;
  if(t!=='shade')legs(m,p);
  body(m,p); arms(m,p);
  if(t==='sovereign')queen(m,p);
  else if(t==='shade'||t==='cantor')spirit(m,p);
  else {
    bellHelm(m,p);regalia(m,p);backs(m,p,t==='warden'?1.282:.854,t==='knight'?.41:.354);
    if(t==='knight')keeper(m,p);
    else {kilnPlate(m,p);forgeHammer(m,p)}
  }
}
