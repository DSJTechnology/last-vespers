import {dist,face,pos,clamp} from './util.js'
import {HALL} from './layout.js'

// Short visits at staggered intervals. Keep workstations and the two main aisles clear.
const visits={
 ranger:[2.8,27,1.72,'tender',[-6.91,1.05],[
  ['Save the little ones for me, Tess.','Kindling?','The baked apples.'],
  ['Why is that boot by the fire?','You left it here last week.','No wonder I’ve been listing to port.']]],
 mage:[13.8,37,1.35,'reader',[-11.4,-5.79],[
  ['Still on that page, Lew?','You keep leaning on the next one.'],
  ['There’s a song in the margin.','Turn the page. The chorus is worse.']]],
 tank:[26,38,1.52,'smith',[10.85,-6.82],[
  ['Jory, I think it’s doing it again.','Show me.','It stops when you look at it.'],
  ['That old buckle stayed on.','Knew it would. Took me two days to get it off.']]],
 duelist:[40,31,1.94,'trainee',[11.04,5.63],[
  ['Where’s your other hand, Perrin?','Behind my back. Like you showed me.','Excellent. Now where’s your sword?'],
  ['Feet first. You can stick the landing.','You said that about the roof.']]]
}
export function routines(g){
 for(let a of g.c.party.slice(1)){
  const [start,period,speed,id,goal,lines]=visits[a.id]
  a.visit={delay:start,period,speed,work:g.staff.find(b=>b.id===id),goal:pos(goal),origin:pos(HALL[a.id]),lines,trip:0,stage:0,stepTime:0}
 }
}
export function visit(g,a,dt){
 let m=a.visit,p=g.c.p,t=g.time,near=dist(p,a)
 if(a.reserve||m?.work?.bench||!m||g.s.ending)return false
 if(g.talk){a.doing='idle';a.speed=0;return true}
 let {work,lines}=m
 let pause=near<2.15||dist(work,p)<1.9
 if(m.stage===0){
  a.speed=0
  if((m.delay-=dt)>0||pause)return false
  m.stage=1
 }
 if(m.stage===2){
  a.speed=0
  let exchange=lines[m.trip%lines.length],n=Math.floor(m.pause/3.35)
  if(n<exchange.length){
   if(!pause){
    a.doing=n%2?'listen':'talk';a.yaw=face(a,work)
    work.doing=n%2?'talk':'listen';work.yaw=face(work,a)
    if(n!==m.prev){
     if(near<11.8&&m.trip<lines.length)g.ui.bark(n%2?work.name:a.name,exchange[n])
     m.prev=n
    }
    m.pause+=dt
   }else{a.doing='idle';a.yaw=face(a,p)}
   return true
  }
  m.stage=3;m.trip++
 }
 if(pause&&near<2.15){a.doing='idle';a.speed=0;a.yaw=face(a,p);return true}
 let goal=m.stage===1?m.goal:m.origin
 if(dist(a,goal)<.085){
  a.speed=0;a.doing='idle'
  if(m.stage===1){m.stage=2;m.pause=0;m.prev=-1}
  else {m.stage=0;m.delay=m.period}
  return true
 }
 let target=g.w.steer(a.x,a.z,goal.x,goal.z)
 let dir=face(a,target),step=Math.min(dist(a,target),m.speed*dt)
 let q=g.w.constrain(a.x+Math.sin(dir)*step,a.z+Math.cos(dir)*step)
 a.speed=dt>0?dist(a,q)/dt:0;a.x=q.x;a.z=q.z;a.yaw=dir
 a.doing=a.speed>.16?'run':'idle'
 if(a.speed>.1&&near<8&&t>m.stepTime){m.stepTime=t+.64/m.speed;g.audio.play('wood',a,.23,.91)}
 return true
}

