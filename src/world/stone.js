// All architecture is drafted at final scale. Each operation writes vertices into
// one spatial batch; no object-per-brick hierarchy or external scene dependencies.
import * as T from 'three'
export const PI=Math.PI, TAU=PI*2, sin=Math.sin, cos=Math.cos, lerp=(a,b,t)=>a+(b-a)*t
export const BRASS=0xcca05b, GILT=0xffcb74, DARK=0x3d3230, IRON=0x51484c, STONE=0x70747d, PINE=0x80573e, OAK=0x573a2a, TEAL=0x275356
export const rng=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
const palette=new Map()
function pigment(n){
  if(n.isColor)return n
  let c=palette.get(n)
  if(!c){c=new T.Color(n);palette.set(n,c)}
  return c
}
export const tint=(n,k)=>pigment(n).clone().multiplyScalar(k)
const add=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]]
const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]]
const mul=(p,k)=>[p[0]*k,p[1]*k,p[2]*k]
const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
const norm=p=>mul(p,1/(Math.sqrt(p[0]*p[0]+p[1]*p[1]+p[2]*p[2])||1))
export class Mason {
  constructor(root,materials,sparks,lights,seed=195){
    this.root=root;this.mats=materials;this.lights=lights;this.sparks=sparks
    this.rng=rng(seed)
    this.fr=[0,0,0,1,0];this.cache={};this.count=0;this.pivots=[]
  }
  at(x,y,z,yaw,fn) {
    const f=this.fr,[X,Y,Z]=this.p([x,y,z]),c=cos(yaw),s=sin(yaw)
    this.fr=[X,Y,Z,c*f[3]-s*f[4],c*f[4]+s*f[3]]
    fn(this)
    this.fr=f
  }
  p([x,y,z]) {const f=this.fr;return [f[0]+x*f[3]+z*f[4],f[1]+y,f[2]+z*f[3]-x*f[4]]}
  light(x,y,z,power=32,hex=0xffa153,range=10){
    const [X,Y,Z]=this.p([x,y,z])
    this.lights.push({x:X,y:Y,z:Z,power,color:pigment(hex),range})
  }
  sprite(x,y,z,size,type=0,hex=0xffa153,k=1){
    this.sparks.push([...this.p([x,y,z]),size,type,tint(hex,k),this.rng()*TAU])
  }
  bucket(mat) {
    return this.cache[mat]??=( {pos:[],nor:[],uv:[],col:[],idx:[]} )
  }
  face(mat,color,a,b,c,d=null,k=1){
    const buf=this.bucket(mat),base=buf.pos.length/3
    const u=sub(b,a),v=sub(c,a)
    const N=norm(cross(u,v)), [nx,ny,nz]=N
    const col=pigment(color), f=this.fr, nx1=nx*f[3]+nz*f[4], nz1=nz*f[3]-nx*f[4]
    const horizontal=Math.abs(ny)>.6,xz=Math.abs(nx)>Math.abs(nz)
    const wood=mat==='oak', grain=wood&&Math.abs(u[1])>.75*Math.hypot(u[0],u[2])
    const su=wood?(grain?.12:1.4):.4,sv=wood?(grain?1.35:.17):.4
    for(const p of (d?[a,b,c,d]:[a,b,c])){
      const [x,y,z]=p
      buf.pos.push(f[0]+x*f[3]+z*f[4],f[1]+y,f[2]+z*f[3]-x*f[4])
      buf.nor.push(nx1,ny,nz1)
      buf.uv.push((horizontal?x:xz?z:x)*su,(horizontal?z:y)*sv)
      buf.col.push(col.r*k,col.g*k,col.b*k)
    }
    buf.idx.push(base,base+1,base+2)
    if(d)buf.idx.push(base,base+2,base+3)
  }
  // Four corner lists are clockwise as seen from underneath.
  block(mat,color,x,y,z,w,h,d,b=0) {
    const X=w*.5,Y=h*.5,Z=d*.5
    b=Math.min(b,X*.72,Y*.72,Z*.72)
    const square=(dy,e)=>[[x-X+e,y+dy,z-Z+e],[x-X+e,y+dy,z+Z-e],[x+X-e,y+dy,z+Z-e],[x+X-e,y+dy,z-Z+e]]
    const foot=square(-Y,b),bottom=b?square(-Y+b,0):foot,top=b?square(Y-b,0):square(Y,0),cap=b?square(Y,b):top
    this.face(mat,color,...cap)
    this.face(mat,color,...foot.reverse(),.75)
    foot.reverse()
    for(let i=0;i<4;i++){
      let j=(i+1)%4
      this.face(mat,color,bottom[i],bottom[j],top[j],top[i])
      if (b){
        this.face(mat,color,top[i],top[j],cap[j],cap[i],1.26)
        this.face(mat,color,foot[i],foot[j],bottom[j],bottom[i],.86)
      }
    }
  }
  beam(mat,col,a,b,w,d=w,cut=0){
    const v=norm(sub(b,a))
    let x=norm(cross(v,Math.abs(v[2])>.98?[0,1,0]:[0,0,1]))
    const z=norm(cross(x,v))
    x=mul(x,w*.5)
    const y=mul(z,d*.5)
    const loop=pt=>[sub(sub(pt,x),y),add(sub(pt,x),y),add(add(pt,x),y),sub(add(pt,x),y)]
    const A=loop(a),B=loop(b)
    if(!cut){this.face(mat,col,...B);this.face(mat,col,...A.reverse(),.86);A.reverse()}
    for(let i=0;i<4;i++){
      let j=(i+1)%4
      this.face(mat,col,A[i],A[j],B[j],B[i])
    }
  }
  // Sections [height,radius,optional colour,optional depth scale] in physical order.
  turn(mat,col,x,y,z,rings,n=12,phase=0) {
    const profile = rings.map(([h,r,c,k=1])=>Array.from({length:n},(_,i)=>{
      const a=phase+i*TAU/n
      return [x+r*sin(a),y+h,z+r*k*cos(a)]
    }))
    for (let j=0;j<profile.length-1;j++){
      const low=profile[j],hi=profile[j+1]
      for(let i=0;i<n;i++){
        const k=(i+1)%n,color=rings[j][2]??col
        if(!rings[j][1])this.face(mat,color,low[i],hi[k],hi[i])
        else if(!rings[j+1][1])this.face(mat,color,low[i],low[k],hi[k])
        else this.face(mat,color,low[i],low[k],hi[k],hi[i])
      }
    }
  }
  tube(mat,col,a,b,r,n=6,end=r){
    const axis=norm(sub(b,a)),v=norm(cross(axis,Math.abs(axis[2])>.96?[0,1,0]:[0,0,1])), u=cross(v,axis)
    const ring=(p,w)=>Array.from({length:n},(_,i)=>add(p,add(mul(v,w*sin(i*TAU/n)),mul(u,w*cos(i*TAU/n)))))
    const low=ring(a,r),high=ring(b,end)
    for(let i=0;i<n;i++) this.face(mat,col,low[i],low[(i+1)%n],high[(i+1)%n],high[i])
  }
  ring(mat,col,x,y,z,r,t,axis='z',n=24,m=5,s=1){
    const pts=[]
    for(let i=0;i<n;i++){
      let a=i*TAU/n
      pts.push(Array.from({length:m},(_,j)=>{
        const f=j*TAU/m,u=(r+t*cos(f))*cos(a),v=(r*s+t*cos(f))*sin(a),w=t*sin(f)
        return axis==='z'?[x+u,y+v,z+w]:axis==='x'?[x+w,y+v,z-u]:[x+u,y+w,z-v]
      }))
    }
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const A=pts[i],B=pts[(i+1)%n],k=(j+1)%m
      this.face(mat,col,A[j],B[j],B[k],A[k])
    }
  }
  ball(mat,col,x,y,z,r,h=r,n=9) {
    this.turn(mat,col,x,y,z,[[-h,0],[-.72*h,.70*r],[0,r],[.72*h,.7*r],[h,0]],n)
  }
  finish(name,shadow=true) {
    for(const [mat,buf] of Object.entries(this.cache)){
      if (!buf.pos.length) continue
      const g=new T.BufferGeometry()
      for(const [key,data,size] of [['position',buf.pos,3],['normal',buf.nor,3],['color',buf.col,3],['uv',buf.uv,2]])
        g.setAttribute(key,new T.Float32BufferAttribute(data,size))
      g.setIndex(buf.idx);g.computeBoundingSphere()
      const mesh=new T.Mesh(g,this.mats[mat])
      mesh.name=name+' / '+mat
      mesh.receiveShadow=true;mesh.castShadow=shadow&&mat!=='shine'&&mat!=='pave'
      this.root.add(mesh)
      this.count+=buf.idx.length/3
    }
    this.cache={}
  }
}
