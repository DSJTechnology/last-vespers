// Last Vespers / the costume shop. All rest-space coordinates in metres.
// Parametric surfaces share indexed geometry. Each sample has a UV, linear
// pigment, a material family and a normalized blend of up to four joints.
import * as T from 'three';

export const tau = Math.PI * 2;
export const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const sat = x=>Math.min(1,Math.max(0,x));
export const mix = (a,b,t)=>a+(b-a)*t;
export const ease = t=>{t=sat(t); return t*t*(3-2*t)};
export const blend = (a,b,t)=>{t=sat(t);return !t?a:t===1?b:[a,1-t,b,t]};
export const GILT=0xe6a04b, EDGE=0xffd57c, OXIDE=0x80451c, INK=0x291722, 
  CREAM=0xffebce, TEAL=0x195367, LEATHER=0x673c29, IRON=0x505970, STEEL=0x94a4b9;
export const CLOTH=0, METAL=1, SKIN=2, LIGHT=3;
const palettes=new Map();
function rgb(c) {
  if(c.isColor)return c;
  if(!palettes.has(c)) palettes.set(c,new T.Color(c));
  return palettes.get(c);
}
export function dye(c, f, a, t) {
  let r=rgb(c).clone().multiplyScalar(f);
  return t?r.lerp(rgb(a),t):r;
}
const point = v=>v.isVector3?v:V(...v);
const axis=V(1,0,0);
export function path(points){
  const line=new T.CatmullRomCurve3(points.map(point),false,'centripetal');
  return t=>line.getPoint(sat(t));
}
export function norm(n) {return n.normalize()}
export class Atelier {
  constructor(role,rig){
    this.role=role;
    this.rig=rig;
    this.p=[];this.c=[];this.i=[];this.w=[];this.u=[];
    this.faces=[[],[],[],[]];this.seams=[];
  }
  vertex(p,c,id,u,v) {
    this.p.push(p.x,p.y,p.z);
    c=rgb(c);this.c.push(c.r,c.g,c.b);
    this.u.push(u,v);
    if(typeof id==='string'){
      this.i.push(this.rig.index[id],0,0,0);
      this.w.push(1,0,0,0);
    } else {
      for(let k=0;k<8;k+=2){this.i.push(this.rig.index[id[k]]??0);this.w.push(id[k+1]??0)}
    }
  }
  // Parametric lattice. Winding defaults outward for vertical ring sweeps.
  patch(mat,bone,color,n,m,f,wrap=false,reverse=false) {
    const start=this.p.length/3,face=this.faces[mat];
    for(let i=0;i<=m;i++){
      let v=i/m;
      for(let j=0;j<=n;j++){
        let u=j/n;
        const p=f(u,v,i,j);
        let c=typeof color==='function'?color(u,v,p,i,j):color;
        let id=typeof bone==='function'?bone(u,v,p,i):bone;
        this.vertex(p,c,id,u,v);
        if(!j||!i)continue;
        let d=start+i*(n+1)+j,b=d-n-1,a=b-1,h=d-1;
        if(!reverse)face.push(a,h,d,a,d,b);
        else face.push(a,d,h,a,b,d);
      }
      if(wrap)this.seams.push(start+i*(n+1),start+i*(n+1)+n);
    }
    return f;
  }
  // y, width, depth, centre x, centre z, optional per-ring tint.
  lathe(mat,b,c,rows,n=16,modify=null) {
    const shade=typeof c==='function'?c:(u,v,p,i)=>rows[i][5]===undefined?c:dye(c,rows[i][5]);
    return this.patch(mat,b,shade,n,rows.length-1,(u,v,i)=>{
      const [y,w,d=w,x=0,z=0]=rows[i],a=u*tau;
      const p=V(x+Math.sin(a)*w,y,z-Math.cos(a)*d);
      return modify?modify(p,a,i):p;
    },true);
  }
  oval(mat,b,c,center,r,n=10,m=7,modify){
    const [x,y,z]=center,[w,h,d]=r;
    let rings=[];
    for(let i=0;i<=m;i++){
      const a=(i/m-.5)*Math.PI,k=Math.max(.003,Math.cos(a));
      rings.push([y+h*Math.sin(a),w*k,d*k,x,z,1+.19*Math.sin(a)]);
    }
    return this.lathe(mat,b,c,rings,n,modify);
  }
  // Tapered sweep with parallel transported ellipse. Supports fibre highlights.
  cord(mat,b,c,line,r,n=7,m=10,aspect=1,tint=.12) {
    const f=typeof line==='function'?line:path(line);
    let center,e0,e1,right=null;
    const shade=typeof c==='function'?c:u=>dye(c,1+tint*Math.sin(u*tau));
    return this.patch(mat,b,shade,n,m,(u,v,i,j)=>{
      if(!j){
        center=f(v);
        const dir=f(Math.min(v+.0001,1)).sub(f(Math.max(v-.0001,0))).normalize();
        if(!right||Math.abs(right.dot(dir))>.99) right=Math.abs(axis.dot(dir))<.95?axis:V(0,1,0);
        e0=norm(V().crossVectors(dir,right));
        e1=norm(V().crossVectors(e0,dir));right=e1;
      }
      const radius=typeof r==='function'?r(v):r;
      return center.clone().addScaledVector(e0,Math.cos(u*tau)*radius*aspect).addScaledVector(e1,Math.sin(u*tau)*radius);
    },true);
  }
  seal() {
    const g=new T.BufferGeometry();
    const attr=(key,vals,size)=>g.setAttribute(key,new T.Float32BufferAttribute(vals,size));
    attr('position',this.p,3);attr('color',this.c,3);attr('uv',this.u,2);
    attr('skinWeight',this.w,4);
    if(this.i.some(i=>i===undefined))throw Error('Unbound seam in '+this.role);
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.i,4));
    // Discard collapsed pole triangles (eyelids and tapered caps).
    const from=g.attributes.position,ab=V(),ac=V(),base=V();
    for(const faces of this.faces){
      let w=0;
      for(let j=0;j<faces.length;j+=3){
        const a=faces[j],b=faces[j+1],c=faces[j+2];
        base.fromBufferAttribute(from,a);
        ab.fromBufferAttribute(from,b).sub(base); ac.fromBufferAttribute(from,c).sub(base);
        if(ab.cross(ac).lengthSq()<1e-24)continue;
        faces[w++]=a;faces[w++]=b;faces[w++]=c;
      }
      faces.length=w;
    }
    let offset=0;
    for(let i=0;i<4;i++){
      const len=this.faces[i].length;
      if(len)g.addGroup(offset,len,i);
      offset+=len;
    }
    g.setIndex(this.faces.flat());g.computeVertexNormals();
    const n=g.attributes.normal;
    for(let j=0;j<this.seams.length;j+=2){
      let a=this.seams[j],b=this.seams[j+1];
      const avg=norm(V().fromBufferAttribute(n,a).add(V().fromBufferAttribute(n,b)));
      n.setXYZ(a,avg.x,avg.y,avg.z);n.setXYZ(b,avg.x,avg.y,avg.z);
    }
    for(let i=0;i<n.count;i++)if(n.getX(i)===0&&n.getY(i)===0&&n.getZ(i)===0)n.setXYZ(i,0,1,0);
    g.computeBoundingSphere();
    return g;
  }
}

function loom(){
  // A tiny, deterministic herringbone weave. Rest of the ornament is raised geometry.
  const size=128,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const h=((Math.floor(y/8)%2?x:-x)+y)&3;
    const q=Math.round(238+6*Math.sin(x*31+y*33)+[7,-2,-9,1][h]);
    data.set([q,q,q,255],4*(y*size+x));
  }
  const map=new T.DataTexture(data,size,size,T.RGBAFormat,T.UnsignedByteType);
  map.name='Loom'; map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(2,2);map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
}
export function materials(glow=0xb8ffee){
  const standard=(name,metalness,roughness,opt={})=>new T.MeshStandardMaterial({
    name,vertexColors:true,metalness,roughness,side:T.DoubleSide,...opt
  });
  return [
    standard('Woven and tanned',0,.83,{map:loom()}),
    standard('Chased metal',.48,.31),
    standard('Skin and hair',.015,.68),
    standard('Spirit enamel',.08,.21,{emissive:glow,emissiveIntensity:.65})
  ];
}
