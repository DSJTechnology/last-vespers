import {V,tau,dye,mix,ease,sat,blend,path,GILT,EDGE,OXIDE,INK,CREAM,LEATHER,IRON,STEEL,SKIN,METAL,CLOTH,LIGHT} from './atelier.js';
import {filigree,tabard} from './costume.js';
import {coiffure} from './face.js';

export function backs(m,p,length=1,amount=.33){
  const slim=p.role==='duelist';
  const wrap=(u,v,pos)=>{
    if(pos.y>1.03)return blend('pelvis','chest',ease((pos.y-1.04)/.305));
    const k=ease((1.077-pos.y)/.443),a=ease((pos.x+.12)/.24);
    return ['mantle-1',k*(1-a),'mantle1',k*a,'pelvis',1-k];
  };
  const F=(u,v)=>{
    const t=1-v,a=u*2-1,h=Math.cos(tau*u*4),flare=.22+t*(amount-.22);
    const x=flare*a-(slim?.154*t*t:0);
    const y=1.434-t*(length+(slim?.127*a:.023*h)+.061*Math.cos(2*Math.PI*a));
    const z=.058+.124*ease(t/.24)+.196*t*t+.014*h-.101*a*a;
    return V(x,y,z);
  };
  tabard(m,wrap,F,p.mantle,{arches:slim?1:3,folds:4,n:40,h:.146,gold:p.trim});
  if(slim){
    for(let i=0;i<3;i++){
      m.cord(CLOTH,'chest',dye(p.mantle,.90-i*.08),[[-.212,1.405,-.083],[-.269,1.425-i*.026,.036],[-.195,1.426-i*.041,.136],[.008,1.436-i*.016,.135],[.166,1.406,.102]],.034,9,16);
    }
    m.oval(METAL,'chest',GILT,[-.178,1.398,-.11],[.048,.045,.017],12,8);
    m.oval(METAL,'chest',EDGE,[-.178,1.398,-.122],[.031,.033,.011],10,7);
  }
}

export function beard(m,p,full=true){
  const c=p.hair;
  for(const s of [-1,1]){
    m.cord(SKIN,'head',c,[[0,1.553,-.097],[s*.017,1.549,-.096],[s*.036,1.54,-.089],[s*.05,1.529,-.074]],t=>(full?.012:.007)*Math.pow(1.01-t,.51),9,11,.86);
    if(full)for(let i=0;i<8;i++){
      if(i===0){
        m.oval(SKIN,'jaw',c,[0,1.489,-.053],[.074,.049,.048],16,9);
        m.oval(SKIN,'head',c,[s*.08,1.543,-.008],[.023,.052,.041],10,7);
      }
      const a=.5*Math.PI*i/8,x=.088*Math.sin(a)*s,z=-.096*Math.cos(a);
      m.cord(SKIN,'jaw',dye(c,.73+i*.047),[[x,1.53+i*.01,z],[x,1.488+i*.007,z-.007],[x*.62,1.455+i*.005,z-.013]],t=>.024*(1-t*t)*(.08+.92*ease(t*3))+.001,8,8);
    }
  }
}

export function shortHair(m,p){
  const c=p.hair;
  m.oval(SKIN,'head',c,[0,1.658,.016],[.112,.104,.117],18,10);
  if(p.role==='smith'){
    for(let s of [-1,1]){
      m.oval(SKIN,'head',dye(c,.72),[s*.088,1.609,.028],[.03,.061,.071],11,7);
      for(let i=0;i<4;i++)m.cord(SKIN,'head',i%2?c:0x9a7161,[[s*.093,1.637,.007+i*.011],[s*.112,1.62,-.013+i*.011],[s*.099,1.571,-.021+i*.011]],t=>.009*(1-t)+.001,6,9);
    }
    const band=(u,v)=>V(.124*Math.sin(u*tau),1.647+.044*v+.014*Math.cos(u*tau),.008-.134*Math.cos(u*tau));
    m.patch(CLOTH,'head',p.mantle,28,5,band,true);
    for(let i=0;i<12;i++)m.oval(METAL,'head',p.trim,band(i/12,.5).toArray(),[.006,.006,.006],6,4);
    m.oval(SKIN,'head',c,[0,1.733,.039],[.086,.046,.087],15,9);
    return;
  }
  if(p.role==='trainee'){
    for(let i=-4;i<=4;i++){
      const t=i/4;
      m.cord(SKIN,'head',dye(c,.93+.28*Math.cos(i*8)),[[.102*t,1.655,.036],[.091*t,1.766-.049*t*t,-.034],[.061*t+.03,1.709-.033*t*t,-.091],[.029*t+.079,1.653+.027*t,-.087+.042*t],[.104,1.582+.069*Math.abs(t),-.022]],v=>.002+.036*Math.sin(Math.PI*v),8,15,.68);
    }
    return;
  }
  for(const s of [-1,1])for(let j=0;j<5;j++){
    const c2=j%3?c:0x93807a;
    m.cord(SKIN,'head',c2,[[s*.093,1.66,-.042+j*.019],[s*.111,1.613,-.012+j*.016],[s*.096,1.588,.009+j*.013]],t=>.001+.011*(1-t),6,9);
  }
  for(let j=0;j<14;j++){
    const a=tau*j/14;
    m.cord(SKIN,'head',dye(c,.91+.12*Math.sin(j*17)),[[.061*Math.sin(a),1.714,.009-.072*Math.cos(a)],[.094*Math.sin(a+.28),1.713+.019*Math.cos(a*3),-.09*Math.cos(a+.28)],[.094*Math.sin(a+.61),1.622+.043*Math.cos(a+.61),.004-.095*Math.cos(a+.61)]],t=>.005+.035*Math.sin(t*2.95),8,12);
  }
}
export function pony(m,p){
  coiffure(m,p);
  // Asymmetrical fringe tied with three brass pins.
  for(let j=0;j<3;j++){
    const y=.014*j;
    m.cord(SKIN,'head',dye(p.hair,.79+.21*j),[[.022,1.679+y,-.092],[-.009,1.661+y,-.114],[-.057,1.647+y,-.096],[-.085,1.634+y,-.066],[-.088,1.578+y,-.049]],t=>.003+.018*Math.sin(Math.PI*t),8,17,.73);
  }
  for(let i=0;i<3;i++)m.cord(METAL,'head',GILT,[[.061+.008*i,1.681+.008*i,-.114],[.09+.004*i,1.649+.009*i,-.099],[.114,1.627+.009*i,-.057]],.003,6,7);
  m.oval(METAL,'head',GILT,[0,1.699,.112],[.052,.053,.033],12,7);
  for(let i=0;i<6;i++){
    const a=tau*i/6,s=Math.sin(a);
    const f=path([[0,1.699,.116],[.027*s,1.749+.041*Math.cos(a),.199],[.026*s+.013,1.688+.014*s,.29],[.042*s+.045,1.523+.066*Math.cos(a),.317],[.066*s+.038,1.433+.043*Math.sin(a),.367],[.088*s-.018,1.374+.089*Math.cos(a*2),.428+.045*Math.cos(a)]]);
    m.cord(SKIN,(u,v)=>blend('head','plait',ease(v*2.9)),dye(p.hair,1+.37*Math.sin(i*4.5)),f,t=>.002+.034*Math.pow(Math.sin(Math.PI*t),.66),9,24,.72);
  }
}
export function riverHair(m,p){
  coiffure(m,p);
  const silver=0xafbbdc;
  for(const s of [-1,1])for(let n=0;n<2;n++){
    m.cord(METAL,'head',silver,[[0,1.652-.008*n,-.112],[s*.041,1.663-.004*n,-.126],[s*.089,1.676+.007*n,-.107],[s*.14,1.658+.008*n,-.014],[s*.088,1.637,.09]],n?.003:.006,6,17);
    const x=s*(.116+.012*n);
    m.cord(SKIN,'head',dye(p.hair,.8+.3*n),[[x,1.673,-.006],[x,1.596,-.012],[x-.021*s,1.532,.014],[x,1.455,.082]],t=>.001+.011*(1-t),7,12);
  }
  m.oval(METAL,'head',GILT,[0,1.651,-.117],[.012,.029,.007],5,5);
  m.oval(LIGHT,'head',p.gem,[0,1.651,-.125],[.007,.018,.005],5,5);
  for(let i=0;i<13;i++){
    const x=2*i/12-1,s=Math.abs(x),z=.037*Math.sin(31*i);
    m.cord(SKIN,(u,v)=>v>.33?blend('plait','ribbon',ease((v-.33)*2)):blend('head','plait',ease(v*3)),dye(p.hair,1+.25*Math.cos(i*13)),[[x*.082,1.674,.068-s*.032],[x*.109,1.571,.136-s*.053],[x*.132,1.382,.182-s*.036],[x*.165,1.257,.227+z],[x*.196-.029,1.107,.253+z],[x*.18+.016,.972+s*.045,.288+z],[x*.22,.866+s*.127,.292-z]],t=>.002+.035*Math.pow(Math.sin(Math.PI*t),.59),8,22);
  }
}

export function plate(m,p){
  const iron=p.plate,trim=p.trim;
  const F=(u,v)=>{
    const a=u*tau,h=Math.sin(v*Math.PI*.83);
    return V(Math.sin(a)*(.165+h*.067),1.107+.309*v,-Math.cos(a)*(.149+.025*h));
  };
  m.patch(METAL,'chest',(u,v)=>dye(iron,.63+.32*v+.24*Math.cos(u*tau*4)),32,8,F,true);
  for(const k of [.004,.11,.97])m.cord(METAL,'chest',trim,t=>F(t,k),.009,6,31);
  for(const s of [-1,1]){
    m.cord(METAL,'chest',trim,[[0,1.334,-.183],[s*.113,1.294,-.152],[s*.172,1.26,-.117]],.009,6,10);
    const a='shin'+s,x=s*.094;
    m.lathe(METAL,a,iron,[[.124,.054,.065,x,-.008],[.22,.055,.069,x],[.355,.082,.091,x,0],[.433,.073,.08,x,-.008]],12);
    m.oval(METAL,a,iron,[x,.479,-.063],[.079,.092,.067],9,6);
    m.cord(METAL,a,trim,[[x,.533,-.105],[x,.479,-.132],[x,.393,-.089],[x,.224,-.071],[x,.128,-.076]],.006,5,8);
    const b='thigh'+s;
    const P=(u,v)=>{
      const t=1-v,g=(-.25+u*2.78)*s;
      return V((.062+.147*t)*s+Math.sin(g)*(.138+.034*t),.984-t*(.202+.048*Math.sin(Math.PI*u)),-Math.cos(g)*(.154+.022*t));
    };
    tabard(m,b,P,iron,{arches:1,h:.39,gold:trim,n:14});
  }
  m.oval(METAL,'chest',trim,[0,1.334,-.179],[.049,.088,.018],6,4);
  m.oval(LIGHT,'chest',p.gem,[0,1.334,-.193],[.025,.05,.012],6,4);
}
export function fur(m,p){
  for(let i=0;i<28;i++){
    const a=(.12+.76*i/27)*tau,s=Math.sin(a),c=Math.cos(a);
    m.cord(CLOTH,'chest',dye(0xfae5d0,.93+.19*Math.cos(i*27)),[[s*.115,1.435,-c*.107],[s*.196,1.462+.017*Math.cos(a*5),-c*.144],[s*.249,1.426,-c*.175],[s*(.293+.014*Math.sin(71*i)),1.387+.021*Math.sin(7*i),-c*.208]],t=>.001+.044*Math.pow(1-t,.68),6,7);
  }
}
export function hood(m,p,cape=true){
  const c=p.mantle;
  const tint=(u,v)=>dye(c,.63+.46*v+.2*Math.cos(tau*u*4));
  const hoodRing=(u,v)=>{
    const a=u*tau,k=.974*(1-v**6.72)+.015;
    const r=Math.sin(a),h=Math.cos(a);
    return V(.155*r*k*(1-.14*h),1.582+(.205*h-.023*Math.abs(r)) *k+.011*v,-.109-.023*h+.337*v);
  };
  m.patch(CLOTH,'head',tint,40,14,hoodRing,true,true);
  m.cord(METAL,'head',GILT,t=>hoodRing(t,0),.006,6,38);
  m.cord(CLOTH,'head',dye(c,.69),t=>hoodRing(t,.037),.011,6,38);
  m.oval(SKIN,'head',p.hair,[0,1.684,.005],[.106,.068,.111],18,10);
  if(cape){
    for(let j=0;j<5;j++){
      const a=j/4;
      m.cord(SKIN,'head',dye(p.hair,.86+.21*a),[[.08-.059*a,1.722,.021],[.041-.083*a,1.696,-.084],[-.019-.064*a,1.659,-.097],[-.035-.053*a,1.624+.012*a,-.093+.046*a]],t=>.002+.024*Math.sin(Math.PI*t),7,10);
    }
    m.cord(METAL,'head',GILT,t=>V(.103+.009*Math.cos(t*tau),1.56+.016*Math.sin(t*tau),-.004),.0022,6,11);
  }
  if(cape)for(const s of [-1,1])m.cord(CLOTH,'head',c,[[s*.135,1.57,.062],[s*.12,1.494,.032],[s*.149,1.405,-.018]],.038,8,8);
  if(cape)for(let i=0;i<3;i++)m.cord(CLOTH,'chest',dye(c,.81+.115*i),[[-.188,1.423,.108],[-.216,1.419,-.074],[.075,1.382-i*.032,-.144],[.213,1.429,-.074],[.17,1.401,.11]],.045-i*.004,9,22);
}

export function sword(m,p,isDuel=false,cleaver=false){
  const x=p.xElbow,z=-.374,b=cleaver?'palm1':'carry1',h=1.104;
  const c=p.trim;
  m.cord(CLOTH,b,LEATHER,[[x,h-.147,z],[x,h+.092,z]],.018,9,3);
  m.oval(METAL,b,c,[x,h-.139,z],[.029,.036,.028],9,5);
  const y=h+.091;
  m.cord(METAL,b,c,[[x-.146,y-.033,z],[x-.065,y,z],[x,y-.004,z],[x+.075,y,z],[x+.146,y-.033,z]],t=>.012+.009*Math.cos(2*tau*t),8,13);
  m.oval(METAL,b,c,[x,y,z],[.045,.049,.029],8,6);
  if(isDuel){
    for(let i=0;i<6;i++){
      let a=tau*i/6;
      m.cord(METAL,b,GILT,[[x,y,z],[x+.079*Math.sin(a),y-.032,z+.079*Math.cos(a)],[x+.084*Math.sin(a),y-.124,z+.079*Math.cos(a)],[x,y-.202,z]],t=>.008+.003*Math.cos(tau*t),6,12);
    }
  }
  const hilt=(v)=>x+(isDuel?.124:cleaver?.087:.0)*v*v*v;
  const length=isDuel?.87:cleaver?.834:.82,r=isDuel?.020:cleaver?.093:.042;
  const F=(u,v)=>{
    let a=tau*u;
    const w=r*(1-v**(cleaver?7:3))*(1-.46*v);
    return V(hilt(v)+w*Math.sin(a),y+v*length,z-(1-v**3)*.014*Math.cos(a));
  };
  m.patch(METAL,b,(u,v)=>dye(cleaver?IRON:0xe1edfb,.86+.41*Math.cos(u*2*tau)),4,15,F,true);
  for(const s of [.25,.75])m.cord(METAL,b,cleaver?EDGE:0xffffff,t=>F(s,t),t=>.004*(1-t)+.0001,5,12);
  m.cord(METAL,b,c,t=>F(0,.65*t),t=>.007*(1-t)+.00015,5,9);
}

export function shield(m,p){
  const b='carry-1',x=-p.xElbow,y=1.1,z=-.47;
  m.cord(CLOTH,b,LEATHER,[[x,y-.142,z],[x,y-.087,-.374],[x,y+.096,-.374],[x,y+.134,z]],.018,8,9);
  const F=(u,v)=>{
    const a=u*2-1;
    return V(x+.318*a*(1-(1-v)**2.34),y-.555+v*1.097-.129*v*Math.abs(a),z-.132*(1-Math.abs(a)));
  };
  for(const s of [0,1]){
    m.patch(METAL,b,(u,v)=>dye(p.mantle,.65+.52*v),12,16,(u,v)=>F(u,v).add(V(0,0,.037*s)));
    for(const i of [0,1])m.cord(METAL,b,GILT,t=>F(i,t).add(V(0,0,.037*s)),.021,7,17);
    m.cord(METAL,b,GILT,t=>F(t,1).add(V(0,0,.037*s)),.021,7,14);
  }
  m.cord(METAL,b,GILT,t=>F(.5,t),t=>.011+.007*Math.sin(3*t),6,14);
  for(let j of [0,1])m.cord(METAL,b,EDGE,t=>F(j?.953:.047,t),.007,5,16);
  for(let i of [0,1])for(let s of [-1,1]){
    m.cord(METAL,b,GILT,t=>F(.5+s*.34*Math.sin(t*1.94),.39+.117*i+.211*Math.sin(t*2.94)),t=>.003+.018*Math.sin(Math.PI*t),7,16);
  }
  m.oval(METAL,b,GILT,[x,y+.217,z-.132],[.049,.127,.024],5,4);
  m.oval(LIGHT,b,p.gem,[x,y+.217,z-.146],[.026,.068,.012],5,4);
}

export function archery(m,p){
  const b='carry-1',x=-p.xElbow,y=1.104,z=-.374;
  for(const s of [-1,1]){
    const points=[[x,y,z],[x,y+s*.143,z],[x,y+s*.232,z-.046],[x,y+s*.432,z-.026],[x,y+s*.636,z+.092],[x,y+s*.707,z+.104]];
    m.cord(CLOTH,b,LEATHER,points,t=>.009+.014*(1-t),8,18,1.2);
    for(const h of [0,.25,.81]){
      const f=path(points);
      m.cord(METAL,b,GILT,t=>f(h+t*.15),t=>(.014+(1-h)*.012)*(1+.145*Math.cos(t*4*Math.PI)),8,10);
    }
    m.cord(CLOTH,(u,v)=>blend(b,'string',v),CREAM,[[x,y+s*.707,z+.104],[x,y,z+.134]],.0024,4,6);
  }
  m.cord(CLOTH,'arrow',0xbb7b49,[[x,y,z+.134],[x,y,z-.587]],.005,6,4);
  m.cord(METAL,'arrow',STEEL,[[x,y,z-.575],[x,y,z-.649]],t=>.017*(1-t)+.0004,4,4);
  const back=V(.205,1.456,.239),foot=V(-.157,.811,.28);
  const shaft=t=>foot.clone().lerp(back,t);
  m.cord(CLOTH,'chest',LEATHER,shaft,t=>.054+.023*t,14,6);
  for(const h of [.038,.89,.97])m.cord(METAL,'chest',GILT,t=>shaft(h+.025*t),.06+.022*h,14,3);
  for(let j=0;j<7;j++){
    const a=tau*j/7,d=V(.057*Math.sin(a),0,.053*Math.cos(a));
    const arrow=(v)=>shaft(.94+v*(.391-.062*Math.sin(j*236))).add(d);
    m.cord(CLOTH,'chest',0x8c4d2b,arrow,.0071,6,4);
    m.cord(CLOTH,'chest',j%2?CREAM:0x9f6832,t=>arrow(.61+.32*t),t=>.01+.008*t,5,4,.46);
  }
  m.cord(CLOTH,'chest',LEATHER,[[.169,1.402,.089],[.171,1.428,-.062],[.053,1.301,-.171],[-.128,1.105,-.134],[-.159,1.041,.057]],.034,8,16,.55);
}

export function crystal(m,p){
  const b='carry-1',x=-p.xElbow,y=1.293,z=-.444;
  m.lathe(LIGHT,b,p.gem,[[y-.116,.001,.001,x,z],[y-.018,.052,.052,x,z],[y+.097,.001,.001,x,z]],6);
  for(const j of [-1,1])m.cord(METAL,b,0xd0efff,t=>V(x+.093*Math.cos(tau*t),y+.039*Math.sin(tau*t)*j,z+.069*Math.sin(tau*t)),.0031,5,24);
}

// A single pewter cup fitted to Bram's gauntlet. Widths are world measures
// so the rim matches the dishes already on the Fifth Table.
export function cup(m,p){
  const b='palm1',r=1/p.scale,x=p.xElbow-.101*r,y=1.104-.086*r,z=-.374;
  const pewter=0x918678;
  const shell=(color,points)=>m.lathe(METAL,b,color,points.map(([h,a])=>[y+r*h,r*a,r*a,x,z]),10);
  shell(pewter,[[0,.057],[.011,.063],[.026,.056],[.137,.064],[.147,.064],[.149,.055],[.118,.053],[.114,.002]]);
  shell(GILT,[[.137,.064],[.147,.065],[.149,.055]]);
  shell(0x582e19,[[.12,.053],[.12,.002]]);
  m.cord(METAL,b,pewter,[[x+.055*r,y+.132*r,z],[x+.1*r,y+.134*r,z],[x+.1*r,y+.05*r,z],[x+.053*r,y+.036*r,z]],.009,7,16);
}
