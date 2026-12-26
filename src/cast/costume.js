import {V,tau,dye,mix,ease,sat,blend,path,GILT,EDGE,OXIDE,INK,CREAM,LEATHER,IRON,STEEL,SKIN,METAL,CLOTH,LIGHT} from './atelier.js';

export function filigree(m,b,F,start,end,size=.11,color=GILT,width=.005){
  const P=(x,y)=>{
    const a=F(mix(start,end,x),size*y);
    if(a.y<1.12){a.x*=1.013;a.z*=1.014}
    return a;
  };
  for(let j of [-1,1]){
    m.cord(METAL,b,color,t=>P(.5+j*.47*Math.cos(t*1.57),Math.sin(t*1.57)*.6+t*t*.19),width,5,12);
    m.cord(METAL,b,color,t=>P(.5+j*.01+j*.46*(1-Math.cos(t*1.57)),Math.sin(t*1.57)*.43+t*t*.11),width*.78,5,9);
  }
  m.cord(METAL,b,EDGE,t=>P(.5,.72+t*.35),t=>width*(.12+1.53*Math.sin(Math.PI*t)),5,5);
}
export function tabard(m,b,F,c,{arches=1,sides=true,folds=5,gold=GILT,n=28,h=.15}={}){
  m.patch(CLOTH,b,(u,v)=>dye(c,(.89+.23*Math.cos(folds*tau*u)-.13*Math.cos((folds-1)*tau*u))*(1-v*.33)),n,14,F);
  m.cord(METAL,b,gold,t=>F(t,0),.009,6,n+4);
  m.cord(METAL,b,EDGE,t=>F(t,.018),.0028,5,n);
  if(sides)for(let j of [0,1])m.cord(METAL,b,gold,t=>F(j,t),.006,5,16);
  for(let i=0;i<arches;i++)filigree(m,b,F,(i-(sides?0:.5))/arches,(i+(sides?1:.5))/arches,h,gold);
}

export function gown(m,p){
  const priest=p.role==='priest';
  const leg=(u,v,pos)=>{
    if(p.seated)return 'pelvis';
    const l=ease((.082-pos.x)/.164),f=ease((.07-pos.z)/.178),g=ease((.978-pos.y)/.341);
    return ['fold-1',l*f*g,'fold1',(1-l)*f*g,'skirt',(1-f)*g,'pelvis',1-g];
  };
  for(let i=0;i<2;i++){
    const F=(u,v)=>{
      const a=u*tau,h=.99-Math.pow(v,.88),scallop=Math.cos(a*6),plaits=Math.cos(a*13+.18*Math.sin(a*5));
      if(p.seated){
        // A second drape over the lap. The train lies over the back edge
        // of the bench while the long front folds drop below the knee.
        const c=Math.cos(a),s=Math.sin(a);
        const t=1-v,half=.425,below=ease((t-half)/(1-half));
        const apron=ease(t/half);
        const d=.154+apron*(.284+.148*ease((c+.4)/.7))+.044*below;
        const x=s*(.184+apron*(.098+.052*below)+.013*plaits);
        const y=1.043-apron*(.192-.142*ease((c+.64)/1.31))-below*(.403-.215*i+.014*scallop+.021*plaits);
        const z=-(d+.037*i+.017*plaits)*c;
        return V(x,y,z);
      }
      let y=mix(.181+.226*i-.013*scallop-.009*plaits+.095*Math.pow(Math.max(0,-Math.cos(a)),2)*(1-i),1,v);
      const w=.188+h*(.174-i*.028+.016*plaits+.008*Math.sin(a*7));
      const d=.162+h*(.128-i*.039+.022*plaits+.008*scallop)+Math.max(0,Math.cos(a))*(.067*Math.sin(Math.PI*v)+.095*i*h);
      if(priest){
        // The underskirt opens in back so the heel reads below the train.
        const spread=Math.max(-Math.cos(a),0);
        const split=spread**52;
        y+=h*(.026+.08*i*spread+.127*split-.024*spread**2+.014*Math.cos(a*5)-.013*Math.sin(a*4));
        const tail=h*(.052+.092*spread)*spread*(1-.69*split);
        return V(Math.sin(a)*(w+.047*h),y,-Math.cos(a)*d+.028*h+.005*i+tail);
      }
      return V(Math.sin(a)*w,y,-Math.cos(a)*d+.028*h+.005*i);
    };
    tabard(m,leg,F,i?dye(p.robe,priest?1.31:1.12):dye(p.robe,priest?.91:.75),{arches:6,sides:false,n:90,folds:13,h:i?.232:.154});
    if(priest){
      const edge=(u,v)=>F(u,.003+.038*v).multiply(V(1.031,1,1.028));
      m.patch(METAL,leg,(u,v)=>dye(GILT,.95+.67*v),90,2,edge,true);
      m.cord(METAL,leg,EDGE,t=>F(t,.062),.0052,5,90);
      for(let n=0;n<6;n++){
        const q=(n+.5)/6;
        const ph=t=>F(q+.052*(2*t-1),.047+(i?.389:.182)*Math.sin(Math.PI*t)).multiply(V(1.019,1,1.019));
        m.cord(METAL,leg,GILT,ph,t=>.0035+.005*t,5,12);
      }
    }
  }
  // Front and rear scapulars break independently as the wearer turns.
  for(const s of [-1,1]){
    for(const back of [1,-1]){
      const bone=(u,v,pos)=>{
        if(pos.y>1.05||p.seated&&back<0)return blend('pelvis','chest',ease((pos.y-1.05)/.27));
        return back<0?blend('pelvis','fold'+s,ease((.999-pos.y)/.278)):blend('mantle'+s,'pelvis',ease((pos.y-.48)/.61));
      };
      const F=(u,v)=>{
        let t=1-v,r=Math.cos(u*tau*2);
        if(p.seated&&back<0){
          const knee=ease((t-.41)/.59);
          return V(s*(.065+.123*u+.029*t),1.469-.448*ease(t/.51)-.023*knee+.009*r,-.086-.074*ease(t/.22)-.423*knee+.055*u*knee+.013*r);
        }
        if(priest&&back>0){
          const corner=Math.pow(t,1.81),high=s===1;
          const x=s*(.065+.11*u+.058*t+corner*(.141*u+.088-.12*Math.cos(2.81*u))+.021*t*Math.sin(6.2*t+3.7*u));
          const y=1.436-t*(.866+.165*u+.079*Math.cos(3.14*u)+.051*Math.sin(3.14*u))+(high?.221:.016)*corner*(.5+.5*u);
          const z=.086+.065*ease(t/.11)+.045*Math.sin(Math.PI*t*3.4)*Math.exp(-5*t)+corner*(.365-.253*u)+r*(.008+.025*t)-.032*u;
          return V(x,y,z);
        }
        const x=s*(.066+.109*u+t*(.016+.175*u));
        const y=1.425-t*(.806+.154*u+.032*Math.cos(u*3.14)-.032*Math.sin(3.14*u))+(back<0?.045:0)*t;
        const z=back*(.085+.061*ease(t/.10)+.045*Math.sin(Math.PI*t*3.4)*Math.exp(-5*t)+t*t*(.219-.135*u)+.014*r*(.5+t)-.031*u)+(back>0?.04*t:-.099*Math.sin(t*2.55));
        return V(x,y,z);
      };
      const trail=priest&&back>0;
      tabard(m,bone,F,trail?dye(0xffdfad,1.71):p.mantle,{arches:1,n:19,folds:2,h:trail?.22:.12});
      if(trail){
        const skirt=(u,v)=>F(u,v).add(V(0,0,.008+.004*v));
        const gold=t=>dye(GILT,1.42+.55*Math.cos(t*Math.PI));
        const band=(p,q)=>(u,v)=>skirt(u,p+(q-p)*v);
        m.patch(METAL,bone,gold,19,2,band(.008,.045));
        for(let j of [0,1])m.cord(METAL,bone,EDGE,t=>skirt(j?.963:.047,.054+.908*t),.004,5,14);
        // Inlaid petal at centre, little piers either side.
        for(let j of [-1,1]){
          const path=t=>skirt(.5+j*.441*(1-t)**1.63,.036+.291*t);
          m.cord(METAL,bone,GILT,path,t=>.012*(1-.71*t),6,13);
        }
        m.cord(METAL,bone,GILT,t=>skirt(.5,.173+.206*t),t=>.001+.016*Math.sin(Math.PI*t),6,9);
        // Short folded lining flutters independently from the long points.
        const flap=(u,v)=>{
          const pos=F(u,.384+.608*v),spread=1-v;
          pos.x+=s*spread*spread*(.043+.129*u);
          pos.y-=.094*u*u*spread;
          pos.z+=.01+spread*.04;
          return pos;
        };
        m.patch(CLOTH,bone,(u,v)=>dye(0xffe3b4,1.54+.43*Math.cos(u*tau)),14,9,flap);
        for(const h of [0,.041])m.cord(METAL,bone,h?EDGE:GILT,t=>flap(t,h),h?.005:.011,5,14);
        for(const h of [0,1])m.cord(METAL,bone,GILT,t=>flap(h,t),.006,5,12);
      }
    }
    const H=(u,v)=>{
      const t=1-v;
      if(p.seated)return V(s*(.055*u+t*(.088+.092*u)),1.046-.036*t,-.139-.335*t+.069*u*t);
      return V(s*(.055*u+t*(.088+.092*u)),1.022-t*(.238+.179*u),-.139-.089*t+.069*u*t);
    };
    tabard(m,(u,v,pos)=>p.seated?'pelvis':blend('mantle'+s,'pelvis',ease((pos.y-.51)/.51)),H,p.mantle,{arches:0,folds:1,n:10});
  }
}

export function body(m,p){
  const {male,robe,skin,trim=GILT,coat=robe}=p,w=male?1.17:1;
  m.lathe(SKIN,(u,v,q)=>blend('chest','head',ease((q.y-1.43)/.092)),skin,
    [[1.389,.093,.074,0,.006,.63],[1.447,.058,.059,0,0,.8],[1.485,.052,.054,0,0,.72],[1.537,.061,.063,0,.001,.54]],16);
  const bod=(u,v,q)=>blend('pelvis','chest',ease((q.y-.971)/.35));
  const bodice=[[.839,.159,.113,0,.017],[.886,.17,.124,0,.015],[.967,.15,.118,0,.013],[1.048,.128,.097],[1.10,.125,.091],[1.18,.144,.105,0,-.006],[1.22,.156,.127,0,-.017],[1.256,.167,.137,0,-.023],[1.297,.171,.127,0,-.014],[1.355,.182,.116],[1.396,.186,.101],[1.413,.163,.095],[1.449,.08,.065]];
  if(male)for(let r of bodice){r[1]*=w;r[2]=Math.max(r[2],.108)*1.10;r[4]=Math.max(0,r[4]||0)}
  m.lathe(CLOTH,bod,(u,v,pos)=>dye(pos.y<.975&&p.legs?p.legs:coat,.69+v*.38+.107*Math.cos(8*tau*u)),bodice,24,(q,a,i)=>{
    if(!male&&i>4&&i<9)q.z+=.018*Math.pow(Math.max(0,Math.cos(a)),48);
    return q;
  });
  const belt=(b,h,r,d,f,c)=>m.lathe(b,'pelvis',c,[[h-f,r-.003,d-.003,0,0,.54],[h-f+.004,r,d],[h+f-.004,r,d],[h+f,r-.004,d-.003,0,0,1.34]],24);
  belt(CLOTH,1.035,.151*w,.124,.067,LEATHER);
  belt(CLOTH,1.035,.158*w,.131,.028,0x42242a);
  for(const j of [-1,1])belt(METAL,1.035+j*.062,.156*w,.126,.006,trim);
  m.cord(METAL,'pelvis',trim,[[-.043,1.008,-.131],[-.045,1.06,-.131],[.045,1.06,-.131],[.045,1.008,-.131],[-.043,1.008,-.131]],.007,6,18);
  m.cord(METAL,'pelvis',EDGE,[[0,1.009,-.14],[0,1.054,-.14]],.004,6,3);
  m.oval(METAL,'pelvis',trim,[0,1.088,-.127],[.019,.034,.007],6,4);
  m.lathe(CLOTH,'chest',coat,[[1.367,.132,.136],[1.445,.084,.086],[1.489,.077,.075]],20,(q,a,i)=>{
    if(i===2)q.y-=Math.pow(Math.max(Math.cos(a),0),21)*.047;
    return q;
  });
  m.cord(METAL,'chest',trim,t=>V(.077*Math.sin(t*tau),1.489-Math.pow(Math.max(Math.cos(t*tau),0),21)*.047,-.075*Math.cos(t*tau)),.006,5,36);
  for(const s of [-1,1]){
    const pts=[[s*.181*w,1.42,-.045],[s*.109,1.406,-.102],[0,1.338,-.149]];
    m.cord(METAL,'chest',trim,pts,.007,6,12);
    m.cord(METAL,'chest',EDGE,[[s*.013,1.457,-.077],[s*.018,1.41,-.116],[0,1.338,-.15]],.0035,6,8);
    m.cord(METAL,bod,trim,[[s*.137*w,1.38,-.097],[s*.139*w,1.26,-.111],[s*.102*w,1.154,-.09],[s*.077*w,1.091,-.109]],.006,6,10);
  }
  m.oval(METAL,'chest',trim,[0,1.347,-.147],[.02,.039,.009],6,4);
  m.oval(LIGHT,'chest',p.gem,[0,1.347,-.155],[.011,.022,.008],6,4);
}

export function legs(m,p){
  const {male,legs=0x352631,boots=0x462b24}=p;
  for(const s of [-1,1]){
    const x=s*.094,k=male?1.2:1;
    const leg=(u,v,q)=>q.y>.64?blend('thigh'+s,'pelvis',ease((q.y-.77)/.157)):blend('shin'+s,'thigh'+s,ease((q.y-.429)/.14));
    m.lathe(CLOTH,leg,legs,[[.254,.04,.045,x,.009],[.398,.055,.06,x],[.454,.056,.064,x,-.004],[.493,.059,.065,x,-.018],[.524,.058,.066,x,-.014],[.587,.068,.079,x,-.007],[.68,.082,.083,x],[.781,.091,.093,x],[.932,.081,.089,x]],12,(q)=>{q.x=x+(q.x-x)*k;return q});
    m.lathe(CLOTH,(u,v,q)=>blend('foot'+s,'shin'+s,ease((q.y-.046)/.102)),boots,
      [[.032,.051,.062,x],[.087,.049,.065,x,-.005],[.122,.042,.049,x],[.169,.041,.048,x],[.24,.051,.054,x,.011],[.336,.063,.073,x,.01],[.406,.061,.069,x,-.001],[.425,.071,.078,x,-.003],[.447,.07,.078,x,-.004]],14);
    const shoe=(mat,c,h)=>m.lathe(mat,'foot'+s,c,h,16,(q,a)=>{q.x+=s*.006*Math.sin(a)*Math.max(0,Math.cos(a));return q});
    shoe(CLOTH,boots,[[.014,.049,.128,x,-.074,.39],[.029,.055,.134,x,-.075],[.05,.054,.131,x,-.076],[.067,.049,.108,x,-.059],[.09,.043,.067,x,-.02],[.117,.041,.049,x,-.004]]);
    shoe(CLOTH,INK,[[.002,.051,.126,x,-.074],[.01,.057,.135,x,-.075],[.024,.055,.134,x,-.075]]);
    m.lathe(METAL,'shin'+s,p.trim||GILT,[[.418,.068,.074,x,-.003],[.426,.074,.081,x,-.003],[.437,.073,.08,x,-.003]],12);
    for(const h of [.14,.177,.31]){
      const r=h<.2?.048:.065;
      m.lathe(CLOTH,'shin'+s,LEATHER,[[h-.009,r,r+.011,x,.004,.55],[h,r+.002,r+.013,x,.004],[h+.012,r+.003,r+.012,x,.004]],12);
    }
  }
}

export function pauldron(m,p,s,size=1){
  const x=s*p.xArm, trim=p.trim||GILT,b='upper'+s;
  const F=(u,v)=>{
    const a=u*tau,w=(1-v*v*.95)*size;
    return V(x+s*.015+Math.sin(a)*w*.113,1.294+.169*v+.032*(1-v)*Math.cos(a*2),-.002-Math.cos(a)*w*.117);
  };
  m.patch(METAL,b,(u,v)=>dye(p.plate||GILT,.56+.49*v+.19*Math.sin(tau*u*3)),28,9,F,true);
  m.cord(METAL,b,trim,t=>F(t,0),.011,7,29);
  m.cord(METAL,b,EDGE,t=>F(t,.09),.003,5,29);
  for(let a of [0,.25,.5,.75]){
    const G=(u,v)=>F(u,v+.1);
    filigree(m,b,G,a-.115,a+.115,.45,trim,.0045);
  }
  m.cord(METAL,b,trim,t=>F(t,.773),.008,6,16);
  m.oval(METAL,b,trim,[x+s*.015,1.45,0],[.029,.018,.028],9,5);
}

export function arms(m,p){
  const {male,coat,robe,skin,trim=GILT}=p;
  for(const s of [-1,1]){
    const a=s*p.xArm,x=s*p.xElbow;
    const b=(u,v,q)=>q.y>1.27?blend('upper'+s,'chest',ease((q.y-1.348)/.103)*.53):blend('fore'+s,'upper'+s,ease((q.y-1.08)/.115));
    
    m.lathe(CLOTH,b,coat||robe,[[1.05,.028,.028,x,-.013],[1.068,.049,.057,x,-.012],[1.11,.052,.06,x,-.018],[1.16,.053,.056,x,-.012],[1.245,.062,.073,(x+a)*.5],[1.326,.07,.075,a],[1.393,.067,.069,a],[1.407,.055,.065,a],[1.42,.032,.048,a],[1.424,.003,.005,a]],14,(q,rad,i)=>{if(male&&i<8){q.x+=.014*Math.sin(rad);q.z-=.016*Math.cos(rad)}return q});
    if(p.shoulder===false)m.oval(CLOTH,b,coat||robe,[a,1.358,-.004],[male?.083:.073,.076,male?.094:.081],14,9);
    const sleeve=(mat,color,rows)=>m.lathe(mat,'fore'+s,color,rows.map(([z,r,v=1])=>[-z,r,r*1.06,x,1.104,v]),14,(q)=>{
      const y=q.y;q.y=2*1.104-q.z;q.z=y;return q;
    });
    sleeve(CLOTH,coat||robe,[[.00,.05],[.075,.058],[.159,.044],[.254,.031],[.296,.026]]);
    sleeve(CLOTH,p.bracer||LEATHER,[[.084,.063],[.102,.064],[.20,.049],[.26,.037],[.279,.039]]);
    for(const h of [.085,.127,.168,.211,.252,.274]){
      const r=.064-(h-.085)*.119;
      sleeve(h===.085||h===.274?METAL:CLOTH,h===.085||h===.274?trim:0x33232a,[[h-.006,r-.002,.56],[h,r+.003],[h+.006,r,1.24]]);
    }
    const h='palm'+s,grip=(s>0&&!p.rightOpen)||(s<0&&p.leftGrip);
    const skinC=p.glove||skin;
    // The palm sits behind the haft, fingers pass around its exposed side.
    const palmX=x+(grip?s*.028:0);
    m.cord(SKIN,(u,v)=>blend('fore'+s,h,ease(v*2)),skinC,[[x,1.104,-.27],[x,1.104,-.305],[palmX,1.106,-.346],[palmX,1.103,-.376]],t=>.025-.003*Math.sin(t*2.9),12,10,1.68);
    for(let j=0;j<4;j++){
      const y=1.105+(grip?.022:.019)*(1.5-j),l=[.063,.071,.065,.052][j];
      const line=grip?[[palmX,y,-.349],[x+s*.025,y,-.379],[x+s*.016,y,-.394],[x-s*.011,y,-.397],[x-s*.022,y,-.38],[x-s*.023,y,-.362]]:[[x,y,-.36],[x-s*.004,y+(1-j)*.001,-.382],[x-s*.012,y+(1-j)*.003,-.382-l*.59],[x-s*(.029+.003*j),y+(1-j)*.004,-.377-l]];
      const fingers=p.role==='tank'&&!p.seated?(u,v)=>blend(h,'digits'+s,ease((v-.12)/.43)):h;
      m.cord(SKIN,fingers,skinC,line,t=>(grip?.012:.0103)*(1-.29*t)*(.12+.88*ease((1-t)*8)),7,11);
    }
    m.cord(SKIN,h,skinC,grip?[[palmX,1.126,-.337],[x,1.131,-.342],[x-s*.028,1.136,-.357],[x-s*.03,1.12,-.386],[x-s*.022,1.115,-.392]]:[[x,1.124,-.322],[x-s*.029,1.136,-.352],[x-s*.041,1.149,-.376],[x-s*.032,1.148,-.401]],t=>.014*(1-.26*t)*ease((1-t)*8)+.0003,7,10);
    if(p.shoulder!==false)pauldron(m,p,s,p.shoulder||1);
  }
}
export function staff(m,p){
  const x=p.xElbow,z=-.374,b='carry1';
  const shaft=(mat,color,rows)=>m.lathe(mat,b,color,rows.map(([y,r,shade=1])=>[y,r,r,x,z,shade]),12);
  shaft(CLOTH,0x613824,[[.207,.013],[.255,.012],[.339,.014],[1.375,.017],[1.594,.018],[1.668,.022]]);
  shaft(METAL,GILT,[[.125,.003],[.152,.012],[.174,.012],[.196,.026],[.21,.02],[.25,.012],[.303,.015],[.313,.022],[.324,.014]]);
  for(let y of [.271,.36,.91,1.26,1.39,1.475,1.55])shaft(METAL,GILT,[[y-.014,.016,.5],[y-.003,.024],[y+.005,.024,1.38],[y+.014,.016]]);
  shaft(METAL,GILT,[[1.43,.018],[1.488,.024],[1.52,.022],[1.555,.036],[1.585,.024],[1.628,.016],[1.65,.038],[1.67,.027],[1.699,.015],[1.724,.02],[1.749,.016],[1.891,.009],[1.918,.017],[1.982,.0008]]);
  const ring=(v,r=.137)=>V(x+r*Math.sin(v*tau),1.8-Math.cos(v*tau)*r,z);
  m.cord(METAL,b,GILT,t=>ring(t),t=>.016+.003*Math.cos(t*tau*4),9,48);
  for(const s of [-1,1]){
    m.cord(METAL,b,EDGE,t=>ring(t,.144).add(V(0,0,s*.013)),.0034,6,36);
    m.cord(METAL,b,GILT,[[x,1.595,z],[x+s*.025,1.654,z],[x+s*.059,1.674,z],[x+s*.049,1.711,z]],t=>.016*(1-t)+.001,7,9);
    for(let a of [.121,.24]){
      m.oval(METAL,b,EDGE,ring(a*s,.154).toArray(),[.009,.013,.008],7,5);
    }
  }
  m.oval(LIGHT,b,p.gem,[x,1.754,z],[.013,.03,.015],7,4);
}

export function bottle(m,p){
  const b='bottle',x=-p.xElbow+.025,h=1.104,z=-.372;
  const pot=(mat,c,rows)=>m.lathe(mat,b,c,rows.map(([y,r,v=1])=>[h+y,r,r,x,z,v]),12);
  pot(METAL,0x518a9d,[[-.073,.003],[-.072,.032],[-.041,.048],[.028,.048],[.06,.042],[.083,.022],[.124,.021]]);
  pot(METAL,GILT,[[-.053,.044],[-.049,.049],[-.04,.05]]);
  pot(METAL,GILT,[[.105,.024],[.113,.028],[.127,.027],[.129,.017]]);
  pot(LIGHT,0x95e4fb,[[.024,.049],[.036,.048]]);
}
