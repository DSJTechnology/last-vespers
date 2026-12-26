import * as T from 'three'
import {Mason,PI,TAU,sin,cos,tint,lerp,BRASS,GILT,rng} from './stone.js'

function solarWheel(root,light){
  const group=new T.Group()
  group.position.set(0,6.751,-352.648);root.add(group)
  group.name='Wheel of the returning hour'
  const metal=light.mats.brass.clone(),crystal=light.mats.shine.clone()
  const cut=new Mason(group,{metal,crystal},[],[],513)
  cut.ring('metal',0x987043,0,0,0,8.379,.309,'z',80,8)
  cut.ring('metal',0xd69f51,0,0,.013,7.047,.204,'z',80,8)
  cut.ring('metal',0x705744,0,0,.017,7.678,.113,'z',80,8)
  cut.ring('crystal',0xffd480,0,0,.291,8.414,.043,'z',80,5)
  cut.ring('crystal',0xffefa3,0,0,.177,7.102,.041,'z',80,5)
  for(let i=0;i<40;i++){
    const a=i*TAU/40
    const p=(r,j=0,z=0)=>[r*sin(a)+j*cos(a),r*cos(a)-j*sin(a),z]
    const long=i%2===0,missing=i===24||i===25
    const A=p(7.059),B=p(7.751,.379,.1),C=p(8.307),D=p(7.751,-.367,.11),E=p(7.775,0,.24)
    for(let [x,y] of [[A,B],[B,C],[C,D],[D,A]])cut.face('metal',BRASS,x,y,E)
    cut.ball('crystal',long?0xffd285:0xefa570,...E,long?.138:.081,long?.138:.083,6)
    if(missing)continue
    // Sickle-shaped gilt rays flare outward from the teeth of the gear.
    const h=long?2.912:1.569
    let L=p(8.49,-.435),R=p(8.49,.442),M=p(8.418,0,.291)
    for(let k=1;k<=5;k++){
      const w=k*.2,w2=w*w,b=.422*(1-w)**2+.161*(1-w)
      const r=8.491+h*w,v=-h*.247*w2
      const l=p(r,v-b),q=p(r,v+b),m=p(r,v,.276*(1-w))
      cut.face('metal',0xb47637,L,l,m,M)
      cut.face('metal',0xffcb70,M,m,q,R)
      cut.face('metal',0x735546,L,R,q,l)
      cut.tube('crystal',0xffe1a2,M,m,.019,4,.013)
      L=l;M=m;R=q
    }
  }
  cut.finish('Returning hour',false)
  const shutter=new T.Group()
  group.add(shutter)
  const ring=new Mason(shutter,{metal,crystal},[],[],418)
  ring.ring('metal',0x6f4b31,0,0,-.269,6.255,.112,'z',64,6)
  for(let i=0;i<18;i++){
    const a=i*TAU/18
    const p=(r,j=0)=>[r*sin(a)+j*cos(a),r*cos(a)-j*sin(a),-.244]
    for(let s of [-1,1]){
      ring.tube('metal',BRASS,p(6.189,s*.466),p(5.112),.074,5,.034)
      ring.tube('metal',BRASS,p(6.218,s*.464),p(7.064),.078,5,.041)
    }
    ring.ball('crystal',0xffefa4,...p(5.103),.096,.111,7)
  }
  ring.finish('The missing hour',false)
  return {group,metal,crystal,shutter}
}

function halo(root,uniforms){
  // Light behind the sounding bronze. Never drawn in front of the arena.
  const sky=new T.Mesh(new T.PlaneGeometry(36,36),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms,vertexShader:`
      varying vec2 p;
      void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 p;
      uniform float clock,choir,split,dawn,ring;
      uniform vec3 tone;
      void main(){
        float d=length(p);
        float a=atan(p.y,p.x)+.037*clock;
        float stars=.49+.303*cos(a*33.)+.131*sin(a*57.+sin(a*7.))+.076*cos(19.*a+clock*.17);
        float spokes=pow(clamp(stars,.0,1.),3.);
        float glow=pow(max(.0,1.-d),2.);
        float corona=pow(max(.0,1.-1.69*abs(d-.429)),6.);
        float reach=1.-smoothstep(.26,.96,d);
        float k=(.38+choir*.34+split*.279-dawn*.418+ring*.43);
        float band=pow(max(.0,1.-16.*abs(d-.35)),4.);
        float beam=(.544*glow+.251*corona+spokes*.556*reach+.468*band);
        vec3 col=tone*.862+vec3(.22,.113,.03);
        gl_FragColor=vec4(col,clamp(k*beam,0.,.72));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  sky.position.set(0,6.751,-353.1);sky.name='The bright door';root.add(sky)
  return sky
}

function voices(root,uniforms){
  // The trapped lights rise behind both banks of bells. The foreground and
  // the space directly behind the boss remain free of particles.
  const rand=rng(28097),attrs=[],pos=[],idx=[],uv=[]
  for(let i=0;i<252;i++){
    const s=i%2===0?1:-1
    const back=i<160
    const x=s*(back?5.9+rand()*13.641:19.482+rand()*1.743)
    const z=back?(-345.86-rand()*3.55):(-342.43+rand()*34.103)
    const phase=rand(),r=.053+rand()*.102,rate=.064+.075*rand()
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(x,0,z);attrs.push(phase,r,rate);uv.push(a,b)
    }
    const j=i*4;idx.push(j,j+1,j+2,j,j+2,j+3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('spark',new T.Float32BufferAttribute(attrs,3))
  geo.setIndex(idx)
  const cloth=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`
      varying vec2 local;
      varying float brightness;
      attribute vec3 spark;
      uniform float clock,choir,split,dawn,ring;
      void main(){
        local=uv;
        float a=clock*.45+spark.x*13.;
        float age=fract(spark.x+clock*spark.z);
        float rise=age*(10.+dawn*9.);
        float den=smoothstep(.0,.13,age)*(1.-smoothstep(.65,1.,age));
        float amount=(.064+.039*ring+.44*choir+.129*split+.379*dawn);
        brightness=den*amount*(.779+.221*cos(5.9*a));
        vec3 point=position+vec3(.343*sin(a+rise),.241+rise,.267*sin(a));
        vec4 view=modelViewMatrix*vec4(point,1.);
        view.xy+=uv*vec2(.917,1.893+.94*dawn)*spark.y*(.96+.206*dawn);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying vec2 local;
      varying float brightness;
      uniform vec3 tone;
      void main(){
        float l=length(local);
        float spark=1.-smoothstep(.0,.69,abs(local.x)+abs(local.y));
        float haze=1.-smoothstep(.0,.97,l);
        gl_FragColor=vec4(tone+vec3(.269,.218,.145),brightness*(.298*haze+.973*spark));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geo,cloth);mesh.frustumCulled=false;mesh.name='Released voices'
  root.add(mesh)
  return mesh
}
const warm=new T.Color(0xffca74),water=new T.Color(0x5aeaed),royal=new T.Color(0xe996fe),ivory=new T.Color(0xffedc3)
export function sundial(root,light){
  const {group,metal,crystal,shutter}=solarWheel(root,light)
  const key={clock:light.time,choir:{value:0},split:{value:0},dawn:{value:0},ring:{value:0},tone:{value:warm.clone()}}
  const air=halo(root,key),souls=voices(root,key)
  const sparks=[]
  for(let i of [-1,1]){
    const l={x:i*5.7,y:3.67,z:-345.631,color:warm.clone(),power:55,range:12.32}
    light.lights.push(l);sparks.push(l)
  }
  let fresh=true
  return (t,p,flags,hit,dt)=>{
    const seen=p.z< -229
    group.visible=seen;air.visible=seen;souls.visible=seen
    if(!seen){fresh=true;return}
    const phase=flags.victory?4:flags.phase||1
    for(const [level,tag] of [[2,'choir'],[3,'split'],[4,'dawn']]){
      const goal=phase>=level?1:0
      const speed=level===4?.818:1.459
      const f=key[tag]
      f.value=fresh?goal:T.MathUtils.damp(f.value,goal,speed,dt||0)
    }
    fresh=false
    let A=key.choir.value,B=key.split.value,C=key.dawn.value
    const delay=t-hit-.103
    const impact=delay<0?0:Math.exp(-delay*1.471)*Math.pow(sin(delay*5.15),2)
    key.ring.value=impact
    const tone=key.tone.value.copy(warm).lerp(water,A).lerp(royal,B).lerp(ivory,C)
    const energy=.316+.331*A+.337*B+.271*C+.586*impact
    crystal.color.copy(tone).multiplyScalar(1.328*energy)
    metal.emissive.copy(tone).multiplyScalar(.227*energy)
    for(const light of sparks){
      light.color.copy(tone)
      light.power=83+99*A+52*B-101*C+117*impact
    }
    const sweep=.044*sin(t*.59)+A*PI*.501+B*PI*.671+C*PI*.791
    group.rotation.z=sweep
    shutter.rotation.z=-2.084*sweep
    shutter.scale.setScalar(1-.147*A+.097*B+.288*C)
    return [A,B,C]
  }
}

