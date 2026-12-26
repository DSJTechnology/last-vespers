import {Euler,Quaternion} from 'three';
import {V,mix,sat,ease} from './atelier.js';
import {reach} from './reach.js';
import {anchor} from './ground.js';

const {sin,cos,PI}=Math;
const rotation=(x,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YXZ'));
const aim=(bone,x,y,z,k)=>bone.quaternion.slerp(rotation(x,y,z),k);
const span=(t,a,b)=>ease((t-a)/(b-a));
const arch=(t,a,b,c,d)=>span(t,a,b)*(1-span(t,c,d));
const handle=()=>V(0,0,-.077);
const palm=(B,p,s,point,angle,k)=>reach(B,p,s,point.multiplyScalar(p.scale),handle(),angle,k,'sweep');
const pelvis=(B,x,y,z,k)=>B.pelvis.position.lerp(V(x,y,z),k);

// Swing the head of the hammer in a single arc. Counterweight and both
// hands travel as one. The last lift shifts the mass over the front knee,
// with the expanded faces taking more room at ground contact in phase two.
function fracture(B,p,pr,split){
  const big=p.role==='warden',load=span(pr,.052,.412);
  const k=arch(pr,0,.259,.812,1);
  const drop=span(pr,.446,.65),rise=span(pr,.718,.957);
  const shock=arch(pr,.65,.68,.692,.756);
  const strike=drop*(1-rise),forward=span(pr,.401,.634)*(1-rise);
  const depth=.241*forward+.083*shock;
  pelvis(B,.042*(1-forward),.681+.149*load-depth,-.008-.206*forward,k);
  aim(B.pelvis,0,-.151+.224*load-.27*forward,.047*(1-load),k);
  aim(B.chest,-.113+.272*load-.873*forward-.11*shock,.224*(1-load)+.097*forward,.09-.091*load,k);
  aim(B.head,.04-.228*load+.551*forward+.071*shock,-.156*(1-load),-.093+.089*load,k);
  anchor(B,1,.222,.083,-.382,k);
  anchor(B,-1,-.211,.083+.129*forward,.36,k,-.867*forward);
  const y=(big?.749+.084*split:.695)+.064*sin(PI*span(pr,.65,.722));
  const high=.487*load;
  const q=rotation(.076+high-(2.213+.076+high)*strike,-.268*(1-load)-.39*forward,-.387*(1-load)-.049*strike);
  const grip=V(.337-.256*load,1.14+.581*load,-.37+.156*load)
    .lerp(V(.146,y,big?-.361:-.389),strike);
  // Pull the shaft into view before the arms take its full weight.
  grip.z-=.168*sin(PI*strike);
  palm(B,p,1,grip.clone(),q,k);
  const other=grip.add(V(0,-.163,0).applyQuaternion(q));
  palm(B,p,-1,other,q.clone().multiply(rotation(0,.83,.11)),k*span(pr,.099,.3));
}

function charge(B,p,pr,weight){
  const k=Math.max(weight,arch(pr,0,.221,.778,1));
  const shove=arch(pr,.304,.65,.684,.906);
  const catchBlow=arch(pr,.65,.711,.732,.868);
  const dash=weight*(1-shove);
  const lean=.188+.328*shove+.264*dash-.229*catchBlow;
  const press=.288*shove-.097*catchBlow;
  pelvis(B,-.048,.673-.086*shove-.041*catchBlow+.099*dash,-.027-press,k*(1-.76*dash));
  aim(B.pelvis,0,-.12-.145*shove,.043,k);
  aim(B.chest,-lean,-.424+.067*shove+.223*catchBlow,.104-.063*shove,k);
  aim(B.head,.675*lean,.386,-.057,k);
  anchor(B,-1,-.162,.083,-.417-.084*shove,k*(1-dash));
  anchor(B,1,.218,.102+.137*shove,.319-.113*shove,k*(1-dash),-.112-.863*shove);
  const shield=rotation(-.179+.268*shove-.236*catchBlow,.169-.139*shove+.234*catchBlow,-.176+.167*shove);
  palm(B,p,-1,V(-.114+.091*shove,1.082-.127*dash-.036*shove,-.461-.521*shove+.191*catchBlow-.147*dash),shield,k);
  const trail=rotation(-2.591-.77*dash-.246*shove,-.876+.106*shove,-.216);
  palm(B,p,1,V(.395+.104*shove,.973+.062*dash,.128+.184*dash+.073*shove),trail,k);
}

function fleche(B,p,pr,weight,range){
  const k=Math.max(weight,arch(pr,0,.286,.811,1));
  const dart=arch(pr,.224,.65,.68,.928),dash=weight*(1-dart);
  const spring=arch(pr,.081,.366,.53,.637);
  const reachAfter=arch(pr,.65,.711,.727,.84);
  const lean=.287+.292*dart+.281*dash;
  pelvis(B,.02,.623-.066*dart-.067*spring+.175*dash,-.032-.278*dart-.043*reachAfter,k);
  aim(B.pelvis,0,.387-.13*dart,.063-.165*dart,k);
  aim(B.chest,-lean,.273+.124*dart,-.044+.174*dart+.211*dash,k);
  aim(B.head,.554*lean,-.504-.06*dart,.011-.147*dash,k);
  anchor(B,1,.181,.083,-.459-.172*dart,k*(1-dash));
  anchor(B,-1,-.204,.104+.104*dart,.386-.044*dart,k*(1-dash),-.176-.774*dart);
  aim(B['upper-1'],-.364-1.09*dart-.768*dash,.072,-.443-.284*dart,k);
  aim(B['fore-1'],-.633-.698*dart-.444*dash,0,.047,k);
  aim(B['palm-1'],-.051-.24*dart,.14,.587,k);
  const coil=rotation(-1.252+.164*spring-1.226*dash,.079-.116*dash,-.528-.852*dash);
  palm(B,p,1,V(.308+.185*dash,.969-.138*spring,-.146+.231*spring+.44*dash),coil,k);
  if(dart>.001){
    const aim=rotation(-1.54+.111*reachAfter,.063,-.026);
    const distance=Math.min(1.79,Math.max(1.366,range||1.55));
    reach(B,p,1,V(.023,1.164,-distance+.076+.098*reachAfter),V(.124,.961,-.077),aim,dart,'sweep');
  }
}


// Brace the bow on a bent leg. Lateral cant keeps the lower limb clear
// of cover. The string solver below the hand pass still owns the nock.
function stalk(B,p,pr,t,k,attack,special){
  const lift=attack?arch(pr,0,.305,.737,1):0;
  const twitch=attack?arch(pr,.603,.681,.702,.901):0;
  if(k>.001){
    const peek=sin(t*1.35)*(1-lift);
    pelvis(B,-.063+.031*peek,.568+.016*peek+.067*lift,-.02-.047*lift,k);
    aim(B.pelvis,0,-.256-.274*lift,.112,k);
    aim(B.chest,-.253+.14*lift,-.277-.38*lift,.167+.036*peek,k);
    aim(B.head,.102+.051*lift,.579+.576*lift-.197*peek,-.146,k);
    anchor(B,-1,-.199,.083,-.417,k);
    anchor(B,1,.222,.181,.377,k,-.969);
    palm(B,p,-1,V(-.35,.97,-.435),rotation(-.291,.083,-.908),k*(1-lift));
    palm(B,p,1,V(.162,.889,-.448),rotation(-.381,-.513,-.686),k*(1-lift));
  }
  if(lift>.001){
    const peel=special?1:0;
    B.head.rotation.z+=.126*peel*lift;
    B.chest.rotation.y-=.107*peel*lift;
    B.chest.rotation.x+=.079*twitch;
    const tilt=-.03-.579*k-.45*peel+.203*twitch;
    const angle=rotation(.022-.075*twitch,.039,tilt);
    const point=V(-.082*k+.078*twitch,1.398-.164*k+.078*peel+.06*twitch,-.624-.091*k+.081*twitch);
    reach(B,p,-1,point,handle(),angle,lift,true);
  }
}

function focus(B,p,t,flight,read,attack,pr,counter){
  const hover=.112*flight;
  const orbit=.7*sin(2.44*t)+.3*sin(4.8*t-.21);
  const channel=attack?arch(pr,0,.272,.771,1):0;
  const release=attack?arch(pr,.394,.65,.682,.928):0;
  const rise=attack?span(pr,.028,.431):0;
  if(flight>.001){
    // Ione rides a current while crossing the line. Her legs uncurl at
    // different rates and her shoulders lead the crystal through turns.
    pelvis(B,.043*orbit,.994+.052*sin(t*4.2),.039,flight);
    aim(B.pelvis,0,.196+.11*orbit,-.053,flight);
    aim(B.chest,-.114,-.397-.167*orbit,.081+.103*orbit,flight);
    aim(B.head,.098,.19+.066*orbit,-.088-.033*orbit,flight);
    anchor(B,1,.148,.397+.059*orbit,.489,flight,-1.07);
    anchor(B,-1,-.171,.251-.051*orbit,.188,flight,-.654);
    palm(B,p,1,V(.51,1.169+.046*orbit,.266),rotation(-.986,-.767,-1.28),flight);
    palm(B,p,-1,V(-.48,1.439+.046*orbit,-.439),rotation(.096,.204,-.227),flight);
  }
  if(read>.001){
    aim(B.head,-.359+.068*orbit,.119+.079*orbit,-.096,read);
    aim(B.chest,-.131,.019,.022,read);
    palm(B,p,-1,V(-.083,1.049+.104*orbit,-.425),rotation(.022,.073,-.094),read);
    palm(B,p,1,V(.121+.046*sin(3.14*t),1.23+.154*orbit,-.439),rotation(.255,.916,-1.314),read);
  }
  if(channel>.001){
    const trace=sin(PI*rise);
    const f=counter?1:0;
    aim(B.chest,.063-.27*release,-.309+.259*rise-.578*release,-.196*trace+.232*f*release,channel);
    aim(B.head,.06+.085*release,.23-.162*rise+.387*release,.091*trace-.12*f*release,channel);
    const lead=V(-.216-.234*trace-.082*rise,1.081+hover+.486*rise,-.369-.146*trace);
    lead.lerp(V(-.106-.412*f,1.277+hover+.241*f,-.738+.229*f),release);
    const left=rotation(.043+.44*rise-.779*release,.14+.361*trace,-.319*trace-.433*f*release);
    palm(B,p,-1,lead,left,channel);
    // The right hand catches a spark then sweeps it loose. Counterspell
    // closes the wrists across the heart before breaking both arms outward.
    const trail=V(.289-.35*rise,1.023+hover+.476*rise+.168*trace,-.457+.088*rise);
    trail.lerp(V(.443-.33*f,1.166+hover+.314*f,-.291-.427*f),release);
    const right=rotation(.421+.263*rise-.281*release,.59+.419*rise-.852*release,-.998-.367*rise+.83*release);
    palm(B,p,1,trail,right,channel);
  }
}

function spark(B,p,phase){
  const raise=arch(phase,0,.396,.428,.658);
  const strike=arch(phase,.419,.65,.701,.971);
  const k=arch(phase,0,.244,.747,1);
  aim(B.chest,.049*raise-.165*strike,-.174*raise+.22*strike,-.06*raise,k);
  aim(B.head,-.044*raise+.061*strike,.157*raise-.21*strike,.052*raise,k);
  const point=V(.331+.175*raise,1.141+.148*raise+.027*strike,-.326+.158*raise-.263*strike);
  palm(B,p,1,point,rotation(-.061+.31*raise-.948*strike,.079*strike,-.166-.268*raise),k);
}

export function techniques(B,p){
  const r=p.role,tank=r==='tank',duel=r==='duelist',giant=r==='brute'||r==='warden';
  let sprint=0,inspect=0,flight=0;
  function update(dt,state,attack,split){
    const key=attack?state.spell:'',pr=state.progress||0,time=(state.time||0)+6*p.seed;
    if(giant&&(key==='shatter'||key==='crush'))fracture(B,p,pr,split);
    if(giant||state.seated||state.hall||state.action==='down'){inspect=sprint=flight=0;return}
    const pause=state.inspect&&!state.rest&&!state.dashing&&(state.speed||0)<1.12;
    inspect=mix(inspect,pause?1:0,1-Math.exp(-dt*7.8));
    if(tank||duel){
      const pulse=state.dashing?1-.123*cos((state.dashProgress||0)*2*PI):0;
      sprint=mix(sprint,sat(pulse),1-Math.exp(-dt*(state.dashing?22:12)));
      const active=key===(tank?'charge':'lunge');
      if(active||sprint>.002)(tank?charge:fleche)(B,p,active?pr:0,sprint,state.reach);
      else if(inspect>.002&&!attack){
        const glance=.607*sin(time*1.141)+.182*cos(time*2.02);
        aim(B.chest,tank?-.072:-.148,.296*glance,.043,inspect);
        aim(B.head,tank?.092:-.015,glance,.039*sin(time*4.68),inspect);
        if(tank)palm(B,p,-1,V(-.344,1.202,-.394),rotation(-.049,.477,-.127),inspect);
        else palm(B,p,-1,V(-.133,1.161,-.344),rotation(.157,-.866,.284),inspect);
      }
    }else if(r==='priest'&&Number.isFinite(state.wandPhase)&&!state.rest&&(state.action==='idle'||state.action==='run'))spark(B,p,state.wandPhase);
    else if(r==='ranger')stalk(B,p,pr,time,inspect,attack,key==='peel');
    else if(r==='mage'){
      const air=state.combat&&!state.rest?sat(((state.speed||0)-.32)/2.24):0;
      flight=mix(flight,air,1-Math.exp(-dt*(air>flight?8:6)));
      focus(B,p,time,flight,inspect,attack,pr,key==='counter'||key==='control');
    }
  }
  return {update,get crouch(){return inspect}};
}
