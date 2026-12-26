import {PI,TAU,sin,cos,tint,BRASS,GILT,STONE,IRON,DARK,TEAL,OAK,PINE} from './stone.js'
import {candles} from './flame.js'
const leafColors=[0x305130,0x54753b,0x7e9b48,0x467142,0x8d9d55]
export function ivy(m,x,y,z,yaw=0,length=2,density=6){
  m.at(x,y,z,yaw,()=>{
    for(let i=0;i<density;i++){
      let h=length*(.278+.722*m.rng()),n=Math.ceil(h/.14),u=(i-density*.5)*.17
      let p=[u,0,.01]
      for(let j=0;j<n;j++){
        let k=j/n,v=k*h,X=u+sin(k*7+i)*.105,Y=-v,Z=.072+.089*sin(i*1.45+k*4.731)
        const q=[X,Y,Z],s=j%2===0?-1:1
        m.tube('cloth',0x46532e,p,q,.009,3)
        const c=leafColors[Math.floor(leafColors.length*m.rng())],d=.156*(.72+.7*m.rng())*(1-.38*k)
        const A=[X+.14*s*d,Y+.22*d,Z+.17*d],B=[X+.798*d*s,Y-.139*d,Z+d*.321],C=[X+.863*s*d,Y-d*.933,Z+d*.601],D=[X+.17*s*d,Y-.72*d,Z+.376*d]
        m.face('cloth',c,A,B,C)
        m.face('cloth',tint(c,.56),A,C,D)
        p=q
      }
    }
  })
}
function shield(m,x,y,z,s=1,c=0x32686b){
  m.at(x,y,z,0,()=>{
    for(let side of [-1,1]){
      const a=[0,.457*s,.106],b=[side*.346*s,.297*s,.017],d=[side*.321*s,-.09*s,.014],p=[0,-.493*s,.152]
      m.face('cloth',tint(c,side===1?1.2:.72),a,b,d,p)
      for(const [u,v] of [[a,b],[b,d],[d,p]])m.tube('brass',BRASS,u,v,.023*s,5)
    }
    m.ring('brass',BRASS,0,.053,.135,.149*s,.023*s,'z',14,5)
    m.beam('brass',BRASS,[0,-.3*s,.154],[0,.277*s,.154],.031)
    for(let sgn of [-1,1]){
      const a=sgn*.55
      m.beam('brass',IRON,[a*s,.613*s,-.11],[-a*s,-.709*s,-.11],.093,.045)
      m.beam('brass',BRASS,[a*.425*s,.528*s,-.09],[a*.887*s,.319*s,-.09],.074,.055)
      m.ball('brass',BRASS,a*s,.613*s,-.11,.054*s)
    }
  })
}
function dipper(m,x,y,z,t){
  m.ring('brass',0x936138,x,y,z,.045,.017,'z',9,4)
  m.block('oak',PINE,x,y-.271,z,.054,.531,.052)
  m.tube('brass',0xb26c43,[x,y-.545,z-.036],[x,y-.545,z+.084],.19*t,10,.21*t)
  m.block('brass',0x855039,x,y-.545,z+.016,.042,.18,.037)
  m.ring('brass',BRASS,x,y-.545,z+.084,.20*t,.012,'z',10,4)
  m.tube('brass',0x79503b,[x,y-.545,z+.041],[x,y-.545,z+.081],.182*t,10,.001)
}
function banner(m,x,y,z,c){
  m.block('oak',OAK,x,y,z,1.324,.065,.069)
  m.face('cloth',c,[x-.564,y,z],[x-.564,y-1.635,z+.116],[x+.564,y-1.635,z+.116],[x+.564,y,z])
  m.face('cloth',c,[x-.564,y-1.635,z+.116],[x,y-2.137,z+.161],[x+.564,y-1.635,z+.116])
  for(let side of [-1,1]){
    m.tube('brass',BRASS,[x+side*.536,y-.018,z+.012],[x+side*.536,y-1.63,z+.13],.017,4)
    m.tube('brass',BRASS,[x+side*.536,y-1.623,z+.13],[x,y-2.1,z+.175],.017,4)
  }
  m.ring('brass',BRASS,x,y-.854,z+.142,.298,.032,'z',18,5)
  m.beam('brass',BRASS,[x,y-.105,z+.14],[x,y-1.543,z+.14],.046)
}
function partition(m,job,shade){
  for(let y of [.17,.803,1.071,3.565,4.704])m.block('oak',y>2?PINE:OAK,0,y,0,7,.156,.166,.019)
  for(let x of [-2.922,-1.451,1.451,2.922])m.block('oak',OAK,x,2.947,0,.22,5.89,.21,.015)
  for(let i=-13;i<=13;i++){
    m.block('oak',tint(PINE,.588+m.rng()*.382),i*.253,.582,-.012,.241,.857,.081)
  }
  for(let i of [-1,1]) {
    m.beam('oak',OAK,[i*2.934,2.921,.03],[i*.478,4.682,.038],.166,.149)
    m.block('brass',BRASS,i*2.925,2.832,.012,.24,.149,.249)
    m.block('oak',PINE,i*2.127,1.546,.159,1.205,.086,.284,.013)
    candles(m,i*2.131,1.592,.175,3,.744)
  }
  if(job==='smith'||job==='trainee')shield(m,0,2.184,.2,1.564,shade)
  else if(job==='reader'){
    m.block('oak',OAK,0,2.185,.053,2.143,1.68,.132)
    m.block('cloth',0xd5b683,0,2.185,.135,1.984,1.531,.016)
    // A chart of the old tow-routes and one missing slip.
    for(let i=0;i<12;i++){
      let a=i*.61
      let x=.745*cos(a),y=2.2+.614*sin(2*a)
      m.tube('oak',DARK,[x,y,.147],[.681*cos(a+.61),2.246+.583*sin(2*(a+.61)),.147],.008,4)
      m.ball('brass',i===5?0x983625:BRASS,x,y,.155,.032,.034,5)
    }
  }else if(job==='cook'){
    m.block('oak',OAK,0,2.785,.156,2.584,.079,.167)
    for(let i=-2;i<=2;i++)dipper(m,i*.478,2.763,.192,.611+m.rng()*.53)
  }else banner(m,0,3.515,.13,shade)
  ivy(m,.756,3.633,.186,0,1.097,4)
}
function cupboard(m,x,z,yaw,w=2.715){
  m.at(x,0,z,yaw,()=>{
    m.block('oak',OAK,0,.39,0,w,.786,.655,.034)
    m.block('oak',PINE,0,.816,0,w+.107,.101,.713,.016)
    for(let i of [-1,1]){
      m.block('oak',PINE,i*w*.248,.426,.342,w*.45,.548,.026)
      m.block('oak',OAK,i*w*.248,.426,.359,w*.39,.473,.013)
      m.ball('brass',BRASS,i*.159,.475,.391,.043)
    }
  })
}
export function wares(m){
  for(let s of [-1,1]){
    for(let k of [-1,1]){
      const job=s<0?k<0?'reader':'cook':k<0?'smith':'trainee'
      m.at(s*13.5,0,k*2.153,k<0?PI:0,()=>partition(m,job,0x264657))
      m.at(s*13.5,0,k*10.847,k>0?PI:0,()=>partition(m,job,0x65374b))
      for(let j of [-1,1])m.beam('oak',OAK,[s*10.281,3.351,k*6.5+3.622*j],[s*13.245,5.849,k*6.5+3.622*j],.235)
      ivy(m,s*9.435,4.839,k*3.914,-s*PI*.5,1.963,8)
      ivy(m,s*9.477,4.939,k*9.335,-s*PI*.5,2.823,7)
    }
    ivy(m,s*6.612,8.926,-12.349,0,2.84,8)
    m.block('oak',OAK,s*4.413,4.379,12.699,.357,8.555,.378,.021)
    m.at(s*3.126,0,12.467,PI,()=>banner(m,0,4.485,0,TEAL))
  }
  for(let j of [-1,1]) {
    cupboard(m,-15.654,6.5+j*1.914,PI*.5,3.691)
    m.block('oak',PINE,-15.701,1.67,6.5+j*3.722,.159,3.215,.157,.02)
    m.block('oak',PINE,-15.701,1.67,6.5+j*.542,.159,3.215,.157,.02)
    m.block('oak',OAK,16.721,1.565,6.5+j*2.304,.183,3.127,.169,.02)
    m.block('oak',PINE,16.651,3.167,6.5,.234,.165,5.224)
  }
  for(let i=-1;i<=1;i++)m.block('brass',IRON,-13.378,.555,6.5+i*.219,.711,.046,.043)
  m.finish('Shelf hooks and green shoots')
}
