import {PI,TAU,sin,cos,tint,BRASS,GILT,STONE,IRON,DARK,TEAL,OAK,PINE} from './stone.js'
import {candles,fire} from './flame.js'
import {portal,lancet,chain,archZ} from './arcade.js'
const oak=0x583929,fir=0x97684a,mortar=0x504340,wall=0x897970
function runner(m){
  const w=2.23,d=12.64,red=0x652139,border=0x601a32,col=0xd29c58
  const line=(x,z,X,Z,t,c)=>m.beam('cloth',c,[x,.014,z],[X,.014,Z],t,.007)
  const panel=(x,z,w,d,c)=>m.face('cloth',c,[x-w,.009,z-d],[x-w,.009,z+d],[x+w,.009,z+d],[x+w,.009,z-d])
  panel(0,0,w,d,red)
  for(const side of [-1,1]){
    panel(side*(w+.17),0,.17,d,border)
    for(let x of [w-.14,w,w+.31])line(x*side,-d,x*side,d,x===w?.054:.019,col)
    for(let j=-20;j<21;j++){
      let s=(w+.155)*side,z=j*.61
      m.face('cloth',col,[s-.086,.016,z],[s,.016,z+.147],[s+.086,.016,z],[s,.016,z-.147])
    }
  }
  for(const z of [-7.49,0,7.49]){
    for(const [s,t] of [[1.02,.022],[1.16,.074],[1.26,.018]])m.ring('cloth',col,0,.012,z,s,t*.24,'y',60,4)
    for(let j=0;j<8;j++){
      let a=j*PI/4
      const point=(r,k)=>[sin(a)*r+cos(a)*k,.017,z+cos(a)*r-sin(a)*k]
      let s=j%2?.76:1.29
      m.face('cloth',col,point(.77,.043),point(s+.56,0),point(.77,-.043),point(.451,0))
      m.face('cloth',BRASS,point(1.08,.137),point(s+.33,0),point(1.08,-.137),point(.978,0))
    }
    m.ring('cloth',col,0,.012,z,.429,.011,'y',32,4)
  }
}
function pennant(m,x,y,z,h=3,w=.785){
  m.at(x,y,z,0,()=>{
    m.beam('brass',BRASS,[-w*.67,0,0],[w*.67,0,0],.069)
    let pt=(i,k)=>[w*i,-k*h+Math.max(0,k-.76)*Math.abs(i)*h*(i>0?-.68:-.46),(.102+.055*sin(i*13))*(1+k*.64)]
    for(let i=-6;i<6;i++){
      const a=i/12,b=(i+1)/12
      m.face('cloth',tint(0x12525a,.74+cos(a*13)*.23),pt(a,0),pt(a,1),pt(b,1),pt(b,0))
      m.beam('brass',BRASS,pt(a,1),pt(b,1),.051,.042)
    }
    for(const i of [-.475,.475])m.beam('brass',BRASS,pt(i,0),pt(i,1),.032)
    m.ring('brass',BRASS,0,-h*.49,.209,w*.28,.037,'z',24,5)
    m.beam('brass',BRASS,[0,-h*.838,.21],[0,-.12,.21],.039)
  })
}
function wheel(m,x,y,z,r,count){
  m.ring('brass',BRASS,x,y,z,r,.092,'y',36,7)
  m.ring('brass',IRON,x,y-.17,z,r,.084,'y',36,6)
  for(let i=0;i<count;i++){
    const a=i*TAU/count,X=x+r*sin(a),Z=z+r*cos(a)
    m.block('brass',BRASS,X,y-.05,Z,.103,.35,.107)
    candles(m,X,y+.114,Z,1,1.36)
    if(i%4===0)m.tube('brass',DARK,[X,y,Z],[x,y+2.3,z],.035,6)
  }
  chain(m,x,y+2.3,z,3.53,.109)
  m.light(x,y-.37,z,84,0xffbf78,13)
}
function pier(m,x,z){
  m.block('oak',oak,x,4.69,z,.61,9.38,.66,.036)
  m.block('stone',0x8a7b6b,x,.312,z,.8,.62,.85,.042)
  for(const y of [.629,3.82,4.39,7.342]){
    m.block('oak',fir,x,y,z,.743,.214,.8,.025)
    m.block('brass',BRASS,x,y-.085,z,.759,.051,.83,.017)
  }
  for(const side of [-1,1]){
    m.beam('oak',fir,[x,2.562,z],[x,4.39,z+side*1.701],.28,.297)
    m.beam('oak',oak,[x,6.088,z],[x,9.02,z+side*2.1],.32,.329)
  }
}
export function hall(m) {
  m.block('stone',mortar,0,-.3,0,34,.45,26)
  for(let i=-22;i<22;i++){
    let x=i*.777
    for(let j=-3;j<=3;j++){
      const z=j*4.62+(i%2)*1.648
      m.block('oak',tint(0x875c46,.78+.32*m.rng()),x+.389,-.063,z,.774,.126,4.612,.009)
    }
  }
  runner(m)
  m.finish('Fifth Table • floor',false)
  // Northern wall framed by a stained glass clerestory and a pair of reading bays.
  m.block('stone',mortar,0,6,-13.31,34,12,.576)
  for(let y=.41;y<9.1;y+=.82)for(let x=-10.23+(Math.floor(y)%2)*.84;x<=11;x+=1.72)
    m.block('stone',tint(wall,.78+.32*m.rng()),x,y,-13.008,1.703,.805,.19,.014)
  for(const side of [-1,1]){
    m.block('stone',wall,side*17.32,5,0,.76,10,26)
    for (const z of [-12,0,12]) {
      const w=z===0?4:2
      m.block('stone',wall,side*9.954,4.4,z,.289,8.8,w)
      for(let dz of [-1,1])pier(m,side*9.98,z+w*dz*.5)
    }
    for (const z of [-11,-2,2,11])m.block('stone',wall,side*13.5,3.21,z,7,6.42,.22)
    for(let z of [-6.5,6.5]) {
      m.at(side*16.789,0,z,-PI/2*side,()=>{
        for(let dx of [-2.24,2.24])lancet(m,dx,2.13,0,.85,3.6)
      })
      m.block('oak',DARK,side*13.5,6.35,z,7,1.08,9)
      m.block('oak',oak,side*10,4.282,z,.74,.442,9)
      m.block('oak',fir,side*10,4.536,z,.8,.124,9)
      // Upper gallery rail.
      for(let y of [4.77,5.761])m.block('oak',fir,side*9.817,y,z,.219,.123,9)
      for(let j=-10;j<=10;j++)m.block('oak',oak,side*9.815,5.24,z+j*.392,.139,1,.139)
      m.at(side*9.56,6.143,z,side*-PI/2,()=>pennant(m,0,0,0,2.565,1.219))
    }
    m.block('oak',oak,side*10,8.517,0,.826,.85,26,.059)
    m.block('oak',oak,side*10,6.32,0,.724,.342,26)
    for(const z of [-12.47,-5.8,0,5.8,12.47]){
      m.beam('oak',oak,[side*10,8.66,z],[0,12.48,z],.73,.569)
      m.beam('oak',fir,[side*9.964,6.13,z],[side*5.24,10.19,z],.391,.34)
      m.beam('oak',fir,[side*9.78,7.05,z],[side*8.7,9.17,z],.267,.261)
    }
    for(let i=0;i<20;i++){
      const x=i*.5+.25
      m.block('oak',oak,side*x,12.79-.386*x,0,.5,.32,26)
    }
    lancet(m,side*5.05,1.45,-12.865,1.11,5.506)
    for(let x of [3.25,6.849,8.93]){
      m.block('oak',DARK,side*x,4.826,-12.749,.327,9.644,.325,.032)
      m.block('brass',BRASS,side*x,3.841,-12.746,.371,.213,.393,.026)
    }
    pennant(m,side*7.884,7.526,-12.68,4.142,1.41)
    for(let y of [.229,.68,8.69])m.block('oak',DARK,side*6.23,y,-12.73,7.45,.214,.249)
    m.light(side*5,3.66,-11.65,22,0x94dfff,8)
    m.block('brass',IRON,side*3.26,2.22,-12.25,.192,.331,.62)
    fire(m,side*3.26,2.392,-12.032,.213,5)
    m.light(side*3.26,2.618,-11.793,26)
  }
  for(let s of [-1,1])m.block('stone',wall,s*9.79,6,13.382,14.42,12,.7)
  m.block('stone',wall,0,8.33,13.382,5.16,7.34,.7)
  m.at(0,0,12.887,PI,()=>{for(let x of [-6,6])lancet(m,x,2,0,1.55,6.327);lancet(m,0,5.73,0,1.12,3.914)})
  lancet(m,0,3.57,-12.832,2.291,6.812,true)
  m.at(0,0,-12.835,0,()=>portal(m))
  wheel(m,0,5.614,-3.813,2.073,20)
  wheel(m,0,5.759,7.243,1.683,16)
  m.finish('The gallery',false)
}
