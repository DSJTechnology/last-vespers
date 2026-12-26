import * as T from 'three'
import {Mason,PI,TAU,sin,cos,tint,lerp,BRASS,GILT,STONE,IRON,DARK,TEAL,OAK,PINE} from './stone.js'
import {candles,fire} from './flame.js'
export function archZ(m,mat,c,x,y,z,w,h,t,d,n=9){
  // Two-centred vaults. The paired arcs meet at a cusp and become vertical
  // at the spring, allowing a continuous fillet down the shaft.
  for(const side of [-1,1]){
    let low=[x+side*w,y,z],outer=[x+side*(w+t),y,z]
    function sideArc(s){
      let a=s*1.12
      return [(cos(a)-cos(1.12))/(1-cos(1.12)),sin(a)/sin(1.12)]
    }
    for(let i=1;i<=n;i++){
      const [u,v]=sideArc(i/n)
      const hi=[x+side*w*u,y+h*v,z],rim=[x+side*(w+t)*u,y+(h+t)*v,z]
      const back=p=>[p[0],p[1],z-d]
      const face=(a,b,f,g,k=1)=>side<0?m.face(mat,c,a,b,f,g,k):m.face(mat,c,g,f,b,a,k)
      face(low,hi,rim,outer)
      face(back(outer),back(rim),back(hi),back(low),.89)
      face(outer,rim,back(rim),back(outer))
      face(back(low),back(hi),hi,low,.74)
      low=hi;outer=rim
    }
  }
}
export function lancet(m,x,y,z,w,h,main=false) {
  const sky=tint(0xffdd91,1.27),colours=[tint(0x48a1a7,1.29),tint(0x197889,1.14),tint(0xa0d7cb,1.09),sky]
  const head=w*1.55,base=y+h-head,r=w*.414,cy=base-w*.47,K=main?1:.6
  m.block('shine',colours[1],x,(y+base)*.5,z,w*2,base-y,.06)
  const q=8,lead=0x52372b
  for(const side of [-1,1]){
    for(let i=0;i<q;i++){
      let u=i*1.12/q,v=(i+1)*1.12/q
      const point=a=>[x+w*side*(cos(a)-cos(1.12))/(1-cos(1.12)),base+head*sin(a)/sin(1.12),z+.055]
      m.face('shine',colours[1],[x,base,z+.055],point(u),point(v))
    }
    const x0=x+w*side
    // Diamond tracery at the crown and a staggered run of glass beneath.
    for(let k=0;k<3;k++){
      const a=k*.203+.019
      const A=[x+w*side*a,cy+.393*w,z+.104],B=[x+w*side*(a+.19),cy+.792*w,z+.104],C=[x+w*side*a,y+h-w*(.119+1.676*a),z+.102]
      m.face('shine',colours[k===0?3:k===1?2:0],A,B,C)
      m.tube('brass',lead,B,C,.015*K,5)
      m.tube('brass',lead,C,A,.015*K,5)
    }
    for(let i=0;i<4;i++){
      const x1=x+w*side*i/4,x2=x+w*side*(i+1)/4
      const curve=(xval)=>cy-.52*w-(Math.abs(xval-x)/w-.52)**2*w
      m.face('shine',colours[(i+1)%3],[x1,y,z+.075],[x2,y,z+.075],[x2,curve(x2),z+.075],[x1,curve(x1),z+.075])
      m.tube('brass',0x644126,[x1,y,z+.09],[x1,curve(x1),z+.09],.018*K,4)
      const top=Math.min(curve(x1),curve(x2))
      const steps=Math.max(2,Math.ceil((top-y)/(.529*w)))
      for(let j=0;j<steps;j++){
        const low=lerp(y,top,j/steps),up=lerp(y,top,(j+1)/steps)
        const a=[(x1+x2)*.5,low,z+.087],b=[x2,(low+up)*.5,z+.087],c=[(x1+x2)*.5,up,z+.087],d=[x1,(low+up)*.5,z+.087]
        m.face('shine',tint(colours[(3+j+i*3)%4],.764+.171*cos(j*2+i)),a,b,c,d)
        let k=(i+j)%3===0?BRASS:lead
        for(let [P,Q] of [[a,b],[b,c],[c,d],[d,a]])m.tube('brass',k,P,Q,.012*K,4)
      }
    }
    m.block('stone',0x8b8178,x0+side*.155*K,(y+base)/2,z+.02,.32*K,base-y,.48,.033)
    m.block('brass',BRASS,x0,(y+base)/2,z+.113,.082*K,base-y,.11)
    for(const k of [-1,1]){
      const a=[x+k*w*.26,cy+side*r*.72,z+.122],b=[x+k*w*.97,cy+side*w*1.02,z+.122],mid=[x+k*w*.74,cy+side*w*.44,z+.122]
      m.face('shine',sky,a,mid,b)
      m.tube('brass',BRASS,a,mid,.042*K)
      m.tube('brass',BRASS,b,mid,.042*K)
      m.tube('brass',BRASS,a,b,.032*K)
    }
    m.beam('brass',DARK,[x0,cy,z+.113],[x,cy,z+.113],.068*K)
  }
  archZ(m,'stone',0x8b8178,x,base,z+.257,w,head,.31*K,.48)
  archZ(m,'brass',BRASS,x,base,z+.239,w-.064*K,head-.064*K,.07*K,.122)
  m.block('stone',0x9d907d,x,y,z+.07,w*2+.92*K,.19*K,.72,.025)
  m.tube('brass',DARK,[x,y,z+.13],[x,y+h,z+.13],.039*K,6)
  for(let i=0;i<24;i++){
    const a=TAU*i/24,b=TAU*(i+1)/24
    m.face('shine',tint(i%2?0xe7cb8f:0xffefb9,1.216),[x,cy,z+.175],[x+r*cos(a),cy+r*sin(a),z+.175],[x+r*cos(b),cy+r*sin(b),z+.175])
  }
  m.ring('brass',BRASS,x,cy,z+.198,r,.077*K,'z',30,6)
  m.ring('brass',BRASS,x,cy,z+.202,r*.711,.026*K,'z',20,5)
  m.turn('brass',GILT,x,cy,z+.216,[[-r*.648,0],[0,r*.234],[r*.648,0]],5)
  for(let s of [-1,1])m.tube('brass',BRASS,[x,cy,z+.195],[x+s*r*.594,cy,z+.195],.026*K,4)
  m.ring('brass',0x74502d,x,cy,z+.188,r+.1*K,.039*K,'z',30,4)
  m.sprite(x,cy,z+.45,w*2.8,0,0x81e6ff,.185)
}
export function portal(m){
  const w=1.81,h=3.4,z=.26
  const oak=0x533229
  m.block('oak',0x382016,0,1.726,z-.036,3.619,3.457,.062)
  for(let i=-8;i<8;i++){
    let a=i*w/8,b=(i+1)*w/8
    let top=x=>h+1.772*Math.sqrt(Math.max(0,1-(Math.abs(x/w)*.564+.436)**2))/.899
    const c=tint(oak,.82+.36*m.rng())
    m.face('oak',c,[a+.004,0,z],[b-.004,0,z],[b-.004,top(b),z],[a+.004,top(a),z])
  }
  for(const s of [-1,1]){
    m.block('stone',0x8c8177,s*(w+.28),h/2,z-.08,.56,h,.67,.049)
    for(const y of [.18,h-.11]){
      m.block('stone',0x877869,s*(w+.28),y,z-.06,.71,.285,.81,.045)
      m.block('brass',BRASS,s*(w+.28),y+.14,z-.06,.73,.042,.84)
    }
    m.block('oak',DARK,s*(w-.069),h/2,z+.052,.15,h,.14,.019)
    m.block('brass',BRASS,s*.056,h*.746,z+.05,.048,h*1.48,.08)
    for(const y of [.74,2.22,3.17]){
      m.block('brass',0x855d34,s*(w-.34),y,z+.104,.68,.139,.09,.013)
      m.block('brass',BRASS,s*(w-.34),y+.059,z+.16,.68,.031,.029)
      m.block('brass',BRASS,s*(w-.059),y,z+.134,.14,.328,.165,.022)
      for(const a of [w-.11,w-.38,w-.609])m.ball('brass',GILT,s*a,y,z+.163,.04,.04,5)
    }
    m.ring('brass',BRASS,s*.234,1.59,z+.216,.119,.025,'z',14)
    m.ball('brass',GILT,s*.234,1.73,z+.183,.066)
  }
  archZ(m,'stone',0xaba08d,0,h,z+.25,w,1.76,.54,.7,15)
  archZ(m,'stone',0x736556,0,h,z+.29,w+.113,1.879,.241,.14,15)
  archZ(m,'brass',BRASS,0,h,z+.309,w+.1,1.85,.034,.095,14)
  archZ(m,'oak',DARK,0,h,z+.12,w-.139,1.63,.148,.16,14)
  for(let side of [-1,1]){
    // A rubbed kick plate, rows of rivets and two raised inset leaves.
    m.block('oak',0x4b3125,side*.896,.291,z+.043,1.448,.462,.084,.022)
    for(let i=0;i<6;i++)m.ball('brass',BRASS,side*(.253+i*.252),.29,z+.096,.038,.034,5)
    for(let k of [.259,.798,1.406]){
      m.block('oak',0x845b33,side*k,2.056,z+.023,.027,3.592-1.08*k,.026)
      m.block('oak',0x462b26,side*(k+.031),2.056,z+.021,.018,3.592-1.08*k,.025)
    }
    m.block('brass',BRASS,side*1.364,2.22,z+.129,.627,.087,.16,.02)
  }
  m.block('brass',BRASS,0,3.676,z+.129,.089,.966,.16,.019)
  m.block('brass',BRASS,0,1.013,z+.129,.089,.399,.16,.019)
  m.ring('brass',0x7b502c,0,2.22,z+.192,1.02,.123,'z',44,8)
  m.ring('brass',GILT,0,2.22,z+.259,1.02,.068,'z',44,7)
  for(let i=0;i<4;i++){
    let dx=sin(i*PI/2),dy=cos(i*PI/2)
    const pt=(k,p)=>[dx*k+dy*p,2.22+dy*k-dx*p,z+.294]
    m.beam('brass',BRASS,pt(.93,0),pt(1.224,0),.17,.147)
    const tip=pt(i?1.559:1.918,0),pivot=pt(1.31,0);pivot[2]+=.092
    if(i===0)for(let k of [-1,1])m.tube('brass',BRASS,pt(1.425,0),pt(1.273,k*.191),.038,6)
    m.face('brass',GILT,pt(1.267,-.159),tip,pivot)
    m.face('brass',BRASS,tip,pt(1.267,.159),pivot)
  }
  m.light(0,2.7,1.86,18,0xffc879,7)
}
export function chain(m,x,y,z,l,t=.096){
  const n=Math.max(2,Math.ceil(l/(t*2.17)))
  for(let i=0;i<n;i++)m.ring('brass',0x494040,x,y+(i+.5)*l/n,z,t*.82,t*.296,i%2?'x':'z',8,4,1.8)
}
export function bell(m,x,y,z,r,n=32,fixedClapper=true){
  // Hollow cast bronze. Lower lip and the fillets share a flared cross-section.
  const bronze=0x746144,patina=0x46706d,inner=0x413535
  const shape=[[0,.93,BRASS],[.023,1,BRASS],[.065,.997,bronze],[.17,.908,BRASS],[.192,.896,bronze],[.22,.85,patina],[.35,.771,patina],[.57,.71,patina],[.93,.635,patina],[1.15,.602,BRASS],[1.17,.621,bronze],[1.249,.621,BRASS],[1.269,.593,patina],[1.352,.532,bronze],[1.39,.313,BRASS],[1.44,.254,BRASS],[1.47,0]]
  m.turn('brass',bronze,x,y,z,shape.map(([h,w,c])=>[h*r,w*r,c]),n)
  m.turn('brass',inner,x,y,z,[[1.346*r,0],[1.266*r,.492*r],[.461*r,.595*r],[.12*r,.79*r],[0,.892*r,GILT],[0,.93*r]],n)
  m.ring('brass',bronze,x,y+1.53*r,z,.18*r,.055*r,'z',12,5)
  if(fixedClapper){
    m.turn('brass',IRON,x,y,z,[[.006*r,.037*r],[1.374*r,.045*r]],8)
    m.ball('brass',bronze,x,y-.049*r,z,.116*r,.133*r)
  }
  if(r>.75){
    function pt(a,t,bias=0){
      const radius=(t>.57?.71-(t-.57)*.196:.71+(.57-t)*.31)+.011+bias
      return [x+r*radius*sin(a),y+t*r,z+r*radius*cos(a)]
    }
    for(let i=0;i<10;i++){
      const a=i*TAU/10
      for(const s of [-1,1]){
        let P=pt(a+s*.314,.349)
        for(const [ang,h] of [[.291,.62],[.246,.81],[.133,.94],[0,1.016]]){
          let Q=pt(a+s*ang,h)
          m.tube('brass',BRASS,P,Q,.019*r,5)
          P=Q
        }
        m.tube('brass',BRASS,pt(a,.49),pt(a+s*.085,.606),.013*r,4)
      }
      m.tube('brass',BRASS,pt(a,.365),pt(a,.771),.011*r,4)
      m.ball('brass',GILT,...pt(a,.79),.024*r,.046*r,5)
    }
    m.ring('brass',BRASS,x,y+.345*r,z,.778*r,.014*r,'y',n,4)
  }
}
export function brazier(m,x,y,z) {
  m.block('stone',0x73747a,x,y+.452,z,1.1,.90,1.1,.044)
  for(const [h,w,t] of [[.119,1.39,.233],[.272,1.198,.11],[.88,1.214,.106],[.996,1.297,.145]])
    m.block('stone',0x838086,x,y+h,z,w,t,w,.023)
  m.turn('brass',IRON,x,y+1.07,z,[[0,.42,BRASS],[.07,.42,DARK],[.148,.299,BRASS],[.2,.299,IRON],[.29,.247,IRON],[.52,.32,IRON],[.784,.555,GILT],[.841,.564,BRASS],[.859,.485,DARK],[.58,0]],16)
  for(let i=0;i<10;i++){
    const a=i*TAU/10
    const pt=(s,r,h)=>[x+sin(a+s)*r,y+1.07+h,z+cos(a+s)*r]
    for(const side of [-1,1]){
      m.tube('brass',BRASS,pt(side*.314,.258,.295),pt(side*.275,.36,.58),.03)
      m.tube('brass',BRASS,pt(side*.275,.36,.58),pt(0,.548,.788),.027)
    }
  }
  fire(m,x,y+1.956,z,.432)
  m.light(x,y+2.22,z,52,0xff963f,12)
}

// Free the sung bells from the masonry. The clapper hangs from its own
// pivot, crosses the mouth late and settles before the bronze body does.
export function suspended(m,x,y,z,r,n=24){
  const pivot=new T.Group(),shell=new T.Group(),tongue=new T.Group()
  const [X,Y,Z]=m.p([x,y,z])
  pivot.position.set(X,Y+1.538*r,Z)
  pivot.name='Peal'
  pivot.rotation.y=Math.atan2(m.fr[4],m.fr[3])+.241
  m.root.add(pivot);pivot.add(shell,tongue)
  let alloys=m.mats
  if(Z< -31&&Z> -58){
    // Raking light follows the flared rim as it swings over the channel.
    const brass=m.mats.brass.clone()
    brass.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        float rake=pow(max(.0,dot(normal,normalize(vec3(.98,.19,.16)))),6.);
        outgoingLight+=vec3(1.311,.494,.163)*(.891*grazing+.269*rake);
        #include <opaque_fragment>
      `)
    }
    alloys={...m.mats,brass}
  }
  const alloy=new Mason(shell,alloys,[],[])
  bell(alloy,0,-1.538*r,0,r,n,false);alloy.finish('Bronze')
  const iron=new Mason(tongue,m.mats,[],[])
  iron.turn('brass',IRON,0,0,0,[[-1.551*r,.038*r],[-.229*r,.045*r]],9)
  iron.ball('brass',0x785b3b,0,-1.587*r,0,.11*r,.142*r,12)
  iron.finish('Clapper')
  const gleam=new T.Mesh(new T.TorusGeometry(.988*r,.024*r,5,n),
    new T.MeshBasicMaterial({color:0xffdb83,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}))
  gleam.rotation.x=PI*.5;gleam.position.y=-1.468*r;shell.add(gleam)
  const seed=X*.174+Z*.593,speed=Math.sqrt(9.81/(.879*r)),fall=.34+speed*.081
  m.pivots.push((time,player,hit,flags)=>{
    const d=(X-player.x)**2+(Z-player.z)**2
    pivot.visible=d<12100
    if(!pivot.visible)return
    let t=time-hit-Math.sqrt(d)*.0036
    const response=t<.0||t>9||d>2601?0:Math.exp(-t*fall)
    const impact=Math.max(0,t),cycle=speed*impact*1.821
    const breeze=.008*sin(seed+time*speed*.387)
    shell.rotation.z=breeze+.231*response*sin(cycle)
    tongue.rotation.z=breeze*.6-.398*response*sin(cycle*1.186)
    gleam.material.opacity=.926*response*Math.pow(Math.abs(sin(cycle*1.09)),6)
    gleam.visible=gleam.material.opacity>.008
  })
}
