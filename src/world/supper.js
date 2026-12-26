import {PI,TAU,sin,cos,tint,BRASS,GILT,STONE,IRON,DARK,TEAL,OAK,PINE} from './stone.js'
import {candles,fire} from './flame.js'
import {archZ} from './arcade.js'

const pewter=0x918678,tan=0xb58555,linen=0xedc782,pottery=0xb76336,charcoal=0x28222a
const covers=[0x602c23,0x774735,0x313f45,0x70412c,0x523331,0x2e333f,0x81634d,0x704039,0x345744]
export function bench(m,x,z,w,d,h=.86,apron=false){
  const n=Math.ceil(d/.306)
  for(let i=0;i<n;i++)m.block('oak',tint(PINE,.913+m.rng()*.249),x,h-.067,z-d*.5+(i+.5)*d/n,w,.134,d/n-.008,.012)
  for(const s of [-1,1]){
    for(const j of [-1,1]){
      const X=x+s*(w*.5-.138),Z=z+j*(d*.5-.114)
      m.block('oak',OAK,X,(h-.105)*.5,Z,.118,h-.105,.118,.016)
      m.block('brass',0x755846,X,.043,Z,.129,.086,.129,.012)
    }
    m.block('oak',OAK,x,h-.19,z+s*(d*.5-.133),w-.161,.161,.097,.018)
    m.block('oak',OAK,x+s*(w*.5-.138),.175,z,.084,.099,d-.118)
  }
  m.block('oak',OAK,x,.229,z,w-.188,.113,.086)
  if(apron){
    m.block('cloth',TEAL,x,h+.005,z,w*.409,.012,d+.007)
    if(apron===-1)return
    const s=1
    m.block('cloth',TEAL,x,h-.282,z+s*(d*.5+.008),w*.409,.578,.015)
    m.block('brass',BRASS,x,h-.525,z+s*(d*.5+.018),w*.409,.018,.011)
    m.ring('brass',BRASS,x,h-.312,z+s*(d*.5+.026),.13,.013,'z',12,4)
    m.block('brass',BRASS,x,h-.272,z+s*(d*.5+.026),.017,.459,.012)
  }
}
export function firebox(m,forge=false){
  const oak=0x5e4436,y=.327,rock=forge?0x4f4b4a:0x716664
  m.block('stone',charcoal,0,1.039,-.233,2.046,1.6,.64)
  for(let s of [-1,1]){
    for(let i=0;i<6;i++)m.block('stone',tint(rock,.73+.45*m.rng()),1.196*s,.138+i*.271,.223,.415,.264,.989,.027)
    m.block('stone',rock,s*1.196,.133,.241,.562,.259,1.14,.023)
    m.block('stone',rock,s*1.196,1.34,.241,.529,.174,1.103,.032)
  }
  m.block('stone',rock,0,.128,.232,2.405,.26,1.396,.039)
  m.block('stone',rock,0,1.749,.133,2.841,.4,.992,.038)
  m.block('oak',oak,0,2.011,.191,3.096,.188,1.175,.024)
  for(let i=0;i<7;i++){
    const w=1.39-Math.min(4,i)*.101
    m.block('stone',tint(rock,.85+.33*m.rng()),0,2.356+i*.47,.09,w*2,.465,.88,.023)
  }
  m.ring('brass',BRASS,0,2.91,.551,.438,.042,'z',28,6)
  m.block('brass',BRASS,0,2.91,.551,.064,1.41,.07)
  candles(m,-1.11,2.112,.449,3,.861)
  candles(m,1.1,2.112,.463,3,.741)
  m.block('shine',0xfa5116,0,.305,.397,1.535,.113,.469)
  for(let i=0;i<9;i++){
    let x=(m.rng()-.5)*.8,z=.177+m.rng()*.31
    m.tube('oak',0x382420,[x-.521,.32,z-.183],[x+.488,.372+i*.022,z+.29],.086,7)
  }
  for(let i=-1;i<=1;i++)fire(m,i*.413,y+.118,.369,.311)
  m.light(0,1,1.041,33,0xff9035,9)
  for(let i=-4;i<=4;i++)m.block('brass',IRON,i*.197,.457,.74,.028,.39,.038)
  m.block('brass',IRON,0,.511,.74,1.736,.061,.041)
}
export function bottle(m,x,y,z,s=1,col=0x27625a){
  const profile=[[0,.076],[.029,.098],[.259,.092],[.317,.032],[.39,.032,BRASS],[.41,.045,BRASS],[.435,.045,PINE],[.451,.027,PINE],[.471,.027,PINE],[.471,0]].map(([a,b,c])=>[a*s,b*s,c])
  m.turn('brass',col,x,y,z,profile,9)
  m.ring('brass',BRASS,x,y+.106*s,z,.096*s,.008*s,'y',9,4)
}
export function books(m,x,y,z,len){
  let t=0
  while(t<len-.092){
    const w=Math.min(len-t,.065+m.rng()*.138),h=.222+m.rng()*.201
    m.block('cloth',covers[Math.floor(m.rng()*covers.length)],x+t+w*.5,y+.5*h,z,w-.006,h,.214,.008)
    if(m.rng()<.71){
      m.block('brass',BRASS,x+t+w*.5,y+.071,z+.109,w-.007,.016,.009)
      m.block('brass',BRASS,x+t+w*.5,y+h-.042,z+.109,w-.007,.009,.009)
    }
    t+=w
  }
}
export function ledger(m,x,y,z,s=1){
  m.block('cloth',0x652e20,x,y+.023,z,.606*s,.04,.381*s,.014)
  for(const side of [-1,1]){
    m.block('cloth',0xf3daa8,x+side*.147*s,y+.052,z,.285*s,.053,.362*s,.009)
    for(let i=0;i<8;i++)m.block('cloth',0x61504a,x+side*.15*s,y+.08,z+(i-3.5)*.034*s,(.142+m.rng()*.073)*s,.003,.007)
  }
  m.block('cloth',0xa72f37,x,y+.08,z+.161*s,.014*s,.012,.197*s)
}
function shop(m){
  const mix=[0x338586,0xb95135,0x325447,0x4d6380]
  bench(m,0,.12,2.74,.92,.915,true)
  for(let i=0;i<3;i++){
    let y=.695+i*.548
    m.block('oak',PINE,0,y-.057,-.716,2.801,.112,.479,.014)
    for(let j=0;j<8;j++)bottle(m,(j-3.5)*.322,y,-.618,.68+.39*m.rng(),mix[(i+j)%4])
  }
  for(let s of [-1,1]){
    m.block('oak',OAK,s*1.257,1.376,-.595,.135,2.752,.144,.019)
    m.block('oak',OAK,s*1.257,1.278,.514,.127,2.556,.131,.016)
  }
  for(let s of [-1,1]){
    m.beam('oak',PINE,[s*1.257,2.963,-.921],[s*1.257,2.567,.929],.079)
    m.beam('oak',PINE,[s*1.257,2.747,-.595],[s*1.257,2.926,-.595],.143)
    m.beam('oak',OAK,[s*1.257,2.112,.519],[s*.637,2.578,.519],.074)
    for(let z of [-.595,.514])m.block('brass',BRASS,1.257*s,2.269,z,.152,.101,.177,.021)
  }
  m.beam('oak',OAK,[-1.439,2.568,.903],[1.439,2.568,.903],.091)
  m.beam('oak',OAK,[-1.439,2.949,-.882],[1.439,2.949,-.882],.089)
  for(let i=-4;i<=4;i++){
    const x=i*.322,c=i%2===0?0xb99768:0x266368
    m.face('cloth',c,[x-.161,2.994,-.91],[x-.161,2.622,.955],[x+.161,2.622,.955],[x+.161,2.994,-.91])
    m.face('cloth',c,[x-.161,2.622,.955],[x-.161,2.449,.955],[x,2.313,.955],[x+.161,2.449,.955])
    m.face('cloth',c,[x-.161,2.622,.955],[x+.161,2.449,.955],[x+.161,2.622,.955])
  }
  ledger(m,0,.94,.296,.87)
  for(let i=0;i<3;i++)bottle(m,-.966+i*.241,.921,.245,.746+.16*i,mix[i])
  candles(m,.914,.919,.179,4,.845);m.light(m.rng(),1.549,.789,7.1)
}
function library(m){
  for(let i=-1;i<=1;i++){
    for(let s of [-1,1])m.block('oak',OAK,i*2.35+s*1.136,1.721,-.212,.092,3.442,.584,.017)
    m.block('oak',DARK,i*2.35,1.68,-.48,2.214,3.361,.091)
    for(let j=0;j<7;j++){
      const y=j*.484+.15
      m.block('oak',PINE,i*2.35,y-.044,-.196,2.283,.087,.526,.01)
      if(j<6){
        const w=m.rng()*.91
        books(m,i*2.35-1.075,y,-.112,1.07+w)
        if(w<.67)books(m,i*2.35+.32+w,y,-.092,.71-w)
      }
    }
    m.block('oak',PINE,i*2.35,3.432,-.167,2.35,.146,.673,.025)
  }
  for(let k of [-1,1])m.beam('oak',PINE,[1.74+k*.305,.02,1.177],[1.74+k*.305,3.589,-.066],.073,.091)
  for(let i=0;i<9;i++)m.block('oak',PINE,1.74,.242+i*.378,1.102-i*.132,.652,.062,.084)
  bench(m,0,2.723,2.294,.724,.935)
  ledger(m,0,.94,2.777,1.205)
  books(m,-1.042,.935,2.66,.478)
  candles(m,.873,.94,2.708,4,.891)
  m.light(.797,1.43,2.846,6.82)
}
function training(m){
  for(let side of [-1,1]){
    m.beam('oak',PINE,[side*.401,.015,.212],[0,.785,0],.089,.081)
    m.beam('oak',PINE,[side*.401,.015,-.259],[0,.785,0],.089,.081)
  }
  m.block('oak',OAK,0,.789,0,.173,1.568,.183,.019)
  m.block('oak',PINE,0,1.31,0,1.445,.151,.162,.023)
  m.turn('cloth',0xb18645,0,0,0,[[.721,.139],[.803,.215],[1.312,.266],[1.438,.145],[1.48,.102],[1.56,.157],[1.749,.145],[1.81,.088],[1.831,0]],12)
  for(let y of [.873,1.17,1.229,1.559])m.ring('oak',OAK,0,y,0,y>1.4?.158:.246,.022,'y',12,5)
  m.ring('cloth',0xca4533,0,1.28,.251,.114,.026,'z',12,4)
  m.ball('cloth',0xaf231d,0,1.28,.26,.042)
  for(let s of [-1,1]){
    m.block('oak',PINE,s*2.29,1.421,-2.93,.169,2.842,.244)
    m.block('oak',OAK,s*2.29,.133,-2.91,.362,.263,.529,.031)
  }
  for(let j=-2;j<=2;j++){
    let x=j*1.03
    m.tube('brass',IRON,[x,.047,-3.106],[x,2.171,-3.172],.039,7)
    m.tube('brass',pewter,[x,2.091,-3.172],[x,2.5,-3.18],.114,4,.001)
    m.tube('oak',OAK,[x,.857,-2.98],[x,.904,-3.175],.447,14)
    m.ring('brass',BRASS,x,.857,-2.969,.427,.037,'z',14,5)
    m.tube('brass',IRON,[x,.857,-3.007],[x,.857,-2.897],.416,14,.016)
    m.ball('brass',BRASS,x,.857,-2.887,.111)
  }
  for(let y of [.435,1.517])m.block('oak',PINE,0,y,-3.04,5.687,.216,.556,.019)
}
function forge(m){
  m.at(0,0,-2.65,0,()=>firebox(m,true))
  m.turn('oak',OAK,0,0,0,[[0,.285],[.566,.269],[.599,0]],10)
  for(const y of [.12,.476])m.ring('brass',IRON,0,y,0,.276,.021,'y',10,5)
  m.block('brass',IRON,0,.637,0,.671,.103,.452,.016)
  m.block('brass',IRON,0,.726,0,.364,.244,.287,.023)
  m.block('brass',0x8b7c74,0,.889,0,.779,.168,.398,.022)
  m.tube('brass',pewter,[.369,.872,0],[.729,.941,0],.13,7,.018)
  m.block('shine',tint(0xff5711,1.236),-.067,.991,0,.592,.036,.077,.009)
  for(const side of [-1,1]){
    bench(m,side*2.7,-2.609,1.988,.853,.878)
    for(let j=0;j<3;j++)m.block('brass',IRON,side*2.7,.953+j*.134,-2.494,.456,.129,.193,.013)
  }
}
function kitchen(m){
  for(let j=0;j<4;j++){
    const y=.791+j*.557
    m.block('oak',PINE,0,y,-2.225,7.895,.081,.649,.011)
    for(let i=0;i<14;i++){
      const x=(i-6.5)*.536,r=.08+m.rng()*.112
      if((j+i)%3===0)bottle(m,x,y+.04,-2.131,.706+.25*m.rng())
      else m.turn('stone',tint(pottery,.38+m.rng()*.821),x,y+.04,-2.117,[[0,r*.65],[r*.465,r],[r*1.55,r*.957],[r*1.77,r*.739],[r*1.941,r*.788],[r*1.992,0]],8)
    }
  }
  m.block('stone',0x61544c,0,.234,0,1.577,.469,.971,.056)
  m.block('brass',0x473a31,0,.502,0,1.613,.069,1.004,.013)
  for(const s of [-1,1])fire(m,s*.272,.561,0,.134,4)
  m.turn('brass',0x564b48,0,0,0,[[.524,.214],[.612,.364],[.849,.394],[1.038,.351,BRASS],[1.061,.394,BRASS],[1.086,.369,IRON],[1.069,.34,IRON],[.988,.339,0xb9712c],[.984,0]],16)
  for(const s of [-1,1])m.ring('brass',BRASS,s*.424,.947,0,.104,.021,'z',10,5)
  for(let i=0;i<6;i++){
    let a=i*TAU/6
    m.sprite(.14*sin(a),1,.14*cos(a),.153,3,0xa8a4a0,.097)
  }
  m.light(.448,1.713,.49,8.5)
}
export function plate(m,x,y,z,includeCup=true){
  m.turn('stone',linen,x,y,z,[[0,.104],[.017,.104],[.019,.123],[.064,.166],[.082,.181,TEAL],[.089,.178],[.101,.184],[.105,.169],[.083,.158,0xc76229],[.083,0]],14)
  for(let i=0;i<16;i++){
    const a=5.9*x+1.43*i,r=.126*(.7+.3*sin(i*7.13))
    m.ball('stone',[0xd99c43,0xd68a3b,0x843922,0xa36831][i%4],x+r*cos(a),y+.076,z+r*sin(a),.024+i*.00045,.013+.004*sin(i),6)
  }
  for(let i=0;i<4;i++){
    const a=i*TAU/4
    m.tube('cloth',0x687539,[x,y+.089,z],[x+.069*cos(a),y+.096,z+.047*sin(a)],.015,4,.003)
  }
  if(!includeCup)return // Bram keeps his cup in hand at supper.
  m.turn('brass',pewter,x+.267,y,z-.081,[[0,.057],[.011,.063],[.026,.056],[.137,.064,BRASS],[.147,.064],[.149,.055,OAK],[.118,.053,0x582e19],[.118,0]],10)
  m.ring('brass',pewter,x+.331,y+.086,z-.081,.033,.009,'z',9,5)
}
function dining(m,x,z,guests=true){
  m.at(x,0,z,0,()=>{
    bench(m,0,0,4.179,1.114,.831,x<0?-1:1)
    if(x<0)bench(m,-2.46,-.14,.414,.565,.447)
    for(let s of [-1,1]){
      if(x<0)bench(m,0,.89*s,3.61,.348,.447)
      else {
        bench(m,1.169*s,.805,1.081,.247,.447)
        bench(m,1.169*s,-.805,1.081,.247,.447)
      }
      for(let i of [-1,1])plate(m,1.154*s,.839,.323*i,x>0||s<0||i<0)
      bottle(m,1.712*s,.836,0,.86)
    }
    candles(m,-.471,.843,-.032,4,.736)
    if(guests)m.light(-.471,1.433,-.032,2.838)
  })
}
export function supper(m){
  m.at(-9.857,0,0,PI/2,()=>firebox(m))
  m.at(7.826,0,0,-PI/2,()=>shop(m))
  m.at(-16.423,0,-6.5,PI/2,()=>library(m))
  m.at(-13.38,0,6.5,PI/2,()=>kitchen(m))
  m.at(13.38,0,-6.5,-PI/2,()=>forge(m))
  m.at(13.816,0,6.5,-PI/2,()=>training(m))
  dining(m,-5,-9.62);dining(m,5,-9.62)
  for(const s of [-1,1]){
    m.at(s*7.5,0,7.3,0,()=>{
      bench(m,0,0,2.028,2.553,.879,true)
      candles(m,.731,.883,-.832,4,.861)
      ledger(m,0,.898,.598,1.32)
      books(m,-.899,.882,-.963,.864)
      m.ring('brass',BRASS,0,1.453,-.341,.42,.031,'z',19,4)
      m.ring('brass',BRASS,0,1.453,-.341,.325,.024,'x',17,4)
      m.ring('brass',BRASS,0,1.453,-.341,.393,.019,'y',17,4)
      m.ball('brass',BRASS,0,1.453,-.341,.101)
      m.turn('brass',BRASS,0,.883,-.341,[[0,.207],[.042,.194],[.096,.046],[.496,.022]],10)
      m.light(.72,1.598,-.32,6)
    })
    bench(m,s*6.65,12,5.189,.96,.768)
    for(let j=0;j<7;j++)bottle(m,s*6.65-1.333+j*.423,.776,12,.731+.28*m.rng(),covers[j])
    candles(m,s*4.504,.773,11.893)
  }
  m.finish('The work of the Fifth Table')
}
