import {PI,TAU,sin,cos,tint,BRASS,GILT,DARK,IRON,OAK,PINE,TEAL} from './stone.js'
import {cover} from './nav.js'
import {garland,hank,spindle} from './ferry.js'
import {ivy} from './wares.js'
import {bench,ledger} from './supper.js'
import {rue,mortar} from './healer.js'
import {star} from './quarters.js'
import {DUNGEON} from '../layout.js'

const linen=0xffd89a,red=0xc94726,dock=0x6c4835
function trestle(m){
  // Slip to the west, provisioning berth to the east.
  m.at(1.486,0,-143,0,()=>{
    m.block('oak',DARK,0,-.201,0,9.108,.294,9.009)
    for(let i=-10;i<10;i++){
      let x=i*.452+.227
      m.block('oak',tint(0x8e6550,.743+m.rng()*.427),x,-.069,0,.444,.146,8.969,.01)
      for(let s of [-1,1]){
        m.block('brass',IRON,x,.006,s*4.165,.056,.013,.052)
        m.block('brass',IRON,x,.006,s*4.036,.056,.013,.052)
      }
    }
    for(let s of [-1,1]){
      m.block('oak',dock,0,.093,s*4.339,9.112,.178,.293,.024)
      m.block('oak',PINE,0,.816,s*4.339,9.112,.139,.177,.031)
      for(let i=-3;i<=3;i++){
        const x=i*1.423,z=s*4.339
        spindle(m,x,-1.6,z,2.393+(i%2?.326:.06),.146)
        if(i===-3||i===3)garland(m,x,1.122,z,.717)
      }
    }
    m.block('oak',PINE,4.339,.821,0,.152,.166,8.646,.018)
    for(let z of [-2,0,2])spindle(m,4.339,-1.6,z,2.492,.146)
    hank(m,-3.082,.012,-3.364,.694)
    hank(m,-.861,.011,3.775,.484)
    m.block('brass',BRASS,-4.482,.01,0,.139,.023,9.022)
  })
}
function vial(m,x,y,z,s,k){
  const paints=[0xff4217,0x2fced5,0xe1a021,0xa769e9,0x51a968]
  const glass=paints[k%paints.length]
  m.at(x,y,z,0,()=>{
    m.turn('brass',tint(glass,.75),0,0,0,[[0,.061*s],[.048*s,.128*s],[.138*s,.141*s,tint(glass,1.237)],[.209*s,.103*s,tint(0xb2e6ee,.654)],[.24*s,.043*s],[.342*s,.037*s]],10)
    m.turn('brass',BRASS,0,0,0,[[0,.079*s],[.032*s,.117*s],[.059*s,.122*s]],10)
    m.turn('brass',BRASS,0,0,0,[[.311*s,.05*s],[.362*s,.05*s],[.367*s,.036*s,PINE],[.41*s,.041*s,PINE],[.41*s,0]],8)
    m.ring('brass',BRASS,0,.219*s,0,.092*s,.012*s,'y',10,4)
    m.tube('shine',linen,[-.066*s,.17*s,.093*s],[-.039*s,.228*s,.053*s],.014*s,4,.003*s)
  })
}
function flaskSign(m){
  let shape=[[0,0],[.026,.131],[.046,.221],[.152,.324],[.285,.36],[.43,.319],[.511,.237],[.616,.097],[.832,.097],[.837,.138],[.904,.138],[.911,0]]
  for(let k of [-1,1]){
    for(let i=1;i<shape.length;i++){
      let [a,b]=shape[i-1],[c,d]=shape[i],v=i===9?BRASS:TEAL
      m.face('cloth',v,[0,a,0],[k*b,a,0],[k*d,c,0],[0,c,0])
      m.tube('shine',GILT,[k*b,a,0],[k*d,c,0],.036,6)
    }
  }
  star(m,0,.328,.04,.166)
  m.ring('brass',BRASS,0,.99,0,.063,.017)
  m.sprite(0,.361,0,1.37,0,0xff8938,.133)
}
function shade(m){
  // The awning follows two bowed battens. The front frill is cut to a point.
  for(let s of [-1,1]){
    for(let z of [1.076,-2.667]){
      const x=s*2.422,y=z>0?2.918:3.006
      m.block('oak',PINE,x,y*.5,z,.194,y,.202,.018)
      for(let h of [.198,1.828,y-.081])m.block('brass',BRASS,x,h,z,.221,.116,.229,.02)
      m.beam('oak',OAK,[x,y-.759,z],[s*1.61,y,z],.146)
    }
    m.beam('oak',OAK,[s*2.422,2.931,1.204],[s*2.422,2.979,-2.71],.161)
    m.beam('oak',PINE,[s*2.422,2.913,-1.431],[s*2.422,3.853,-1.431],.161)
    for(let i=0;i<6;i++){
      const p=k=>[s*2.422,2.96+.927*(k/6)**1.45,1.673-3.104*k/6]
      m.beam('oak',PINE,p(i),p(i+1),.11)
    }
    m.beam('oak',PINE,[s*2.422,3.877,-1.431],[s*2.422,2.918,-3.219],.129)
    garland(m,s*2.397,1.932,1.32,.89)
    m.tube('brass',BRASS,[s*2.397,2.746,1.32],[s*2.397,2.98,1.32],.016)
  }
  for(let [y,z] of [[2.946,1.659],[2.902,-3.217],[3.839,-1.431]])
    m.beam('oak',OAK,[-2.776,y,z],[2.776,y,z],.119)
  for(let i=-5;i<=5;i++){
    const x=i*.511,low=x-.2555,hi=x+.2555,k=i%2?linen:red
    let p=(a,u)=>[a,3.04+.917*u**1.45+.043*(a/2.45)**2,1.69-3.121*u]
    for(let j=0;j<6;j++)m.face('cloth',k,p(low,j/6),p(hi,j/6),p(hi,(j+1)/6),p(low,(j+1)/6))
    m.face('cloth',k,p(low,1),p(hi,1),[hi,2.974,-3.24],[low,2.974,-3.24])
    const a=[low,2.767,1.69],b=[x,2.603,1.71],c=[hi,2.767,1.69]
    m.face('cloth',k,p(low,0),a,c,p(hi,0))
    m.face('cloth',k,a,b,c)
    m.tube('brass',GILT,a,b,.027);m.tube('brass',GILT,b,c,.027)
  }
  m.beam('oak',PINE,[-2.417,2.521,1.07],[-3.813,2.521,1.07],.103)
  m.beam('brass',BRASS,[-2.417,2.056,1.07],[-2.955,2.517,1.07],.059)
  m.ball('brass',GILT,-3.825,2.522,1.07,.107,.137)
  m.at(-3.254,1.477,1.07,.387,()=>flaskSign(m))
}
function bandages(m,x,y,z){
  for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
    const X=x+(i-1+j*.5)*.228,Y=y+.115+j*.191
    m.tube('cloth',linen,[X,Y,z-.192],[X,Y,z+.194],.113,10)
    m.tube('cloth',red,[X,Y,z-.042],[X,Y,z+.032],.114,10)
    for(let s of [-1,1]){
      for(let j=0;j<3;j++)m.ring('cloth',j===2?0xcfa772:linen,X,Y,z+s*.194,.093-j*.035,.016,'z',14,5)
      m.ball('cloth',0x896137,X,Y,z+s*.189,.026,.026,7)
    }
  }
}
function apothecary(m){
  shade(m)
  bench(m,0,-1.406,4.764,1.022,.966,true)
  for(let s of [-1,1]){
    bench(m,s*2.127,.233,1.191,2.391,.921)
    m.block('oak',OAK,s*2.127,.426,1.318,1.18,.829,.152,.024)
    m.block('cloth',linen,s*2.127,.706,1.414,.584,.434,.013)
    m.face('cloth',linen,[s*2.127-.292,.493,1.421],[s*2.127,.309,1.461],[s*2.127+.292,.493,1.421])
    star(m,s*2.127,.619,1.437,.137)
    m.block('oak',PINE,s*1.952,1.527,-2.383,.152,3.046,.224,.016)
    for(let i=0;i<5;i++)m.block('oak',tint(OAK,.789+.329*m.rng()),s*.447*i,1.315,-2.476,.438,2.636,.231,.013)
  }
  for(let j=0;j<3;j++){
    const y=.868+j*.608
    m.block('oak',PINE,0,y,-2.12,4.429,.139,.548,.017)
    for(let i=-5;i<=5;i++)if(m.rng()<.87)vial(m,i*.353,y+.069,-2.139,.704+.458*m.rng(),i+j+5)
  }
  for(let i=0;i<8;i++)vial(m,-2.149+(i%2)*.405,.923,1.18-.422*Math.floor(i/2),.722+.722*m.rng(),i)
  bandages(m,1.953,.927,.911)
  mortar(m,-1.811,.928,-.689,1.16)
  for(let s of [-1,1]){
    m.block('oak',OAK,s*2.58,2.747,.241,.471,.082,.079)
    for(let j=0;j<3;j++)
      rue(m,s*(2.347+.147*j),2.709,.256,.89,[0xd99349,0xa777c9,0x77b875][j],true)
  }
  ledger(m,2.107,.932,.167,.998)
  ivy(m,2.511,.966,.492,PI/2,1.079,4)
  for(let k of [-1,1]){
    m.light(1.743*k,2.594,-.981,14,0xffb051,5.1)
    garland(m,k*1.664,.979,-1.511,.721)
  }
  m.light(.182,2.531,1.534,28,0xffba74,8.7)
}
export function quay(m){
  trestle(m)
  m.at(DUNGEON.shop[0],.006,DUNGEON.shop[1],DUNGEON.shop[2],()=>apothecary(m))
  m.finish('The itinerant apothecary')
}
export function breastworks(m){
  // Identical clearances, different pieces washed ashore at each court.
  for(let i=0;i<cover.length;i++){
    const [x,z]=cover[i]
    m.at(x,0,z,(i%2?-.086:.101),()=>{
      m.block('stone',0x454554,0,.119,0,1.263,.298,.907,.037)
      m.block('stone',0x686a72,0,.278,0,1.156,.093,.884,.021)
      if(i%3===0){
        for(let s of [-1,1]){
          m.turn('stone',0x697075,.265*s,0,0,[[.308,.285],[.393,.24],[.413,.219],[s>0?.765:.849,.21],[.768,0]],8)
          m.ring('brass',BRASS,.265*s,.59,0,.219,.024,'y',8,4)
        }
      }else if(i%3===1){
        m.turn('brass',TEAL,0,.305,0,[[0,.458,BRASS],[.041,.46],[.188,.357],[.441,.292,BRASS],[.475,.294],[.528,.214],[.549,0]],12)
        m.ring('brass',BRASS,0,.842,0,.092,.019)
      }else{
        m.block('stone',0x505262,0,.561,0,1.069,.539,.728,.03)
        for(let j=-1;j<=1;j++)m.block('brass',BRASS,j*.277,.568,.37,.104,.293,.049,.017)
        m.block('stone',0x89837f,0,.838,0,1.187,.102,.791,.021)
      }
      let a=.439
      for(let j=0;j<3;j++){
        m.block('stone',tint(0x5a595d,.81+.31*m.rng()),a,.127,.397,.32,.217,.17,.016)
        a-=.382
      }
    })
    m.finish('Fallen work '+i)
  }
}
