import * as T from 'three'
import {dist,clamp} from './util.js'
const tau=Math.PI*2,{sin,cos,random,pow}=Math
const ivory=0xffedb2,mint=0x72ffcc,azure=0x5dd7ff,fire=0xff883f,amethyst=0xe674ff
const colours={quick:mint,slow:0xffcd5c,hot:0x79ff83,ward:azure,choir:mint,cleanse:0x8efaff,bless:fire,bolt:amethyst,bell:ivory,rez:0xffefad,chains:azure,flower:0x96eeff,shot:ivory,frost:azure,curse:amethyst,sunder:fire,bleed:0xff6161,control:azure}
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export function prayers(v,g){
 const group=new T.Group(),geom=new T.BufferGeometry(),limit=4608
 const pos=new T.BufferAttribute(new Float32Array(limit*3),3),tint=new T.BufferAttribute(new Float32Array(limit*4),4),sizes=new T.BufferAttribute(new Float32Array(limit*2),2)
 for(let [k,b] of Object.entries({position:pos,pigment:tint,radius:sizes}))geom.setAttribute(k,b.setUsage(T.DynamicDrawUsage))
 const sh=new T.ShaderMaterial({uniforms:{resolution:{value:810}},vertexShader:`
   attribute vec4 pigment;attribute vec2 radius;varying vec4 c;varying float shape;uniform float resolution;
   void main(){
    c=pigment;shape=radius.y;
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;gl_PointSize=clamp(resolution*radius.x/max(.2,-p.z),1.,440.);
   }`,fragmentShader:`
   varying vec4 c;varying float shape;
   void main(){
    vec2 p=abs(gl_PointCoord*2.-1.);float d=length(p);
    float f=pow(max(0.,1.-d),shape==0.?3.:1.7);
    if(shape>0.) f+=pow(max(0.,1.-sqrt(p.x)-sqrt(p.y)),1.1)*3.;
    gl_FragColor=vec4(c.rgb,c.a*min(1.,f));
   }`,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
 const sparks=new T.Points(geom,sh);sparks.frustumCulled=false;sparks.renderOrder=30;group.add(sparks)
 const lamp=new T.PointLight(mint,0,3.7,2);group.add(lamp)
 const shade=new T.SphereGeometry(1,24,18),skin=new T.ShaderMaterial({vertexShader:`
 varying float d;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);d=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz))),2.);gl_Position=projectionMatrix*p;}`,fragmentShader:`
 varying float d;uniform float t;
 void main(){gl_FragColor=vec4(.35,.85,1.,(.05+d*.88)*(.86+.14*sin(t*3.)));}`,uniforms:{t:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const wards=new Map(),particles=[],flashes=[],cache=new Map(),bolts=[],grace=[]
 let count=0
 function dot(x,y,z,size,col,alpha,shape=0){
  if(count>=limit||alpha<=0)return
  if(!cache.has(col))cache.set(col,new T.Color(col))
  let c=cache.get(col)
  pos.setXYZ(count,x,y,z);tint.setXYZW(count,c.r,c.g,c.b,alpha);sizes.setXY(count,size,shape);count++
 }
 function emit(e,a,b){
  let col=colours[e.key]||ivory
  if(e.type==='release'&&a&&b&&['shot','bolt','frost','control','curse','wand','peel','counter'].includes(e.key))bolts.push({from:vec(a.x,1.42,a.z),to:b,d:Math.max(.12,dist(a,b)/24),t:0,col,key:e.key})
  if(!b)return
  if(!g.settings.reduced&&a===g.c.p&&a!==b&&(e.type==='heal'&&['quick','slow','choir'].includes(e.key)||e.type==='release'&&e.key==='cleanse')){
   const palm=v.actors.get('priest')?.hand
   if(palm)grace.push({start:palm.getWorldPosition(vec()),target:b,key:e.key,t:0,d:e.key==='cleanse'?.27:e.key==='quick'?.32:.56,col})
  }
  const good=e.type==='heal'||e.type==='revive'||e.type==='buff'||(e.type==='release'&&['cleanse','bell'].includes(e.key))
  if(!good&&e.type!=='damage')return
  const hit=!good,metal=e.absorbed||e.blocked
  if(hit)col=metal?azure:b.friendly?fire:ivory
  let x=b.x,z=b.z,y=hit?1.14:.81;
  if(hit&&a){x+=sin(b.yaw)*.27;z+=cos(b.yaw)*.27}
  let n=hit?12:e.key==='hot'?10:23
  if(!g.settings.reduced)for(let i=0;i<n;i++){
   let r=random()*tau,d=hit?.08:random()*.65,vx=cos(r),vz=sin(r)
   particles.push({x:x+vx*d,z:z+vz*d,y:hit?y:random()*.3,vx:vx*(hit?2.2:.2),vz:vz*(hit?2.2:.2),vy:(hit?1:1.5)+random()*2,t:0,life:(hit?.18:.46)+random()*.4,col:i%3?col:0xfff7cd,hit})
  }
  flashes.push({a:b,x,y,z,t:0,d:hit?.24:.73,hit,col})
 }
 function draw(dt){
  // At speaking distance a paused ward would cover the face. Keep its game timer
  // and the light in the scene, so returning to play needs no new shader variant.
  sparks.visible=!g.talk
  if(g.talk){
   lamp.intensity=0
   for(const dome of wards.values())dome.visible=false
   return
  }
  let c=g.c,time=c.time,k=c.cast,n=0,reduced=g.settings.reduced,actor=v.actors.get('priest')
  count=0;sh.uniforms.resolution.value=v.gl.domElement.height;skin.uniforms.t.value=time
  if(k&&actor&&k.key!=='drink'){
   let p=actor.hand.getWorldPosition(vec()),end=actor.tip.getWorldPosition(vec()),f=k.t/k.total,C=colours[k.key]||mint
   lamp.position.copy(p).add(vec(0,.12,.1));lamp.color.setHex(C);lamp.intensity=1.1+f*1.7
   dot(p.x,p.y,p.z,.6+.35*f,C,.85);dot(p.x,p.y,p.z,.3+.25*f,0xffffcc,1,1)
   dot(end.x,end.y,end.z,.46,C,.86,1)
   let trails=k.key==='choir'?3:k.key==='quick'?1:2
   for(let j=0;j<trails;j++)for(let i=0;i<85;i++){
    let u=i/85,ang=j*tau/trails+time*4+u*7,r=u*(.25+f*.3)
    dot(p.x+r*cos(ang),p.y+u*(.45+.45*f),p.z+r*sin(ang),i%17===0?.1:.046,C,(1-u)*.99,i%17===0?1:0)
   }
   if(k.key==='choir'&&!reduced){
    // A five-lobed whorl opens at the ferrule as the group prayer gathers.
    for(let i=0;i<180;i++){
     let u=i*tau/180.0,rad=(.56+.17*cos(5*u))*(.28+.75*f),angle=u+time*1.3
     dot(end.x+rad*cos(angle),end.y+.14*sin(u*5)+.25*f,end.z+rad*sin(angle),i%36===0?.13:.032,i%36===0?ivory:mint,.46+.43*f,i%36===0?1:0)
    }
   }
   let recipient=c.get(k.target)
   if(recipient&&recipient!==c.p){
    for(let i=0;i<32;i++){let u=(i/32+time*.93)%1,ang=u*6+time*3
     dot(recipient.x+.48*cos(ang),.12+u*.91,recipient.z+.48*sin(ang),.089+u*.05,C,.85*(1-u))}
   }
  }else lamp.intensity=0
  for(let a of [...c.party,...c.enemies]){
   if(dist(a,c.p)>34)continue
   if(a.shield&&!a.dead){
    if(!wards.has(a.id)){let dome=new T.Mesh(shade,skin);group.add(dome);wards.set(a.id,dome)}
    let d=wards.get(a.id);d.visible=true;d.position.set(a.x,1,a.z);d.scale.set(.77,1.08,.77)
   }else if(wards.has(a.id))wards.get(a.id).visible=false
   if(a.dead)continue
   for(let b of a.buffs){
    if(b.key==='curse'||b.key==='marked'||b.key==='chains'){
     let y=b.key==='chains'?.62:a.boss?3.66:b.key==='curse'?2.34:2.1,C=b.key==='marked'?0xffbd50:b.key==='chains'?azure:amethyst
     for(let i=0;i<100;i++){
      let u=i*tau/100,rad=.29+.08*cos(5*u+time*2)
      dot(a.x+rad*cos(u),y+.09*sin(u*2+time*3),a.z+rad*sin(u),i%20===0?.33:.077,C,.89,i%20===0?1:0)
     }
     dot(a.x,y+.13,a.z,.65,C,.78,1)
    }else if(['hot','flower','bless'].includes(b.key))for(let i=0;i<11;i++){
     let u=(time*.68+i*.091)%1,h=i*2.43+time;dot(a.x+cos(h)*.48,.1+u*1.3,a.z+sin(h)*.48,.16,colours[b.key],sin(u*Math.PI)*.75,1)
    }
   }
   if(a.action&&!a.friendly&&!a.action.hit){
    let tip=v.actors.get(a.id)?.tip?.getWorldPosition(vec())
    if(tip)dot(tip.x,tip.y,tip.z,.18+.93*a.action.progress,a.action.interruptible?0xffdf78:fire,.95,1)
   }
  }
  for(let h of c.hazards){
   for(let i=0;i<96;i++){let u=tau*i/96,phase=(i*.267+time*.92)%1
    dot(h.x+h.r*cos(u),.04+phase*.26,h.z+h.r*sin(u),.15,fire,1-phase)}
  }
  for(let i=grace.length-1;i>=0;i--){
   let b=grace[i],p=b.start,q=b.target,t=b.t/b.d
   if(t>=1){grace.splice(i,1);continue}
   let peak=.86+.11*Math.min(7,dist(p,q)),head=Math.min(1.1,t*3)
   for(let j=0;j<104;j++){
    let u=j/103,wave=sin(u*Math.PI),alpha=Math.max(0,Math.min(1,9*(head-u),3.1*(1-t),1.35-1.3*t+u))
    if(alpha<=0)continue
    let x=p.x+(q.x-p.x)*u,z=p.z+(q.z-p.z)*u,y=p.y+(.96-p.y)*u+wave*peak
    dot(x,y,z,.077,b.col,alpha*.63)
    let phase=u*21-t*11
    dot(x+wave*.086*cos(phase),y+wave*.12*sin(phase),z+wave*.08*cos(phase),j%19===0?.17:.048,ivory,.65*alpha,j%19===0?1:0)
   }
   b.t+=dt
  }
  for(let i=bolts.length-1;i>=0;i--){
   let b=bolts[i],a=b.from,q=b.to,f=b.t/b.d
   for(let j=0;j<26;j++){
    let u=f-j*.008;if(u<0||u>1)continue
    dot(a.x+(q.x-a.x)*u,a.y+.94*u-1.26*u*u,a.z+(q.z-a.z)*u,b.key==='shot'?.076:.24,b.col,(1-j/26)*.87)
   }
   b.t+=dt;if(f>1.24)bolts.splice(i,1)
  }
  for(let i=particles.length-1;i>=0;i--){
   let s=particles[i],u=s.t/s.life
   if(u>=1){particles.splice(i,1);continue}
   dot(s.x,s.y,s.z,(s.hit?.18:.15)*(1-u*.4),s.col,1-u,1)
   s.x+=dt*s.vx;s.z+=dt*s.vz;s.y+=dt*s.vy;s.vy-=(s.hit?10:1)*dt;s.t+=dt
  }
  for(let i=flashes.length-1;i>=0;i--){
   let s=flashes[i],u=s.t/s.d
   if(u>=1){flashes.splice(i,1);continue}
   dot(s.x,s.y,s.z,s.hit?1.12:2.8,s.col,.69*(1-u),s.hit?1:0)
   if(!s.hit)for(let j=0;j<96;j++){
    let h=j*tau/96,r=.56+.24*u
    dot(s.a.x+cos(h)*r,.05+u*.65,s.a.z+sin(h)*r,.087,s.col,.76*(1-u))
   }
   s.t+=dt
  }
  geom.setDrawRange(0,count)
  for(let attr of [pos,tint,sizes]){attr.clearUpdateRanges();attr.addUpdateRange(0,Math.max(1,count)*attr.itemSize);attr.needsUpdate=true}
 }
 function reset(){
  group.removeFromParent();v.scene.add(group);for(let w of wards.values())group.remove(w)
  wards.clear();particles.length=flashes.length=bolts.length=grace.length=0
 }
 return {draw,emit,reset}
}
