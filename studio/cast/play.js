import * as T from 'three';
import {createActor} from '../../src/cast.js';

const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,16/9,.02,100);
const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
gl.setSize(1280,720);document.body.style.margin='0';document.body.append(gl.domElement);
gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1;
scene.background=new T.Color('#5b6576');
const light=(color,intensity,x,y,z)=>{
  const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);
};
light(0xffd5aa,2.42,3,5,4);light(0xa2ddff,2.24,-3,3,3);light(0xffebb3,.86,5,0,-1);
scene.add(new T.HemisphereLight(0xfff3df,0xbaadb7,1.29));
const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x475362}));
floor.rotation.x=-Math.PI/2;scene.add(floor);
const grid=new T.GridHelper(48,96,0x737988,0x4f5b71);grid.position.y=.004;scene.add(grid);
let actors=[],now=0,last=0,scenario='',recorder,lastT=0,index=0,marks=[],pictures=[],running=false;
window.trace=[];window.finished=false;
const config={
  stance:{roles:['tank','knight','duelist','ranger','mage'],marks:[.02,.21,.37,.56,.79,.84,.94,1.18,1.39,1.54,1.66,1.95],duration:2.25},
  brace:{roles:['knight','tank'],marks:[.11,.38,.57,.697,.765,.802,.852,.913,.967,1.14,1.39,1.69],duration:2.07},
  look:{roles:['mage','priest','tank'],marks:[.08,.31,.59,.92,1.25,1.54,1.89,2.32,2.58,2.94,3.19,3.57],duration:4.04},
  breaker:{roles:['warden'],marks:[.13,.76,1.06,1.47,1.75,2.01,2.47,2.81],duration:3.11},
  crown:{roles:['sovereign'],marks:[.13,.69,1.17,1.78,2.26,2.68,3.22,3.55,3.98,4.26,4.63,5.11],duration:5.33},
  toast:{roles:['tank'],marks:[.11,.42,.85,1.31,1.8,2.17,2.48,2.78,3.25,3.75,4.18,4.69],duration:4.98},
  defense:{roles:['knight','tank'],marks:[.05,.44,.677,.72,.785,.85,.98,1.13,1.29,1.55,1.71,1.82],duration:2.1},
  flurry:{roles:['duelist','knight'],marks:[.04,.16,.25,.32,.39,.495,.56,.644,.74,.92,1.01,1.13],duration:1.46},
  bow:{roles:['ranger'],marks:[.04,.26,.52,.64,.845,.98,1.1,1.23],duration:1.52},
  prayer:{roles:['priest'],marks:[.04,.46,.76,1.25,1.84,2.25,2.67,2.75,2.91,3.21,3.62,3.95],duration:4.51},
  stride:{roles:['priest'],marks:[.12,.314,.663,.772,.89,.957,1.04,1.124,1.212,1.40,1.51,1.61,1.77,1.87,2.029,2.26],duration:2.79},
  conversation:{roles:['duelist','priest'],marks:[.12,.43,.86,1.33,1.65,1.81,1.92,2.12,2.5,2.78,3.17,3.51],duration:3.98}
};
const blend=t=>Math.max(0,Math.min(1,t));
function phase(t,contact,tail){return blend(t<=contact?.65*t/contact:.65+(t-contact)*.35/tail)}
function camera(x,y,z,u,v,w){cam.position.set(x,y,z);cam.lookAt(u,v,w)}
function frame(t,dt){
  let i=0;
  for(const a of actors){
    const state={time:t};
    const act=(wind,tail,delay=0)=>{
      const x=t-delay;
      state.action=x<0||x>wind+tail?'idle':'attack';
      state.progress=phase(x,wind,tail);
    };
    if(scenario==='look'){
      a.root.position.x=(i-1)*1.121;
      const speaker=t<1?0:t<2.3?2:t<3.22?1:-1;
      state.seated=true;state.hall=true;state.dinner=true;
      state.action=speaker===i?'talk':'listen';
      state.talk=speaker===i;state.mood=t<1.6?'angry':t<2.34?'sad':'happy';
      if(speaker>=0)state.lookAt=speaker===i?0:Math.atan2(i-speaker,.1);
      camera(.101,1.24,-3.93,0,.938,0);
    }else if(scenario==='stance'){
      const pose=[[-1.362,.429,-.85],[0,-.749,2.284],[1.347,.158,.977],[3.29,1.07,1.135],[-3.32,1.29,-1.01]][i];
      a.root.position.set(pose[0],0,pose[1]);a.root.rotation.y=pose[2];
      state.combat=t>.122;
      if(!i){
        state.brace=t>.33&&t<.791;
        state.hit=blend(1-(t-.78)/.24)*(t>.78);
        state.impact=t>=.78&&t<.815;
        act(.56,.54,1.067);
      }else if(i===1){act(.78,.61);state.intoShield=true;}
      else if(i===2)act(.34,.34,.912);
      else act(i===3?.75:1.1,.43,.332);
      camera(0,3.054,10.21,0,1.23,0);
    }else if(scenario==='crown'){
      state.phase=t>=2.52?3:t>=1?2:1;
      state.spell='pulse';act(2.55,.62,1.14);
      camera(-1.74,2.56,-8.61,0,2.16,0);
    }else if(scenario==='breaker'){
      state.phase=t>=.83?2:1;
      state.spell='shatter';act(1.32,.73,.878);
      camera(-3.05,2.14,-6.39,0,1.84,0);
    }else if(scenario==='toast'){
      state.time=t+1.64;state.hall=true;state.seated=true;state.dinner=true;
      state.action='rest';
      camera(1.54,1.14,-1.28,0,1.025,0);
    }else if(scenario==='defense'||scenario==='brace'){
      state.combat=true;
      a.root.position.z=i?-.905:.905;
      a.root.rotation.y=i?Math.PI:0;
      if(scenario==='brace')camera(3.14,2.279,-3.23,0,.971,-.343);
      else camera(5.48,1.52,.34,0,1.39,0);
      if(!i){act(.772,.707);state.intoShield=true}
      else {
        act(.57,.42,1.218);
        state.brace=t>.337&&t<.78;state.impact=t>=.772&&t<.8;
        if(t>=.772&&t<1.13){
          state.action='block';state.progress=(t-.772)/.358;state.hit=1-state.progress;
        }
      }
    } else if(scenario==='flurry'){
      state.combat=true;
      a.root.position.z=i?-.777:.777;
      a.root.rotation.y=i?Math.PI:0;
      camera(4.61,1.26,-1.75,0,1.13,0);
      if(!i)act(.382,.405);
      else {act(.7,.54,.382);state.hit=1-blend((t-.382)/.23);if(t<.382)state.hit=0}
    } else if(scenario==='bow'){
      state.combat=true;
      camera(2.742,1.48,-2.755,0,1,0);act(.936,.446);
    } else if(scenario==='prayer'){
      state.combat=true;
      camera(.4,2.536,3.479,0,1.021,0);
      state.action=t<2.7?'cast':t<3.16?'heal':t>3.85?'idle':'run';
      state.progress=t<2.7?t/2.7:blend((t-2.7)/.45);
      state.spell='choir';
      state.speed=state.action==='run'?4.09:0;
    } else if(scenario==='conversation'){
      a.root.position.z=i?-.31:1.08;
      a.root.rotation.y=i?Math.PI:0;
      const side=t>1.95?1:-1;
      cam.fov=53;cam.updateProjectionMatrix();
      camera(side*Math.sin(.55)*2.34,1.57,1.08-Math.cos(.55)*2.34,-side*.32*Math.cos(.55),1.19,.91);
      state.hall=true;state.talk=i?t>2.36:t<2.1;
      state.action=state.talk?'talk':'listen';
      state.mood=t<1.23?'angry':t<2.7?'sad':'happy';
    } else {
      state.speed=4.99*blend((t-.13)/.23)*(1-blend((t-2.22)/.24));
      state.action=state.speed>.15?'run':'idle';
      state.air=t>=1.37&&t<2.065?6.25-(t-1.37)*18:null;
      const x=t-1.37;
      a.root.position.y=state.air==null?0:6.25*x-9*x*x;
      grid.position.z=(grid.position.z+state.speed*dt)%.5;
      camera(3.98,1.21,2.15,0,1.19,0);
      state.onStep=s=>window.trace.push({t,step:s});
    }
    a.update(dt,state);i++;
  }
  gl.render(scene,cam);
  if(!running)return;
  if(index<marks.length&&t>=marks[index]){
    const actual=actors.map(a=>({role:a.root.name,tip:a.tip.getWorldPosition(new T.Vector3()).toArray(),hand:a.hand.getWorldPosition(new T.Vector3()).toArray()}));
    window.trace.push({t,index,actual});
    pictures.push(gl.domElement.toDataURL('image/jpeg',.91).split(',')[1]);index++;
  }
}
function loop(clock){
  const t=(clock-now)/1000,dt=Math.max(.001,Math.min(.08,t-lastT));lastT=t;
  frame(t,dt);
  if(t>=config[scenario].duration&&running){running=false;recorder.stop();return}
  if(running)requestAnimationFrame(loop);
}
function setup(sc){
  cam.fov=32;cam.updateProjectionMatrix();actors.forEach(a=>a.dispose());scenario=sc;
  actors=config[sc].roles.map(r=>{const a=createActor(r);scene.add(a.root);return a});
  marks=config[sc].marks;index=0;lastT=0;
  for(let i=0;i<8;i++)frame(0,1/60);
  window.trace=[];pictures=[];window.finished=false;
}
window.setup=setup;
window.addEventListener('keydown',e=>{
 if(e.code!=='Space'||running)return;
 recorder=new MediaRecorder(gl.domElement.captureStream(60),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:7000000});
 const chunks=[];
 recorder.ondataavailable=e=>{if(e.data.size>0)chunks.push(e.data)};
 recorder.onstop=async()=>{
   const data=new Uint8Array(await new Blob(chunks).arrayBuffer());
   let s='';for(let i=0;i<data.length;i+=8192)s+=String.fromCharCode(...data.subarray(i,i+8192));
   window.result={frames:pictures,trace:window.trace,video:btoa(s)};
   window.finished=true;
 };
 recorder.start();running=true;now=performance.now();
 requestAnimationFrame(loop);
});
setup('defense');
