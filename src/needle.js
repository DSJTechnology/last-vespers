import {sketch} from './sketch.js'
import {HALL,DUNGEON} from './layout.js'
import {roles,names,pos,dist,set,byId,element} from './util.js'
import {chapters} from './estate.js'
import {bearings} from './ferry.js'
export function compass(g){
 let root=element('way',byId('play'))
 const survey=sketch(g)
 const main=[0,1,3,4,5,6,7]
 function destinations(){
  let s=g.s,c=g.c,f=s.flags
  let entries=[]
  const add=(key,name,coords)=>entries.push({key,name,...pos(coords)})
  if(g.hall){
   if(s.ending&&!s.heard.dinner)add('supper','Supper',[-5,-8.15])
   if(!s.ending&&!s.pledge)add('duelist',c.get('duelist').name,[c.get('duelist').x,c.get('duelist').z])
   add('door','Brass doors',HALL.door)
   add('merchant','Sabine',HALL.merchant)
   add('bed','Mara’s room',HALL.bed)
   for(let a of [...c.party.slice(1),...g.staff])if(!entries.some(v=>v.key===a.id))add(a.id,a.name,[a.x,a.z])
  }else{
   let n=main.find(i=>!c.cleared.has(i))
   if(n===undefined)add('exit','Way home',DUNGEON.exit)
   else add('main',chapters[n],DUNGEON.packs[n])
   if(c.cleared.has(1)&&!f.side)add('east',c.cleared.has(2)?'Handbell':'Chapel of Voices',c.cleared.has(2)?DUNGEON.relic:DUNGEON.packs[2])
   bearings(g,add)
   for(let drop of s.spoils||[])add('loot'+drop.pack,'Loot · '+chapters[drop.pack],[drop.x,drop.z])
   for(let i=0;i<4;i++)if(!f['read'+i])add('note'+i,['Salt-cut ledger','Carver’s chalk','A broken mould','The rope register'][i],DUNGEON.notes[i])
   add('shop','Vale · Supplies',DUNGEON.shop)
   add('back','Retreat to hall',DUNGEON.door)
  }
  return entries
 }
 function current(){
  let list=destinations()
  return list.find(d=>d.key===g.s.pin)||list[0]
 }
 function point(p,to){
  let goal=g.w.steer(p.x,p.z,to.x,to.z)
  if(g.hall&&dist(p,to)>2.28){
   let vx=goal.x-p.x,vz=goal.z-p.z,len=Math.hypot(vx,vz)
   if(len<.01)return goal
   vx/=len;vz/=len
   for(let a of [...g.c.party.slice(1),...g.staff]){
    if(a.id===to.key)continue
    let along=(a.x-p.x)*vx+(a.z-p.z)*vz,across=(a.z-p.z)*vx-(a.x-p.x)*vz
    if(along<.05||along>Math.min(len,2.25)||Math.abs(across)>.88)continue
    let ways=[-1,1].map(s=>({x:a.x-s*vz*1.11,z:a.z+s*vx*1.11}))
     .filter(b=>g.w.clear(p.x,p.z,b.x,b.z))
     .sort((a,b)=>dist(p,a)+dist(a,to)-dist(p,b)-dist(b,to))
    if(ways.length)return ways[0]
   }
  }
  return goal
 }
 function update(){
  survey()
  const c=g.c,p=c.p
  if(c.active||c.wiped||g.menu||g.talk||g.settings.noCompass){root.hidden=true;return}
  root.hidden=false
  let to=current(),d=dist(to,p)
  let goal=point(p,to)
  let angle=((Math.atan2(goal.x-p.x,p.z-goal.z)-g.v.yaw)*180/Math.PI%360+540)%360-180
  if(!root.firstChild)root.innerHTML='<b><i></i></b><span></span>'
  root.querySelector('i').style.transform='rotate('+angle.toFixed(1)+'deg)'
  set(root.querySelector('span'),to.name+' &nbsp; · &nbsp; '+Math.round(d)+' m')
 }
 function toggle(){let choices=destinations(),n=choices.findIndex(d=>d.key===current().key);g.s.pin=choices[(n+1)%choices.length].key}
 g.compass={update,toggle,current,destinations,point}
}
