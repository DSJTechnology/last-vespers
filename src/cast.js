import * as T from 'three';
import {Atelier,materials,CREAM,TEAL,V} from './cast/atelier.js';
import {skeleton,director} from './cast/motion.js';
import {loaf} from './cast/ground.js';
import {face,coiffure,braid} from './cast/face.js';
import {clasp} from './cast/charms.js';
import {guild,citizenModel} from './cast/guild.js';
import {drowned,monster} from './cast/foundry.js';
import {backs,beard,cup,shortHair,pony,riverHair,plate,fur,hood,sword,shield,archery,crystal} from './cast/company.js';
import {legs,arms,gown,body,staff,bottle} from './cast/costume.js';

const wardrobe=new Map();
let sequence=0;
const patterns={
  ...drowned,...guild,
  tank:{height:1.91,male:true,xArm:.216,xElbow:.282,skin:0xc1794a,hair:0x31201f,eye:0x976334,heavy:1,coat:0x24223a,robe:0x405887,mantle:0x2a508e,trim:0xdea75b,plate:0x68728b,bracer:0x65718a,gem:0x5298cf,glove:0x3a2725,leftGrip:true,shoulder:1.21},
  duelist:{height:1.69,skin:0xf0af7e,hair:0xad3022,eye:0x618482,robe:0x94273b,mantle:0xd8363a,trim:0xebaa52,legs:0x4f322b,glove:0x483536,shoulder:false},
  ranger:{height:1.8,male:true,xArm:.204,xElbow:.257,skin:0xbe7753,hair:0x321a18,eye:0x795332,robe:0x694632,mantle:0x39775a,trim:0xd89c51,legs:0x393439,glove:0x44251f,leftGrip:true,shoulder:false},
  mage:{height:1.75,skin:0x8b4b3a,hair:0xe2e2f9,eye:0x85cfe6,robe:0x437da7,mantle:0xdeeaff,gem:0x78c8ff,trim:0xf6d483,plate:0xacc5e6,shoulder:.88,bracer:0xddedff,rightOpen:true}
};
function pattern(role,reserve){
  let preset=patterns[role]||{};
  if(role==='hawker'){
    role='merchant';
    preset={...guild.merchant,hawker:true,height:1.82,robe:0x282953,mantle:0x495c91,skin:0x874f3c,hair:0x201721,trim:0xd4deea,bracer:0x463153,gem:0xb7daff,eye:0x8ac0ed};
  }
  if(reserve==='trainee'&&['ranger','mage','duelist','tank'].includes(role)){
    const youth=guild.trainee;
    preset={...preset,reserve:true,height:1.787,male:true,skin:youth.skin,hair:youth.hair,eye:0x508789,
      robe:0xeee2be,coat:0x39446d,mantle:0x5e789f,bracer:0x6c4337,plate:0x7b889a,trim:0xe1ac64,gem:0x35c8ce};
  }
  return {role,scale:(preset.height||1.74)/1.74,trim:0xe6a04b,xArm:.19,xElbow:.24,robe:TEAL,mantle:CREAM,hair:0x66322a,eye:0x31898d,skin:0xe49b68,gem:0x75eadf,seed:(++sequence*.61803399)%1,...preset};
}
function tailor(p,rig,folded=false) {
  const m=new Atelier(p.role,rig);
  if(guild[p.role])citizenModel(m,p);
  else if(drowned[p.role])monster(m,p);
  else {
  legs(m,p);body(m,p);arms(m,p);
  if(p.reserve){
    const perrin={...p,role:'trainee'};
    face(m,perrin);shortHair(m,perrin);
  }else face(m,p);
  switch(p.role){
    case 'tank':
      plate(m,p);if(!p.reserve){shortHair(m,p);beard(m,p)}backs(m,p,1.037,.393);fur(m,p);sword(m,p);shield(m,p);if(p.seated)cup(m,p);break;
    case 'duelist':
      if(!p.reserve)pony(m,p);backs(m,p,.819,.229);sword(m,p,true);break;
    case 'ranger':
      if(!p.reserve){beard(m,p,false);hood(m,p)}backs(m,p,.798,.321);archery(m,p);break;
    case 'mage':
      if(!p.reserve)riverHair(m,p);gown(m,p);crystal(m,p);break;
    default:
      gown(m,p);coiffure(m,p);braid(m,p);staff(m,p);
  }
  if(rig.joint.loaf&&!p.seated){bottle(m,p);loaf(m,p)}
  }
  return folded?m.seal():{geometry:m.seal(),paints:materials(p.gem),users:0};
}
function contact(p){
  const n=64,texels=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=2*(i+.5)/n-1,y=2*(j+.5)/n-1;
    const d=x*x+y*y;
    const k=Math.max(0,1-d);
    texels.set([255,255,255,Math.round(255*k*k*(.48+.52*k**8))],4*(j*n+i));
  }
  const map=new T.DataTexture(texels,n,n);map.needsUpdate=true;
  map.magFilter=map.minFilter=T.LinearFilter;map.name='Footfall';
  const mat=new T.MeshBasicMaterial({name:'Contact',map,color:0x140e21,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const mesh=new T.Mesh(new T.PlaneGeometry(1.53,1.024),mat);
  mesh.name='Footprint';mesh.rotation.x=-Math.PI/2;mesh.position.y=.012;
  return mesh;
}
export function createActor(role,reserve=null) {
  const root=new T.Group(),p=pattern(role,reserve),rig=skeleton(p);
  root.name=role;
  const key=p.reserve?'Perrin/'+role:role;
  if(!wardrobe.has(key))wardrobe.set(key,tailor(p,rig));
  const cut=wardrobe.get(key);cut.users++;
  const figure=new T.SkinnedMesh(cut.geometry,cut.paints);
  figure.name=role+' costume';figure.castShadow=true;figure.receiveShadow=true;
  figure.add(rig.joint.pelvis);
  const skin=new T.Skeleton(rig.bones);
  figure.bind(skin);
  figure.scale.setScalar(p.scale);
  figure.boundingSphere=new T.Sphere(V(0,1,0),1.95);
  const shadow=contact(p);
  root.add(figure,shadow);
  const socket=(id,name,pt)=>{
    const node=new T.Object3D();
    node.name=name;node.position.copy(pt).sub(rig.at[id]);rig.joint[id].add(node);return node;
  };
  const hand=socket('palm-1','Spell',V(-p.xElbow,1.111,-.447));
  const bellGrip=role==='merchant'?socket('palm-1','Lio',V(-p.xElbow,1.111,-.374)):null;
  const tip=role==='knight'?socket('palm1','Clapper',V(p.xElbow,1.873,-.374)):
    p.tip?socket('palm1','Work',V(p.xElbow,1.104+p.tip,-.374)):role==='shade'?socket('palm1','Claw',V(p.xElbow,1.058,-.569)):
    role==='warden'||role==='brute'?socket('palm1','Hammer',V(p.xElbow,role==='brute'?1.9:2,-.374)):
    role==='ranger'?socket('carry-1','Arrow',V(-p.xElbow,1.11,-.473)):
    role==='mage'?socket('carry-1','Ice',V(-p.xElbow,1.293,-.444)):
    socket(rig.joint.carry1?'carry1':'palm1','Crown',V(p.xElbow+(role==='duelist'?.124:0),role==='duelist'?2.065:role==='tank'?2.015:1.981,-.374));
  const pose=director(rig,p),pin=clasp(role,rig.joint.chest);
  function update(dt,state={}){
    pin?.apply(state.charm);
    pose(dt,state);
    if((pin||bellGrip)&&state.seated){
      if(!cut.folded)cut.folded=tailor({...p,seated:true,rightOpen:role!=='tank',leftGrip:!!bellGrip},rig,true);
      figure.geometry=cut.folded;
    }else figure.geometry=cut.geometry;
    const lift=Math.max(root.position.y,0),fallen=state.action==='down';
    shadow.scale.set(p.scale*(1+lift*.16),p.scale*(fallen?2.26:1+lift*.14),1);
    shadow.position.y=.012-lift;shadow.position.z=fallen?-.064:0;
    shadow.material.opacity=(role==='shade'?.47:.72)/(1+lift*1.79);
  }
  update(1/60);
  let disposed=false;
  function dispose(){
    if(disposed)return;
    disposed=true;pin?.dispose();root.removeFromParent();skin.dispose();
    shadow.material.map.dispose();shadow.material.dispose();shadow.geometry.dispose();
    if(--cut.users===0){
      wardrobe.delete(key);cut.geometry.dispose();cut.folded?.dispose();
      for(const mat of cut.paints){mat.map?.dispose();mat.dispose()}
    }
  }
  return {root,hand,tip,bellGrip,update,dispose};
}
