import {V,tau,mix,dye,ease,blend,path,CREAM,LEATHER,GILT,OXIDE,EDGE,IRON,STEEL,INK,CLOTH,SKIN,METAL,LIGHT} from './atelier.js';
import {tabard,body,arms,legs} from './costume.js';
import {shortHair,beard,backs} from './company.js';
import {face,coiffure} from './face.js';

const citizen={shoulder:false,bracer:LEATHER,trim:0xc99858,legs:0x423038};
export const guild={
  smith:{...citizen,male:true,xArm:.222,xElbow:.291,height:1.85,robe:0xd4ba8c,mantle:0x673c25,skin:0xb26a41,hair:0x4b2d24,eye:0x787364,heavy:.8,glove:0x472b24,tip:.287},
  cook:{...citizen,height:1.69,robe:0x4d675a,mantle:0xffe3bc,bracer:0xebb783,skin:0xe9b283,hair:0xd8cfbf,tip:.444},
  merchant:{...citizen,height:1.725,robe:0x811f38,mantle:0xa1503b,skin:0xbb6b50,hair:0x2b1d22,gem:0x41d8a8,bracer:0x93273d,eye:0x5d9681,tip:.066},
  reader:{...citizen,male:true,height:1.743,robe:0x294872,mantle:0x1e3658,skin:0xe5a87c,hair:0xbbb7aa,eye:0x376690,tip:.193},
  tender:{...citizen,height:1.701,robe:0x324d30,mantle:0x49342b,skin:0xd7986a,hair:0x9a482e,eye:0x9d6c48,tip:.807},
  trainee:{...citizen,male:true,height:1.787,robe:CREAM,mantle:0x2b4d83,coat:0x334a76,skin:0xd69369,hair:0xc9904b,eye:0x3e8c7c,tip:.686}
};

function apron(m,p){
  const cloth=p.mantle,trim=p.trim,short=p.role==='trainee';
  const b=(u,v,q)=>q.y>1.032?blend('pelvis','chest',ease((q.y-1.04)/.29)):blend('skirt','pelvis',ease((q.y-.569)/.392));
  const lower=(u,v)=>{
    const a=2*u-1,t=1-v;
    return V(a*(.151+t*(short?-.033:.068)),.975-t*(short?.473:.589)+.019*a*a,-.159-t*(short?.048:.183)+.067*a*a+.009*Math.cos(u*tau*4));
  };
  tabard(m,b,lower,cloth,{arches:2,h:.165,folds:4,gold:trim,n:24});
  if(short)return;
  const top=(u,v)=>{
    const a=u*2-1;
    return V(a*.143,1.095+v*.227,-.144-.042*Math.sin(Math.PI*v)+.03*a*a);
  };
  m.patch(CLOTH,b,cloth,14,8,top);
  m.cord(METAL,b,trim,t=>top(t,1),.006,5,14);
  for(const s of [-1,1]){
    m.cord(CLOTH,'chest',cloth,[[s*.118,1.298,-.139],[s*.135,1.422,-.081],[s*.128,1.436,.054],[s*.115,1.323,.13]],.019,6,13);
    m.oval(METAL,'chest',trim,[s*.121,1.317,-.131],[.017,.017,.008],7,6);
  }
}

function linen(m,p){
  const Q=(u,v)=>{
    const a=u*tau,w=.163+(1-v)*(.192+.015*Math.cos(a*9));
    return V(w*Math.sin(a),.148+.021*Math.cos(a*5)+.867*v,-w*.837*Math.cos(a));
  };
  const b=(u,v,q)=>blend('skirt','pelvis',ease((q.y-.412)/.568));
  tabard(m,b,Q,p.role==='merchant'?p.mantle:p.robe,{n:67,folds:9,arches:6,h:.121,sides:false,gold:p.trim});
}
function bun(m,p){
  if(p.hawker){
    const crown=(u,v)=>{
      const a=u*tau,r=(.127+.018*Math.sin(Math.PI*v))*(1-v**4);
      return V(Math.sin(a)*r,1.64+.159*v+.021*Math.sin(a+.2),.018-r*Math.cos(a));
    };
    m.patch(CLOTH,'head',(u,v)=>dye(p.robe,.96+.13*Math.sin(12*tau*u)),48,10,crown,true);
    for(let i=0;i<4;i++){
      const band=(t)=>crown(t,.044+i*.122+.072*Math.cos(t*tau+i*1.6));
      m.cord(CLOTH,'head',i%2?p.mantle:p.robe,band,.014,7,36);
      m.cord(METAL,'head',p.trim,t=>band(t).add(V(0,.009,0)),.005,5,36);
    }
    m.oval(METAL,'head',p.trim,[.067,1.695,-.121],[.028,.034,.012],10,6);
    m.oval(LIGHT,'head',p.gem,[.067,1.697,-.132],[.013,.017,.007],8,6);
    for(let i=0;i<16;i++){
      const a=.678+i*.33;
      m.oval(SKIN,'head',dye(p.hair,.88+.37*Math.sin(i*2.23)),[.112*Math.sin(a),1.572-.032*Math.sin(i*1.13),.024-.093*Math.cos(a)],[.037,.093,.049],8,6);
    }
    for(const s of [-1,1])m.cord(METAL,'head',p.trim,t=>V(.119*s+.022*Math.cos(t*tau),1.539+.029*Math.sin(t*tau),-.059),.004,5,22);
    return;
  }
  if(p.role!=='cook'&&p.role!=='tender')coiffure(m,p);
  else {
    m.oval(SKIN,'head',p.hair,[0,1.66,.027],[.117,.099,.122],18,9);
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const x=s*(.095+.009*Math.cos(2*j));
      m.cord(SKIN,'head',dye(p.hair,.92+.16*Math.sin(j*2.76)),[[s*.046,1.69,-.057+j*.014],[x,1.626,-.027+j*.039],[x*.98,1.592,-.012+j*.039],[x*.79,1.54+.024*Math.sin(j*1.87),.029+j*.03]],t=>.001+.023*Math.sin(t*Math.PI),8,14);
    }
  }
  if(p.role==='cook'){
    // Gathered white linen cap with a teal ribbon.
    const cap=(u,v)=>{
      const a=u*tau,r=(.147+.016*Math.sin(v*Math.PI)+.007*Math.cos(a*18))*(1-v**3);
      return V(r*Math.sin(a),1.649+.164*v+.009*Math.cos(a*2),.024-r*Math.cos(a));
    };
    m.patch(CLOTH,'head',(u,v)=>dye(CREAM,.93+.12*Math.cos(18*tau*u)),72,12,cap,true);
    m.patch(CLOTH,'head',p.robe,48,3,(u,v)=>cap(u,.061+.145*v).multiply(V(1.033,1,1.033)),true);
    for(const v of [.051,.201])m.cord(METAL,'head',p.trim,t=>cap(t,v).multiply(V(1.042,1,1.042)),.0048,6,72);
    return;
  }
  if(p.role==='tender'){
    // Tied cloth protects her hair from embers.
    const ring=(u,v)=>{
      const a=u*tau;
      return V((.124+.002*v)*Math.sin(a),1.637+.062*v+.018*Math.cos(a),.01-(.124+.016*v)*Math.cos(a));
    };
    m.patch(CLOTH,'head',0x773735,32,4,ring,true);
    for(const h of [.08,.915])m.cord(METAL,'head',GILT,t=>ring(t,h),.004,5,28);
    for(let j=0;j<2;j++){
      m.cord(CLOTH,'head',0x87362a,[[.081,1.653,.129],[.156,1.647,.086],[.147,1.54+.047*j,.059],[.195-.021*j,1.472+.077*j,.061]],t=>.02-.011*t,6,14,1.36);
    }
    m.oval(CLOTH,'head',0x9c4532,[.13,1.65,.084],[.033,.034,.041],9,5);
  }
  if(p.role==='merchant'){
    for(const s of [-1,1]){
      m.cord(SKIN,'head',p.hair,[[.03*s,1.688,-.092],[.081*s,1.647,-.089],[.095*s,1.566,-.036],[.106*s,1.499,-.041]],t=>.004+.023*(1-t),8,17);
      m.cord(METAL,'head',GILT,[[.09*s,1.62,-.076],[.116*s,1.633,-.05],[.121*s,1.655,-.023]],.005,6,7);
      m.oval(LIGHT,'head',p.gem,[.108*s,1.628,-.066],[.006,.013,.008],7,6);
    }
  }
  for(let j=0;j<9;j++){
    const a=j*tau/9;
    m.cord(SKIN,'head',dye(p.hair,.96+.15*Math.sin(j*7)),[[0,1.657,.121],[.073*Math.cos(a),1.676+.06*Math.sin(a),.129],[.049*Math.cos(a+.45),1.668+.04*Math.sin(a+.45),.19],[0,1.672,.177]],t=>.019+.01*Math.sin(t*3),8,10);
  }
  m.cord(METAL,'head',GILT,t=>V(.112-.206*t,1.719-.101*t,.158),.006,7,5);
}
function workTool(m,p){
  const x=p.xElbow,b='palm1',h=1.104,y=h+p.tip,z=-.374;
  const shaft=(start,end,r,c,mat=CLOTH)=>m.cord(mat,b,c,[[x,h+start,z],[x,h+end,z]],r,9,4);
  switch(p.role){
    case 'smith':{
      shaft(-.133,.307,.021,LEATHER);
      const F=(u,v)=>V(x+.084*Math.sin(tau*u+.785),y+.087*Math.cos(tau*u+.785),z-.105+.21*v);
      m.patch(METAL,b,IRON,4,4,F,true);
      for(const s of [-1,1]){
        m.cord(METAL,b,STEEL,t=>F(t,.5+.46*s),.008,5,4);
        m.patch(METAL,b,STEEL,4,2,(u,v)=>V(x+v*.084*Math.sin(tau*u+.785),y+v*.087*Math.cos(tau*u+.785),z+.105*s),true);
      }
      shaft(.17,.215,.026,GILT,METAL);break;
    }
    case 'cook':{
      shaft(-.114,.461,.016,0xaf6c38);
      m.oval(CLOTH,b,0x98522d,[x,y,z],[.052,.084,.021],12,7);
      m.oval(CLOTH,b,0x763f22,[x,y,z-.017],[.042,.067,.007],11,6);break;
    }
    case 'merchant':{
      m.oval(METAL,b,EDGE,[x,y,z],[.034,.034,.005],15,6);
      m.oval(METAL,b,GILT,[x,y,z-.003],[.027,.027,.006],13,5);
      m.oval(METAL,b,OXIDE,[x,y,z-.009],[.008,.017,.002],5,4);break;
    }
    case 'reader':{
      shaft(-.256,.191,.005,LEATHER);
      m.oval(CLOTH,b,CREAM,[x,h-.18,z],[.033,.137,.007],11,10,(q)=>{q.x+=.033*Math.sin((1-q.y)*6);return q});
      m.oval(METAL,b,INK,[x,y,z],[.008,.013,.009],8,4);break;
    }
    case 'tender':{
      shaft(-.213,.807,.014,IRON,METAL);
      m.cord(METAL,b,IRON,[[x,y-.11,z],[x+.06,y-.074,z],[x+.046,y+.017,z]],.012,6,7);
      m.cord(METAL,b,IRON,t=>V(x+.055*Math.sin(t*tau),h-.262+.055*Math.cos(t*tau),z),.012,6,15);break;
    }
    case 'trainee':{
      shaft(-.153,.13,.018,LEATHER);
      m.cord(CLOTH,b,0xca8643,[[x-.121,h+.101,z],[x+.121,h+.101,z]],.018,7,3);
      m.lathe(CLOTH,b,0xc98d53,[[h+.121,.046,.022,x,z],[y-.077,.031,.018,x,z],[y,.006,.005,x,z]],6);
      break;
    }
  }
}

export function citizenModel(m,p){
  legs(m,p);body(m,p);arms(m,p);face(m,p);
  if(p.male){
    if(p.role==='reader'){
      beard(m,p,false);
      for(let s of [-1,1]){
        m.oval(SKIN,'head',p.hair,[s*.089,1.614,.029],[.028,.063,.061],11,8);
        m.cord(METAL,'head',OXIDE,t=>V(s*.041+.031*Math.sin(tau*t),1.594+.028*Math.cos(tau*t),-.112),.003,6,24);
        m.cord(METAL,'head',OXIDE,[[s*.071,1.601,-.112],[s*.098,1.607,-.04],[s*.099,1.607,.008]],.0028,6,5);
      }
      m.cord(METAL,'head',OXIDE,[[-.012,1.605,-.111],[0,1.609,-.122],[.012,1.605,-.111]],.003,6,6);
      m.oval(SKIN,'jaw',p.hair,[0,1.485,-.073],[.047,.034,.031],10,7);
      linen(m,p);backs(m,p,1.131,.377);
    }else{
      shortHair(m,p);apron(m,p);
      if(p.role==='smith')beard(m,p);
    }
  }else{
    bun(m,p);linen(m,p);
    if(p.role!=='merchant')apron(m,p);
    else {
      m.cord(METAL,'chest',GILT,t=>V(.205*Math.sin(t*tau),1.401-.094*Math.cos(t*tau),-.148*Math.cos(t*tau)),.019,7,27);
      m.oval(LIGHT,'chest',p.gem,[0,1.304,-.168],[.026,.034,.009],7,5);
    }
  }
  if(!p.seated)workTool(m,p);
}
