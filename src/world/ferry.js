import * as T from 'three'
import {PI,TAU,sin,cos,lerp,rng,tint,BRASS,GILT,DARK,IRON,TEAL,OAK,PINE,Mason} from './stone.js'
import {candles} from './flame.js'
import {ivy} from './wares.js'
import {DUNGEON} from '../layout.js'

const char=0x302528,rope=0x9f7951,coir=0x876546,red=0xb21b2c,rust=0x8d4d35,ash=0x967056
const shape=[[-13.86,.147],[-12.67,1.879],[-10.966,3.709],[-8.86,4.888],[-6.329,5.442],[-4.36,5.564],[6.117,5.565],[8.72,5.413],[11.382,4.585],[12.36,3.875],[13.156,2.924]]
function width(z){
  if(z<=shape[0][0])return shape[0][1]
  for(let i=1;i<shape.length;i++){
    const [Z,w]=shape[i],[old,u]=shape[i-1]
    if(z<=Z)return lerp(u,w,(z-old)/(Z-old))
  }
  return shape.at(-1)[1]
}
export function garland(m,x,y,z,s=.75,c=0xffab4b){
  m.at(x,y,z,0,()=>{
    m.turn('brass',IRON,0,0,0,[[0,s*.204],[.066*s,s*.232],[.082*s,s*.19],[.542*s,.2*s,BRASS],[.593*s,.23*s],[.605*s,.268*s],[.837*s,.064*s],[.862*s,0]],8)
    m.turn('shine',tint(c,3.35),0,0,0,[[.086*s,.218*s],[.535*s,.215*s]],8)
    for(let i=0;i<8;i++)m.block('brass',DARK,s*.219*sin(i*TAU/8),s*.315,s*.219*cos(i*TAU/8),.019,.48*s,.019)
    m.ring('brass',BRASS,0,.876*s,0,.061*s,.012*s,'z',9,4)
    m.sprite(0,.336*s,0,2.275*s,0,c,.378)
    m.sprite(0,.312*s,0,.573*s,0,c,.938)
    m.light(0,.44*s,0,10.713*s,c,6.914)
  })
}
export function spindle(m,x,y,z,h,thick=.173){
  m.turn('oak',OAK,x,y,z,[[0,thick],[h-.03,thick*.966],[h,thick*.842],[h,0]],9)
  for(let j=0;j<3;j++)m.ring('cloth',tint(coir,.759+.104*j),x,y+h-.152-j*.065,z,thick*1.04,.032,'y',9,4)
}
export function hank(m,x,y,z,r=.746) {
  let previous
  for(let i=0;i<84;i++){
    let a=i*TAU/14,k=r*(.921-i*.0063+.068*sin(3*a))
    const p=[x+k*sin(a),y+.044+.019*cos(a*4)+i*.000529,z+k*cos(a)*.813]
    if(i>0)m.tube('cloth',tint(rope,1+.17*sin(i*.521)),previous,p,.035,5)
    previous=p
  }
}
function plank(m,x0,x1,z0,z1,top,paint){
  // An open seam, pale lip and a weather-darkened end grain.
  const w0=width(z0)-.051,w1=width(z1)-.051
  const a=Math.max(x0,-w0),b=Math.min(x1,w0),c=Math.max(x0,-w1),d=Math.min(x1,w1)
  if(b<=a||d<=c)return
  const P=[a,top,z0],Q=[c,top,z1],R=[d,top,z1],S=[b,top,z0]
  m.face('oak',paint,P,Q,R,S)
  m.face('oak',tint(paint,1.238),Q,[c-.009,top-.019,z1],[a-.009,top-.019,z0],P)
  m.face('oak',tint(paint,.64),S,R,[d+.005,top-.021,z1],[b+.005,top-.021,z0])
}
function deck(m){
  // Thin overlay over an unbroken deck. The dark seam below is visible through plank gaps.
  for(let i=1;i<shape.length;i++){
    const [z,w]=shape[i-1],[Z,W]=shape[i]
    m.face('oak',char,[-w,-.028,z],[-W,-.028,Z],[W,-.028,Z],[w,-.028,z])
  }
  for(let i=-17;i<17;i++){
    let z=-13.849,x0=i*.325+.004,x1=x0+.316
    let seam=z+1.907+2.555*m.rng()
    while(z<13.124){
      const Z=Math.min(z+.428,13.131,seam)
      let k=Math.min(1,Math.max(0,(z-2.928)*.107))
      const c=new T.Color(i%3===0?0x886554:0x735244).lerp(new T.Color(char),k).multiplyScalar(.841+m.rng()*.251)
      plank(m,x0,x1,z,Z,-.003,c)
      if(seam-Z<.001){
        if(Math.abs(x0)<width(z)-.27)for(let j of [-1,1])m.turn('brass',IRON,(x0+x1)*.5+j*.087,0,Z-.074,[[-.003,.02],[.004,.019],[.006,0]],5)
        z=Z+.016
        seam=z+2.853+2.554*m.rng()
      }else z=Z
    }
  }
}
const h=z=>Math.max(0,-7.429-z)**2*.041+.069
function hull(m) {
  for(const s of [-1,1]){
    for(let i=1;i<shape.length;i++){
      const [z,w]=shape[i-1],[Z,W]=shape[i],steps=Math.ceil((Z-z)/.904)
      const at=(u,d,y)=>[s*(lerp(w,W,u)+d),y,lerp(z,Z,u)]
      for(let j=0;j<steps;j++){
        const a=j/steps,b=(j+1)/steps,u=lerp(z,Z,a),v=lerp(z,Z,b)
        const A=h(u),B=h(v),burnt=u>8&&m.rng()>.246
        m.face('cloth',burnt?char:OAK,at(a,-.212,-1.11),at(b,-.212,-1.11),at(b,.07,B),at(a,.07,A))
        m.face('cloth',burnt?char:PINE,at(a,-.149,-.013),at(b,-.149,-.013),at(b,.02,B),at(a,.02,A))
        m.beam('oak',burnt?char:0x80583b,at(a,-.04,A),at(b,-.04,B),.17,.154)
        m.beam('oak',burnt?char:0x4e382e,at(a,.05,-.324),at(b,.05,-.324),.207,.085)
        if(!burnt)m.tube('brass',tint(BRASS,.811),at(a,.055,A-.028),at(b,.055,B-.028),.024,5)
      }
    }
    // The weather rail falls away at the east berth.
    for(let j=-5;j<=5;j++){
      const z=j*2.12
      if(s===1&&Math.abs(z)<2.244)continue
      const x=s*(width(z)-.076),burnt=z>4&&(s===-1||z>8)
      spindle(m,x,-.378,z,burnt?.867+m.rng()*.47:1.305,.141)
      const Z=z+2.12,X=s*(width(Z)-.076)
      if(j<5&&!(s===1&&z<0&&Z> -4)&&(!burnt||j===3)){
        m.beam('oak',burnt?char:OAK,[x,.819,z],[X,burnt?.519:.819,Z],.153,.144)
        m.beam('brass',burnt?IRON:BRASS,[x,.821,z],[X,burnt?.521:.821,Z],.029,.161)
      }
      if(j===-3||j===2)garland(m,x,.937,z,.78)
    }
    for(let i=0;i<=3;i++){
      const z=-12.697+i*.67
      m.ring('brass',BRASS,s*(width(z)+.112),.153,z,.171,.03,'x',10,5)
    }
    m.beam('oak',char,[s*3.104,.116,12.982],[s*3.04,1.733,13.186],.214)
    m.tube('oak',char,[s*3.04,1.366,13.168],[s*1.372,.897,13.644],.079,5,.008)
    for(let i=0;i<7;i++)m.tube('oak',char,[s*3.04,1.468,13.166],[s*(3.166-m.rng()*.276),1.574+m.rng()*.619,13.297+m.rng()*.213],.064,4,.006)
  }
  m.block('oak',char,0,-.348,13.149,5.829,.933,.272)
  m.block('oak',char,0,.095,13.149,5.964,.188,.297)
  for(let i=0;i<18;i++){
    const x=(m.rng()-.5)*5.821,z=11.126+m.rng()*1.518
    m.at(x,0,z,m.rng()*PI,()=>{
      m.block('oak',char,0,.119,0,.162,.172,.52+m.rng()*.674,.034)
      if(i%3===0){
        m.sprite(0,.211,0,.021,2,0xff7622,1.497)
        m.sprite(0,.146,0,.554,0,0xf84c13,.167)
      }
    })
  }
  m.beam('oak',OAK,[0,-.732,-13.276],[0,2.732,-14.011],.395)
  for(let i of [-1,1])m.tube('brass',BRASS,[i*.092,.034,-13.564],[i*.067,2.73,-14.184],.04)
  m.beam('brass',BRASS,[0,2.588,-14.014],[0,2.884,-14.746],.067)
  garland(m,0,2.019,-14.746,1.007)
  candles(m,0,.042,-12.881,6,1.231)
  m.block('oak',OAK,0,.13,-11.384,5.317,.267,.627,.026)
  for(let s of [-1,1])candles(m,s*2.273,.263,-11.344,6,1.071)
}
function mast(m){
  const P=[0,-.639,0],Q=[-.276,5.207,-.43]
  m.tube('oak',OAK,P,Q,.347,10,.243)
  for(let i=0;i<14;i++){
    const a=i*TAU/14
    const x=cos(a),z=sin(a)
    m.tube('oak',tint(PINE,.388+.456*m.rng()),[.241*x,.519,.241*z],[.23*x-.308,5.179+m.rng()*.894,.226*z-.443],.081,5,.004)
  }
  for(let i=0;i<8;i++)m.ring('cloth',tint(rope,.791+.193*m.rng()),-.061,.872+i*.065,-.114,.343,.051,'y',13,5)
  const edge=t=>[-.237,4.222+.188*t,-.447+t]
  m.beam('oak',PINE,edge(-3.811),edge(3.697),.126,.148)
  for(let i=-7;i<=7;i++)m.ring('cloth',rope,-.223,4.222+.188*i*.483,-.447+i*.483,.128,.026,'z',8,4)
  for(let [a,b,col] of [[.303,2.618,0x772437],[2.688,3.607,0xc3986c],[-3.459,-2.572,0x662134]]){
    const drop=Array.from({length:13},()=>1.622+m.rng()*.586)
    const point=(i,j)=>{
      const t=lerp(a,b,i/12),f=j/5
      return [-.21+(.227*sin(i*.783+f*1.449)*f)+f*.215,4.189+.188*t-f*(j===5?drop[i]:1.611)*(t<0?.6:1),-.447+t+.133*f]
    }
    for(let i=0;i<12;i++)for(let j=0;j<5;j++){
      if(j===4&&m.rng()<.233)continue
      m.face('cloth',tint(col,.691+.292*cos(i*.683)),point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1))
    }
  }
  for(let j of [-1,1]){
    const P=[.109,3.122,.805+j*.401],Q=[.123,3.901,.806-j*.401]
    m.tube('cloth',0xf97848,P,Q,.032,4)
    for(let i=0;i<6;i++){
      const t=.113+i*.16,y=lerp(P[1],Q[1],t),z=lerp(P[2],Q[2],t)
      m.tube('cloth',0xe25138,[.123,y-.044,z-.035*j],[.118,y+.046,z+.034*j],.012,4)
    }
  }
}
function slip(m){
  // The west turn is level with the stone. No sloping seam that can catch a
  // party member circling to the outside of a turn.
  m.at(-28.24,0,-143,0,()=>{
    m.block('oak',char,0,-.223,0,30.553,.293,5.34)
    for(let i=0;i<59;i++){
      const x=-15.263+(i+.5)*.517
      m.block('oak',tint(0x785e4e,.659+m.rng()*.492),x,-.069-m.rng()*.009,0,.511,.14,5.419,.021)
    }
    for(let s of [-1,1]){
      for(let i=0;i<7;i++){
        const x=-15.062+i*4.994,z=s*2.553
        spindle(m,x,-1,z,2.173,.174)
        if(i%2===0)garland(m,x,1.192,z,.666)
        if(i===6)continue
        let P=[x,.816,z]
        for(let j=1;j<=9;j++){
          const u=j/9,Q=[x+u*4.994,.817-.193*sin(u*PI),z+.042*s*sin(PI*u)]
          m.tube('cloth',rope,P,Q,.024,5);P=Q
        }
      }
    }
  })
}
export function hullAndSlip(m){
  slip(m)
  m.at(DUNGEON.ferry[0],0,DUNGEON.ferry[1],0,()=>{
    deck(m);hull(m)
    m.at(-.533,0,-2.57,0,()=>mast(m))
    hank(m,-.403,.036,-2.494,.926)
    hank(m,4.426,.032,-6.252,.679)
    hank(m,-4.111,.036,6.172,.813)
    for(let k of [-1,1]){
      m.tube('cloth',coir,[k*4.828,.517,-8.557],[k*6.356,-.42,-11.032],.051,6)
      m.tube('cloth',coir,[k*4.643,.39,10.273],[k*6.273,-.52,10.641],.051,6)
    }
  })
  m.finish('The Wick ferry')
}

function darning(m,x,y,z,r,tilt=false){
  function at(u,v){
    return tilt?[x+u*r,y,z+v*r]:[x+u*r,y+v*r,z]
  }
  for(let side of [-1,1]){
    m.tube('cloth',0xe3372c,at(-1,-side),at(1,side),r*.107,4)
    for(let j=0;j<5;j++){
      const u=(j-2)*.389
      m.tube('cloth',0xf14b35,at(u-.14,side*(u+.14)),at(u+.14,side*(u-.14)),r*.074,4)
    }
  }
}
function littleBoot(m){
  const leather=0x793621,sole=0x331e1a
  m.turn('oak',sole,0,0,.024,[[0,.103,sole,1.68],[.057,.116,sole,1.694],[.067,0]],13)
  m.turn('oak',leather,0,0,.036,[[.053,.114,leather,1.598],[.116,.103,leather,1.62],[.151,.086,leather,1.21],[.173,0]],12)
  m.turn('oak',0x74311d,0,0,-.032,[[.111,.099],[.184,.098],[.326,.137],[.349,.139,0x9c5b32],[.354,.112,0x361e18],[.193,.088],[.189,0]],14)
  for(let s of [-1,1])m.tube('oak',rust,[s*.078,.164,.058],[s*.119,.353,.04],.011,5)
  m.ring('oak',0x492016,0,.177,-.026,.106,.024,'y',12,5)
  darning(m,0,.275,.099,.043)
  for(let i=0;i<14;i++){
    const p=a=>[-.113*sin(a),.077,.036+.182*cos(a)]
    const a=PI*(.453+i*.068)
    m.tube('cloth',0xe6322d,p(a),p(a+.115),.007,4)
  }
}
function buckle(m){
  for(let x of [-.052,.052])m.block('brass',GILT,x,.179,.105,.012,.063,.014)
  for(let y of [.148,.211])m.block('brass',0xe88c42,0,y,.104,.104,.012,.019)
  m.block('brass',GILT,-.018,.182,.113,.078,.012,.011)
}
function mitten(m) {
  const wool=0x37323a
  m.turn('cloth',wool,0,0,0,[[0,.077,wool,.69],[.069,.117,wool,.731],[.154,.134,wool,.757],[.264,.111,wool,.749],[.295,.105,wool,.685],[.332,.131,wool,.75],[.386,.137,wool,.761],[.391,.115,0x191923,.71],[.304,.076,wool,.72],[.3,0]],12)
  m.ring('cloth',0x555058,0,.331,0,.128,.026,'y',12,5,.763)
  m.tube('cloth',wool,[.087,.246,0],[.189,.119,.063],.061,7,.051)
  m.ball('cloth',wool,.182,.118,.063,.052,.048,7)
  for(let i=0;i<6;i++){
    m.tube('cloth',0x952028,[-.064,.083+i*.022,.099],[.063,.078+i*.024,.111],.008,5)
    m.tube('cloth',0xeb573c,[.095+i*.014,.211-i*.017,.089],[.164+i*.014,.233-i*.017,.093],.009,5)
  }
  darning(m,0,.142,.113,.062)
}
function oar(m){
  m.tube('oak',ash,[0,0,-1.144],[0,0,.585],.037,9,.047)
  m.ball('oak',PINE,0,0,-1.145,.063,.048,8)
  for(let i of [-1,1]){
    const pts=[[0,.036,.341],[i*.168,.018,.612],[i*.188,.005,1.066],[i*.111,.009,1.183],[0,.023,1.217]]
    for(let j=0;j<4;j++)m.face('cloth',tint(ash,.871+i*.113),pts[j],pts[j+1],[0,.049,.827])
    m.tube('oak',OAK,pts[1],pts[2],.009,4)
  }
  darning(m,0,.052,.83,.068,true)
}
function binding(m){
  for(let i=0;i<3;i++)m.ring('cloth',tint(red,.947+i*.116),0,0,.159+i*.049,.044,.024,'z',10,6)
  for(let i of [-1,1]){
    m.tube('cloth',red,[0,0,.198],[.163*i,-.022,.314],.018,5)
    m.tube('cloth',red,[.163*i,-.022,.314],[.233*i,-.02,.157],.014,5)
  }
}
export function keepsakes(root,light){
  const markers=[]
  DUNGEON.effects.forEach(([x,z],i)=>{
    // The effects sit on the ferry thwarts, beyond the centre of the walkway.
    const group=new T.Group(),m=new Mason(group,light.mats,[],[],78+i)
    group.name='Wick '+i;root.add(group)
    group.position.set(x,0,z)
    const depth=i===2?2.573:.871
    for(let k of [-1,1]){
      m.block('oak',char,0,.287,k*(depth*.5-.134),.688,.575,.191,.023)
      m.block('brass',IRON,0,.077,k*(depth*.5-.134),.713,.091,.218,.016)
    }
    m.block('oak',PINE,0,.624,0,.763,.137,depth,.022)
    m.block('cloth',0x463332,0,.711,0,.587,.038,depth-.032)
    for(let s of [-1,1])m.block('brass',BRASS,.269*s,.732,0,.015,.011,depth-.048)
    m.finish('Thwart')
    const at=fn=>m.at(0,i===2?.788:.733,0,i===0?-PI*.131:i===1?PI*.5:.012,()=>fn(m))
    if(i!==1){at(i===0?littleBoot:oar);m.finish('Left behind')}
    const old=group.children.length
    at([buckle,mitten,binding][i])
    m.finish(['Copper buckle','Darning','Red wool'][i])
    const portable=group.children.slice(old)
    const gem=new T.Mesh(new T.OctahedronGeometry(.067),new T.MeshBasicMaterial({color:0xffce7a,toneMapped:false}))
    gem.position.set(0,1.461,0);gem.scale.set(1,1.667,1);group.add(gem)
    const lamp={x:x+(i===1?.31:-.249),y:1.423,z:z+(i===0?.336:.044),power:1,range:2.923,color:new T.Color(0xffbc70)}
    light.lights.push(lamp)
    markers.push({portable,gem,lamp})
  })
  return (time,p,flags)=>{
    for(let i=0;i<markers.length;i++){
      const {portable,gem,lamp}=markers[i]
      for(const piece of portable)piece.visible=(flags.keepsake!==i+1)
      const taken=!!flags.effects?.[i],w=Math.sin(time*2.327+i*1.6)
      gem.position.y=1.411+.074*w;gem.rotation.y=time*1.461
      gem.visible=!taken&&!flags.talking
      lamp.power=taken?.251:(1.872+.128*w)
    }
  }
}
