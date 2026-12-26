import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {tideLighting,underfoot} from './seasons.js'
import {trellis,shafts} from './wash.js'
import {rng} from './stone.js'
import {dawn} from './glimmer.js'
const clamp=(v)=>Math.max(0,Math.min(v,1))
function wash(wood=false){
  const rand=rng(wood?5446:928),side=256
  const img=new Uint8Array(side*side*4)
  const banks=[]
  for(let size=2;size<=256;size*=2) banks.push({mask:size-1,size,data:Float32Array.from({length:size*size},()=>rand()-.5)})
  function n(i,x,y){
    const {mask,size,data}=banks[i]
    const a=x*size,b=y*size,X=Math.floor(a),Y=Math.floor(b),u=a-X,v=b-Y
    const x1=X&mask,x2=(X+1)&mask,y1=(Y&mask)*size,y2=((Y+1)&mask)*size
    return (data[x1+y1]*(1-u)+data[x2+y1]*u)*(1-v)+(data[x1+y2]*(1-u)+data[x2+y2]*u)*v
  }
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const i=4*(x+side*y),u=x/side,v=y/side
    const a=n(1,u,v),b=n(3,u,v),c=n(4,u,v),d=n(5,u,v),e=n(6,u,v),f=n(7,u,v)
    const bloom=a*.38+b*.25+c*.2+d*.17+e*.15+f*.09
    let shade=.785+bloom
    if(wood) {
      const vein=u+.059*a+.024*b+.006*c
      shade=.755+.098*Math.sin(vein*75.398)+.057*Math.sin(vein*201.062)+.18*b+.1*f+.24*n(6,vein,v)
    }
    const moss=wood?0:Math.max(0,(c+d*.65+b*.94+e*.46)-.47)
    img[i]=clamp(shade-moss*.2)*255;img[i+1]=clamp(shade-.013*a)*255
    img[i+2]=clamp(shade+.02*a-moss*.53)*255;img[i+3]=255
  }
  const texture=new T.DataTexture(img,side,side)
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.needsUpdate=true
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true;texture.anisotropy=4
  return texture
}
function water(root,time,noise,tide,sky){
  let sea=new Reflector(new T.PlaneGeometry(900,900),{
    clipBias:.0012,textureWidth:768,textureHeight:432,multisample:0
  })
  sea.material.uniforms.uTime=time
  sea.material.uniforms.uTide=tide;sea.material.uniforms.uSky=sky
  sea.material.uniforms.tNoise={value:noise}
  sea.material.vertexShader=sea.material.vertexShader
    .replace('void main()', 'varying vec3 vSea; void main()')
    .replace('vUv =','vSea=(modelMatrix*vec4(position,1.)).xyz; vUv =')
  sea.material.fragmentShader=`
    varying vec4 vUv;
    varying vec3 vSea;
    uniform sampler2D tDiffuse,tNoise;
    uniform float uTime; uniform vec3 uTide,uSky;
    void main(){
      vec2 p=vSea.xz;vec2 uv=vUv.xy/vUv.w;
      float t=uTime*.08;
      float a=texture2D(tNoise,p*vec2(.028,.117)+vec2(0,t)).r;
      float b=texture2D(tNoise,p*vec2(.039,.072)-vec2(t*.3,t*.65)).r;
      float h=(a+b-1.56);
      vec2 offset=vec2(h*.026,(a-b)*.087+sin(p.y*6.+a*12.+t)*.005);
      vec3 refl=texture2D(tDiffuse,clamp(uv+offset,.002,.998)).rgb;
      vec3 eye=normalize(cameraPosition-vSea);
      float fresnel=pow(1.-max(eye.y,0.),2.);
      float sparkle=pow(max(0.,cos((b-a)*11.+p.y*4.8+t*9.)),20.)*max(h,0.);
      vec3 water=uTide+vec3(.015,.147,.135)*h;
      vec3 col=mix(water,refl,.208+.273*fresnel)+sparkle*vec3(.48,.84,.97);
      float opening=1.-smoothstep(26.,56.,-cameraPosition.z);
      float glint=abs(eye.x+.381*eye.z+.382*h);
      float approach=opening*smoothstep(.21,1.,eye.z)*smoothstep(4.,9.,p.x);
      float shaft=approach*pow(max(0.,1.-6.232*glint),2.16);
      col+=vec3(2.311,1.346,.682)*shaft*(.39+3.1*sparkle);
      col+=approach*vec3(.019,.092,.131);
      col=mix(col,uSky*.783,smoothstep(28.,113.,vUv.w));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  sea.rotation.x=-Math.PI*.5
  sea.position.y=-.62;sea.renderOrder=-5000;sea.frustumCulled=false
  sea.name='The drowned reach'
  const render=sea.onBeforeRender
  const dry=[]
  sea.onBeforeRender=function(renderer,scene,camera){
    dry.length=0
    for(const child of root.children)if(child.material?.name==='Wet flagstone'&&child.visible){dry.push(child);child.visible=false}
    try {render.call(sea,renderer,scene,camera)}
    finally {for(const child of dry)child.visible=true}
  }
  root.add(sea)
  return sea
}
function wetStone(stone,sea){
  const material=stone.clone()
  material.name='Wet flagstone';material.roughness=.494;material.bumpScale=.067
  material.onBeforeCompile=shader=>{
    shader.uniforms.reflection=sea.material.uniforms.tDiffuse
    shader.uniforms.reflectionMatrix=sea.material.uniforms.textureMatrix
    shader.vertexShader='varying vec3 vp;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvp=(modelMatrix*vec4(position,1.)).xyz;')
    shader.fragmentShader='uniform sampler2D reflection; uniform mat4 reflectionMatrix; varying vec3 vp;\n'+shader.fragmentShader.replace('#include <map_pars_fragment>','#include <map_pars_fragment>\n'+underfoot).replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=markStone(vp,diffuseColor.rgb);').replace('#include <opaque_fragment>',`
      vec4 proj=reflectionMatrix*vec4(vp.x,-vp.z,vp.y+.62,1.);
      vec2 uv=proj.xy/proj.w;
      vec3 eye=normalize(cameraPosition-vp);
      vec2 bump=vec2(texture2D(map,vp.xz*.219).r,texture2D(map,vp.zx*.241).g)-.78;
      vec3 mirror=texture2D(reflection,clamp(uv+bump*vec2(.031,.068),.002,.998)).rgb;
      float sheen=smoothstep(.533,1.01,texture2D(map,vp.xz*.123).r);
      outgoingLight*=.52+.61*texture2D(map,vp.xz*.167).rgb;
      outgoingLight+=mirror*(.053+pow(1.-abs(eye.y),3.)*.261)*sheen;
      float crossing=smoothstep(-56.,-32.,vp.z);
      float edge=abs(vp.x);
      if(crossing>.01){
        float nodules=texture2D(map,vec2(vp.x*.789,vp.z*.416)).g;
        float runoff=smoothstep(.449,.953,nodules);
        vec3 reflected=mix(mirror,mirror*mirror,.236);
        outgoingLight+=min(reflected,vec3(2.263,1.298,.919))*crossing*(.036+.219*runoff)*sheen;
        outgoingLight*=mix(1.,.786+.249*runoff,crossing);
        // Grazing reflections retain their long warm streaks on wet slabs.
        vec3 r=reflect(-eye,vec3(0.,1.,0.));
        vec3 aim=normalize(vec3(sign(vp.x)*12.111,2.28,-26.477)-vp+vec3(bump.x*.693,.0,bump.y*.533));
        float s=pow(max(.0,dot(aim,r)),48.);
        float fleck=smoothstep(.497,.992,texture2D(map,vp.xz*vec2(1.912,3.779)).r);
        vec3 tint=vec3(1.322,.499,.123);
        outgoingLight+=tint*(.43*s+1.071*s*s*s)*fleck*runoff*crossing*smoothstep(2.,5.58,edge);
      }
      #include <opaque_fragment>
    `)
  }
  return material
}
function skyDome(root,time,sky){
  const dome=new T.Mesh(new T.SphereGeometry(1,40,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{clock:time,air:sky},
    vertexShader:`varying vec3 dir;
      void main(){dir=position;vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=clip.xyww;}`,
    fragmentShader:`varying vec3 dir; uniform float clock; uniform vec3 air;
      void main(){
        vec3 d=normalize(dir);
        float l=max(0.,dot(d,normalize(vec3(.381,.084,-1.))));
        float glow=pow(l,41.);
        vec3 cloud=mix(vec3(.098,.254,.324),vec3(.012,.036,.082),smoothstep(.09,.77,d.y));
        float band=cos(84.*d.y+sin(12.*d.x+clock*.01)+.44*sin(37.*d.x+d.y*68.))*.5+.5;
        cloud+=vec3(2.45,.796,.29)*glow*(.68+.32*band)*(1.-smoothstep(.03,.24,d.y));
        cloud+=vec3(5.,3.15,1.58)*pow(l,1000.);
        cloud=mix(air*.783,cloud,smoothstep(-.025,.078,d.y));
        float dusk=smoothstep(281.,308.,-cameraPosition.z);
        vec3 sunset=air*vec3(.83,.91,1.13)*(1.-.8*smoothstep(.087,.74,d.y));
        cloud=mix(cloud,sunset*(.786+.194*band),dusk*.923);
        gl_FragColor=vec4(cloud,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  dome.name='Winter sun';dome.frustumCulled=false;dome.renderOrder=1000;root.add(dome)
}
export function atelier(scene,root,hall) {
  const time={value:0},noise=wash(),wood=wash(true)
  const ambient={value:new T.Color(0x215157)},sky={value:new T.Color(0x598d9f)}
  const sea=hall?null:water(root,time,noise,ambient,sky)
  if(!hall){skyDome(root,time,sky);dawn(root,time)}
  const base={vertexColors:true,map:noise,bumpMap:noise,bumpScale:.042,roughness:.87}
  const stone=new T.MeshStandardMaterial(base)
  const mats={stone,oak:new T.MeshStandardMaterial({...base,map:wood,bumpMap:wood,bumpScale:.019}),
    brass:new T.MeshStandardMaterial({...base,roughness:.34,metalness:.32,bumpScale:.011}),
    shine:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),
    cloth:new T.MeshStandardMaterial({...base,side:T.DoubleSide,bumpScale:.012}),
    pave:hall?stone:wetStone(stone,sea)}
  const shade=hall?trellis(mats):null
  if(hall)shafts(root)
  scene.background=new T.Color(hall?0x452b23:0x85bfd0)
  scene.fog=hall?new T.FogExp2(0xa16b48,.019):new T.FogExp2(0x598d9f,.01648)
  const sun=new T.DirectionalLight(hall?0xffdfb1:0xffe8dd,hall?.933:1.54)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:1,far:87})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00022;sun.shadow.normalBias=.036
  const fill=new T.HemisphereLight(hall?0xf0e6ff:0xaeccff,hall?0xbaa0a0:0x786678,hall?.919:1.083)
  const rim=new T.DirectionalLight(hall?0x9dcee7:0x87d6ff,hall?.58:.638)
  rim.position.set(-8,4,3)
  root.add(sun,sun.target,fill,rim)
  const pool=Array.from({length:hall?9:7},()=>{const l=new T.PointLight(0xffa454,0,11,2);root.add(l);return l})
  const lights=[],sparks=[],weather=hall?null:tideLighting(sun,fill,rim,scene.fog,ambient,sky)
  function update(t,camera,player,stage){
    time.value=t
    weather?.(player.x,player.z,stage)
    const cx=hall?0:Math.round(player.x*10)*.1,cz=hall?0:Math.round(player.z*10)*.1
    sun.target.position.set(cx,1,cz)
    sun.position.set(cx+(hall?7:12),hall?13:31,cz+(hall?-13:-23))
    for(const l of lights)l.rank=((l.x-player.x)**2+(l.z-player.z)**2+.5*l.y**2)/l.power
    lights.sort((a,b)=>a.rank-b.rank)
    const peak=lights[pool.length]?.rank??1e9
    for(let i=0;i<pool.length;i++){
      const l=lights[i],p=pool[i]
      if(!l){p.intensity=0;continue}
      p.position.set(l.x,l.y,l.z);p.color.copy(l.color);p.distance=l.range
      const s=l.x+l.z
      // Compete for budget continuously. A lamp losing its slot is already dark.
      const fade=1-T.MathUtils.smoothstep(l.rank,.671*peak,peak)
      p.intensity=fade*l.power*(.96+.058*Math.sin(t*7+s)+.037*Math.sin(t*11+1.8*s))
    }
  }
  function dispose(){
    shade?.dispose();noise.dispose();wood.dispose();sea?.dispose();sun.shadow.dispose()
    for(const mat of Object.values(mats))mat.dispose()
    scene.fog=null;scene.background=null
  }
  return {mats,lights,sparks,update,dispose,time}
}
