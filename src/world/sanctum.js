import {PI,TAU,sin,cos,lerp,tint,BRASS,GILT,DARK,IRON,TEAL,OAK,PINE} from './stone.js'
import {courts,links,span} from './nav.js'
import {candles,fire} from './flame.js'
import {portal,bell,chain,brazier,archZ} from './arcade.js'
const shale=0x424957,blue=0x36434e,slate=0x616270,black=0x373541,pale=0x8b898b,green=0x356159
function outerWall(m,x,z,yaw,n,w,h){
  m.at(x,0,z,yaw,()=>{
    for(let i=0;i<n;i++){
      let X=(i-n*.5)*w,a=w*(.104+m.rng()*.044),k=m.rng()
      m.block('stone',blue,X,h*.5-.6,0,a*2,h+1.19,1.827)
      m.block('stone',slate,X,h-.194,0,a*2.47,.634,2.171)
      if(k>.17){
        archZ(m,'stone',blue,X+w*.5,h,.706,w*.389,w*.486,.89,1.421,5)
        m.block('stone',blue,X+w*.5,h+w*.493,0,w,.962,1.483)
        m.block('stone',slate,X+w*.5,h+w*.572,0,w,.37,1.569)
      }
      if(i===n-1&&k>.17){
        m.block('stone',blue,X+w,h*.5-.6,0,a*2,h+1.19,1.827)
        m.block('stone',slate,X+w,h-.194,0,a*2.47,.634,2.171)
      }
      if(k>.44){
        let t=(k-.36)*22,x=X-w*.168
        const Y=t+h+w*.444
        m.block('stone',blue,x,Y*.5-.65,-2.54,w*.551,Y+1.3,w*.631)
        m.block('stone',shale,x,h*.5-.62,-2.54,w*.652,h+1.24,w*.721)
        m.block('stone',slate,x,h,-2.54,w*.671,.446,w*.751)
        for(let s of [-1,1]){
          m.block('stone',shale,x+s*w*.252,Y*.5,-2.54,w*.073,Y,w*.698)
          for(let j of [-1,1]){
            const z=-2.54+j*w*.319
            m.block('stone',black,x+s*w*.12,Y-1.676,z,w*.081,1.832,.154)
            if(k>.694)m.block('shine',tint(0xf7b776,1.25),x+s*w*.12,Y-1.63,z+j*.074,w*.054,1.551,.054)
          }
        }
        m.block('stone',slate,x,h+t+w*.445,-2.54,w*.608,.522,w*.689)
        m.turn('stone',black,x,h+t+w*.481,-2.54,[[0,w*.418],[k*8+.306,.237]],6)
        m.block('stone',black,x,h+t+w*.513+k*8+.4,-2.54,.21,1.896,.21)
      }
    }
  })
}
function waylamp(m,x,y,z,s=1){
  m.block('stone',slate,x,y+.295*s,z,.502*s,.592*s,.488*s,.031)
  m.block('stone',blue,x,y+.616*s,z,.585*s,.092*s,.569*s,.017)
  m.turn('brass',BRASS,x,y+.658*s,z,[[0,.168*s],[.1*s,.133*s],[.552*s,.133*s],[.596*s,.205*s],[.721*s,0]],8)
  m.turn('shine',tint(0xffb642,2.749),x,y+.658*s,z,[[.13*s,.145*s],[.484*s,.145*s]],8)
  for(let i=0;i<6;i++){
    let a=TAU*i/6
    m.block('brass',DARK,x+.145*s*sin(a),y+1.01*s,z+.145*s*cos(a),.028*s,.43*s,.028*s)
  }
  m.sprite(x,y+.996*s,z,1.24*s,0,0xff972f,.58)
  m.sprite(x,y+.996*s,z,.375*s,0,0xffd988,1)
  m.light(x,y+.96*s,z,5.18*s,0xff953e,5)
}
export function paths(m) {
  for(const [a,b,w] of links){
    const quad=span(a,b,w)
    const at=(u,v,h=0)=>{
      const t=quad[0].map((x,i)=>lerp(lerp(x,quad[1][i],u),lerp(quad[3][i],quad[2][i],u),v))
      return [t[0],h,t[1]]
    }
    const len=Math.hypot(quad[1][1]-quad[0][1],quad[1][0]-quad[0][0]),n=Math.ceil(len/1.586)
    m.face('stone',black,at(0,0,-.06),at(0,1,-.06),at(1,1,-.06),at(1,0,-.06))
    for(let i=0;i<n;i++){
      const u=i/n,U=(i+1)/n-.014/len
      for(let j=0;j<w;j++){
        let v=j/w,V=(j+1)/w-.0014
        const k=m.rng()*.006
        m.face('pave',tint(b===2?0x414a4a:0x50505b,.68+m.rng()*.52),at(u,v,-k),at(u,V,-k),at(U,V,-k),at(U,v,-k))
      }
      for(let s of [-1,1]){
        const v=.5+s*.5
        const p=at(u,v,.086),q=at(U,v,.086)
        if(a===3&&b===4&&Math.abs((p[2]+q[2])*.5+143)<(s===-1?2.81:4.68))continue
        m.beam('stone',slate,p,q,.173,.355)
        m.face('stone',blue,p,q,at(U,v,-.718),at(u,v,-.718))
        if(i%4===2){
          const [x,y,z]=at(u+.5/n,v,.162)
          if(i%8===2)waylamp(m,x,y,z,.925)
          else m.block('stone',blue,x,.19,z,.548,.861,.551,.044)
        }
        if(b===2)m.beam('brass',BRASS,at(u,v-s*.063,.003),at(U,v-s*.063,.003),.009,.066)
      }
    }
    m.finish('Causeway '+a+' to '+b)
  }
}
function hills(m,x,z,n,yaw){
  m.at(x,0,z,yaw,()=>{
    for(let i=0;i<n;i++){
      const r=3+m.rng()*7,h=4+m.rng()*15
      m.turn('stone',blue,(i-.5*n)*6,-2.6,m.rng()*6,[[0,r],[h*.713,r*.697],[h,r*.194]],5,i*.661)
    }
  })
}
export function skyline(m){
  // Three staggered distances maintain parallax through gaps in the colonnade.
  for(const [x,z,n,w,h] of [[0,52,14,9,4.58],[25,-390,17,9,6.396]]){
    outerWall(m,x,z,0,n,w,h)
    hills(m,x,z+Math.sign(z)*11,27,0)
  }
  for(let i=0;i<6;i++){
    const z=-i*74+1
    for(let s of [-1,1]){
      let x=(s===1&&i===1?92:59+11*m.rng())*s-8
      outerWall(m,x,z,s*PI*.5,10,7.5,2.65+8.41*m.rng())
      hills(m,x+s*14,z,19,s*PI*.5)
    }
    m.finish('Skyline '+i,false)
  }
  for(const [x,z,yaw,n,w,h] of [[-19.84,-50.643,PI*.34,4,5.46,3.16],[56,-58,0,7,7.481,3.241],[-43,-95,0,6,6.823,3.134],
    [45,-108,0,6,6.73,3.82],[63,-92,0,6,7.321,3.16],[-29,-133,.18,3,5.103,5.04],[45,-154,.251,7,9,5.196],
    [-46,-196,-.14,5,7.578,1.765],[27,-213,.352,7,8.617,3.776],[-45,-248,1.507,4,6.758,3.522],
    [23,-271,0,6,7.953,3.515],[-39,-305,.1,5,8.66,5.363],[35,-334,-1.421,6,8.053,4.31],[2,-362,0,7,7.65,3.624]]){
    outerWall(m,x,z,yaw,n,w,h);m.finish('Ruined cloisters',false)
  }
}
function mooring(m,x,z,yaw) {
  m.at(x,0,z,yaw,()=>{
    for (let s of [-1,1]){
      m.block('oak',OAK,s*1.725,-.224,0,.268,1.954,.254,.026)
      for(let k=0;k<3;k++)m.ring('cloth',0x977851,s*1.725,.451+k*.062,0,.18,.037,'y',8,4)
    }
    let p
    for(let i=0;i<=9;i++){
      let x=(i-4.5)*.376
      const q=[x,.238+.09*x*x,0]
      if(p)m.tube('cloth',0x957353,p,q,.029,5)
      p=q
    }
    for(let i=0;i<3;i++){
      const x=i*.481-.51
      let h=.776,r=.216
      m.turn('oak',tint(PINE,.625+m.rng()*.284),x,-.033,0,[[0,r],[h*.5,r*1.127],[h,r],[h,0]],10)
      for(let j of [.082,.56,.649])m.ring('brass',IRON,x,j,0,.227,.024,'y',10,4)
    }
  })
}
export function landing(m){
  m.at(0,0,3.929,PI,()=>{
    for(const s of [-1,1]){
      m.block('stone',blue,s*4.5,3.514,0,4.773,8.983,.839,.059)
      m.block('stone',slate,s*2.858,2.876,0,.923,7.631,1.302,.048)
      m.block('stone',slate,s*6.466,2.078,0,.783,6.203,1.302,.048)
      brazier(m,s*3.379,0,1.181)
      candles(m,s*2.681,.031,1.273,7,.944)
      mooring(m,s*6.869,3.992,PI*.5)
      m.block('stone',shale,s*5.719,.27,7.294,1.4,.622,1.281,.043)
      candles(m,s*5.671,.592,7.211,7,1.182)
    }
    m.block('stone',blue,0,6.055,0,5.714,3.121,.392)
    m.block('stone',black,0,2.447,.084,4.212,4.961,.114)
    portal(m)
  })
  m.finish('Ferry landing')
}
export function lectern(m,x,z,yaw=0) {
  m.at(x,0,z,yaw,()=>{
    m.block('stone',blue,0,.098,0,.858,.197,.724,.049)
    m.block('stone',slate,0,.566,0,.527,.766,.427,.03)
    m.block('brass',BRASS,0,.845,0,.565,.058,.464,.009)
    m.block('stone',pale,0,.962,0,.863,.149,.639,.023)
    m.block('cloth',0x6c4d35,0,1.053,0,.56,.042,.462)
    m.block('cloth',0xf1d5a4,0,1.082,0,.513,.016,.413)
    for(let j=-4;j<=4;j++)m.block('cloth',black,0,1.093,j*.041,.198+.197*m.rng(),.006,.014)
    candles(m,.357,1.046,-.164,2,.749)
    m.ring('brass',BRASS,0,.532,.221,.14,.018,'z',12,5)
    m.sprite(0,1.212,0,.793,0,0xfddb92,.327)
    m.light(0,1.55,.226,5)
  })
}
export function shrine(m){
  m.at(0,0,0,PI*.5,()=>{
    for(let side of [-1,1]){
      const x=side*2.183
      m.block('stone',slate,x,1.82,0,.582,4.176,.664,.027)
      candles(m,x-.595*side,.047,.332,8,.952)
    }
    archZ(m,'stone',slate,0,3.798,.359,1.879,2.357,.654,.747)
    archZ(m,'brass',BRASS,0,3.798,.406,1.857,2.347,.089,.249)
  })
}
