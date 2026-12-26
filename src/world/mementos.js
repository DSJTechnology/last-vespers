import * as T from 'three'
import {PI,TAU,sin,cos,tint,BRASS,GILT,DARK,IRON,TEAL,PINE,Mason} from './stone.js'
import {bell} from './arcade.js'
import {plate} from './supper.js'

function item(root,light,name,draw) {
  const obj=new T.Group();obj.name=name
  const m=new Mason(obj,light.mats,[],[])
  draw(m);m.finish(name,false)
  root.add(obj)
  return obj
}
function handbell(m,x,y,z,s){
  m.at(x,y,z,0,()=>{
    bell(m,0,0,0,s,20)
    for(let i=0;i<8;i++){
      const a=i*TAU/8
      const p=(k,h,r)=>[r*s*sin(a+k),h*s,r*s*cos(a+k)]
      for(let j of [-1,1])m.tube('brass',GILT,p(j*.384,.326,.816),p(0,.935,.671),s*.038,4)
    }
    m.turn('oak',PINE,0,0,0,[[1.39*s,.167*s],[2.17*s,.119*s],[2.32*s,.18*s],[2.39*s,0]],9)
    m.ring('brass',BRASS,0,2.315*s,0,.201*s,.061*s,'z',9,4)
    m.ring('cloth',0xe1372f,0,2.057*s,0,.18*s,.086*s,'y',10,4)
    for(let j of [-1,1]){
      const p=[0,s*2.067,.098*s],q=[s*.746*j,s*2.324,s*.144]
      m.beam('cloth',0xe9322f,p,q,.12*s)
      m.beam('cloth',0xcd1526,q,[s*.654*j,s*1.889,s*.173],.133*s)
      m.beam('cloth',0xd11b38,[s*.654*j,s*1.889,s*.173],p,.119*s)
    }
  })
}
function veil(root,time){
  const gl=new T.ShaderMaterial({
    uniforms:{time},transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`varying vec2 circle;
    void main(){circle=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float time;varying vec2 circle;
    void main(){
      float d=length(circle),a=atan(circle.y,circle.x);
      float ring=1.-smoothstep(.015,.092,abs(d-.735));
      float edge=1.-smoothstep(.66,.94,d);
      float glint=pow(.5+.5*sin(a*14.+time*3.),4.);
      float mist=(.4+.6*abs(sin(d*22.+time+a*3.)))*.14*edge;
      float arc=smoothstep(.72,.75,d)*(1.-smoothstep(.75,.815,d));
      float spiral=sin(7.*a+time*.88-d*11.);
      vec2 v=vec2(circle.x,circle.y*.869);
      float seam=abs(abs(fract(v.x*4.3)-.5)+abs(fract(v.y*4.3+.05)-.5)-.5);
      float lattice=1.-smoothstep(.014,.049,seam);
      vec3 glass=mix(vec3(.026,.071,.099),vec3(.037,.329,.372),.38+.34*spiral+.28*cos(a*11.-d*12.-time*.463));
      glass+=vec3(.63,.417,.135)*.264*lattice;
      float spokes=smoothstep(.99,1.,cos(a*8.-time*.279));
      float brace=(1.-smoothstep(.001,.018,abs(d-.441)))+spokes*smoothstep(.441,.463,d);
      float star=(1.-smoothstep(.02,.204,length(circle*vec2(.51,2.14))))+(1.-smoothstep(.02,.254,length(circle*vec2(2.31,.59))));
      glass+=vec3(.191,.748,.693)*mist+vec3(1.,.594,.226)*brace*.611;
      glass+=vec3(.867,1.217,1.034)*star;
      vec3 col=glass+vec3(.722,1.19,1.)*ring*(.65+glint)+vec3(.11,.61,.625)*arc;
      gl_FragColor=vec4(col,(1.-smoothstep(.743,.837,d))*.899+edge*.044);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(4.25,4.25),gl)
  mesh.position.set(0,1.53,.026);root.add(mesh)
}
export function memories(root,light,hall){
  if(hall){
    const dinner=item(root,light,'Seven places',m=>{
      // Four places set on departure, three more laid while the party were out.
      plate(m,-5,.843,-9.282);plate(m,-5,.843,-9.958);plate(m,-6.849,.833,-9.947)
      m.turn('stone',0x316f85,-4.242,.843,-9.62,[[0,.137],[.041,.169],[.073,.186,GILT],[.083,.185,TEAL],[.084,.178],[.037,.151],[.037,0]],16)
      const x=-4.706,z=-9.62
      m.turn('stone',0xe4c788,x,.843,z,[[0,.158],[.027,.175],[.057,.184],[.066,.177],[.047,0]],16)
      for(let i=0;i<4;i++){
        const a=i*TAU/3,r=i===3?0:.092
        const X=x+sin(a)*r,Y=i===3?1.013:.936,Z=z+cos(a)*r
        m.ball('oak',0xc87f41,X,Y,Z,.085,.058,9)
        for(let j of [-1,1])m.tube('cloth',0xe4bb80,[X-.026,Y+.046,Z+.028*j],[X+.028,Y+.046,Z+.031*j],.009,5)
      }
    })
    const keepsake=item(root,light,'Lio’s handbell',m=>handbell(m,0,-.289,0,.147))
    keepsake.position.set(-4.242,1.17,-9.62)
    const lamp=item(root,light,'The empty place',m=>{
      m.turn('brass',TEAL,-4.242,.883,-9.62,[[0,.114],[.034,.127],[.075,.116],[.145,.159],[.161,.157,GILT],[.172,.128],[.163,0]],11)
      m.turn('shine',tint(0x64e8eb,2.1),-4.242,1.045,-9.62,[[.003,.014],[.051,.053],[.178,0]],6)
    })
    return (t,p,flags)=>{
      dinner.visible=!!flags.home
      keepsake.visible=!!flags.home&&!!flags.kept
      keepsake.position.set(-4.242,1.17,-9.62);keepsake.rotation.set(0,0,0)
      if(flags.lifted&&keepsake.visible){
        const {loc,bellPose,bellRing}=flags.lifted
        const u=T.MathUtils.smoothstep(bellPose,.083,.33)
        keepsake.position.lerp(bellPose<.3?new T.Vector3(-4.504,1.18,-9.99):loc,u);keepsake.position.y+=.106*Math.sin(u*Math.PI)
        keepsake.rotation.set(-bellRing*.71,.16*u,.053*u+bellRing*.21)
      }
      lamp.visible=!!flags.home&&!flags.kept
    }
  }
  const shrine=item(root,light,'The handbell cradle',m=>{
    for(let i of [-1,1]){
      m.ring('brass',BRASS,0,1.98,0,i>0?.858:.753,.052,i>0?'z':'x',29,5)
      m.tube('brass',BRASS,[i*.355,1.057,0],[i*.592,1.449,0],.038,5)
      for(let k=0;k<5;k++){
        const a=(k-2)*PI/6
        m.ball('brass',GILT,i*.855*cos(a),1.98+.855*sin(a),0,.064,.097,6)
      }
    }
    m.tube('cloth',0xbd2e29,[0,2.839,0],[0,2.387,0],.027)
  })
  shrine.position.set(56,0,-76);shrine.rotation.y=-PI*.5
  const relic=item(root,light,'Lio’s red cord',m=>{
    handbell(m,0,-.824,0,.305)
    for(let j of [-1,1]){
      m.beam('cloth',0xad1d22,[0,-.176,.096],[j*.385,-.326,.131],.074,.021)
      m.beam('cloth',0xda1b22,[j*.385,-.326,.131],[j*.364,-.653,.177],.086,.028)
      m.beam('cloth',0xe22d36,[j*.364,-.653,.177],[j*.442,-.987,.138],.092,.021)
    }
  })
  relic.position.set(56,2.442,-76);relic.rotation.y=-PI*.5
  const exit=item(root,light,'The road home',m=>{
    m.ring('brass',BRASS,0,1.531,0,1.62,.062,'z',46,7)
    m.ring('brass',GILT,0,1.531,0,1.49,.028,'z',46,5)
    m.ring('shine',tint(0xffd483,2.289),0,1.531,0,1.58,.016,'z',46,4)
    for(let i=0;i<16;i++){
      const a=i*TAU/16
      m.tube('brass',BRASS,[1.579*sin(a),1.53+1.579*cos(a),0],[1.857*sin(a),1.53+1.857*cos(a),0],.074,4,.009)
    }
  })
  exit.position.set(0,0,-333);veil(exit,light.time)
  const glow=new T.PointLight(0x8cdeff,0,5.33,2)
  root.add(glow)

  const shivers=new T.Group()
  const dropGeo=new T.OctahedronGeometry(.025), dropMat=new T.MeshBasicMaterial({color:0xffdf8a,transparent:true,depthWrite:false})
  for(let i=0;i<55;i++)shivers.add(new T.Mesh(dropGeo,dropMat))
  root.add(shivers)
  return (t,p,flags)=>{
    const age=flags.lift,wrap=flags.wrapped,moving=age!=null&&age<2.22
    const q=moving?T.MathUtils.smoothstep(age,.27,1.54):0
    relic.visible=!flags.relic||moving&&q<1
    relic.rotation.z=.115*sin(t*1.43)+q*(wrap?-.52:1.92)
    relic.position.set(56-(wrap?.68:.18)*q,2.442+(wrap?-.67:.82)*q,-76-(wrap?.88:0)*q)
    relic.scale.setScalar(1-q*q*q)
    shivers.visible=moving
    if(moving){
      const ageP=Math.min(1,age/2.22)
      dropMat.opacity=Math.sin(Math.PI*ageP)
      shivers.children.forEach((m,i)=>{
       const a=i*2.39+age*1.6,r=(.13+.055*(i%11))*(1+ageP)
       m.position.set(55.8+r*cos(a),1.91+ageP*(wrap?-.92:1.78)+.37*sin(a*1.52),-76+r*sin(a)-ageP*(wrap?1.19:0))
       m.scale.setScalar(.51+(i%5)*.21)
      })
    }
    exit.visible=!!flags.victory
    if(moving){
      glow.position.set(55.48,1.91,-76);glow.color.setHex(wrap?0xffc155:0x97edff);glow.intensity=13*Math.sin(Math.PI*age/2.22)
    }else if(exit.visible){
      glow.position.set(0,1.49,-332.214);glow.color.setHex(0x94ffe4);glow.intensity=22+1.833*sin(t*3.066)
    } else if(!flags.relic && p.x>22 && p.z> -100 && p.z< -50){
      glow.position.set(55.531,1.831,-76);glow.color.setHex(0xf79451);glow.intensity=3.16+.433*sin(t*2.132)
    } else glow.intensity=0

  }
}

// A reversible pressure latch. The ring seats at interaction range, with
// the indicator and hinge light retiring as soon as Mara steps away.
export function threshold(root,light,hall){
  const bolt=item(root,light,'Brass crossing',m=>{
    for(let i=0;i<4;i++){
      let a=i*PI*.5
      const pt=(r,d=0,z=0)=>[r*sin(a)+d*cos(a),r*cos(a)-d*sin(a),z]
      m.beam('brass',BRASS,pt(.216),pt(.992),.067,.067)
      m.tube('brass',BRASS,pt(.418),pt(.716),.053,6)
      const A=pt(.748,.119),B=pt(.962),C=pt(.748,-.119),D=pt(.622),P=pt(.786,0,.097)
      for(let [x,y] of [[A,B],[B,C],[C,D],[D,A]])m.face('brass',GILT,x,y,P)
    }
    m.ring('brass',BRASS,0,0,.032,.291,.043,'z',19,5)
    m.ring('brass',GILT,0,0,.076,.236,.015,'z',18,4)
    m.ball('brass',0x36696d,0,0,.073,.187,.189,11)
  })
  const gateZ=hall?-12.835:3.929,side=hall?1:-1
  bolt.position.set(0,2.22,gateZ+side*.647);bolt.rotation.y=hall?0:PI
  const lens=new T.PointLight(0x73e7ff,0,3.64,2)
  lens.position.set(0,2.223,gateZ+side*.953);root.add(lens)
  const material=new T.MeshBasicMaterial({color:0xabeaff,transparent:true,depthWrite:false,opacity:0,blending:T.AdditiveBlending})
  const beam=new T.Mesh(new T.PlaneGeometry(.046,4.66),material)
  beam.position.set(0,2.344,gateZ+side*.333);beam.rotation.y=hall?0:PI;root.add(beam)
  const gem=new T.Mesh(new T.OctahedronGeometry(.104),material)
  gem.scale.set(1,1.442,.841);gem.position.set(0,0,.256);bolt.add(gem)
  const ring=new T.Mesh(new T.TorusGeometry(.862,.01,5,38),material)
  ring.position.z=.075;bolt.add(ring)
  let phase=0
  return (t,p,dt)=>{
    const dist=Math.hypot(p.x,p.z-(hall?-11.9:3))
    const threshold=hall?3.15:2.4
    phase=T.MathUtils.damp(phase,1-T.MathUtils.smoothstep(dist,threshold-.38,threshold+.72),7,dt||1/60)
    bolt.rotation.z=phase*PI*.25
    material.opacity=phase*(.838+.096*sin(t*3.648))
    lens.intensity=phase*(4.697+.398*sin(t*2.184))
  }
}
