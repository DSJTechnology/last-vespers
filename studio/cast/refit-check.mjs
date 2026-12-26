import {createActor} from '../../src/cast.js';
import {Vector3} from 'three';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const names='priest,tank,duelist,ranger,mage,smith,cook,merchant,reader,tender,trainee,knight,brute,cantor,shade,warden,sovereign,hawker,sub_tank,sub_duelist,sub_ranger,sub_mage'.split(',');
const out='review/refit/cast/'+(process.argv[2]||'checks');
fs.mkdirSync(out,{recursive:true});
const rows=[];
for (const [index,name] of names.entries()) {
  const role=name.replace('sub_',''),reserve=role===name?null:'trainee';
  const a=createActor(role,reserve), b=createActor(role,reserve),figure=a.root.children[0];
  assert.equal(figure.geometry,b.root.children[0].geometry);
  b.dispose();b.dispose();
  const report={role,reserve,keys:figure.skeleton.bones.length,frames:0,worstWeightError:0,maxTriangles:0};
  function geometry(){
    let count=0;
    a.root.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const g=mesh.geometry;
      count+=g.index.count/3;
      for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite),role+' nonfinite mesh');
      if(mesh.isSkinnedMesh){
        const w=g.attributes.skinWeight,idx=g.attributes.skinIndex;
        for(let i=0;i<w.count;i++){
          const total=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i);
          report.worstWeightError=Math.max(report.worstWeightError,Math.abs(total-1));
        }
        assert(idx.array.every(k=>k<report.keys),role+' unbound');
        assert(report.worstWeightError<1e-6,role+' skin weights');
      }
    });
    report.maxTriangles=Math.max(report.maxTriangles,count);
    assert(count<70000,role+' triangle limit');
  }
  const point=new Vector3();
  let t=0;
  const check=(dt,s)=>{
    t+=dt;
    a.update(dt,{time:t,...s});
    a.root.updateMatrixWorld(true);
    figure.skeleton.update();
    assert(figure.skeleton.boneMatrices.every(Number.isFinite),role+' '+s.action+' bone');
    for(const q of [a.tip,a.hand]){
      q.getWorldPosition(point);
      assert(Number.isFinite(point.length())&&point.length()<10,role+' '+s.action+' socket');
    }
    report.frames++;
  };
  geometry();
  let groundSteps=0,airSteps=0;
  for(const fps of [30,60,120]){
    const dt=1/fps;
    for(let i=0;i<fps*2;i++){
      const x=i*dt,step=t=>groundSteps++;
      const jumping=i>fps*.5&&i<fps*1.21;
      check(dt,{action:jumping?'jump':'run',air:jumping?6.25-(x-.5)*18:null,speed:i>fps*1.84?0:5.35,turn:4*Math.sin(3*x),strafe:Math.sin(6*x),backwards:Math.cos(6*x)<0,onStep:jumping?()=>airSteps++:step});
    }
    for(const [action,spell] of [
      ['attack','strike'],['attack','toll'],['attack','pulse'],['attack','control'],['attack','shatter'],
      ['cast','choir'],['heal','choir'],['cast','slow'],['cast','rez'],['cast','quick'],['drink','drink'],
      ['talk'],['listen'],['work'],['block'],['hit'],['down'],['idle']
    ]){
      for(let i=0;i<=fps;i++){
        check(dt,{progress:i/fps,action,spell,combat:true,impact:i===Math.round(fps*.65),hit:i===0?.93:0,mood:['angry','sad','happy'][i%3],brace:i>fps*.61,intoShield:i>fps*.29&&i<fps*.69,phase:i>fps*.52?3:i>fps*.23?2:1});
      }
    }
  }
  for (const rate of [30,60,120]){
    const dt=1/rate,beats={tank:'charge',duelist:'lunge',ranger:'peel',mage:'counter',brute:'crush',warden:'shatter'};
    const inspect={tank:'watch',duelist:'patrol',ranger:'crouch',mage:'read'}[role];
    if(inspect)for(let i=0;i<rate*.72;i++)check(dt,{action:'idle',inspect});
    if(beats[role]||role==='priest'){
      if(role==='duelist'||role==='tank'||role==='mage')for(let i=0;i<rate*.67;i++)
        check(dt,{action:'run',combat:true,dashing:role!=='mage',dashProgress:i/(rate*.67),speed:role==='mage'?4.75:11.16});
      for(let i=0;i<=2*rate;i++){
        const progress=i/(2*rate);
        check(dt,{action:role==='priest'?'idle':'attack',combat:true,spell:beats[role],progress,phase:2,wandPhase:progress,inspect:role==='ranger'?'crouch':null});
      }
    }
    if(index<5||reserve)for(const rest of ['bread','drink']){
      const duration=rest==='drink'?8:3;
      for(let i=0;i<duration*rate;i++)check(dt,{action:rest==='drink'?'drink':'idle',rest,restProgress:i/(duration*rate)});
    }
    for(let i=0;i<rate*1.67;i++)check(dt,{action:'down',progress:Math.min(1,1.4*i/rate)});
  }
  report.groundSteps=groundSteps;report.airSteps=airSteps;
  assert(groundSteps>0&&airSteps===0);
  if(index<5||reserve){
    for(const seated of [true,false])for(const charm of ['sun','voice','torch','seal',null]){
      const s={seated,charm,lookAt:seated?1.3:null,hall:true,action:'rest'};
      check(1/60,s);geometry();
      let actual=null;
      a.root.traverse(o=>{if(o.name.startsWith('Charm '))actual=o.name.slice(6)});
      assert.equal(charm,actual);
    }
  }
  a.dispose();rows.push(report);
}
fs.writeFileSync(out+'/stress.json',JSON.stringify(rows,null,2),{flag:'wx'});
console.log('Sampled',rows.reduce((n,v)=>n+v.frames,0),'frames. Heaviest mesh',Math.max(...rows.map(v=>v.maxTriangles)),'triangles. Weight error',Math.max(...rows.map(v=>v.worstWeightError)));
