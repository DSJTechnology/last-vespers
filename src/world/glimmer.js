import * as T from 'three'

// A low bank of sea haze beyond the bell gate. A world-space slice through
// the sunbeam preserves parallax around the bell and the islands behind it.
export function dawn(root,clock) {
  const bank=new T.Mesh(new T.PlaneGeometry(45,23),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{clock},
    vertexShader:`
      varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 p;
      uniform float clock;
      float bankNoise(float x){return fract(sin(x*41.6741+214.222)*182.3164);}
      float skyline(vec2 pos,float k) {
        float parcel=floor(pos.x/k);
        float r=bankNoise(parcel);
        float ridge=r*.509+bankNoise(floor(pos.x*.263))*.811;
        float lateral=abs(fract(pos.x/k)-.5);
        float spire=pow(max(.0,1.-2.17*lateral),1.844)*1.216;
        float height=.123+ridge+spire*smoothstep(.41,.99,r);
        return 1.-smoothstep(height-.051,height+.046,pos.y);
      }
      void main(){
        vec2 q=p+vec2(.0,6.27);
        float beam=1.-smoothstep(.3,20.5,abs(q.x));
        float depthFade=1.-smoothstep(31.,51.,-cameraPosition.z);
        float lip=1.-smoothstep(9.,17.46,q.y);
        float low=smoothstep(-1.,1.293,q.y);
        float glow=pow(max(.0,1.-length((q-vec2(.0,4.27))*vec2(.052,.097))),1.031);
        float wind=clock*.048;
        float t=q.y+.156*sin(q.x*.397+wind)+.052*cos(q.x*1.971+wind)+.034*sin(q.x*3.64+.743*wind);
        float sweep=.141+.22*sin(t*3.661)+.19*cos(t*5.+q.x*.513)+.074*sin(t*14.93);
        vec3 mist=vec3(.104,.311,.392);
        vec3 high=vec3(.165,.336,.423);
        vec3 air=mix(mist,high,smoothstep(.23,8.,q.y));
        vec3 fire=mix(vec3(1.247,.404,.223),vec3(1.831,.937,.481),sweep);
        air=mix(air,fire,glow*.918);
        air+=vec3(1.774,1.024,.573)*pow(glow,8.);
        float ridge=skyline(vec2(q.x,q.y-1.893),.74);
        float lower=skyline(vec2(q.x-12.,q.y-.717),.935);
        air=mix(air,vec3(.246,.314,.48),.829*ridge);
        air=mix(air,vec3(.13,.348,.434),.866*lower);
        gl_FragColor=vec4(air,low*depthFade*lip*beam*.979);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  bank.name='The sun over Wick'
  bank.position.set(16.639,6.27,-57.922)
  bank.renderOrder=-23
  root.add(bank)
}

