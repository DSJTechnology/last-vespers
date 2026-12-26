import {DUNGEON} from '../layout.js'

// Floor and pathing share a single surveyed footprint. Clearances below are
// for the centre of an adult character, including the depth of kerb stones.
export const courts = [
  [0,-27,12,13], [0,-76,14,13], [47,-76,12,11], [-8,-124,13,12],
  [-8,-174,16,16], [-21,-224,14,11], [-21,-271,12,13], [0,-326,18,18],
  [0,0,7,4]
]
// Broken breastworks are low enough for a prayer or arrow to clear.
export const cover = courts.slice(0,8).flatMap(([x,z],i)=>i===2?[]:[[x+(i===0?4.55:6.4),z+5.2,.976,.834,.917]])
export const links = [[8,0,5],[0,1,5],[1,2,4],[1,3,5],[3,4,5],[4,5,6],[5,6,5],[6,7,6]]
export function span(a,b,width) {
  const [x,z,w,d] = courts[a], [X,Z,W,D] = courts[b]
  return b===2 ? [[x+w,z-width],[X-W,Z-width],[X-W,Z+width],[x+w,z+width]] :
    [[x-width,z-d],[X-width,Z+D],[X+width,Z+D],[x+width,z-d]]
}
export const hallRooms = [[0,0,10,13],[-13.5,-6.5,3.5,4.5],[-13.5,6.5,3.5,4.5],[13.5,-6.5,3.5,4.5],[13.5,6.5,3.5,4.5]]
// Furniture [x,z,half width,half depth,solid height]. Includes rounded clearance.
export const fixtures = [
  [-9.55,0,.89,1.88,6.8], [8.28,0,1.26,1.82,2.9],
  [-14.18,6.5,1.473,1.26,1.3], [-16.5,6.5,1.415,4.52,4.85],
  [-13.965,-6.5,.851,1.48,1.25], [-16.5,-6.5,1.122,4.52,4.2],[-15.7,-8.23,.68,.671,3.667],
  [13.76,-6.5,.78,.89,1.2], [16.34,-6.5,1.531,4.304,3.8],
  [13.763,6.5,.643,.86,2.1], [16.45,6.5,.9,3.15,2.7],
  [-5.177,-9.62,2.707,1.11,1.12], [5,-9.62,2.53,1.11,1.12],
  [-7.5,7.3,1.4,1.76,1.12], [7.5,7.3,1.4,1.76,1.12],
  [-6.65,12,3.18,.85,1.3], [6.65,12,3.18,.85,1.3],
  [2.72,20.412,1.438,1.941,2.72],[.953,21.815,.797,.766,1.48],
  [-5.96,18.32,1.046,1.936,4.8],[-2.89,21.818,2.019,1.399,1.32],
  [5.926,16.313,1.152,1.853,2.33],[4.222,21.089,.573,.613,.993],[-5.958,16.329,.747,.627,.958]
]
const rect = (x,z,w,d)=>[[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]]
const clip = (v,a,b)=>Math.max(a,Math.min(b,v))
function polygon(pts) {
  let x0=Infinity, x1=-Infinity,z0=Infinity,z1=-Infinity
  let edges=pts.map(([x,z],i)=>{
    x0=Math.min(x0,x); x1=Math.max(x1,x); z0=Math.min(z0,z); z1=Math.max(z1,z)
    const [u,v]=pts[(i+1)%pts.length],dx=u-x,dz=v-z,iv=1/(dx*dx+dz*dz)
    return {x,z,dx,dz,iv}
  })
  return {edges,x0,x1,z0,z1}
}
const inRect=(x,z,p)=>x>=p.x0-1e-6 && x<=p.x1+1e-6 && z>=p.z0-1e-6 && z<=p.z1+1e-6
function inside(x,z,p){
  if (!inRect(x,z,p)) return false
  for (const e of p.edges) if ((z-e.z)*e.dx-(x-e.x)*e.dz<-1e-6) return false
  return true
}
function project(x,z,p){
  let px=0,pz=0,d=Infinity
  for(const e of p.edges){
    let t=clip(((x-e.x)*e.dx+(z-e.z)*e.dz)*e.iv,0,1)
    let X=e.x+e.dx*t, Z=e.z+e.dz*t, l=(X-x)**2+(Z-z)**2
    if(l<d) {d=l; px=X; pz=Z}
  }
  return {x:px,z:pz,d}
}
export function navigation(zone) {
  const hall=zone==='hall'
  let floor=[], nodes=[]
  const obstacles=hall?fixtures:[
    ...cover,[3.975,-143,2.009,3.979,3.65],[1.716,-145.392,2.205,1.15,3.134],[1.716,-140.608,2.205,1.15,3.134],[.409,-146.31,.673,.559,2.633],
    ...DUNGEON.effects.map(([x,z],i)=>[x,z,.657,i===2?1.586:.711,1.212]),[-49.533,-145.57,.714,.764,5.754],
    ...DUNGEON.notes.map(([x,z])=>[x,z,.628,.565,1.31]),[56,-76,.91,.91,2.33],[3.379,2.749,1.28,1,2.3],[-3.379,2.749,1.28,1,2.3],[-5.914,-3.423,1.364,1.046,1.26],[5.914,-3.423,1.364,1.046,1.26]]
  const blocks=obstacles.map(([x,z,w,d,h])=>({x0:x-w,x1:x+w,z0:z-d,z1:z+d,h}))
  if(hall) {
    floor.push(polygon(rect(0,.329,9.47,12.265)),polygon(rect(0,13.248,2.06,1.21)),polygon(rect(0,17.806,6.126,3.716)))
    for(const x of [-1.944,0,1.944])nodes.push([x,12.351],[x,14.373])
    nodes.push([0,17],[1.14,19.95])
    for(let i=1;i<hallRooms.length;i++){
      const [x,z]=hallRooms[i],k=Math.sign(x)
      floor.push(polygon(rect(12.68*k,z,3.88,3.92)))
      nodes.push([8.93*k,z-3.53],[8.93*k,z+3.53],[10.55*k,z])
    }
    for(const [x,z,w,d] of fixtures)
      for(let sx of [-1,1]) for(let sz of [-1,1]) nodes.push([x+(w+.15)*sx,z+(d+.15)*sz])
    nodes.push([0,0],[-5,0],[5,0],[0,9],[0,-9])
  } else {
    for(const [x,z,w,d] of courts) floor.push(polygon(rect(x,z,w-.931,d-.922)))
    floor.push(polygon(rect(-28.5,-143,16.67,2.052)),polygon(rect(.84,-143,4.883,3.813)))
    nodes.push([-4.033,-146.639],[-4.033,-143],[-4.033,-139.36],[-.21,-143],[-.21,-146.54],[-.21,-139.46],[1.46,-143])
    const deck=[[-2.95,-10.57],[2.95,-10.57],[4.09,-8.67],[4.759,-6.27],[4.802,6.012],[4.12,9.896],[-4.12,9.896],[-4.802,6.012],[-4.759,-6.27],[-4.09,-8.67]]
    floor.push(polygon(deck.map(([x,z])=>[x-49,z-143])))
    nodes.push([-11.73,-143],[-11.73,-144.83],[-11.73,-141.17],[-45.03,-143],[-45.03,-144.79],[-45.03,-141.21],[-49,-143],[-49,-151],[-49,-135],[-52,-149],[-52,-137])
    for(const [x,z,w,d] of obstacles)
      for(let sx of [-1,1])for(let sz of [-1,1])nodes.push([x+sx*(w+.146),z+sz*(d+.146)])
    for(const [a,b,w] of links) {
      const q=span(a,b,w-.884)
      for(let i=0;i<4;i++){
        const s=(i===1||i===2)?-1:1
        if(b===2)q[i][0]-=1.02*s
        else {q[i][1]+=1.02*s; q[i][0]-=1.02*s*(courts[b][0]-courts[a][0])/(courts[a][1]-courts[a][3]-courts[b][1]-courts[b][3])}
      }
      floor.push(polygon(q))
      const x=(q[0][0]+q[3][0])/2,z=(q[0][1]+q[3][1])/2
      const X=(q[1][0]+q[2][0])/2,Z=(q[1][1]+q[2][1])/2
      const len=Math.hypot(X-x,Z-z)
      // Neighbouring approach points include the edge lanes of each bridge.
      for(const t of [0,1]) for (const s of [-1,0,1]){
        nodes.push([x+(X-x)*t+s*(b===2?0:w-1),z+(Z-z)*t+s*(b===2?w-1:0)])
      }
    }
  }
  function walkable(x,z,h=-1) {
    for (const b of blocks) if(h<b.h && inRect(x,z,b))return false
    for (const p of floor) if(inside(x,z,p)) return true
    return false
  }
  function constrain(x,z){
    let best=Infinity,r={x,z}
    for (const p of floor){
      if (inside(x,z,p)){r={x,z};break}
      const hit=project(x,z,p)
      if (hit.d<best){r={x:hit.x,z:hit.z};best=hit.d}
    }
    for(const b of blocks)if(inRect(r.x,r.z,b)){
      const dists=[r.x-b.x0,b.x1-r.x,r.z-b.z0,b.z1-r.z]
      let best=Infinity,key=r
      for(let i=0;i<4;i++) {
        const k={x:i<2?(i?b.x1+.001:b.x0-.001):r.x, z:i>=2?(i===3?b.z1+.001:b.z0-.001):r.z}
        if(dists[i]<best&&walkable(k.x,k.z)){key=k;best=dists[i]}
      }
      r=key
    }
    return r
  }
  // Exact segment/polygon interval coverage avoids skipping lips when many
  // followers try to leave the same corner at low frame rates.
  function clear(x,z,X,Z) {
    const dx=X-x,dz=Z-z, xmin=Math.min(x,X),xmax=Math.max(x,X),zmin=Math.min(z,Z),zmax=Math.max(z,Z)
    for(const b of blocks){
      if(xmin>b.x1||xmax<b.x0||zmin>b.z1||zmax<b.z0) continue
      const a=(b.x0-x)/(dx||1e-9),c=(b.x1-x)/(dx||1e-9),d=(b.z0-z)/(dz||1e-9),e=(b.z1-z)/(dz||1e-9)
      if(Math.max(Math.min(a,c),Math.min(d,e),0)<Math.min(Math.max(a,c),Math.max(d,e),1))return false
    }
    let end=0,prev=-1
    while(end>prev){
      prev=end
      for(const p of floor){
        if(xmin>p.x1||xmax<p.x0||zmin>p.z1||zmax<p.z0)continue
        let a=0,b=1
        for (const e of p.edges){
          const k=e.dx*dz-e.dz*dx,m=(x-e.x)*e.dz-(z-e.z)*e.dx-1e-6
          if(k>1e-9)a=Math.max(a,m/k)
          else if(k< -1e-9)b=Math.min(b,m/k)
          else if(m>0) {a=2; break}
        }
        if(a<=end+1e-6 && b>end)end=b
        if(end>=1-1e-7)return true
      }
    }
    return false
  }
  nodes=nodes.filter(([x,z])=>walkable(x,z))
  const n=nodes.length, paths=nodes.map(([x,z])=>nodes.map(([X,Z])=>clear(x,z,X,Z)?Math.hypot(X-x,Z-z):Infinity))
  for(let k=0;k<n;k++)for(let i=0;i<n;i++)for(let j=0;j<n;j++) paths[i][j]=Math.min(paths[i][j],paths[i][k]+paths[k][j])
  function steer(x,z,X,Z){
    const goal=constrain(X,Z)
    if (clear(x,z,goal.x,goal.z))return goal
    let best=Infinity,point=goal
    let end=[]
    for(let i=0;i<n;i++){
      const [u,v]=nodes[i]
      if(clear(u,v,goal.x,goal.z))end.push([i,Math.hypot(goal.x-u,goal.z-v)])
    }
    for(let i=0;i<n;i++){
      let [u,v]=nodes[i],d=Math.hypot(u-x,v-z)
      if(d<.065 || !clear(x,z,u,v))continue
      for(const [j,r] of end)if(d+paths[i][j]+r<best){
        point={x:u,z:v};best=d+paths[i][j]+r
      }
    }
    return point
  }
  function cameraLimit(pivot,requested) {
    const result=requested.clone()
    const steps=Math.ceil(pivot.distanceTo(result)/.09)
    for(let i=1;i<=steps;i++){
      const t=i/steps,y=pivot.y+(requested.y-pivot.y)*t, x=pivot.x+(requested.x-pivot.x)*t,z=pivot.z+(requested.z-pivot.z)*t
      if(y<.25 || !walkable(x,z,y-.15)){
        // Permit long pulls over open water by the bridge, protect the camera
        // from the actual column rows rather than the whole inaccessible sea.
        if(!hall && y>.36 && z<3.45 && !blocks.some(b=>y<b.h+.16&&inRect(x,z,b)) && !courts.some(([u,v,w,d])=>Math.abs(z-v)<=d+1.7 &&
          Math.abs(x-u)>=w-.47 && Math.abs(x-u)<w+2.25)) continue
        return result.lerp(pivot,1-Math.max(.03,(i-2)/steps))
      }
    }
    return result
  }
  return {walkable,constrain,steer,clear,cameraLimit}
}
