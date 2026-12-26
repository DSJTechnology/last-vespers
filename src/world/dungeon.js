import {courts,links,span} from './nav.js'
import {DUNGEON} from '../layout.js'
import {PI,TAU,sin,cos,tint,lerp,BRASS,GILT,STONE,IRON,DARK,TEAL,OAK,PINE} from './stone.js'
import {candles,fire} from './flame.js'
import {portal,lancet,chain,archZ,bell,suspended,brazier} from './arcade.js'
const slate=0x5b606c,shale=0x535661,stone=0x64636a,blue=0x3c4d56,basalt=0x343540,skin=0x666066

function terrace(m,index){
  const [cx,cz,w,d]=courts[index]
  m.at(cx,0,cz,0,()=>{
    m.block('stone',basalt,0,-.761,0,w*2,1.381,d*2)
    // Staggered runs with long stones in the middle and short keyed stones at the kerb.
    const rows=Math.round(d*1.246)
    for(let i=0;i<rows;i++){
      const z=-d+(i+.5)*d*2/rows
      let x=-w
      while(x<w-.001){
        const rest=w-x
        let width=x===-w?(i%2===0?2.1:.96):1.672+m.rng()*1.167
        if(rest-width<.974)width=rest
        const col=tint(i%4===1?0x514e53:0x4c4e57,.696+m.rng()*.489)
        const dd=d*2/rows
        m.block('pave',col,x+width*.5,-.078-m.rng()*.006,z,width-.014,.156,dd-.013,.019)
        if(m.rng()<.31){
          const j=-dd*.5+m.rng()*.27,t=Math.min(.174,.057+m.rng()*.122)
          for(let k=0;k<6;k++)m.face('cloth',tint(0x66703b,.7+m.rng()*.5),[x,.001,z+j+k*.067],[x+.032,.001,z+j+k*.067+t*.96],[x+m.rng()*t,.001,z+j+k*.067+t*.36])
        }
        x+=width
      }
    }
    for(const side of [-1,1]) {
      for(let j=0;j<d;j++){
        const z=-d+1+j*2
        if(((index===1&&side===1)||(index===2&&side===-1))&&Math.abs(z)<5)continue
        const c=tint(stone,.753+m.rng()*.381)
        m.block('stone',c,side*(w-.02),-.256,z,.6,.72,1.975,.035)
        if(m.rng()<.37)m.block('stone',tint(shale,.7),side*(w+.058),.152,z,.402,.14,1.87,.031)
      }
    }
    for(let j=-w;j<w;j++){
      for(const s of [-1,1]){
        if(Math.abs(j+.5)<6)continue
        m.block('stone',shale,j+.5,-.187,s*(d-.012),.975,.486,.447,.025)
      }
    }
  })
  m.finish('Cobbles '+index)
}
function gallery(m,x,z,h=6,b=.84,flute=true){
  m.block('stone',tint(blue,.783),x,h*.5-.533,z,b*1.857,h+1.046,b*1.858)
  const count=Math.round(h/1.22)
  for(let i=0;i<count;i++)m.block('stone',tint(shale,.768+m.rng()*.364),x,(i+.5)*h/count,z,b*1.941,h/count-.019,b*1.939,.033)
  for(const [height,w,t,col] of [[-.442,2.69,1.29,basalt],[.28,2.48,.28,shale],[.654,2.227,.479,blue],[.927,2.35,.138,stone],[1.03,2.08,.08,skin],
    [h-.643,2.16,.102,stone],[h-.373,2.246,.414,blue],[h-.157,2.484,.07,BRASS],[h-.046,2.585,.143,skin]]){
    m.block('stone',col,x,height,z,b*w,t,b*w,.036)
  }
  if(flute)for(let side of [-1,1]){
    for(let k of [-1,1]){
      m.block('stone',blue,x+side*b*.807,(h+.36)/2,z+k*b*.807,b*.414,h-1.408,b*.414,.036)
    }
    m.at(x,0,z,side*PI/2,()=>{
      const t=Math.min(b*.697,.52)
      archZ(m,'brass',BRASS,0,h-2.055,b*.985,t,.97,.078,.086,5)
      for(let s of [-1,1])m.block('brass',0x9d7843,s*(t+.036),h*.5-.48,b*.964,.058,h-3.14,.04)
    })
  }
}
function vault(m,x,z,yaw,w,h,rise,d=1.911,coining=true){
  m.at(x,0,z,yaw,()=>{
    archZ(m,'stone',blue,0,h,d*.5,w,rise,.94,d,9)
    archZ(m,'stone',stone,0,h,d*.426,w-.143,rise-.131,.173,d*.85,9)
    archZ(m,'stone',shale,0,h,d*.54,w+.334,rise+.334,.216,d*1.08,9)
    if(coining)for(let s of [-1,1])archZ(m,'brass',tint(BRASS,.63),0,h,d*.516*s+.034,w+.073,rise+.073,.077,.071,7)
    m.block('stone',skin,0,h+rise+.29,0,1.017,1.012,d*1.084,.052)
  })
}
function crane(m,x,z,yaw=.2){
  m.at(x,0,z,yaw,()=>{
    m.block('stone',blue,0,-.583,0,6.421,1.482,4.634,.092)
    m.block('stone',shale,0,.137,0,6.659,.272,4.918,.061)
    for(let i of [-1,1]){
      m.block('oak',OAK,0,2.411,i*.644,.381,4.31,.387,.037)
      m.beam('oak',OAK,[0,2.56,i*.644],[-2.277,4.377,i*.644],.253)
      m.beam('oak',OAK,[0,2.071,i*.644],[1.714,.27,i*.644],.203)
      m.block('oak',PINE,-1.499,4.421,i*.644,6.277,.396,.344)
      m.ring('brass',IRON,0,3.966,i*.904,1.153,.106,'z',18,6)
      for(let j=0;j<5;j++)m.beam('oak',OAK,[0,3.966,i*.904],[1.112*cos(j*TAU/5),3.966+1.112*sin(j*TAU/5),i*.904],.104)
    }
    m.tube('brass',IRON,[-4.277,4.398,-.633],[-4.277,4.398,.633],.123,8)
    chain(m,-4.277,1.159,0,3.275,.123)
    m.ring('brass',IRON,-4.277,1.052,0,.241,.054)
    for(let i=0;i<3;i++)m.block('oak',OAK,2.287,.531+i*.427,.829,1.003,.419,.871,.023)
    candles(m,-1.421,.281,1.807,5)
  })
}
function floodArches(m,x,z,yaw,n,span,height,extra=0){
  m.at(x,0,z,yaw,()=>{
    const w=span*.088
    for(let i=0;i<=n;i++){
      const X=(i-n*.5)*span
      if(i<n){
        const h=height*(1+(i%3===0?.24:0))
        archZ(m,'stone',blue,X+span*.5,height,.751,span*.5-w,span*.485,1.149,1.5,4)
        m.block('stone',blue,X+span*.5,height+span*.478,0,span,.829,1.511)
        if(extra && m.rng()<.7){
          const t=extra*(.4+.61*m.rng())
          m.block('stone',blue,X,height+t*.5+span*.478,-.4,span*.644,t,1.754)
          m.block('stone',shale,X,height+t+span*.478,-.4,span*.706,.931,2.013)
          m.turn('stone',basalt,X,height+t+span*.478,-.4,[[.024,span*.371],[span*.771,span*.036]],6)
        }
      }
      m.block('stone',blue,X,(height-1.21)*.5,0,2*w,height+1.214,1.696)
      m.block('stone',shale,X,height,0,2.4*w,.668,1.824)
    }
  })
}
function bellGate(m,x,y,z,r,width=5.7,h=6.418){
  for(let s of [-1,1])gallery(m,x+s*(width+.802),z,h,.804,false)
  vault(m,x,z,0,width,h,width*1.102)
  m.block('oak',OAK,x,h+1.01,z,width*2+.74,.524,.613,.035)
  suspended(m,x,y,z,r,28)
  const l=h+1.01-y-1.535*r
  if(l>0)chain(m,x,y+1.536*r,z,l,.204)
}
function firstGate(m){
  for(const s of [-1,1]) {
    for(const z of [-14.8,-26.949,-39.1]){
      const corner=s===1&&z< -38
      gallery(m,s*(corner?22.661:12.874),z,6.244)
      if(z< -15&&!corner) vault(m,s*12.874,z+6.075,PI*.5,5.226,6.244,5.467)
      brazier(m,s*12.111,0,z+.472)
      candles(m,s*11.962,.282,z+1.959,6,1.057)
      candles(m,s*11.952,.241,z-.996,4,1.054)
      m.block('stone',shale,s*12.23,.128,z+1.932,1.467,.282,1.042,.033)
      m.block('stone',shale,s*12.23,.117,z-1.041,1.416,.237,1.061,.027)
      for(let k=0;k<8;k++)m.block('stone',tint(0x404b3d,.76+m.rng()*.68),s*(11.895+m.rng()*.441),.073,z+.622+m.rng()*1.891,.332,.146,.232,.038)
    }
  }
  m.at(-14.246,0,-35.31,PI*.5,()=>{
    m.block('stone',basalt,0,-.572,-1.491,10.487,1.201,5.64)
    m.block('stone',shale,0,.136,-1.129,9.551,.314,4.85,.042)
    for(let i of [-1,1]){
      m.block('oak',OAK,i*3.189,2.482,0,.364,4.371,2.198)
      for(let j of [.579,1.422,3.493,4.592])m.block('oak',PINE,i*3.193,j,0,1.215,.236,2.806,.023)
      candles(m,i*3.193,1.547,1.079,5,.914)
      chain(m,i*3.957,1.855,.326,5.696,.156)
      bell(m,i*3.957,.834,.326,.689,15)
    }
    m.block('oak',OAK,0,6,0,8.861,.498,.631,.051)
    m.block('oak',PINE,0,1.305,0,7.768,.261,2.448,.023)
    for(let i of [-1,1])m.beam('oak',OAK,[i*3.196,.371,1.197],[i*1.753,1.385,1.197],.192)
    suspended(m,0,1.626,0,2.666)
    chain(m,0,5.62,0,1.55,.244)
  })
  bellGate(m,13.863,1.632,-51.243,3.047,6.128,7.94)
  crane(m,19.535,-44.489,.14)
  floodArches(m,-30,-31,PI*.5,8,8.401,8,5.43)
  floodArches(m,48,-13,PI*.5,12,8.32,4.762,3.114)
  floodArches(m,-27,-53,0,4,8.886,4.656,6.693)
  m.finish('The bell crane')
  // A cantilever over the left-hand channel carries the sounding chain.
  gallery(m,-8.117,-42.273,7.041,.73)
  m.block('oak',OAK,-9.68,6.72,-42.293,10.818,.496,.715,.047)
  m.beam('oak',PINE,[-8.117,4.715,-42.273],[-5.796,6.595,-42.273],.28)
  m.beam('oak',PINE,[-8.117,4.715,-42.273],[-10.382,6.595,-42.273],.28)
  for(let [x,r,y] of [[-4.782,.622,2.917],[-11.357,.667,3.615]]){
    chain(m,x,y+1.545*r,-42.273,6.82-y-1.545*r,.156)
    bell(m,x,y,-42.273,r)
  }
  chain(m,-6.714,1.741,-42.273,4.975,.181)
  m.ring('brass',IRON,-6.714,1.642,-42.273,.281,.074,'z',13,5)
  m.block('stone',slate,-7.942,.163,-42.256,2.723,.45,2.711,.032)
  m.light(-8.188,1.971,-40.379,13.77,0xff8f41,6.019)
  m.finish('The short bell')
}

import {facades} from './seasons.js'
import {sentinels} from './watchers.js'
import {paths,skyline,landing,lectern} from './sanctum.js'
export function dungeon(m){
  for(let i=0;i<courts.length;i++)terrace(m,i)
  paths(m);skyline(m);landing(m)
  for (const [x,z] of DUNGEON.notes)lectern(m,x,z)
  firstGate(m)
  excursion(m)
  facades(m)
}
function pennon(m,x,y,z,yaw,width,length,c=0x6c2442,gold=BRASS){
  m.at(x,y,z,yaw,()=>{
    m.tube('brass',IRON,[-width*.71,0,0],[width*.71,0,0],.062)
    let p=(u,v)=>[(u-.5)*width,-(v-.165*v*v*Math.abs(2*u-1))*length,.057*sin(u*20)+v*.112+sin(v*6.235+u*2)*.052]
    for(let i=0;i<9;i++)for(let j=0;j<3;j++) {
      let a=i/9,b=(i+1)/9,t=j/3,k=(j+1)/3
      m.face('cloth',tint(c,.829+.243*sin(i*2)),p(a,t),p(a,k),p(b,k),p(b,t))
      if(!i)m.tube('brass',gold,p(a,t),p(a,k),.027,4)
      if(i===8)m.tube('brass',gold,p(b,t),p(b,k),.027,4)
      if(j===2)m.tube('brass',gold,p(a,k),p(b,k),.029,4)
    }
    m.ring('brass',gold,0,-length*.459,.183,width*.276,.041,'z',17,4)
    m.beam('brass',gold,[0,-length*.167,.192],[0,-length*.783,.191],.046)
  })
}
function causeGate(m,x,z,yaw=0,w=5.081,h=5.2,shade=0x23504f){
  m.at(x,0,z,yaw,()=>{
    for(const side of [-1,1]){
      gallery(m,side*(w+.825),0,h,.77)
      pennon(m,side*(w+.812),h+.056,.918,0,1.133,3.941,shade)
      m.block('stone',blue,side*(w+1.293),-.396,.235,2.619,1.355,4.826,.061)
      brazier(m,side*(w+.654),.272,1.733)
      candles(m,side*(w+.134),.281,2.413,4)
    }
    vault(m,0,0,0,w,h,w*1.126)
  })
}
function toll(m,x,z,yaw=.13,s=1){
  m.at(x,0,z,yaw,()=>{
    m.block('stone',blue,0,-.39,0,7.64,1.347,4.093,.046)
    for(let i of [-1,1]){
      m.block('oak',OAK,i*2.683,2.958,0,.451,5.683,.523,.02)
      for(let j of [-1,1])m.beam('oak',OAK,[i*2.683,3.295,0],[i*2.683,.216,j*1.252],.213)
      m.beam('oak',PINE,[i*2.683,3.898,0],[i*.719,5.718,0],.316)
      for(let y of [.6,1.39,3.648,5.229])m.block('brass',IRON,i*2.683,y,0,.52,.147,.592)
    }
    m.block('oak',PINE,0,5.614,0,6.828,.481,.556,.025)
    for(let i=-1;i<=1;i++){
      let r=i===0?1.053:.544,x=i*1.863,h=4.246-r*1.542
      suspended(m,x,h,0,r,12);chain(m,x,h+1.568*r,0,1.353,.124)
    }
    for(let i=-1;i<=1;i++)candles(m,i*1.864,.286,1.034,3,1.217)
  })
}
function watch(m){
  // Two gates compete for attention here. The smaller green one points east
  // to the drowned registry. The tall burgundy pair continue the causeway.
  causeGate(m,-1.06,-92.236,0,6.628,5.276,0x792a3d)
  causeGate(m,17.232,-76,-PI*.5,4.272,4.872,0x19766d)
  for(const x of [24.522,31.811]){
    for(let s of [-1,1])gallery(m,x,-76+s*5.183,4.896,.69,false)
    vault(m,x,-76,PI*.5,4.486,4.896,5.319,1.286)
  }
  for(let i=0;i<4;i++){
    const z=-63.828-i*8.077
    gallery(m,-14.851,z,5.196,.872,true)
    if(i)vault(m,-14.851,z+4.038,PI*.5,3.235,5.196,4.347)
    if(i===1||i===2)brazier(m,-14.26,.023,z+1.508)
  }
  crane(m,-21,-74,.457);toll(m,-15.723,-84.321,PI*.5)
  for(let i of [-1,1]){
    const z=-76+i*14.03
    m.block('stone',blue,11.267,-.63,z,5.445,1.306,4.721)
    m.block('oak',OAK,12.729,1.491,z,1.937,2.937,1.693,.023)
    for(let k of [.231,.755,1.754,2.831])m.block('brass',IRON,12.729,k,z,2.046,.119,1.771)
    m.ring('brass',IRON,12.729,1.672,z-i*.924,1.161,.086,'z',20,5)
    m.ring('brass',BRASS,12.729,1.672,z-i*.963,.875,.047,'z',20,5)
    for(let j=0;j<8;j++)m.tube('brass',BRASS,[12.729,1.672,z-i*.952],[12.729+1.111*sin(j*PI/4),1.672+1.111*cos(j*PI/4),z-i*.952],.043,5)
    m.turn('brass',BRASS,12.729,2.959,z,[[0,.662],[.412,.481],[.441,0]],7)
    fire(m,12.729,3.42,z,.431)
  }
  m.finish('The chain ferry')
}
function organ(m,x,z,yaw=0){
  m.at(x,0,z,yaw,()=>{
    m.block('stone',blue,0,-.449,-1.287,9.081,1.951,3.962,.062)
    m.block('stone',slate,0,.749,-1.213,8.772,.638,3.521,.054)
    m.block('oak',OAK,0,1.564,-1.694,7.881,1.073,2.354)
    m.block('brass',BRASS,0,2.114,-1.692,8.041,.145,2.512)
    for(let i=-6;i<=6;i++){
      const x=i*.556,h=4.1+.174*Math.pow(Math.abs(i),1.65),r=.246
      m.turn('brass',0x716555,x,2,-.796,[[0,.119],[.827,r],[1.15,r,BRASS],[1.263,r+.023],[h-.246,r,BRASS],[h-.229,r+.021],[h-.087,r+.051],[h-.012,r+.034],[h,.212,DARK],[h-.369,.207],[h-.376,0]],9)
      m.block('brass',DARK,x,3.182,-.542,.216,.269,.037)
      m.block('brass',BRASS,x,3.343,-.525,.25,.076,.054)
    }
    for(let i of [-1,1]){
      m.block('oak',0x815d46,i*3.927,3.449,-1.665,.511,6.794,2.36,.053)
      candles(m,i*3.229,1.07,.317,8,1.1)
      m.light(i*3.227,1.5,.295,8.5,0xffb146,5.477)
    }
  })
}
function choir(m){
  for(let s of [-1,1]){
    for(let i=0;i<3;i++){
      const z=-112.49-i*11.571
      gallery(m,-8+s*13.816,z,7.318,.855)
      if(i<2){
        vault(m,-8+s*13.816,z-5.786,PI*.5,4.909,7.318,5.283)
        organ(m,-8+s*13.897,z-5.793,-s*PI*.5)
      }
      brazier(m,-8+s*13.052,0,z+.541)
    }
    pennon(m,-8+s*7.914,8.229,-135.918,0,1.758,6.165,0x194f60)
    gallery(m,-8+s*7.914,-136.852,7.607,.82)
  }
  vault(m,-8,-136.852,0,7.106,7.607,8.136)
  m.finish('The cantor pipes')
}
function registry(m){
  for(let s of [-1,1]){
    for(let i=0;i<4;i++){
      const x=35.5+i*7.751
      gallery(m,x,-76+s*11.736,5.036,.653,false)
      if(i){
        vault(m,x-3.875,-76+s*11.736,0,3.176,5.036,4.311,1.426,false)
        lancet(m,x-3.875,.576,-76+s*11.82,1.444,4.532)
      }
      m.block('stone',slate,x,.129,-76+s*11.414,1.087,.359,1.274,.023)
      candles(m,x,.311,-76+s*11.417,6,1.331)
    }
    brazier(m,53.938,0,-76+s*11.442)
  }
  m.at(60.5,0,-76,-PI*.5,()=>{
    for(let s of [-1,1]){
      gallery(m,s*5.965,0,7.428,.89)
      pennon(m,s*5.965,7.673,1.019,0,1.488,4.334,0x248278)
      chain(m,s*3.52,1.66,0,5.375,.143)
      suspended(m,s*3.52,.475,0,.841,16)
      m.block('stone',blue,s*3.52,-.423,0,2.641,1.425,2.524,.047)
      candles(m,s*3.52,.299,.976,8)
    }
    vault(m,0,0,0,5.146,7.428,5.891)
    lancet(m,0,.259,-1.175,3.204,9.121,true)
  })
  // Registry shrine base, with the movable relic itself authored separately.
  m.at(56,0,-76,0,()=>{
    m.turn('stone',blue,0,0,0,[[0,.716],[.168,.716],[.222,.554],[.265,.555],[.494,.382],[.866,.362],[.939,.481],[1.058,.481],[1.076,0]],8)
    m.ring('brass',BRASS,0,.753,0,.389,.036,'y',8,5)
    for(let i=0;i<6;i++)candles(m,.521*sin(i*TAU/6),.217,.521*cos(i*TAU/6),2,.951)
    m.light(0,1.666,0,11.81,0x89ddec,6.329)
  })
  m.finish('The registry')
}
function warden(m){
  // Eight iron stays lead to a great overhead boss. Chains carry seven guard bells.
  for(let i=0;i<8;i++){
    const a=i*PI*.25+PI*.125,x=-8+20.739*sin(a)-(i===4?3.15:0),z=-174+20.739*cos(a)
    m.at(x,0,z,a+PI,()=>{
      gallery(m,0,0,8.112,1.013)
      m.block('stone',blue,0,-.56,1.369,3.875,1.493,4.121,.055)
      m.beam('brass',IRON,[0,7.63,0],[0,12.316,20.739],.276)
      for(let k of [-1,1])m.tube('brass',BRASS,[k*.746,8.116,0],[0,12.348,20.739],.065,5)
      if(i!==7){
        chain(m,0,3.714,1.598,4.776,.163)
        m.block('oak',PINE,0,8.132,.726,.566,.382,2.883)
        suspended(m,0,1.968,1.598,1.176,19)
      } else {
        chain(m,0,6.741,1.598,1.376,.163)
        m.block('oak',PINE,0,8.132,.726,.566,.382,2.883)
      }
      candles(m,0,.19,2.825,9,1.151)
    })
    vault(m,-8+19.158*sin(a+PI*.125),-174+19.158*cos(a+PI*.125),a+PI*.125,6.925,8.112,6.168)
  }
  m.ring('brass',BRASS,-8,11.81,-174,5.842,.297,'y',40,6)
  m.ring('brass',BRASS,-8,12.146,-174,1.439,.271,'y',20,6)
  for(let s of [-1,1])for(let k of [-1,1]) {
    brazier(m,-8+s*16.032,0,-174+k*11.817)
    brazier(m,-8+s*8.162,0,-174+k*16.076)
  }
  bellGate(m,2.337,1.155,-205.321,3.631,5.173,7.277)
  m.finish('The Warden’s peal')
}
function smelter(m){
  for(let s of [-1,1]){
    const x=-21+s*14.576
    m.at(x,0,-224,-s*PI*.5,()=>{
      for(let k=-1;k<=1;k++){
        const X=k*6.361
        m.block('stone',blue,X,-.381,-2.259,6.353,1.254,5.641,.076)
        m.turn('stone',0x66514e,X,0,-2.812,[[.25,2.933],[.563,2.93],[.692,2.633],[3.244,2.372],[4.394,1.561],[4.526,1.06],[8.692,.981],[8.733,1.194],[9.144,1.194],[9.171,0]],13,k*.21)
        for(let [y,r] of [[.631,2.802],[2.644,2.494],[4.473,1.419],[7.856,1.082]])m.ring('brass',IRON,X,y,-2.812,r,.111,'y',14,5)
        for(let j of [-1,1]){
          m.block('brass',IRON,X+j*1.428,1.46,-.392,.323,2.371,.469,.022)
          m.block('brass',BRASS,X+j*1.388,.69,-.342,.449,.343,.544,.027)
        }
        archZ(m,'brass',IRON,X,2.574,.013,1.232,1.116,.436,.641)
        m.block('stone',DARK,X,1.563,-.364,2.712,2.479,.261)
        m.block('shine',tint(0xfc6c11,2),X,1.164,-.194,2.572,1.203,.091)
        for(let i=-3;i<=3;i++)m.block('brass',IRON,X+i*.341,1.425,-.045,.068,1.959,.083)
        fire(m,X,1.576,-.097,.611,12)
        m.light(X,1.489,.68,63,0xff6726,14)
        for(let i=0;i<9;i++)m.sprite(X,1.162,.228,.034+m.rng()*.034,2,0xff731f,4)
      }
    })
  }
  for(let s of [-1,1]){
    crane(m,-21+s*12.292,-238.435,-s*.381)
    crane(m,-21+s*15.121,-207.842,-s*.546)
  }
  m.finish('The kilns')
}
function procession(m){
  for(let s of [-1,1]){
    const x=-21+s*12.863
    for(let j=0;j<5;j++){
      const z=-258.872-j*6.038
      gallery(m,x,z,6.882,.738)
      if(j)vault(m,x,z+3.019,PI*.5,2.291,6.882,3.334,1.493,false)
      pennon(m,x-s*.863,6.439,z,-PI*.5*s,1.403,4.39,0x614052)
      if(j%2===1)brazier(m,x-s*.873,0,z)
      else {
        m.block('stone',slate,x-s*.642,.562,z+.955,1.428,1.124,.792,.034)
        candles(m,x-s*.645,1.131,z+.956,10,1.469)
      }
    }
  }
  causeGate(m,-17.03,-288.253,0,9.314,6.739,0x724256)
  m.finish('Pilgrims’ crossing')
}
function throne(m){
  // The sun wheel has lost teeth along one side. The break frames the last bell.
  m.at(0,0,-349.224,0,()=>{
    for(let s of [-1,1]){
      gallery(m,s*17.384,0,13.824,1.418)
      gallery(m,s*12.23,-6.861,9.166,1.082)
      pennon(m,s*17.384,12.527,1.733,0,2.041,7.631,0x66283f)
      m.beam('stone',slate,[s*12.23,4.35,-6.861],[s*17.384,11.128,0],1.088)
      m.block('stone',blue,s*11.827,-.346,1.544,13.423,1.292,6.557,.084)
      for(let x of [5.856,17.511])brazier(m,s*x,.277,4.087)
    }
    vault(m,0,0,0,16.211,13.824,12.138,3.216,true)
     suspended(m,0,2.256,0,5.737,48)
    m.block('oak',OAK,0,15.166,0,34.758,1.046,1.218,.046)
    chain(m,0,10.997,0,4.237,.421)
  })
  for(let s of [-1,1]){
    for(let j=0;j<4;j++){
      const z=-309.114-j*11.247
      gallery(m,s*18.838,z,8.998,.892)
      if(j)vault(m,s*18.838,z+5.623,PI*.5,4.743,8.998,6.137)
      brazier(m,s*18.107,0,z+1.184)
      if(j<3)m.at(s*19.621,0,z-5.623,-s*PI*.5,()=>toll(m,0,0,0))
    }
  }
  m.finish('The last bell')
  sentinels(m)
}
function excursion(m){
  watch(m)
  registry(m)
  choir(m)
  warden(m)
  smelter(m)
  procession(m)
  throne(m)
}
