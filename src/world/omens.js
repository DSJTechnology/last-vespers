import * as T from 'three'
import {Mason,PI,TAU,sin,cos,lerp} from './stone.js'
import {bell} from './arcade.js'

const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const shared={transparent:true,depthWrite:false}
function castingBell(parent){
  const bellSkin=new T.ShaderMaterial({
    ...shared,vertexColors:true,
    uniforms:{charge:{value:0},opacity:{value:1},fall:{value:0}},
    vertexShader:`
      varying vec3 alloy;
      varying vec2 form;
      varying vec3 lit;
      void main(){
        alloy=color;
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 n=normalize(normalMatrix*normal);
        form=vec2(position.y,1.-max(0.,dot(n,normalize(-p.xyz))));
        lit=vec3(max(dot(n,normalize(vec3(.43,.81,.35))),0.),
                 max(dot(n,normalize(vec3(-.87,-.22,.56))),0.),
                 abs(dot(n,normalize(vec3(.08,.87,.46)))));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float charge,opacity,fall;
      varying vec3 alloy;
      varying vec2 form;
      varying vec3 lit;
      void main(){
        float details=smoothstep(.21,.61,alloy.r);
        float rim=pow(form.y,2.);
        float lip=1.-smoothstep(.085,.37,form.x);
        float inlay=max(.0,1.-abs(form.x-charge*1.75)*7.75);
        vec3 gold=vec3(1.,.76,.34);
        vec3 patina=vec3(.4,.093,.032)+.23*lit.y*vec3(.15,.19,.2);
        vec3 c=mix(patina,gold,details)*(.49+.51*lit.x);
        c+=rim*vec3(.97,.45,.085)+vec3(.19,.038,.01)*lit.y;
        c+=vec3(1.1,.46,.084)*(inlay*.72+lip*(.76+.51*charge)+fall*.4);
        c+=gold*details*(.33+pow(lit.z,19.));
        float a=mix(.451,.812,max(max(details,rim),lip));
        gl_FragColor=vec4(c,opacity*a);
      }`
  })
  const m=new Mason(parent,{brass:bellSkin},[],[])
  bell(m,0,0,0,.926,40)
  m.finish('The warning',false)
  const mesh=parent.children.at(-1)
  // Transient magic must never stop the camera or a healing ray.
  mesh.name='Falling bell'
  mesh.renderOrder=5
  return mesh
}
function concussion(parent){
  const pulse=new T.ShaderMaterial({
    ...shared,blending:T.AdditiveBlending,
    uniforms:{impact:{value:0},strength:{value:0},power:{value:0}},
    vertexShader:`
      varying vec2 floorUV;
      void main(){floorUV=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 floorUV;
      uniform float impact,strength,power;
      void main(){
        float r=length(floorUV);
        if(r>1.) discard;
        float a=atan(floorUV.y,floorUV.x);
        float b=smoothstep(.18,.94,r);
        float rim=1.-abs(r-.909)*16.;
        float tendril=pow(.5+.5*cos(13.*a+sin(83.*r+3.*a)*.26),7.);
        float shock=pow(max(0.,1.-abs(r-impact)*9.),2.);
        float after=pow(max(0.,1.-abs(r-impact*.85)*24.),2.);
        vec3 c=vec3(1.,.31,.081)*strength*(.517*pow(1.-r,3.)+.31*max(rim,0.)+.2*tendril*(1.-b));
        c+=power*(vec3(1.,.79,.39)*(shock+after*.83)+vec3(.91,.292,.09)*(1.-r)*.72);
        gl_FragColor=vec4(c,1.);
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),pulse)
  mesh.name='Resonance'
  mesh.rotation.x=-PI/2;mesh.position.y=.049;mesh.renderOrder=4;parent.add(mesh)
  return mesh
}
// A single dynamic batch for the streamers, the main strike, the sparks
// ejected on contact and the ground fractures. Feather the sides of each
// ribbon in the fragment shader so distant arcs stay visible.
function streamers(parent){
  const buffer=new T.BufferGeometry(),capacity=3072
  const pos=new T.BufferAttribute(new Float32Array(capacity*3),3)
  const glow=new T.BufferAttribute(new Float32Array(capacity*3),3)
  for(let [key,data] of [['position',pos],['glow',glow]])buffer.setAttribute(key,data.setUsage(T.DynamicDrawUsage))
  const mat=new T.ShaderMaterial({
    ...shared,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec3 hue;attribute vec3 glow;
      void main(){hue=glow;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec3 hue;
      void main(){
        float k=1.-abs(hue.x);
        vec3 fire=mix(vec3(1.,.177,.041),vec3(1.,.45,.157),hue.z);
        vec3 c=fire*pow(k,2.8)*.75+vec3(1.,.885,.594)*pow(k,13.);
        gl_FragColor=vec4(c,hue.y);
      }`
  })
  mat.forceSinglePass=true
  const mesh=new T.Mesh(buffer,mat)
  mesh.name='Light from the crucible'
  mesh.frustumCulled=false;mesh.renderOrder=6;parent.add(mesh)
  const eye=new T.Vector3(),toward=new T.Vector3(),across=new T.Vector3()
  let n=0,heat=0
  function line(a,b,width,power,wEnd=width,q=power){
    if(n+6>capacity||Math.max(power,q)<=0)return
    toward.subVectors(eye,a);across.subVectors(b,a).cross(toward).normalize()
    function vertex(p,w,s,alpha){
      const t=w*s
      pos.setXYZ(n,p.x+t*across.x,p.y+t*across.y,p.z+t*across.z)
      glow.setXYZ(n++,s,alpha,heat)
    }
    vertex(a,width,1,power);vertex(b,wEnd,1,q);vertex(b,wEnd,-1,q)
    vertex(a,width,1,power);vertex(b,wEnd,-1,q);vertex(a,width,-1,power)
  }
  const A=new T.Vector3(),B=new T.Vector3(),P=new T.Vector3(),Q=new T.Vector3()
  function bolt(a,b,w,alpha,seed,noise,offset,taper=.53){
    const count=12
    P.copy(a)
    for(let i=1;i<=count;i++){
      const u=i/count,k=i*7.41+seed*5.16,q=noise*sin(u*PI)
      Q.lerpVectors(a,b,u)
      Q.x+=q*(sin(k*8.03+offset)+sin(k*2.11-offset))*.67
      Q.z+=q*cos(k*1.02+offset*.771)
      Q.y+=q*cos(k*9.72+offset*.83)*.36
      const v=lerp(1,taper,u)
      line(P,Q,w*v,alpha*v,w*v,alpha*v)
      P.copy(Q)
    }
  }
  return function(camera,t,toll,r,h,charge,alpha,elapsed,reduced,clapper){
    n=0;heat=toll?0:1
    eye.copy(camera.position).sub(parent.position)
    const phi=reduced?t*.57:t*4.651,scale=reduced?.687:1
    if(elapsed<0){
      // A grounded orange current traces the hazard back to its source.
      for(let j=0;j<3;j++){
        const a=j*TAU/3+phi*.217+charge
        const span=toll?1.431+.751*charge:.33
        A.set(cos(a)*span,.068,sin(a)*span)
        B.set(cos(a)*.197+clapper.x,h-.064,sin(a)*.197+clapper.z)
        bolt(B,A,(toll?.043:.132)+.045*charge,(.36+charge*.497)*alpha*scale,j, toll?.129:.41,phi,.72)
        if(!toll){
          A.set(cos(a)*1.61,.08,sin(a)*1.61)
          B.set(cos(a)*.164,1.759+.291*sin(phi+j),sin(a)*.164)
          bolt(B,A,.088,.61*alpha*scale,j+5,.274,phi,.32)
        }
      }
      for(let j=0;j<28;j++){
        const u=(j*.6113+t*(.44+.12*cos(j)))%1,a=j*2.438+u*.39
        let s=r*(.81+.114*sin(j*99)-u*.17),y=.072+u*(.5+.44*sin(j)+charge)
        A.set(s*sin(a),y,s*cos(a));B.set(A.x*.991,y+.11*charge+.057,A.z*.991)
        line(A,B,.054,alpha*sin(u*PI)*scale,.011,0)
      }
    }else {
      const burst=1-ease(elapsed,.032,.216)
      // As the sound hits the water a single impulse drives every ray.
      if(!toll&&burst>0){
        A.set(0,6.85,0);B.set(0,.052,0)
        bolt(A,B,.596,burst*1.49*scale,12,.375,phi,.86)
      }
      for(let j=0;j<13;j++){
        let a=j*2.417,k=1-.17*cos(j*13.71)
        A.set(0,.083,0);B.set(r*k*sin(a),.076,r*k*cos(a))
        bolt(A,B,.131,alpha*scale,j,.159,1,.12)
      }
      for(let j=0;j<(reduced?20:76);j++){
        let a=j*2.376,u=elapsed*(1.657+.41*sin(j*37)),y=.113+u*(1-u)*(1.463+3.976*(.5+.5*cos(a*7.751)))
        if(y<.071)continue
        let d=(.166+u)*r*(.72+.297*sin(j))
        A.set(sin(a)*d,y,cos(a)*d)
        B.set(A.x*.941,y-(.147+.112*sin(j*51))*(1-u*2),A.z*.941)
        line(A,B,.105,alpha*scale,.037,0)
      }
    }
    buffer.setDrawRange(0,n);pos.needsUpdate=true;glow.needsUpdate=true
  }
}
function make(root,lights){
  const parent=new T.Group()
  parent.name='Foundry hazard'
  parent.visible=false;root.add(parent)
  const copy=castingBell(parent),spring=concussion(parent),arcs=streamers(parent)
  const lamp={x:0,y:1,z:0,range:6.18,power:.00001,color:new T.Color(0xff6122)}
  lights.push(lamp)
  const entry={h:null,landed:null}
  const right=new T.Vector3(),axis=new T.Vector3(),clapper=new T.Vector3(),turn=new T.Quaternion()
  entry.start=(h,camera)=>{
    // Fix the swing in world space at windup so turning the camera cannot
    // swing the warning back into a dodging player.
    entry.h=h
    right.set(1,0,0).applyQuaternion(camera.quaternion)
    right.y=0;right.normalize()
    axis.set(-right.z,0,right.x)
  }
  function reset(){
    entry.h=null;entry.landed=null;parent.visible=false;lamp.power=.00001
  }
  entry.draw=(time,camera,h,ongoing,reduced)=>{
    if(!ongoing){
      // A stun, death or retreat cancels the pending descent. The combat
      // simulation writes the final left value before removing a real hit.
      if(h.cancelled||h.left>.00001){reset();return}
      entry.landed??=time
    }
    const after=ongoing?-1:time-entry.landed
    if(!ongoing&&(after<0||after>.597)){reset();return}
    const toll=h.key==='toll',charge=ongoing?1-h.left/h.total:1
    const t=h.total*charge+Math.max(0,after)
    const fall=ongoing?Math.max(0,1-h.left/.585)**2:1
    const height=ongoing?.077+(1-fall)*(2.061+.577*(1-ease(t,0,.641))+.107*(1-charge)*cos(t*3.13)):.077
    const alpha=ease(t,0,.172)*(1-ease(after,.139,.595))
    const flash=after<0?0:1-ease(after,.035,.384)
    parent.visible=true
    parent.position.set(h.x,0,h.z)
    copy.visible=toll&&after<.256
    if(copy.visible){
      const winding=(1-ease(t,Math.max(.53,h.total-1.19),h.total-.027))
      const offset=-winding*(reduced?1.522:1.673+.196*cos(2.93*t))
      const tilt=reduced?0:winding*(.371+.102*cos(2.93*t))
      copy.position.copy(right).multiplyScalar(offset)
      copy.position.y=height
      turn.setFromAxisAngle(axis,tilt)
      copy.rotation.set(0,reduced?0:.415*charge,0)
      copy.quaternion.premultiply(turn)
      copy.scale.setScalar(.847+.153*ease(t,0,.319)+.091*flash)
      const u=copy.material.uniforms
      const d=Math.hypot(h.x+copy.position.x-camera.position.x,h.z+copy.position.z-camera.position.z,height+.57-camera.position.y)
      u.opacity.value=alpha*(1-ease(after,.024,.255))*(1-.348*fall)*(.26+.74*ease(d,1.92,4.637))
      u.charge.value=charge;u.fall.value=fall
    }
    spring.scale.setScalar(h.r)
    const p=spring.material.uniforms
    p.strength.value=alpha*(.63+.65*charge)
    p.impact.value=after<0?0:1-(1-ease(after,-.016,.449))**2
    p.power.value=after<0?0:(1-ease(after,.187,.477))*(reduced?.52:1)
    if(toll)clapper.copy(copy.position)
    else clapper.set(0,0,0)
    arcs(camera,t,toll,h.r,toll?height:5.59,charge,alpha,after,reduced,clapper)
    lamp.x=h.x;lamp.z=h.z;lamp.y=.911+.542*(1-fall)
    lamp.power=Math.max(.00001,alpha*(reduced?.37:1)*(2+6.2*charge+3*fall+19*flash))
  }
  return entry
}
export function warnings(root,lights){
  const pool=[make(root,lights),make(root,lights)]
  return (t,camera,{hazards=[],reduced=false})=>{
    for(const entry of pool){
      const h=entry.h
      if(h)entry.draw(t,camera,h,hazards.includes(h),reduced)
    }
    for(const h of hazards){
      if(pool.some(p=>p.h===h))continue
      let free=pool.find(p=>!p.h)
      if(!free){free=make(root,lights);pool.push(free)}
      free.start(h,camera);free.draw(t,camera,h,true,reduced)
    }
  }
}
