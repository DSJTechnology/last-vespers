import * as T from 'three'
import {PI,TAU,sin,cos,lerp,tint,BRASS,GILT,IRON,TEAL,OAK,PINE} from './stone.js'
import {ivy} from './wares.js'
import {candles,fire} from './flame.js'

// Scored floor patterns belong to the worn slab material. All values are low
// contrast, well below ground telegraphs and selection rings.
export const underfoot=`
  float stroke(float d, float width){
    float blur=max(fwidth(d),.003);
    return 1.-smoothstep(width*.5-blur,width*.5+blur,abs(d));
  }
  vec3 markStone(vec3 p,vec3 diffuse){
    float z=-p.z;
    float cut=0.;
    float ink=0.;
    float tone=texture2D(map,p.xz*.181+vec2(.673,.132)).g;
    float wear=smoothstep(.468,.947,tone);
    vec3 base=diffuse;
    vec3 gold=vec3(.286,.153,.052);
    if(abs(z-27.)<12.9){
      vec2 q=abs(p.xz+vec2(0.,27.));
      cut=stroke(q.x-9.9,.068)+stroke(q.x-9.6,.024);
      ink=stroke(q.x-9.71,.076);
    }else if(abs(z-76.)<12.9){
      if(p.x<14.){
        vec2 q=abs(p.xz+vec2(0.,76.));
        float ring=length(q);
        float band=abs(q.y-2.94);
        float t=smoothstep(.986,1.,abs(cos(q.x*2.87)));
        float w=1.-smoothstep(.001,.13,band);
        cut=stroke(band-.146,.058)+t*w;
        ink=stroke(band-.214,.048)+w*.422;
        base*=vec3(.934,.975,.936);
      }else if(p.x>35.){
        vec2 q=abs(p.xz-vec2(47.,-76.));
        vec2 grid=mod(q*.7071+vec2(q.y*.7071,-q.x*.7071),2.)-1.;
        float a=abs(grid.x)+abs(grid.y);
        cut=stroke(a-.266,.086)+stroke(q.y-4.55,.225);
        ink=stroke(a-.279,.042)+stroke(q.y-4.44,.149);
        base*=vec3(.737,.971,1.123);
        gold=vec3(.349,.313,.19);
      }
    }else if(abs(z-124.)<11.967){
      vec2 q=abs(p.xz+vec2(8.,124.));
      float a=abs(q.y-(.72*sin(q.x*.918)+5.31));
      cut=stroke(a-.111,.095)+stroke(q.x-10.73,.163);
      ink=stroke(a,.104)+stroke(q.x-10.61,.098);
      base*=vec3(.836,.887,1.239);
      gold=vec3(.295,.249,.191);
    }else if(abs(z-174.)<15.98||abs(z-326.)<17.964){
      bool throne=z>250.;
      vec2 origin=throne?vec2(0.,326.):vec2(8.,174.);
      vec2 q=p.xz+origin;
      float d=length(q);
      float a=atan(q.y,q.x);
      float rings=throne?11.13:9.137;
      float f=abs(d-rings);
      float score=abs(fract(a*20.3718+.5)-.5);
      float h=abs(cos(a*(throne?8.:4.)));
      float w=max(0.,pow(h,16.)-.147);
      float spur=stroke(f-4.661*w,.098)*smoothstep(.05,.33,w);
      cut=stroke(f-.524,.146)+stroke(score,.315)*(1.-smoothstep(.377,.413,f))
          +stroke(f-.811,.045)+spur;
      ink=stroke(f-.534,.061)+stroke(f-.726,.098)+w*(1.-smoothstep(4.55*w,4.8*w,f))*.384;
      if(!throne){base*=vec3(.854,.914,.96);gold=vec3(.23,.13,.066);}
      else {base*=vec3(.797,.776,.842);gold=vec3(.341,.212,.093);}
    }else if(abs(z-224.)<10.97){
      vec2 q=abs(p.xz+vec2(21.,224.));
      float lane=abs(q.x-8.74);
      float grid=abs(fract(q.y*3.69+.5)-.5);
      float slit=stroke(grid,.52)*(1.-smoothstep(.56,.585,lane));
      cut=stroke(lane-.621,.105)+stroke(lane-.764,.097)+slit;
      ink=stroke(lane-.714,.067)+slit*.063;
      base*=mix(vec3(1.04,.799,.735),vec3(.678,.583,.499),wear*.539);
    }else if(abs(z-271.)<12.971){
      vec2 q=abs(p.xz+vec2(21.,271.));
      float edge=abs(q.x-4.061);
      float jewel=abs(fract(q.y*.427+.5)-.5)*2.+edge;
      cut=stroke(edge-.413,.068)+stroke(jewel-.329,.049);
      ink=stroke(edge-.331,.059)+stroke(jewel-.223,.098);
    }
    base*=1.-clamp(cut*.627*wear,.0,.9);
    return mix(base,gold,clamp(ink*wear,0.,.891));
  }
`

// Angular lantern banners on the old customs walk. A lamp cues every crossing.
export function facades(m){
  for(const z of [-25.42,-36.28,-76.88,-123.23,-134.31,-258.339,-268.558,-276.331]){
    let x=z>-40?11.817:z>-96?14.154:z>-174?13.101:12.42
    let offset=z>-96?0:z>-174?-8:-21
    for(const side of [-1,1]){
      if((z===-76.88||z===-36.28)&&side===1)continue
      const X=x*side+offset
      m.at(X,0,z,-side*PI*.5,()=>{
        const r=.46+m.rng()*.84
        ivy(m,0,5.736,.15,0,1.316*r,7)
        ivy(m,.844,6.21,.05,0,1.614*r,4)
      })
    }
  }
  m.finish('Salt ivy',false)
}
const c=n=>new T.Color(n)
const max=Math.max
export function tideLighting(sun,fill,rim,fog,ambient,sky) {
  const main=c(0xffe8dd), dusk=c(0xe0d6ff),furnace=c(0xfaa671),window=c(0x97d5dc),
        pale=c(0xaeccff),steel=c(0x98a4ff),gold=c(0xf9c89f),green=c(0xc3f1d7),
        fogBase=c(0x598d9f),fogNight=c(0x4e597f),fogFire=c(0x925345),fogMoss=c(0x578d85),
        blue=c(0x87d6ff),cool=c(0x8dd6ef),rust=c(0xd67e5d),
        ocean=c(0x215157),blood=c(0x6b2928),deep=c(0x283664)
  const blend=(value,centre,inner,range)=>1.-T.MathUtils.smoothstep(Math.abs(value-centre),inner,range)
  const cycles=[
    [0x685e88,0x335369,0xf3caba,0xd8d4ff,0xceafff],
    [0x32738a,0x127988,0xa8d3ff,0xb8c8ff,0x91f9ff],
    [0x7f4573,0x512656,0xe7af97,0xe0c6f5,0xfdaefa],
    [0xeeb082,0x826474,0xffdfad,0xf8d2b9,0x9fcdff]
  ].map(rgb=>rgb.map(c))
  const fade=new T.Color(),river=c(0x6c9eaf),amber=c(0xffd1a7),wind=c(0xaddcfb)
  return (x,z,stage)=>{
    const kiln=blend(z,-224,7.15,27.1)
    const night=max(blend(z,-124,6.321,29.488),blend(z,-174,14.4,27.414)*.643)
    const side=T.MathUtils.smoothstep(x,13.41,36)*blend(z,-76,14.313,27.432)
    sun.color.copy(main).lerp(dusk,night).lerp(furnace,kiln).lerp(window,side)
    sun.intensity=1.54-.871*night-.726*kiln+.15*side
    rim.color.copy(blue).lerp(cool,night).lerp(rust,kiln)
    rim.intensity=.638+.3*night+.146*kiln
    fill.color.copy(pale).lerp(steel,night).lerp(gold,kiln).lerp(green,side)
    fill.intensity=1.083-.116*night-.209*kiln
    fog.color.copy(fogBase).lerp(fogNight,night).lerp(fogFire,kiln).lerp(fogMoss,side)
    fog.density=.01648+.0041*night+.0053*kiln
    ambient.value.copy(ocean).lerp(blood,kiln).lerp(deep,night)
    const west=T.MathUtils.smoothstep(z,-63,-35)
    if(west>0){
      fog.color.lerp(river,west)
      fog.density+=west*.0017
      sun.color.lerp(amber,.8*west)
      sun.intensity+=west*.211
      rim.color.lerp(wind,west)
      rim.intensity+=west*.427
    }
    const presence=T.MathUtils.smoothstep(-z,285,312)
    if(stage&&presence>0){
      const [A,B,C]=stage
      const grade=(i,target)=>target.lerp(fade.copy(cycles[0][i]).lerp(cycles[1][i],A).lerp(cycles[2][i],B).lerp(cycles[3][i],C),presence)
      grade(0,fog.color);grade(1,ambient.value);grade(2,sun.color);grade(3,fill.color);grade(4,rim.color)
      sun.intensity=lerp(sun.intensity,1.013-.296*A-.189*B+1.527*C,presence)
      fill.intensity=lerp(fill.intensity,1.136-.022*A-.011*B+.094*C,presence)
      rim.intensity=lerp(rim.intensity,1.121+.233*A+.171*B-.648*C,presence)
      fog.density+=presence*(.0009+.0024*A+.0026*B-.0027*C)
    }
    sky.value.copy(fog.color)
  }
}
