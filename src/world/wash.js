import * as T from 'three'


// Low-frequency ambient for the nave. A map in world metres keeps footlights
// and occluded corners stable while candles flicker or the camera moves.
export function trellis(mats){
  const dim=320,field=new Uint8Array(dim*dim*4)
  const spots=[
    [2.72,20.412,.969,1.369,.82],[.953,21.815,.433,.439,.713],
    [-5.96,18.32,.751,1.443,.782],[-2.89,21.818,1.689,.617,.789],
    [5.926,16.313,.754,1.481,.768],
    [-9.626,0,.841,1.549,.739],[8.001,0,.798,1.504,.675],
    [-13.381,6.5,.522,.762,.827],[-16.326,6.5,.769,4.013,.75],
    [-13.776,-6.5,.275,.964,.553],[-16.341,-6.5,.527,3.536,.795],
    [13.377,-6.5,.189,.189,.814],[16.102,-6.5,.582,3.192,.773],
    [13.788,6.5,.29,.36,.582],[16.51,6.5,.392,3.28,.706],
  ]
  for(let side of [-1,1]){
    spots.push([side*5,-9.62,1.906,.741,.622],[side*7.5,7.3,.847,1.137,.604],[side*6.65,12,2.263,.453,.637])
    for(let z of [-11,-2,2,11])spots.push([side*10,z,.427,.376,.737],[side*13.5,z,3.42,.123,.629])
  }
  const ramp=(v,lo,hi)=>Math.min(1,Math.max(0,(v-lo)/(hi-lo)))
  for(let j=0;j<dim;j++)for(let i=0;i<dim;i++){
    const x=(i+.5)/dim*48-24,z=(j+.5)/dim*48-24,k=(i+j*dim)*4
    const u=Math.abs(x),wall=z<12.784&&u>2.58?Math.min(16.77-u,12.778-Math.abs(z)):
      Math.min(22.378-z,13+z,u<2.58?Math.hypot(Math.max(0,2.58-u),z-13.28):Math.min(6.61-u,z-13.77))
    let ao=.773-.574*Math.exp(-Math.max(wall,0)*1.651)
    for(const [u,v,w,d,cut] of spots){
      const dx=Math.max(0,Math.abs(x-u)-w),dz=Math.max(0,Math.abs(z-v)-d)
      if(dx+dz>2.1)continue
      const h=Math.sqrt(dx*dx+dz*dz)
      ao*=1-cut*Math.max(0,1-h*.756)**3
    }
    const n=(z+13)/1.293,m=x+n*.539
    let j0=0,warm=0
    for(let u of [-5.05,0,5.05]){
      const w=u===0?2.291:1.11,b=u===0?6.14:1.45,h=u===0?10.382:6.956
      const e=Math.abs(m-u)/w,v=1.47-Math.sqrt(Math.max(0,1-(.421+.579*e)**2))*1.59
      const beam=ramp(n,b-.24,b+.29)*ramp(h-n-Math.max(0,v)*w,-.38,.389)*ramp(1-e,-.171,.17)
      const ring=Math.abs(Math.hypot((m-u)*1.016,n-(h-w*2.002))-.426*w)
      const bars=.79+.159*Math.sin((m-u)/w*12.57)
      warm+=beam*ramp(.18-ring,-.12,.209)
      j0+=beam*bars
    }
    field[k]=Math.max(0,Math.min(1,ao))*255;field[k+1]=j0*248;field[k+2]=warm*233;field[k+3]=255
  }
  const map=new T.DataTexture(field,dim,dim)
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true;map.needsUpdate=true
  for(const mat of [mats.stone,mats.oak,mats.brass,mats.cloth]){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.shade={value:map}
      shader.vertexShader='varying vec3 lattice;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlattice=(modelMatrix*vec4(position,1.)).xyz;')
      shader.fragmentShader='uniform sampler2D shade; varying vec3 lattice;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 q=lattice.xz/48.+.5;
        vec3 indirect=texture2D(shade,q).rgb;
        float ground=1.-smoothstep(.0,.43,lattice.y);
        outgoingLight*=mix(1.,indirect.r,ground);
        float windowBeam=texture2D(shade,q+vec2(-.539,1.293)*lattice.y/48.).g;
        vec3 gold=vec3(.266,.125,.026)*indirect.b;
        outgoingLight+=(vec3(.059,.086,.084)*windowBeam+gold)*(.15+.85*ground);
        #include <opaque_fragment>
      `)
    }
  }
  return map
}
export function shafts(root) {
  const cone=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`varying vec2 beam;void main(){beam=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 beam;
    void main(){
      float edge=smoothstep(.0,.21,beam.x)*smoothstep(.0,.24,1.-beam.x);
      float fall=pow(beam.y,.91)*smoothstep(.0,.33,beam.y);
      float bands=pow(sin(beam.x*12.56),2.)*.29+pow(sin(beam.x*28.278),2.)*.12;
      gl_FragColor=vec4(.97,.831,.653,.036*edge*fall*(.48+bands));
    }`
  })
  for(const [x,y,w,z] of [[-5.05,5.349,2.319,-12.576],[5.05,5.349,2.319,-12.576],[0,8.45,4.452,-12.576]]){
    for(let n of [-1.381,0,.956]){
      const p=new T.PlaneGeometry(1,1)
      const xyz=p.attributes.position
      for(let i=0;i<xyz.count;i++){
        const u=xyz.getX(i),k=xyz.getY(i)+.5
        xyz.setXYZ(i,x+u*w*(1.821-.82*k)-.539*y*(1.-k),k*y+n,z+y*1.293*(1-k))
      }
      const mesh=new T.Mesh(p,cone);mesh.name='Through the high glass';mesh.renderOrder=-3
      root.add(mesh)
    }
  }
}
