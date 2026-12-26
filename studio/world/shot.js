import * as T from 'three'
import {createWorld} from '../../src/world.js'
import {createActor} from '../../src/cast.js'
import {HALL} from '../../src/layout.js'
const gl=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.05
gl.setSize(1600,900);document.body.appendChild(gl.domElement)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(53,16/9,.055,300)
let world,zone,crew=[],seals=[],nextT=0
window.capture=async function(area,x,z,yaw=0,pitch=.325,zoom=6,t=3.48,y=1.3,settings={}){
  if(settings.hazards)t+=nextT+=6
  gl.setSize(settings.w||1600,(settings.w||1600)*9/16)
  if(zone!==area){let now=performance.now();world?.dispose();zone=area;world=createWorld(scene,zone);console.log('load',performance.now()-now)}
  cam.position.set(x-Math.sin(yaw)*zoom*Math.cos(pitch),y+zoom*Math.sin(pitch),z+Math.cos(yaw)*zoom*Math.cos(pitch))
  if(!settings.fixed)cam.position.copy(world.cameraLimit(new T.Vector3(x,y,z),cam.position))
  cam.rotation.order='YXZ';cam.rotation.set(-pitch-(settings.live?(settings.offset??.028):0),-yaw,0)
  cam.updateMatrixWorld()
  for(let mesh of seals){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose()}
  seals=[]
  for(let h of settings.hazards||[]){
    if(settings.after!=null)continue
    for(let [r,w,c,a] of [[1,.04,0xff583a,.94],[1,1,0xff4b32,.18],[1-h.left/h.total,.025,0xffb276,.94]]){
      const mesh=new T.Mesh(new T.RingGeometry(1-w,1,72),new T.MeshBasicMaterial({color:c,transparent:true,opacity:a,depthWrite:false,side:T.DoubleSide,toneMapped:false}))
      mesh.rotation.x=-Math.PI/2;mesh.position.set(h.x,.046,h.z);mesh.scale.setScalar(r*h.r);scene.add(mesh);seals.push(mesh)
    }
  }
  if(settings.after!=null){
    const hit=t-settings.after
    world.update(hit-.05,cam,{x,z},1/60,settings)
    for(let h of settings.hazards)h.left=0
    settings.hazards=[]
    world.update(hit,cam,{x,z},1/60,settings)
  }
  if(settings.peal)world.peal(t-settings.peal)
  for(let i=0;i<(settings.wait||1);i++)world.update(t,cam,{x,z},1/60,settings)
  for(const a of crew)a.dispose()
  crew=[]
  if(settings.cast){
    const positions=zone==='hall'?{...HALL,...(settings.home?HALL.home:{})}:{}
    if(settings.cast==='play'||Array.isArray(settings.cast))positions.priest=[x,z,Math.PI-yaw]
    if(settings.seated){
      for(const [k,p] of Object.entries(HALL.feast))positions[k==='hero'?'priest':k]=p
    }
    if(Array.isArray(settings.cast))for(const [role,X,Z,Y] of settings.cast)positions[role]=[X,Z,Y]
    for(const [k,pos] of Object.entries(positions)){
      if(k==='bed'||k==='start'||k==='door'||k==='home'||k==='feast') continue
      const a=createActor(k)
      crew.push(a);scene.add(a.root)
      a.root.position.set(pos[0],0,pos[1]);a.root.rotation.y=pos[2]+Math.PI
      const seated=settings.seated&&(k==='priest'||HALL.feast[k]!=null||settings.diners?.includes(k))
      for(let i=0;i<38;i++)a.update(1/60,{time:t+i/60,seated,hall:zone==='hall',action:!seated&&['smith','reader','tender','trainee','cook'].includes(k)?'work':settings.speaker===k?'talk':'idle',progress:settings.progress||.5})
    }
  }
  for(let i=0;i<2;i++){gl.render(scene,cam);await new Promise(requestAnimationFrame)}
  if(settings.stress){
    const samples=[],p={x,z}
    gl.info.autoReset=false
    let begin=0
    for(let i=0;i<settings.stress+18;i++){
      await new Promise(requestAnimationFrame)
      const now=performance.now(),time=t+i/60
      if(i>=18)samples.push(now-begin)
      begin=now
      gl.info.reset()
      world.update(time,cam,p,1/60,settings)
      for(const a of crew)a.update(1/60,{time,action:'idle',hall:zone==='hall'})
      gl.render(scene,cam)
    }
    gl.info.autoReset=true
    samples.sort((a,b)=>a-b)
    const q=k=>samples[Math.floor(k*samples.length)].toFixed(2)
    console.log('preflight',zone,gl.domElement.width,gl.domElement.height,'frames',samples.length,'p50/95 ms',q(.5),q(.95),'GPU assets',gl.info.memory.geometries,gl.info.memory.textures)
  }
  console.log('calls',gl.info.render.calls,'tris',gl.info.render.triangles,'gpu',gl.getContext().getParameter(gl.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL))
  return gl.domElement.toDataURL()
}

