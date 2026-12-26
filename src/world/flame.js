import * as T from 'three'
import {tint} from './stone.js'
// The sparks, smoke and light field share one instanced pass. The light discs
// are anchored on individual flames, never on a fixed point in the viewport.
export function lanterns(root,sparks,time) {
  if(!sparks.length)return
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geo.setIndex([0,1,2,0,2,3])
  let loc=[],attr=[],col=[]
  for(const [x,y,z,r,type,c,phase] of sparks){loc.push(x,y,z);attr.push(r,type,phase);col.push(c.r,c.g,c.b)}
  for(const [key,data] of [['centre',loc],['props',attr],['pigment',col]])
    geo.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),3))
  geo.instanceCount=sparks.length
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tick:time},
    vertexShader:`
      attribute vec3 centre,props,pigment;
      varying vec3 c;
      varying vec4 shape;
      varying vec2 pos;
      uniform float tick;
      void main(){
        float size=props.x,kind=props.y,seed=props.z;
        pos=position.xy;
        vec4 anchor=modelViewMatrix*vec4(centre,1.);
        float k=1.-smoothstep(28.,91.,-anchor.z);
        if(kind>=1.8 && kind<=3.2){
          float step=fract(tick*(kind<2.5?.78:.49)+seed);
          float u=step+seed;
          anchor.xy+=vec2(sin(16.*u)*.134*step+.37*step*cos(seed*8.),(1.2+.5*cos(seed*9.))*step);
          k*=sin(3.14159*step);
          if(kind>2.5) size*=.5+step*2.;
        }
        if(kind>3.5){
          float drift=tick*.43+seed;
          anchor.xy+=vec2(cos(1.2*drift+seed)*.24,sin(drift+seed*12.)*.39);
          k*=.65+.35*sin(2.4*drift);
        }
        float pulse=sin(tick*7.+seed)*.089+sin(15.*tick+seed*5.)*.081;
        if(kind<.5)k*=.82+pulse;
        if(kind>.5 && kind<1.5){
          size*=.87+pulse;
          anchor.y+=size*.68;
          pos.x*=1.92;
        }
        c=pigment*k;
        shape=vec4(size,kind,seed,tick);
        anchor.xy+=position.xy*size;
        gl_Position=projectionMatrix*anchor;
      }`,
    fragmentShader:`
      varying vec3 c;varying vec4 shape;varying vec2 pos;
      void main(){
        float r=length(pos),phase=shape.z,t=shape.w;
        vec3 rgb=c;
        if(shape.y<.5){
          rgb*=pow(max(1.-r,0.),3.)*.73;
        }else if(shape.y<1.5){
          float x=pos.x+sin(pos.y*5.+phase-t*6.)*.14*(pos.y+.78)+sin(-t*3.+phase*9.)*pos.y*.24;
          float y=pos.y;
          float fade=smoothstep(.0,.45,.71-abs(x)-max(0.,y+.19)*.52);
          float body=1.-smoothstep(.59,.85,length(vec2(x*1.37,y+.19)));
          float fire=(fade+body)*smoothstep(-1.,-.56,y);
          rgb*=fire*vec3(1.5,.21+.23*fire,.05+.18*fire*fire);
        }else if(shape.y<2.5)rgb*=1.-smoothstep(.3,.95,r);
        else if(shape.y<3.5)rgb*=pow(max(0.,1.-r),2.)*.32;
        else rgb*=pow(max(0.,1.-r),2.);
        gl_FragColor=vec4(rgb,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geo,mat);mesh.name='Cinders';mesh.frustumCulled=false;mesh.renderOrder=1;root.add(mesh)
}
export function fire(m,x,y,z,r=.45,n=9) {
  for(let i=0;i<n;i++){
    const f=i*2.4,v=Math.sqrt((i+.2)/n)
    const X=x+Math.sin(f)*v*r*.88,Z=z+Math.cos(f)*v*r*.88
    m.sprite(X,y,Z,r*(1.5-v*.75)*(.73+m.rng()*.47),1,0xffad32,1.05)
    m.sprite(X,y+r*.3,Z,r*(.022+.04*m.rng()),2,0xffad45,4)
  }
  m.sprite(x,y+r*.6,z,5.6*r,0,0xff8425,.33)
  m.sprite(x,y+r*.44,z,2.7*r,0,0xffa33a,.58)
}
export function candles(m,x,y,z,n=4,s=1){
  for(let i=0;i<n;i++){
    const a=i*2.4,d=Math.sqrt(i)*.097*s,h=(.135+.263*m.rng())*s,r=(.038+.022*m.rng())*s
    let X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d
    m.turn('stone',0xfde3b4,X,y,Z,[[0,r],[h,r],[h-.008,0]],7)
    m.turn('shine',tint(0xffd17a,4),X,y+h,Z,[[0,.001],[.021*s,r*.48],[.111*s,0]],5)
    m.sprite(X,y+h+.039*s,Z,.238*s,0,0xffb645,.58)
  }
  m.sprite(x,y+.35*s,z,.73*s,0,0xff9d37,.23)
}
