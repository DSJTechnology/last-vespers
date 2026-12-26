// The map follows the actual collision survey. Keep discovered ground per trip.
import {dist,byId} from './util.js'
export function sketch(g){
 const map=document.createElement('canvas'),ctx=map.getContext('2d')
 map.id='sketch';map.width=map.height=332;map.hidden=true
 byId('play').appendChild(map)
 let renderedAt=-1,zone,stored
 function paper(){
  let layer=document.createElement('canvas');layer.width=560;layer.height=1520
  stored=layer.getContext('2d');stored.setTransform(4,0,0,4,268,1400)
  if(g.hall)reveal(0,5,26)
  else for(const [x,z] of (g.s.sketch||[]))reveal(x,z)
 }
 function reveal(x,z,r=10){
  for(let u=Math.floor(x-r);u<=x+r;u++)
   for(let v=Math.floor(z-r);v<=z+r;v++){
    if((u-x)**2+(v-z)**2>r*r)continue
    stored.fillStyle=g.w.walkable(u,v)?'#ad9770':'#143e4c'
    stored.fillRect(u-.5,v-.5,1,1)
   }
 }
 return function update(){
  if(zone!==g.c){zone=g.c;stored=null;renderedAt=-1}
  const p=g.c.p
  map.hidden=!g.settings.minimap||g.c.active||!!g.menu||!!g.talk||g.c.wiped
  if(map.hidden||g.time-renderedAt<.082)return
  renderedAt=g.time
  if(!stored)paper()
  if(!g.hall){
   const list=g.s.sketch??=[]
   if(!list.some(([x,z])=>(p.x-x)**2+(p.z-z)**2<5)){list.push([Math.round(p.x),Math.round(p.z)]);reveal(p.x,p.z)}
  }
  const scale=g.hall?4.1:3.35
  ctx.setTransform(2,0,0,2,166,166)
  ctx.fillStyle='#0c1e2a';ctx.fillRect(-83,-83,166,166)
  ctx.drawImage(stored.canvas,268-4*(p.x+83/scale),1400-4*(p.z+83/scale),664/scale,664/scale,-83,-83,166,166)
  ctx.strokeStyle='#cfb27a32';ctx.lineWidth=.7;ctx.beginPath()
  for(let i=-80;i<=80;i+=20){ctx.moveTo(i,-85);ctx.lineTo(i,85);ctx.moveTo(-85,i);ctx.lineTo(85,i)}
  ctx.stroke()
  const mark=(a,col,r=3,limit=0)=>{
   let x=(a.x-p.x)*scale,z=(a.z-p.z)*scale
   const m=limit?Math.max(1,Math.hypot(x,z)/limit):1
   ctx.beginPath();ctx.arc(x/m,z/m,r,0,2*Math.PI);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#0c192b';ctx.lineWidth=1.2;ctx.stroke()
  }
  for(const a of g.people().slice(1))if(!a.dead&&(g.hall||dist(a,p)<10))mark(a,a.npc?'#9abdff':a.friendly?'#59fdc1':'#ff7853')
  const dest=g.compass.current();if(dest)mark(dest,'#ffd25a',4.6,73)
  ctx.save();ctx.rotate(g.v.yaw);ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(6,6);ctx.lineTo(0,4);ctx.lineTo(-6,6);ctx.closePath()
  ctx.fillStyle='#fffbd4';ctx.fill();ctx.lineWidth=1.6;ctx.strokeStyle='#1b293a';ctx.stroke();ctx.restore()
  ctx.fillStyle='#ffedb3';ctx.font='bold 16px Quill';ctx.textAlign='center';ctx.strokeText('N',0,-65);ctx.fillText('N',0,-65)
 }
}
