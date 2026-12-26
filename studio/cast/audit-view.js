import {createActor} from '../../src/cast.js';
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const shot=(name,t)=>{
  if(name==='Brace')return {action:t>=.75&&t<1.13?'block':'idle',combat:true,brace:t>.33&&t<.75,impact:t>=.75&&t<.78,hit:t<.75?0:Math.max(0,1-(t-.75)/.24)};
  if(name==='Clapper')return {action:'attack',progress:t<=.75?.65*t/.75:.65+.35*(t-.75)/.625,combat:true,intoShield:true,reach:1.81};
  if(name==='Company')return {action:'attack',progress:t,combat:true};
  if(name==='Finale')return {action:'attack',combat:true,progress:t/4,phase:t<.71?1:t<2.44?2:3,spell:'pulse'};
  if(name==='Choir')return {combat:true,action:t<=2.7?'cast':'heal',progress:t<=2.7?t/2.7:Math.min(1,(t-2.7)/.43),spell:'choir'};
  if(name==='Drink')return {action:'drink',rest:'drink',restProgress:t/8,progress:t/8};
  if(name==='Bread')return {action:'idle',rest:'bread',restProgress:t/3};
  if(name==='Collapse')return {action:'down',progress:Math.min(1,t*1.4)};
  if(name==='Jump'){
    const a=t-.187;
    return a<=0||a>=.694?{action:'run',speed:5.36}:{action:'jump',speed:5.36,air:6.25-18*a};
  }
  if(name==='Spark')return {action:'idle',combat:true,wandPhase:t/.78};
  if(name==='Glide')return {action:'run',speed:t<.816?4.75:0,combat:true};
  if(name==='Rush')return {action:'run',combat:true,speed:10.44,dashing:true,dashProgress:t/.6};
  if(['charge','lunge','peel','counter','shatter','crush'].includes(name)){
    const [windup,tail]={charge:[.44,.56],lunge:[.28,.38],peel:[.52,.49],counter:[.28,.42],shatter:[1.67,.77],crush:[1.2,.9]}[name];
    const progress=t<=windup?.65*t/windup:.65+.35*(t-windup)/tail;
    return {action:'attack',combat:true,phase:name==='shatter'?2:1,progress,spell:name,inspect:name==='peel'?'crouch':null};
  }
  if(name==='Walk')return {action:'run',speed:4.9};
  if(name==='Talk')return {action:'talk',talk:t<1.36,hall:true};
  if(name==='Labour')return {action:'work'};
  return {};
};
const moments={Brace:1.533,Clapper:1.375,Finale:4,Company:1,Choir:3.133,Drink:8,Bread:3,Collapse:1.73,Jump:1.23,Glide:1.42,Spark:.78,Rush:.6,charge:1,lunge:.66,peel:1.01,counter:.7,shatter:2.44,crush:2.1,Walk:1,Talk:2,Labour:6.4};
function perform(actor,name,rig){
  const duration=moments[name],N=Math.round(duration*30),times=[],tracks=[];
  for(const bone of rig)tracks.push({bone,x:[],r:[],s:[]});
  const sample=[];
  for(let i=0;i<=N;i++){
    const t=duration*i/N;times.push(t);
    actor.update(1/30,{time:t,...shot(name,t)});
    actor.root.updateMatrixWorld(true);
    for(const {bone,x,r,s} of tracks){
      bone.position.toArray(x,x.length);
      bone.quaternion.toArray(r,r.length);
      bone.scale.toArray(s,s.length);
    }
    if([0,Math.round(.3*N),Math.round(.65*N),N].includes(i)){
      const point=b=>actor.root.getObjectByName(b).getWorldPosition(new T.Vector3()).toArray();
      sample.push({time:t,head:point('head'),hand:point('palm-1'),foot:point('foot1')});
    }
  }
  const baked=[];
  for(const {bone,x,r,s} of tracks){
    baked.push(new T.VectorKeyframeTrack(bone.name+'.position',times,x),new T.QuaternionKeyframeTrack(bone.name+'.quaternion',times,r),new T.VectorKeyframeTrack(bone.name+'.scale',times,s));
  }
  return {clip:new T.AnimationClip(name,duration,baked),sample};
}
window.exportActor=async name=>{
  const role=name.replace('sub_','');
  const a=createActor(role,name===role?null:'trainee'),figure=a.root.children[0];
  const bones=figure.skeleton.bones;
  const npc=['cook','smith','trainee','reader','merchant','tender','hawker'].includes(role);
  const party=['tank','duelist','ranger','mage'].includes(role);
  const scenes=npc?['Labour','Talk']:role==='priest'?['Walk','Choir','Drink','Talk']:party?['Walk','Company','Talk']:['Walk','Company'];
  if(role==='sovereign'||role==='warden')scenes.push('Finale');
  if(role==='tank')scenes.push('Brace');
  if(role==='knight')scenes.push('Clapper');
  if(role==='priest')scenes.push('Jump','Spark');
  if(party)scenes.push('Drink','Bread');
  const extra={tank:['Rush','charge'],duelist:['Rush','lunge'],ranger:['peel'],mage:['Glide','counter'],warden:['crush','shatter'],brute:['crush']};
  scenes.push(...(extra[role]||[]));
  if(!npc)scenes.push('Collapse');
  const motion=scenes.map(name=>perform(a,name,bones));
  for(let i=0;i<40;i++)a.update(1/60,{time:0,action:'idle'});
  a.root.updateMatrixWorld(true);
  a.root.getObjectByName('Footprint').visible=false;
  const data=await new GLTFExporter().parseAsync(a.root,{binary:true,animations:motion.map(m=>m.clip)});
  const glb=await new GLTFLoader().parseAsync(data,'');
  const player=new T.AnimationMixer(glb.scene),report={role:name,bytes:data.byteLength,keys:bones.length,clips:{}};
  for(const {clip,sample} of motion){
    const round=glb.animations.find(v=>v.name===clip.name);
    const action=player.clipAction(round);
    action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
    let peak=0;
    for(const frame of sample){
      player.setTime(frame.time);glb.scene.updateMatrixWorld(true);
      const err=(id,v)=>glb.scene.getObjectByName(id).getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3().fromArray(v));
      peak=Math.max(peak,err('head',frame.head),err('palm-1',frame.hand),err('foot1',frame.foot));
    }
    report.clips[clip.name]={duration:round.duration,tracks:round.tracks.length,peakJointPositionError:peak};
    action.stop();
  }
  const bytes=new Uint8Array(data);let text='';
  for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));
  a.dispose();return {report,data:btoa(text)};
};
