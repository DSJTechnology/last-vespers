import * as T from 'three';
import { Atelier,V,tau,dye,GILT,EDGE,IRON,OXIDE,CLOTH,METAL } from './atelier.js';

// Left clasp and matching fastening on the back of the traveller's mantle.
// The pins sit on the chest joint so their orientation follows breathing,
// conversation gestures and the arm side of the casting motion.
const points={
  priest:[[-.126,.199,-.193],[-.127,.181,.199]],
  tank:[[-.143,.19,-.154],[-.165,.187,.153]],
  duelist:[[-.178,.268,-.137],[-.164,.178,.153]],
  ranger:[[-.11,.118,-.16],[-.144,.135,.187]],
  mage:[[-.126,.199,-.193],[-.131,.169,.199]]
};
const color={seal:0x59bca8,torch:0xff552a,sun:0xffe483,voice:0x8ddaff};
function cut(role,type){
  const m=new Atelier(type,{index:{mount:0}}),b='mount';
  const gold=type==='torch'?0x675460:GILT,glow=color[type];
  for(const [x,y,z] of points[role]){
    const side=Math.sign(z),radius=type==='seal'?.031:.04;
    const at=(a,r,k=.01)=>V(x+Math.sin(a*tau)*r,y+Math.cos(a*tau)*r,z+side*k);
    const stud=(mat,col,p,r,h=r,d=r,n=7)=>m.oval(mat,b,col,p.toArray(),[r,h,d],n,4);
    const strip=(f,r,col)=>m.cord(CLOTH,b,col,f,r,6,12);
    strip(t=>at(0,0,.001-.015*t),.026,OXIDE);
    stud(CLOTH,IRON,at(0,0,0),radius,radius,.012,12);
    if(type==='seal'){
      strip(t=>at(t,.029,.009),.0055,EDGE);
      for(let i=0;i<5;i++)stud(CLOTH,gold,at(i/5,.024,.015),.0071);
      stud(METAL,glow,at(0,0,.014),.015,.017,.008,6);
    }else if(type==='torch'){
      for(let i=0;i<4;i++)stud(CLOTH,gold,at(.25*i,.029,.012),.014,.016,.011,6);
      stud(METAL,glow,at(0,0,.017),.019,.035,.014,5);
      stud(METAL,0xffda8a,at(.5,.011,.024),.01,.016,.009,5);
    }else if(type==='voice'){
      strip(t=>at(t,.039,.007),.0051,EDGE);
      m.lathe(CLOTH,b,gold,[[-.022,.029],[-.015,.026],[.004,.018],[.017,.016],[.026,.005]].map(([h,r])=>[y+h,r,r*.51,x,z+side*.019]),12);
      stud(METAL,glow,at(.5,.028,.021),.011,.014,.01,7);
      stud(METAL,glow,at(.0,.008,.03),.008,.014,.01,6);
    }else{
      strip(t=>at(t,.031,.009),.0061,GILT);
      for(let i=0;i<10;i++)strip(t=>at(i/10,.021+t*(i%2?.029:.04),.014),t=>.011*(1-t)+.0001,EDGE);
      stud(METAL,glow,at(0,0,.017),.024,.024,.013,10);
    }
  }
  const geometry=m.seal();
  geometry.deleteAttribute('skinIndex');geometry.deleteAttribute('skinWeight');
  const brass=new T.MeshStandardMaterial({name:'Seal rim',vertexColors:true,metalness:.48,roughness:.22,side:T.DoubleSide});
  const gem=new T.MeshStandardMaterial({name:'Enamel',vertexColors:true,metalness:.13,roughness:.26,emissive:glow,emissiveIntensity:type==='seal'?.23:.83});
  const ornament=new T.Mesh(geometry,[brass,gem]);
  ornament.name='Charm '+type;return ornament;
}
export function clasp(role,parent) {
  if(!points[role])return null;
  let worn=null,mesh=null;
  function dispose(){
    if(!mesh)return;
    mesh.removeFromParent();
    mesh.geometry.dispose();mesh.material.forEach(m=>m.dispose());mesh=null;
  }
  return {apply(type='seal'){
    if(type===worn)return;
    dispose();worn=type;
    if(color[type]){
      mesh=cut(role,type);parent.add(mesh);
    }
  },dispose};
}
