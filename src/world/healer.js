import {PI,TAU,sin,cos,tint,BRASS,GILT,DARK,PINE,OAK,TEAL} from './stone.js'
import {candles} from './flame.js'

const ivory=0xf6d293,berry=0x952f3f,blue=0x214759,sea=0x307c76
// Dried bunches of the same field medicine appear in Mara's room and at
// the riverside dispensary. Tiny blue flowers distinguish the fresh stalks.
export function rue(m,x,y,z,k=1,colour=0x9f8ac9,upsideDown=false){
  const u=upsideDown?-k:k
  m.at(x,y,z,0,()=>{
    for(let i=0;i<9;i++){
      const a=i*TAU/9,r=k*(.076+m.rng()*.125),h=u*(.432+m.rng()*.252)
      const p=(t,s=0)=>[t*r*cos(a)+s*sin(a),t*h,t*r*sin(a)-s*cos(a)]
      m.tube('cloth',0x656a2c,p(0),p(.94),.018*k,4)
      for(let j=0;j<4;j++){
        const t=.277+j*.121,s=j%2?1:-1
        m.face('cloth',j%2?0x5c7937:0x90a244,p(t),p(t+.039,s*.048*k),p(t+.25,s*.124*k),p(t+.158,s*.031*k))
      }
      for(let j=0;j<4;j++)m.ball('cloth',tint(colour,.716+.232*j),...p(.74+.071*j,.009*k*cos(j*PI)),k*(.047-.004*j),k*.059,5)
    }
    m.ring('cloth',ivory,0,.136*u,0,.047*k,.024*k,'y',7,4)
  })
}
export function mortar(m,x,y,z,k=1){
  m.at(x,y,z,0,()=>{
    m.turn('brass',0xc29351,0,0,0,[[0,.174],[.042,.181],[.063,.134],[.112,.141],[.135,.181],[.234,.211,GILT],[.237,.226,GILT],[.269,.217,GILT],[.265,.179,0x735337],[.143,.135,0x3e573a],[.148,0]].map(([a,r,c])=>[k*a,k*r,c]),14)
    m.tube('brass',BRASS,[-.048*k,.163*k,0],[.222*k,.523*k,.008*k],.072*k,7,.041*k)
    m.ball('brass',GILT,.221*k,.521*k,.008*k,.054*k)
  })
}
function fresh(m,x,y,z,k=1,paint=0x72a8c5){
  m.at(x,y,z,0,()=>{
    m.turn('stone',paint,0,0,0,[[0,.132],[.07,.164],[.131,.18],[.251,.153],[.297,.116,BRASS],[.351,.121,GILT],[.354,.095,DARK],[.288,.09],[.281,0]].map(([h,r,c])=>[h*k,r*k,c]),10)
    rue(m,0,.274*k,0,k,0xe3e7d1)
  })
}
function embroidery(m,x,y,z,dir=0,colour=blue){
  // Five little beads stitched in the colours of the company.
  m.at(x,y,z,dir,()=>{
    m.tube('brass',BRASS,[-.736,0,0],[.736,0,0],.029,8)
    for(let s of [-1,1]){
      m.ball('brass',BRASS,s*.747,0,0,.057,.076,7)
      m.beam('cloth',ivory,[s*.631,0,-.024],[s*.631,0,.041],.123,.034)
    }
    const p=(a,t)=>[a,-t*1.731+Math.abs(a)*.71*Math.max(0,t-.74)*3.561,.026+.033*sin(12*a)]
    for(let i=0;i<18;i++){
      let a=(i-9)*.069,b=a+.069,c=i===0||i===17?BRASS:tint(colour,.932+.18*sin(12*a+.3))
      for(let [u,v] of [[0,.74],[.74,1]])m.face('cloth',c,p(a,u),p(a,v),p(b,v),p(b,u))
      m.tube('brass',BRASS,p(a,1),p(b,1),.023,4)
      const inner=k=>[k,-1.54+Math.abs(k)*.613,.086]
      m.tube('cloth',ivory,inner(a),inner(b),.012,4)
    }
    m.ring('cloth',ivory,0,-.641,.071,.261,.021,'z',24,5)
    m.tube('cloth',BRASS,[0,-.157,.083],[0,-1.271,.083],.019,5)
    for(let j=0;j<5;j++){
      const a=(j-2)*.451
      m.ball('cloth',ivory,.412*sin(a),-.634-.412*cos(a),.077,.059,.066,6)
      m.ball('cloth',[0x2a537b,0xcc3140,0xffce75,0x3c8852,0x929bc0][j],.412*sin(a),-.634-.412*cos(a),.103,.046,.053,6)
    }
    for(let s of [-1,1])for(let j=0;j<4;j++){
      const X=s*(.336+.037*j),Y=-.839+j*.173
      m.face('cloth',j%2?BRASS:ivory,[X,Y,.071],[X+.07*s,Y+.041,.073],[X+.081*s,Y+.16,.072],[X,Y+.096,.073])
    }
  })
}
function alcove(m){
  // Folded meditation shawls hanging just inside the entrance.
  m.at(4.59,0,13.811,0,()=>{
    m.block('oak',OAK,0,2.144,0,2.884,.162,.081,.015)
    for(let i=0;i<7;i++){
      const x=-1.154+.386*i
      m.tube('brass',BRASS,[x,2.139,0],[x,2.18,.164],.023,6)
      m.ball('brass',BRASS,x,2.18,.164,.033)
      if(i===1||i===4||i===6)continue
      const len=[1.228,0,1.577,1.507,0,1.251][i],c=[berry,0,sea,blue,0,ivory][i]
      const p=(a,k)=>[x+a*.337*(.16+.84*sin(k*PI*.52))+.021*cos(k*PI*2),2.184-k*len,.133+.044*cos(a*13+k)]
      for(let j=-3;j<3;j++)for(let [a,b] of [[0,.23],[.23,.926],[.926,.957],[.957,1]]){
        const t=j/6,T=(j+1)/6
        m.face('cloth',a===.926?BRASS:tint(c,.812+.23*sin(j*3)),p(t,a),p(t,b),p(T,b),p(T,a))
      }
    }
  })
  embroidery(m,-4.534,2.868,13.821,0,blue)
  embroidery(m,6.343,2.937,20.52,-PI/2,berry)
  embroidery(m,-5.171,2.974,22.102,PI,sea)
}
function workbench(m){
  m.at(-2.947,.021,21.522,PI,()=>{
    for(let j of [-1,1])for(let h of [1.458,2.077]){
      m.beam('brass',BRASS,[j*1.176,h,-.123],[j*1.176,h-.264,-.437],.037)
      m.block('oak',PINE,j*1.176,h-.209,-.456,.109,.457,.077)
    }
    const colour=[0xa57cbb,0xc79048,0x69a05e,0xb7a2cd]
    m.block('oak',PINE,0,3.511,-.366,2.837,.114,.122,.016)
    for(let j=0;j<4;j++){
      const x=-1.051+j*.525
      m.ring('cloth',BRASS,x,3.51,-.363,.111,.014,'x',12,5)
      rue(m,x,3.511,-.229,.958,colour[j],true)
    }
    mortar(m,-.581,.867,.112,.766)
    const quill=[.737,1.316,.197]
    m.turn('brass',blue,.564,.842,.168,[[0,.067],[.091,.073,BRASS],[.107,.051],[.141,.051],[.141,0]],8)
    m.tube('cloth',ivory,[.564,.942,.168],quill,.007,5)
    m.face('cloth',0x729b8c,quill,[.802,1.53,.203],[.724,1.473,.186],[.672,1.302,.191])
    m.face('cloth',0x345c5d,quill,[.802,1.53,.203],[.812,1.411,.204],[.769,1.291,.189])
  })
}
export function hearthDetails(m){
  alcove(m)
  workbench(m)
  fresh(m,4.226,.021,21.047,1.258,0xb77540)
  fresh(m,-5.753,2.129,17.787,.634,TEAL)
  m.at(-5.961,.023,16.321,PI/2,()=>{
    m.block('oak',PINE,0,.216,0,.593,.407,.59,.019)
    for(let s of [-1,1])m.block('brass',BRASS,s*.17,.225,0,.031,.453,.611)
    m.block('oak',OAK,0,.462,0,.644,.078,.639,.014)
    candles(m,0,.501,0,4,.767)
  })
  for(let j of [-1,1]){
    m.at(1.592,.024,19.262+j*.098,PI*.5+j*.15,()=>{
      m.turn('oak',0x815037,0,0,0,[[0,.085,null,1.81],[.046,.088,null,1.871],[.071,.082,null,1.75],[.078,.069,DARK,1.42],[.056,0]],9)
      m.block('brass',BRASS,0,.081,.066,.123,.017,.04)
    })
  }
}
