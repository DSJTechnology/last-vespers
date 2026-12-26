import {PI,TAU,sin,cos,tint,BRASS,GILT,DARK,TEAL,OAK,PINE} from './stone.js'
import {archZ,lancet} from './arcade.js'
import {bench,books,ledger,firebox,bottle} from './supper.js'
import {ivy} from './wares.js'
import {hearthDetails} from './healer.js'
import {garland} from './ferry.js'
import {candles} from './flame.js'

const mist=0x317070, dark=0x133d4b, cream=0xeac88f, sheet=0xffdcaf, wine=0x8d253b, red=0xbb3743
// Four-pointed devotion star, with a raised bevel to take moving candlelight.
export function star(m,x,y,z,r) {
  for(let i=0;i<8;i++){
    let p=k=>[x+r*sin(k*PI/4)*(k%2?.264:1),y+r*cos(k*PI/4)*(k%2?.317:1.36),z]
    m.face('brass',i%2?0xaf6a26:GILT,[x,y,z+.18*r],p(i+1),p(i))
  }
}
function prayerMat(m){
  const point=(a,r,h=.032)=>[r*sin(a),h,r*cos(a)]
  m.at(-.91,0,17.316,.3927,()=>{
    for(let i=0;i<8;i++){
      const a=i*PI/4,b=a+PI/4,t=a+PI/8
      for(let [r,R,c] of [[0,1.86,cream],[1.86,1.89,0x875937],[1.89,1.942,cream],[1.942,2.37,TEAL],[2.37,2.447,BRASS],[2.447,2.52,wine]]){
        m.face('cloth',c,point(a,r),point(a,R),point(b,R),point(b,r))
      }
      const tip=(r,k,h=.037)=>[r*sin(t)+k*cos(t),h,r*cos(t)-k*sin(t)]
      for(let s of [-1,1]){
        m.face('cloth',s===1?BRASS:0xba7833,tip(.4,0),tip(.295,.212*s),tip(i%2?1.104:.875,0))
        m.face('cloth',GILT,tip(1.882,.448*s),tip(1.971,.146*s),tip(2.053,.437*s),tip(1.971,.734*s))
        for(let j=1;j<4;j++){
          const k=t+.165*j*s
          m.face('cloth',j%2?TEAL:mist,point(k,1.356,.041),point(k+.02*s,1.49,.04),point(k-.082*s,1.608,.039),point(k-.077*s,1.451,.039))
        }
      }
      m.face('cloth',red,tip(1.86,0),tip(1.967,.091),tip(2.075,0),tip(1.967,-.091))
      for(let j=-1;j<=1;j++)m.ball('cloth',wine,...tip(1.41-.084*Math.abs(j),.074*j),.039,.009,5)
    }
    m.turn('cloth',0xc48344,0,.04,0,[[0,.347],[.001,0]],24)
    for(let r of [.36,1.319])m.ring('cloth',r>1?TEAL:BRASS,0,.042,0,r,.009,'y',48,4)
  })
}
function quilt(m){
  // Cut individual padded lozenges from a cloth grid folded around the mattress.
  const p=(i,j,k=0)=>{
    const a=i*.117,u=Math.min(.856,Math.abs(a)),fold=Math.min(PI*.5,Math.max(0,Math.abs(a)-.856)*12)
    return [Math.sign(a)*(u+(.097+k)*sin(fold)),.677+.022*cos(u*1.4)-.09*(1-cos(fold))-Math.max(0,Math.abs(a)-.99)+k*cos(fold)+.007*sin(i*2-j),-1.219+j*.113]
  }
  const pad=(i,j)=>p(i,j,j>0&&j<10&&Math.abs(i)<12&&(i+j)%2===0?.022:0)
  for(let i=-12;i<12;i++)for(let j=0;j<10;j++){
    const a=pad(i,j),b=pad(i+1,j),d=pad(i,j+1),c=pad(i+1,j+1)
    if((i+j)%2===0){m.face('cloth',wine,a,d,b);m.face('cloth',tint(red,.796),b,d,c)}
    else {m.face('cloth',tint(red,.716),a,c,b);m.face('cloth',tint(wine,1.14),a,d,c)}
    if(!j)for(let edge of [0,10]){
      m.tube('brass',BRASS,p(i,edge),p(i+1,edge),.014,6)
      m.tube('cloth',cream,p(i,edge===0?.29:9.71,.009),p(i+1,edge===0?.29:9.71,.009),.005,4)
    }
  }
  for(let i=-12;i<=12;i+=24)for(let j=0;j<10;j++)m.tube('brass',BRASS,p(i,j),p(i,j+1),.016,6)
}
function curtain(m,x,z,w,d){
  const p=(i,j)=>{
    const f=i/10,t=j/9,bulge=.82*t*t*t+.157*(1-t)
    const reach=.091+bulge*f,fold=(.064+.021*t)*sin(i*2.101+j*.041)
    return [x+w*reach+d*fold,.376+t*1.985,z+d*reach+w*fold]
  }
  for(let i=0;i<10;i++)for(let j=0;j<9;j++){
    const a=p(i,j),b=p(i,j+1),c=p(i+1,j+1),e=p(i+1,j)
    m.face('cloth',i===9?BRASS:tint(mist,.645+.197*cos(i*2)),a,b,c,e)
    if(j===3||j===0)m.tube('brass',BRASS,a,e,j===0?.014:.034,5)
  }
  const q=p(10,3),b=[q[0],q[1]-.28,q[2]]
  m.tube('brass',BRASS,q,b,.013)
  m.tube('cloth',GILT,b,[b[0],b[1]-.125,b[2]],.027,8,.047)
}
function mattress(m){
  for(let s of [-1,1]){
    for(let k of [-1,1]){
      const x=s*1.009,z=k*1.396
      m.turn('oak',PINE,x,0,z,[[0,.132],[.22,.132,BRASS],[.254,.111],[.442,.102,BRASS],[.505,.124],[.757,.088],[1.185,.074,BRASS],[1.23,.082],[1.69,.074],[2.306,.092,BRASS],[2.363,.114],[2.518,.089,BRASS],[2.552,.119,BRASS],[2.677,0]],8,PI/8)
      curtain(m,x,z,-s,0)
      if(k>0)curtain(m,x,z,0,-k)
    }
    m.block('oak',PINE,0,.317,s*1.396,1.931,.284,.131,.026)
    m.block('oak',PINE,s*.947,.338,0,.134,.246,2.723,.019)
    for(let i=0;i<7;i++){
      let x=(i-3)*.221
      m.block('brass',BRASS,x,.318,1.469*s,.062,.073,.014,.013)
    }
    m.at(s*.414,.66,.871,-s*.071,()=>{
      m.block('cloth',sheet,0,.115,0,.778,.252,.665,.125)
      m.block('cloth',cream,0,.129,0,.788,.031,.671,.025)
    })
    for(let i=0;i<16;i++){
      const p=k=>[s*1.015,2.274+.121*cos(k*PI*.375),1.4-k*.175],q=k=>[s*1.015,2.487,1.4-k*.175]
      m.face('cloth',mist,p(i),p(i+1),q(i+1),q(i));m.tube('brass',BRASS,p(i),p(i+1),.019,5)
    }
  }
  for(let i=0;i<16;i++){
    const p=k=>[-1.015+k*.127,2.274+.097*cos(k*PI*.25),-1.426],q=k=>[-1.015+k*.127,2.487,-1.426]
    m.face('cloth',mist,p(i),p(i+1),q(i+1),q(i));m.tube('brass',BRASS,p(i),p(i+1),.019,5)
  }
  m.block('cloth',dark,0,2.456,0,2.128,.076,2.894,.014)
  m.block('oak',OAK,0,.462,0,1.937,.17,2.78,.023)
  m.block('cloth',cream,0,.549,0,1.843,.226,2.693,.072)
  m.block('cloth',sheet,0,.617,.359,1.836,.173,.797,.071)
  m.block('cloth',sheet,0,.599,-1.233,1.823,.159,.196,.069)
  for(let i=-4;i<=4;i++){
    const h=1.951-.143*Math.abs(i)
    m.block('oak',tint(PINE,.91+.133*m.rng()),i*.212,h*.5,1.366,.211,h,.129,.019)
  }
  m.at(0,1.32,1.269,PI,()=>star(m,0,0,0,.287))
  quilt(m)
}
function threshold(m){
  // The original nave opens to the south. Block out spandrels over both faces.
  const r=2.366,h=2.387,y=2.352,wall=0x897970
  for(let s of [-1,1]){
    m.block('oak',PINE,s*2.478,y*.5,13.39,.36,y,1.093,.024)
    for(let v of [.164,1.948,y-.072])m.block('brass',BRASS,s*2.478,v,13.39,.429,.17,1.129,.024)
    for(let i=0;i<9;i++){
      const p=(j,z)=>[s*(cos(j*1.12/9)-cos(1.12))/(1-cos(1.12))*r,y+h*sin(j*1.12/9)/sin(1.12),z]
      for(let z of [13.041,13.724]){
        let a=p(i,z),b=p(i+1,z)
        m.face('cloth',wall,a,b,[b[0],4.741,z],[a[0],4.741,z])
      }
    }
    m.block('brass',DARK,s*2.78,2.093,12.847,.121,.182,.491)
    garland(m,s*2.78,2.153,12.708,.637)
  }
  archZ(m,'oak',PINE,0,y,13.899,r,h,.296,1.048)
  archZ(m,'brass',BRASS,0,y,13.933,r-.061,h-.061,.061,1.086)
  m.at(0,5.037,12.794,PI,()=>star(m,0,0,0,.269))
  m.block('oak',OAK,0,.003,13.117,4.573,.052,.663,.016)
  for(let z of [12.875,13.40])m.block('brass',BRASS,0,.029,z,4.53,.016,.024)
}
export function quarters(m){
  threshold(m)
  m.block('stone',0x8c7563,0,3.7,22.692,13.6,7.4,.568)
  for(let i=-14;i<14;i++){
    const x=i*.468+.234
    for(let j=0;j<3;j++)m.block('oak',tint(0x96674b,.837+.28*m.rng()),x,-.086,14.973+j*3,.464,.213,2.996,.009)
  }
  for(let s of [-1,1]){
    m.block('stone',0x816854,s*6.846,3.422,18,.588,6.844,9.72)
    for(let j=0;j<11;j++){
      let x=j*.633
      m.block('oak',tint(PINE,.823+.467*m.rng()),s*x,6.768-.414*x,18,.632,.401,9.55)
    }
    for(let z of [14.06,16.056,18.64,21.976]){
      m.block('oak',OAK,s*6.427,2.054,z,.22,4.109,.23,.016)
      m.beam('oak',OAK,[s*6.491,3.869,z],[0,6.589,z],.398,.291)
      if(s>0||z!==18.64)m.beam('oak',PINE,[s*6.49,2.063,z],[s*4.59,4.659,z],.262,.227)
    }
    for(let y of [.239,1.04,3.803]){
      m.block('oak',OAK,6.442*s,y,18,.169,.167,8.537,.013)
      m.block('oak',PINE,3.24*s,y,22.249,6.485,.173,.221,.018)
      m.block('oak',PINE,4.522*s,y,13.781,3.64,.162,.151,.017)
    }
    for(let x of [1.746,4.372,6.17])m.block('oak',OAK,x*s,2.221,22.22,.166,4.438,.211,.017)
  }
  m.at(0,0,22.122,PI,()=>{
    for(let s of [-1,1]){
      lancet(m,.768*s,1.336,0,.536,2.841)
      ivy(m,1.596*s,4.225,.161,0,2.609,4)
    }
    ivy(m,.256,4.641,.086,0,.716,9)
  })
  m.light(0,2.56,21.513,15,0x65d5ff,6)
  prayerMat(m)
  m.finish('The south loft',false)
  m.at(2.72,.021,20.412,0,()=>mattress(m))
  m.at(.953,.021,21.659,PI,()=>{
    bench(m,0,0,.939,.876,.716)
    garland(m,.213,.716,-.184,.693)
    ledger(m,-.057,.716,.167,.864)
    bottle(m,-.342,.716,-.191,.612)
  })
  m.at(-2.947,.021,21.522,PI,()=>{
    bench(m,0,0,3.006,1.024,.842,-1)
    books(m,-.62,.854,-.343,1.493)
    ledger(m,.167,.864,.191)
    bottle(m,.956,.844,-.102)
    candles(m,-1.146,.844,-.051,5,.873)
    bench(m,.156,.829,.644,.476,.419)
    m.block('cloth',wine,.157,.461,.829,.627,.094,.44,.034)
    m.light(-1,1.496,.365,11)
    for(let i=0;i<2;i++){
      const y=1.511+i*.62
      m.block('oak',PINE,0,y,-.286,2.737,.125,.433,.031)
      books(m,-1.271,y+.066,-.218,2.117)
      bottle(m,1.066,y+.066,-.221,.891)
    }
  })
  m.at(-6.234,.022,18.32,PI/2,()=>firebox(m))
  m.at(6.085,.022,16.303,-PI/2,()=>{
    m.block('oak',OAK,0,1.153,0,2.548,2.308,.82,.043)
    for(let s of [-1,1]){
      m.block('oak',PINE,s*.617,1.147,.427,1.202,2.159,.164,.039)
      m.block('oak',OAK,s*.617,1.208,.51,.922,1.828,.062,.018)
      star(m,s*.617,1.472,.562,.122)
      m.ring('brass',BRASS,s*.238,.922,.572,.069,.015)
    }
    m.block('oak',PINE,0,2.328,.053,2.753,.156,1.029,.042)
    ivy(m,.994,2.491,.521,0,1.129,4)
  })
  hearthDetails(m)
  m.light(.227,3.317,18.615,29,0xffc085,8)
  m.finish('Mara’s quarters')
}
