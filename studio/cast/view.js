import * as T from 'three';
import {createActor} from '../../src/cast.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';

const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.008,60);
const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
gl.setSize(736,896);document.body.append(gl.domElement);
gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.08;
scene.background=new T.Color('#5b6576');
const light=(color,intensity,x,y,z)=>{
  const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);return l;
};
light(0xffd5aa,2.32,-3,5,-4);
light(0xa2ddff,2.73,1,3,3);
light(0xffebb3,1.35,5,0,-1);
scene.add(new T.HemisphereLight(0xfff3df,0xbaadb7,1.26));
const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x475362}));
floor.rotation.x=-Math.PI/2;scene.add(floor);
let actor,role,time=0;
window.pose=(r='priest',angle=.1,view='whole',state={},steps=16)=>{
  if(r!==role){
    if(actor)actor.dispose();
    role=r;actor=createActor(role);
    scene.add(actor.root);
  }
  const mat=actor.root.children[0].material[0];
  if(state.checker){
    if(!mat.userData.norm)mat.userData.norm=mat.map;
    const data=new Uint8Array(128*128*4);
    for(let i=0;i<16384;i++){
      const high=(((i&127)>>4)^((i>>7)>>4))&1,h=high?246:38;
      data.set([h,h,h,255],i*4);
    }
    const grid=new T.DataTexture(data,128,128);
    grid.wrapS=grid.wrapT=T.RepeatWrapping;
    grid.minFilter=T.LinearMipmapLinearFilter;
    grid.generateMipmaps=true;grid.needsUpdate=true;
    mat.map=grid;
  }else if(mat.userData.norm){mat.map.dispose();mat.map=mat.userData.norm;delete mat.userData.norm}
  for(let i=0;i<steps;i++){time+=1/60;actor.update(1/60,{time,...state})}
  const scale=actor.root.children[0].scale.x;
  let [radius,y,pitch,fov]=({face:[.686,1.55,.006,31],bust:[1.33,1.417,.027,31],whole:[3.67,1,.11,34],back:[3.99,1.033,.49,34],chase:[6.68,1.02,.45,53],staff:[1.35,1.05,.17,34],far:[4.4,1.05,.10,34]})[view];
  cam.fov=fov;cam.aspect=736/896;cam.updateProjectionMatrix();
  cam.position.set(Math.sin(angle)*radius*Math.cos(pitch),y+radius*Math.sin(pitch),-Math.cos(angle)*radius*Math.cos(pitch)).multiplyScalar(scale);
  cam.lookAt(0,y*scale,0);gl.render(scene,cam);
  let bounds=new T.Box3().setFromObject(actor.root,true);
  return {tris:gl.info.render.triangles,bounds,hand:actor.hand.getWorldPosition(new T.Vector3()),tip:actor.tip.getWorldPosition(new T.Vector3())};
};
window.capture=()=>gl.domElement.toDataURL('image/png').split(',')[1];
window.glb=async()=>{
  actor.root.getObjectByName('Footprint').visible=false;
  const blob=await new GLTFExporter().parseAsync(actor.root,{binary:true});
  actor.root.getObjectByName('Footprint').visible=true;
  const bytes=new Uint8Array(blob);
  let str='';for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(str);
};
window.rows=async()=>{let a=[];for(let n=0;n<10;n++)a.push(window.pose('priest',0,'whole',{action:'cast',progress:n/10},8));return a}
window.pose();
