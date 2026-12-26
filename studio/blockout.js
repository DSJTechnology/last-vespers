import * as T from 'three'
import {navigation,courts,hallRooms} from '../src/world/nav.js'
export function createWorld(scene,zone){
 let hall=zone==='hall';scene.background=new T.Color(hall?0x362626:0x64859a);scene.fog=new T.FogExp2(0x64859a,.033)
 scene.add(new T.HemisphereLight(0xdceaff,0xe69856,1.6));const sun=new T.DirectionalLight(0xffdf95,3);sun.position.set(-9,17,-6);sun.castShadow=true;scene.add(sun)
 for(let [x,z,w,h] of (hall?hallRooms:courts)){
  const floor=new T.Mesh(new T.BoxGeometry(w*2,.5,h*2),new T.MeshStandardMaterial({color:hall?0x64442f:0x384350}));floor.position.set(x,-.25,z);floor.receiveShadow=true;scene.add(floor)
  for(let sign of [-1,1])for(let q=-1;q<=1;q++){let col=new T.Mesh(new T.CylinderGeometry(.46,.65,9,8),floor.material);col.position.set(x+sign*w,4.5,z+q*(h-1));scene.add(col)}
 }
 let ground=new T.Mesh(new T.BoxGeometry(9,.24,350),new T.MeshStandardMaterial({color:0x44454b}));ground.position.set(0,-.15,-175);scene.add(ground)
 return {...navigation(zone),update(){},dispose(){}}
}
export function createActor(role){
 let root=new T.Group(),height={knight:2.4,brute:2.4,sovereign:3.4,warden:2.6}[role]||1.78
 const m=new T.MeshStandardMaterial({color:{tank:0x2758a2,priest:0xf3e9cc,duelist:0x923228,mage:0xafd4ff,ranger:0x326835}[role]||0xa86c29})
 const make=(geo,y)=>{let a=new T.Mesh(geo,m);a.castShadow=true;a.position.y=y;root.add(a);return a}
 let body=make(new T.CylinderGeometry(.26,.45,height*.68,8),height*.42),face=make(new T.IcosahedronGeometry(.23,1),height*.88)
 let tip=make(new T.TorusGeometry(.16,.035,8,20),height);tip.position.x=.48;let rod=make(new T.CylinderGeometry(.035,.035,height-.28),height/2);rod.position.x=.48;
 return {root,hand:face,tip,dispose(){},update(dt,s){root.scale.y=s.action==='down'?.12:1;body.rotation.z=s.action==='cast'?.18:0}}
}
