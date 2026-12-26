import {V,tau,dye,mix,ease,sat,blend,path,GILT,EDGE,OXIDE,INK,SKIN,METAL,CLOTH} from './atelier.js';

const noseRows=[
 // y,   width,  depth,   offset, nose ridge
 [1.486,.017,.023,-.054,.000],
 [1.494,.035,.047,-.041,.000],
 [1.506,.053,.066,-.026,.000],
 [1.523,.066,.077,-.013,.000],
 [1.544,.077,.088,-.003,.000],
 [1.555,.080,.091,-.001,.002],
 [1.561,.083,.093,.001,.019],
 [1.567,.085,.092,.002,.027],
 [1.575,.088,.091,.002,.020],
 [1.585,.090,.090,.002,.015],
 [1.597,.091,.090,.004,.010],
 [1.608,.091,.091,.004,.007],
 [1.619,.092,.095,.003,.004],
 [1.631,.093,.097,.003,.002],
 [1.660,.094,.101,.006,.000],
 [1.694,.088,.092,.009,.000],
 [1.72,.068,.070,.010,.000],
 [1.733,.039,.044,.011,.000],
 [1.739,.004,.004,.011,.000]
];
const bell=t=>Math.exp(-t*t);
function headShape(profile,x,y){
  let i=1;while(i<profile.length-1&&profile[i][0]<y)i++;
  const a=profile[i-1],b=profile[i],t=sat((y-a[0])/(b[0]-a[0]));
  const w=mix(a[1],b[1],t),h=mix(a[2],b[2],t),nose=mix(a[4],b[4],t);
  const side=Math.abs(x),q=sat(side/w);
  const cheek=.007*bell((side-.049)/.029)*bell((y-1.576)/.025);
  const orbital=.006*bell((side-.039)/.027)*bell((y-1.603)/.013);
  const lips=.004*bell(side/.024)*bell((y-1.533)/.016);
  const flat=h*Math.pow(1-q**2.3,1/2.3);
  return mix(a[3],b[3],t)-flat-nose*bell(side/.012)-cheek+orbital-lips;
}
export function face(m,p){
  const {skin,hair,eye,male}=p;
  // Width at the angle of the jaw, cheek, bridge, tilt and aperture of the
  // eye, height and thickness of brow, breadth and turn of the mouth.
  const [jaw,cheek,nose,cant,aperture,rise,thickness,mouth,smirk]=({
    priest:   [.97, 1,   1,   .003, .019, .006, .007, .026, .0017],
    duelist:  [.89, 1.06,.82, .008, .017, .011, .0063,.029, .0034],
    tank:     [1.31,1.11,1.3,-.001, .015, .005, .012, .029, .0002],
    ranger:   [1.05,1.05,1.41,.004, .014, .009, .0079,.026,-.0011],
    mage:     [1.08, .97,.86, .007, .020, .008, .0065,.031, .0011],
    merchant: [.95, 1.05,.96, .007, .016, .010, .006, .024, .0014],
    smith:    [1.39,1.12,1.1,-.003, .016, .003, .010, .031, .0004],
    cook:     [1.22,1.07,.82,-.001, .015, .008, .007, .028, .0035],
    tender:   [1.02, .94,1.2, .006, .021, .007, .009, .026, .0002],
    trainee:  [1.10,1.05,.93, .002, .021, .005, .008, .026, .0028],
    reader:   [1.03,1.01,1.35,.003, .015, .006, .009, .023,-.0014],
  })[p.role]||[1,1,1,.003,.018,.009,.007,.027,.002];
  const profile=noseRows.map(([y,w,d,z,tip])=>{
    const base=mix(jaw,cheek,ease((y-1.5)/.092));
    return [y,w*mix(base,male?1.055:1,ease((y-1.61)/.042)),d,z,tip*nose];
  });
  const front=(x,y)=>headShape(profile,x,y);
  const skinShade=(u,v,pos)=>{
    const {x,y,z}=pos;
    if(y>1.673&&p.role!=='reader')return dye(hair,.77);
    const blush=bell((Math.abs(x)-.052)/.029)*bell((y-1.574)/.019)*.29;
    const shadow=bell((Math.abs(x)-.04)/.038)*bell((y-1.613)/.014)*.44;
    const bridge=bell(x/.015)*bell((y-1.566)/.014)*.19;
    const rim=bell((Math.abs(x)-.083)/.024);
    const mouthShadow=bell((y-1.525)/.013)*bell(x/.026);
    const chin=bell((y-1.509)/.024)*bell(x/.04);
    const cheekLight=bell((Math.abs(x)-.054)/.024)*bell((y-1.586)/.016);
    const stubble=p.role==='ranger'?(.06+.13*rim)*ease((1.57-y)/.045):0;
    const sunlight=.68+.32*ease((y-1.487)/.052)-shadow*.51+.09*chin-.15*mouthShadow+.14*cheekLight-.085*rim-stubble;
    return dye(skin,sunlight+(z<-.1?.07:0),0xb8442c,z<-.045?blush+bridge+shadow*.47:0);
  };
  m.lathe(SKIN,(u,v,a)=>blend('jaw','head',Math.max(ease((a.y-1.501)/.04),ease((a.z+.065)/.09))),skinShade,profile.map(([y,w,d,z])=>[y,w,d,0,z]),60,(a,angle)=>{
    if(Math.cos(angle)>0) a.z=front(a.x,a.y);
    return a;
  });
  if(p.role==='duelist'||p.role==='trainee'||p.role==='priest'){
    for(const s of [-1,1])for(let j=0;j<(p.role==='duelist'?11:5);j++){
      const seed=17*(j+13*s),x=s*(.038+.019*Math.sin(7*seed)+.008*Math.cos(3*seed));
      const y=1.572+.004*Math.sin(seed*3)+.006*Math.cos(17*seed);
      const d=.00075+.0005*Math.sin(j*9.82);
      m.oval(SKIN,'head',dye(skin,.56),[x,y,front(x,y)-.00062],[d,d,.00065],6,4);
    }
  }
  const dark=male?0x321c1d:0x281420;
  // The dark mouth pocket and enamel sit beneath separately weighted lips.
  const lipY=(t,k)=>1.5325+(male?-.001:0)+t*t*smirk+k*.0027*(1-t*t);
  for(const s of [-1,1]){
    m.oval(SKIN,'head',dye(skin,.82,0xa34735,.13),[.09*s,1.579,.003],[.014,.024,.014],10,9);
    m.oval(SKIN,'head',dye(skin,.49),[.096*s,1.581,-.007],[.008,.013,.006],8,7);
    m.oval(SKIN,'head',dye(skin,.72,0xad503c,.36),[s*.009,1.563,front(s*.009,1.563)+.002],[.0072,.0048,.0054],10,7);
    m.oval(SKIN,'head',dye(skin,.27),[s*.0084,1.56,front(s*.009,1.563)-.002],[.0035,.0011,.0013],8,5);
    if(p.role==='mage'){
      for(let j=0;j<3;j++){
        const x=s*(.052+j*.006),y=1.581+.003*j;
        m.oval(METAL,'head',0xd3c9ee,[x,y,front(x,y)-.0007],[.0015,.004-j*.00083,.0011],5,4);
      }
    }
    if(p.role==='tank'&&s===1)m.cord(SKIN,'head',dye(skin,.58),t=>{
      const x=.066-.027*t,y=1.644-.085*t;
      return V(x,y,front(x,y)-.00076);
    },t=>.0012*Math.sin(3.141*t)+.0001,5,14);
    const eyeBone='eye'+s,brow='brow'+s;
    const eyeP=(u,v,depth=0)=>{
      const x=s*(.016+.048*u),a=Math.pow(Math.max(.001,Math.sin(Math.PI*u)),.8);
      const y=1.6+cant*(u-.44)+a*(aperture*v-.0068);
      return V(x,y,front(x,y)-.002-a*.0065-depth);
    };
    // Eyelids, iris, pupil, glints. Eyelid bone closes the full almond.
    m.patch(SKIN,eyeBone,(u,v)=>dye(0xffece0,1-v*v*.35),16,5,(u,v)=>eyeP(u,v),false,s<0);
    const iris=(x0,y0,xw,yw,d,c)=>{
      m.patch(SKIN,eyeBone,c,12,6,(u,v)=>{
        const x=(u*2-1),h=Math.sqrt(1-x*x);
        const yy=sat(y0+(v*2-1)*h*yw);
        return eyeP(x0+x*xw,yy,d);
      },false,s<0);
    };
    iris(.46,.55,.211,.59,.0012,0x1e1421);
    iris(.46,.54,.174,.50,.0017,(u,v)=>dye(eye,1.65-v*1.45));
    iris(.46,.61,.095,.34,.0022,0x15101a);
    iris(.462-s*.066,.71,.046,.122,.0028,0xfff9ed);
    m.cord(SKIN,eyeBone,dark,t=>eyeP(t,1,.002),t=>.001+.0015*t,6,16);
    m.cord(SKIN,eyeBone,dye(dark,1.5),t=>eyeP(.52+t*.47,.02,.001),t=>.0001+.0012*t,5,8);
    if(!male)m.cord(SKIN,eyeBone,dark,[eyeP(.64,.99,.002),eyeP(.86,.96,.002),eyeP(1,.99,.002),V(.073*s,1.612,front(.073,1.612)-.002)],t=>.0033*(1-t)+.0001,5,9);
    m.cord(SKIN,'head',dye(skin,.65,0x53142d,.18),t=>{
      const p=eyeP(.06+t*.89,1),y=p.y+.0034+.0034*Math.sin(Math.PI*t);
      return V(p.x,y,front(p.x,y)-.00073);
    },t=>.00013+.00052*Math.sin(Math.PI*t),4,13);
    if(p.role==='reader'||p.role==='cook'||p.role==='tank'){
      for(let i=0;i<2;i++)m.cord(SKIN,'head',dye(skin,.68),t=>{
        const x=s*(.054+.014*t),y=1.59+i*.005+.002*Math.sin(t*3);
        return V(x,y,front(x,y)-.00057);
      },t=>.0001+.00056*Math.sin(Math.PI*t),4,7);
    }
    m.patch(SKIN,brow,dye(hair,p.role==='mage'||p.role==='reader'?.34:.56),14,3,(u,v)=>{
      const x=s*(.015+.055*u),y=1.621+rise*Math.sin(u*2.97)+.002*u+(v-.5)*(thickness*(1-u*u)+.00035);
      return V(x,y,front(x,y)-.003-v*.001);
    },false,s<0);
    if(!male){
      m.cord(METAL,'head',GILT,t=>V(s*.095+.008*Math.cos(t*tau),1.554+.012*Math.sin(t*tau),-.003),.0018,5,14);
      m.oval(METAL,'head',EDGE,[s*.095,1.539,-.003],[.004,.009,.004],6,4);
    }
  }
  const lipWeights=(t,q)=>{
    const corner=Math.abs(t)**2.2;
    const loose=(1-corner)*q;
    return ['head',1-loose-corner,'jaw',loose,'smile',corner];
  };
  m.patch(SKIN,(u,v)=>lipWeights(u*2-1,1-v),0x32101b,18,4,(u,v)=>{
    const t=u*2-1,x=t*mouth,y=lipY(t,v*2-1);
    return V(x,y,front(x,y)-.0022);
  });
  m.patch(SKIN,'head',0xffebd6,16,2,(u,v)=>{
    const t=u*2-1,x=t*mouth*.78,y=lipY(t,-.59+v*1.16)-.0005;
    return V(x,y,front(x,y)-.00251);
  });
  const top=male?0x975a48:p.role==='mage'?0x813a38:0xa33c33;
  const lower=male?0xb56f5d:p.role==='mage'?0xbf6357:0xd36953;
  for(const s of [-1,1]){
    m.patch(SKIN,(u)=>lipWeights(u*2-1,s===1?0:1),s===1?top:lower,20,5,(u,v)=>{
      const t=u*2-1,x=t*mouth,y=lipY(t,s>0?.06:-.31)+s*(1-t*t)*v*(s>0?.0048-.00185*bell(t/.16):.0054);
      return V(x,y,front(x,y)-.003-.0027*(1-t*t)*(1-v*v));
    },false,s<0);
  }
}

export function coiffure(m,p){
  const {hair,male}=p,w=male?.116:.110;
  const streak=(u,v)=>dye(hair,(.67+.27*Math.cos(u*12.566)+.18*Math.sin(u*31.416))*(.82+.65*Math.sin(v*2.8)));
  // Sculpted crown, temples swept towards the back of the skull.
  m.patch(SKIN,'head',streak,44,12,(u,v)=>{
    const a=tau*u,h=(.98+1.38*(1-Math.cos(a))*.5+.11*Math.cos(a*3))*(1-v*.994);
    return V(w*Math.sin(h)*Math.sin(a),1.614+.14*Math.cos(h),.009-.127*Math.cos(a)*Math.sin(h));
  },true);
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      let t=j/3;
      let points=[[s*(-.004-.009*t),1.677+t*.052,-.080+.026*t],[s*.039,1.687+.052*t,-.083+.038*t],[s*.079,1.649+.067*t,-.072+.036*t],[s*.099,1.618+.056*t,.0],[s*.077,1.61+.03*t,.069],[s*.012,1.628,.111]];
      const part={duelist:.029,merchant:-.04,mage:.007,tender:.016}[p.role]||0;
      for(const [i,a] of points.entries())if(i<3)a[0]+=part*(1-i*.42);
      m.cord(SKIN,'head',streak,points,v=>.024*Math.pow(.035+Math.sin(Math.PI*v),.46)+.002,9,20,1.4);
    }
    if(!male&&p.role!=='cook'&&p.role!=='tender'&&p.role!=='merchant'){
      m.cord(SKIN,'head',streak,[[s*.067,1.679,-.069],[s*.077,1.625,-.062],[s*.076,1.601,-.052],[s*.093,1.566,-.065],[s*.079,1.533,-.076],[s*.088,1.506,-.068],[s*.082,1.485,-.068]],v=>.014*(1-v)+.0004,9,25,.78);
    }
  }
}
export function braid(m,p){
  const {hair}=p;
  const b=(u,v,a)=>a.y>1.39?blend('head','plait',ease((1.61-a.y)/.14)):blend('plait','ribbon',ease((1.39-a.y)/.23));
  const color=(u,v)=>dye(hair,.68+.5*Math.sin(v*Math.PI)+.19*Math.cos(15*u));
  // Overlapping tapered interlocks, grouped at the nape, bound just below the belt.
  for(const s of [-1,1]){
    m.cord(SKIN,'head',color,[[s*.099,1.63,.021],[s*.084,1.62,.092],[s*.035,1.617,.13],[0,1.62,.134]],t=>.014+.004*Math.sin(t*tau*3),8,15);
  }
  for(let i=0;i<7;i++){
    const y=1.634-i*.073,z=.115+.023*ease(i/3)+i*.010;
    const w=.06-.004*i;
    for(const s of [-1,1]){
      let h=y+.021*s;
      m.cord(SKIN,b,color,[[s*.004,h,z],[s*w*.56,h-.038,z+.017],[s*w*.51,h-.075,z+.017],[0,h-.121,z+.044],[-s*.018,h-.146,z+.04]],t=>.007+w*.54*Math.sin(Math.PI*t),9,15,.91);
    }
  }
  m.lathe(METAL,'ribbon',GILT,[[1.034,.027,.026,0,.239],[1.04,.035,.03,0,.239],[1.055,.035,.03,0,.239],[1.062,.029,.028,0,.239]],14);
  m.oval(METAL,'head',GILT,[0,1.613,.162],[.019,.024,.01],8,6);
  m.oval(METAL,'head',EDGE,[0,1.614,.17],[.01,.017,.005],6,4);
  m.cord(SKIN,'ribbon',color,[[0,1.049,.238],[-.027,.986,.251],[-.019,.936,.254],[.003,.898,.246],[.001,.871,.239]],t=>.035*Math.pow(1-t,.86)+.009*Math.sin(t*Math.PI)+.0002,11,17,.85);
}
