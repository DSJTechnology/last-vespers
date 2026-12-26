import * as T from 'three'

// Narrow phase against actual triangles. The grid exists only for the local
// environment. Neither the camera nor a healing ray can be stopped by actors,
// highlights or particles. Movement still uses its own walkable polygons.
// The +Y near plane guard is the same in the guild and at the river.
export function sceneProbes(root){
  const cells=new Map(),step=4,records=[],thin=[]
  const chest=1.34
  const index=(x,y,z)=> (x+256)*262144+(z+256)*32+y
  root.updateMatrixWorld(true)
  const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),E=new T.Vector3(),F=new T.Vector3()
  root.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.name.includes(' / ')||mesh.name.startsWith('The road home'))return
    const geo=mesh.geometry,s=geo.boundingSphere
    if(!s||s.center.y+s.radius<.171)return
    const idx=geo.index.array,p=geo.getAttribute('position')
    const mat=mesh.matrixWorld
    for(let i=0;i<idx.length;i+=3){
      A.fromBufferAttribute(p,idx[i]).applyMatrix4(mat)
      B.fromBufferAttribute(p,idx[i+1]).applyMatrix4(mat)
      C.fromBufferAttribute(p,idx[i+2]).applyMatrix4(mat)
      const y0=Math.min(A.y,B.y,C.y),y1=Math.max(A.y,B.y,C.y)
      if(y1<.146||y0>13.5)continue
      const area=E.subVectors(B,A).cross(F.subVectors(C,A)).lengthSq()
      const id=records.length
      if(area<.0025){
        // A tapered mast or metal bowl can have small individual facets.
        // Keep just their chest-height faces for sight, leaving the camera
        // free to ignore tiny details such as rivets and candle stubs.
        if(y0>chest||y1<chest||area<.00009)continue
        thin.push(id/9)
      }
      records.push(A.x,A.y,A.z,B.x,B.y,B.z,C.x,C.y,C.z)
      const loX=Math.floor(Math.min(A.x,B.x,C.x)/step),hiX=Math.floor(Math.max(A.x,B.x,C.x)/step)
      const loZ=Math.floor(Math.min(A.z,B.z,C.z)/step),hiZ=Math.floor(Math.max(A.z,B.z,C.z)/step)
      const loY=Math.floor(Math.max(y0,0)/step),hiY=Math.floor(Math.min(13.5,y1)/step)
      for(let x=loX;x<=hiX;x++)for(let z=loZ;z<=hiZ;z++)for(let y=loY;y<=hiY;y++){
        const key=index(x,y,z)
        if(!cells.has(key))cells.set(key,[])
        cells.get(key).push(id)
      }
    }
  })
  const data=new Float32Array(records),seen=new Uint32Array(data.length/9)
  const onlySight=new Uint8Array(seen.length)
  for(const k of thin)onlySight[k]=1
  let tick=0
  const ray=new T.Ray(),hit=new T.Vector3()
  const landing=root.name==='Drowned Foundry'
  function trace(pivot,requested,prayer){
    const dist=pivot.distanceTo(requested)
    if(dist<.005)return prayer||requested.clone()
    ray.origin.copy(pivot);ray.direction.subVectors(requested,pivot).divideScalar(dist)
    let d=dist
    // Guard the moving brass hardware behind the landing, even between
    // the chain links where a centre ray could pass through the aperture.
    if(!prayer&&landing&&pivot.z>-10&&ray.direction.z>0&&requested.z>2.726)
      d=Math.min(d,Math.max(.012,(2.726-pivot.z)/ray.direction.z))
    if(!prayer&&requested.y<.212)d=Math.max(.014,(pivot.y-.212)/-ray.direction.y)
    const xl=Math.floor(Math.min(pivot.x,requested.x)/step),xh=Math.floor(Math.max(pivot.x,requested.x)/step)
    const zl=Math.floor(Math.min(pivot.z,requested.z)/step),zh=Math.floor(Math.max(pivot.z,requested.z)/step)
    const yl=Math.floor(Math.min(pivot.y,requested.y)/step),yh=Math.floor(Math.max(pivot.y,requested.y)/step)
    const frame=++tick
    for(let x=xl;x<=xh;x++)for(let z=zl;z<=zh;z++)for(let y=yl;y<=yh;y++){
      const candidates=cells.get(index(x,y,z))
      if(!candidates)continue
      for(let j=0;j<candidates.length;j++){
        const i=candidates[j],k=i/9
        if(seen[k]===frame||(!prayer&&onlySight[k]))continue
        seen[k]=frame
        A.fromArray(data,i);B.fromArray(data,i+3);C.fromArray(data,i+6)
        if(!ray.intersectTriangle(A,B,C,false,hit))continue
        const h=pivot.distanceTo(hit)
        if(prayer){
          if(h>.015&&h<dist-.015)return false
        }else if(h<d+.132)d=Math.max(.03,h-.132)
      }
    }
    return prayer||pivot.clone().addScaledVector(ray.direction,d)
  }
  const from=new T.Vector3(),to=new T.Vector3()
  // Torso to torso, above kerbs, low railings, water and reading stands.
  // A sight test never projects its endpoints back onto the walkable floor.
  function sight(x,z,X,Z){
    if(!Number.isFinite(x+z+X+Z))return false
    return trace(from.set(x,chest,z),to.set(X,chest,Z),true)
  }
  return {cameraLimit:(a,b)=>trace(a,b,false),sight}
}
