import { STEP, clamp, distance, face, inRange, point, living } from './data.js'
import { investigate } from './explore.js'

// Track where Mara actually travelled, never her camera. A short reversal or
// a sidestep should not send the entire company circling to the opposite side.
const arc=(n)=>Math.atan2(Math.sin(n),Math.cos(n))
const stagger=[0,.29,.14,.68,1.08]
const side=[0,-1.39,1.59,2.85,-2.48]
const lead=[0,2.3,3.85,.44,-.81]
const patience=[0,3.54,4.6,5.42,6.08]
const firstIdle=[0,3.35,.85,1.7,5.3]
const thoughts=[null,'watch','patrol','crouch','read']
const offset=(c,p,dir,lateral,front)=>c.ground(
  p.x-Math.cos(dir)*lateral+Math.sin(dir)*front,
  p.z+Math.sin(dir)*lateral+Math.cos(dir)*front)
const cautious=(c,i)=>i===2&&!c.flags.choice&&c.flags.pledge==='wait'
const staggered=(c,a,i,extra=0)=>offset(c,c.p,c.heading,side[i],cautious(c,i)?.74:lead[i]+extra)

export function resetStep(a) {
  a.dash=null; a.dashing=false; a.dashProgress=0
  a.anchor=null; a.route=null; a.inspect=null; a.escape=null; a.goal=null
  a.strideTo=null; a.peek=null; a.cover=false; a.post=null; a.anchorAt=0
  a.motionAt=0; a.footwork=0; a.following=false
}
export function form(c) {
  c.heading=c.p.yaw; c.previous=point(c.p); c.turnStart=point(c.p); c.tripPace=0
  c.stillSince=c.time; c.walkSince=null; c.trail=[point(c.p)]
  c.party.forEach((a,i)=>{
    if (!i || a.dead) return
    Object.assign(a,staggered(c,a,i)); resetStep(a)
    a.yaw=c.heading; a.moving=false; a.speed=0; a.idle=0
    a.interest=0; a.pauseAt=c.time+firstIdle[i]; a.visits=0
    a.rethink=c.time+stagger[i]; a.examine=null; a.approach=null
  })
}
export function stop(a) { a.speed=0; a.moving=false }

// Obstacle-aware approach with acceleration and a braking step on arrival.
export function walk(c,a,goal,pace,r=.16) {
  const d=goal?distance(a,goal):0
  if (!goal || d<=r) { stop(a); a.route=null; return true }
  let g=goal
  if (c.world.steer) {
    if (!a.route || c.time>=a.route.until || !inRange(a.route.dest,goal,.43) || inRange(a,a.route,.08)) {
      a.route={...c.world.steer(a.x,a.z,goal.x,goal.z),until:c.time+.24,dest:point(goal)}
    }
    g=a.route
  }
  const speed=Math.min(pace,Math.max(1.9,a.speed+STEP*26),Math.sqrt(42*Math.max(.05,d-r+.07)))
  const yaw=face(a,g),step=Math.min(distance(a,g),STEP*speed)
  let x=a.x+Math.sin(yaw)*step,z=a.z+Math.cos(yaw)*step
  if (!c.world.walkable?.(x,z)) ({x,z}=c.ground(x,z))
  a.speed=Math.hypot(x-a.x,z-a.z)/STEP
  if (a.speed>.06) a.yaw=Math.atan2(x-a.x,z-a.z)
  else a.route=null
  a.x=x; a.z=z; a.moving=a.speed>.06
  return false
}
export function travelLog(c) {
  const p=c.p
  const moved=distance(p,c.previous)
  c.tripPace+=.1*(Math.min(22,moved/STEP)-c.tripPace)
  if(moved>.015) {
    if(c.walkSince==null) c.walkSince=c.time
    if(distance(p,c.turnStart)>.61) {
      const toward=face(c.turnStart,p)
      const d=arc(toward-c.heading)
      c.heading+=clamp(d,-.79,.79)
      c.turnStart=point(p)
      c.trail.unshift(point(p));c.trail.length=Math.min(c.trail.length,16)
    }
    c.stillSince=c.time; c.previous=point(p)
  } else if(c.time-c.stillSince>.18) c.walkSince=null
}
function observe(c,a,i) {
  const threat=c.nearest()
  if (threat&&inRange(a,threat,19)) {
    c.turn(a,threat)
    a.intent=i===2?'Scouting':i===1?'Guarding':'Watching'
  } else if (i===1||i===2) c.turn(a,c.p)
  else {
    const other=c.party[i===3?4:3]
    if (living(other)&&a.visits%2) c.turn(a,other)
    else a.yaw=c.heading+(i===3?-1.2:1.48)
  }
  a.inspect=thoughts[i]
}
// Pick one nearby detail to examine and leave that choice in world space.
// These pockets survive the player's small steps and idle camera movements.
function pocket(c,a,i) {
  const p=c.p,t=c.time
  const k=(a.visits++ + i*3)
  const lateral=side[i]+Math.sin(k*2.1)*[0,1.06,1.82,1.25,.74][i]
  const forward=cautious(c,i)?.91:lead[i]+Math.cos(k*.93)*[0,1.19,1.33,2.13,.91][i]
  let g=offset(c,p,c.heading,lateral,forward)
  const near=c.nearest()
  if(near&&i===2&&!cautious(c,i)&&distance(p,near)<22) {
    g=offset(c,p,face(p,near),Math.sign(lateral)*1.67,Math.min(5.66,distance(p,near)-5))
  }
  if(distance(g,p)<1.45||c.party.some(b=>b!==a&&inRange(g,b,1.07))) g=staggered(c,a,i)
  a.post=g; a.following=false
  a.pauseAt=t+[0,7.9,4.7,6.1,9.05][i]+1.21*Math.sin(k)
}
function nextTravel(c,a,i,d) {
  const p=c.p
  // Kit follows a short trail of footsteps. Ione finishes inspecting the
  // previous landing. Both cut the corner only if the causeway allows it.
  const trail=c.trail[Math.min(c.trail.length-1,i===3?2:4)]
  const lag=i>2&&d<9.4
  const base=lag?trail:p
  const lateral=side[i]+.61*Math.sin(.34*c.time+i)
  const ahead=c.walkSince==null?0:Math.min(c.tripPace,5.35)*[0,.28,.22,.19,.15][i]
  const front=(cautious(c,i)?.81:lead[i]+.44*Math.cos(c.time*.53+i))+ahead
  let goal=offset(c,base,c.heading,lateral,front)
  if(distance(p,goal)>7.75 || distance(goal,base)<1)goal=point(p)
  a.rethink=c.time+[0,.32,.21,.49,.68][i]
  return goal
}
export function travel(c,a,i) {
  const p=c.p,t=c.time,d=distance(a,p)
  a.inspect=null
  if(a.approach) {
    if(!inRange(p,a.approach,6)) a.approach=null
    else {
      a.intent='Coming over'
      if (walk(c,a,a.approach,5.15)) c.turn(a,p)
      return
    }
  }
  if(a.examine&&investigate(c,a,walk)) {
    if(!a.moving)a.inspect=thoughts[i]
    a.intent='Investigating';a.post=null
    return
  }
  const walked=c.walkSince==null?0:t-c.walkSince
  const ahead=(a.x-p.x)*Math.sin(c.heading)+(a.z-p.z)*Math.cos(c.heading)
  const wantsLead=(i<=2 && ahead<(cautious(c,i)?-.19:i===1?.83:2.68))
  const chase=d>patience[i] || wantsLead
  const calm=t-c.stillSince
  if(d>7.55 || walked>stagger[i]&&chase || a.following&&(walked>.02||d>5.18)) {
    if(!a.following || t>=a.rethink || !a.post) a.post=nextTravel(c,a,i,d)
    a.following=true
    a.pauseAt=t+firstIdle[i]
    // Accelerate to reclaim a lead, independent of lateral spacing. Lagging
    // companions close the gap when Mara stops, then pick their own posts.
    const leadDeficit=(cautious(c,i)?.74:lead[i])-ahead
    const base=Math.min(5.35,c.tripPace)
    const pace=i<=2&&walked>0?
      clamp(base+1.36*leadDeficit,2.7,a.base.pace+3.25):
      a.base.pace+clamp((d-2.9)*.62,.14,3.78)
    if(walk(c,a,a.post,pace,.32))a.following=false
    a.intent=i===2&&!cautious(c,i)?'Scouting':d>7?'Catching up':'Following'
    return
  }
  if(calm<.34 && a.following && a.post && d>1.4) {
    walk(c,a,a.post,Math.min(4.3,a.base.pace),.64)
    return
  }
  if(a.following){a.following=false;a.post=null}
  if(calm>firstIdle[i]&&t>a.pauseAt) pocket(c,a,i)
  if(a.post&&distance(a,a.post)>.33&&calm>.24&&distance(p,a.post)<6.4){
    walk(c,a,a.post,i===2?2.8:1.85,.28)
    a.intent=i===1?'Patrolling':i===2?'Scouting':'Looking around'
    return
  }
  stop(a)
  a.intent=['','Keeping watch','Scouting','Reading tracks','Studying'][i]
  if (calm>.44 || d<patience[i]) observe(c,a,i)
}

// Dash across a clear piece of floor. Curved flank changes use a foe-centred
// arc, with a sampled walkability check so nobody can vault into the river.
function pathAt(j,u) {
  if(j.around) {
    const theta=j.angle+j.arc*u, radius=j.startR+(j.endR-j.startR)*u+.28*Math.sin(Math.PI*u)
    return {x:j.around.x+Math.sin(theta)*radius,z:j.around.z+Math.cos(theta)*radius}
  }
  return {x:j.start.x+u*(j.end.x-j.start.x),z:j.start.z+u*(j.end.z-j.start.z)}
}
export function dash(c,a,e,goal,key,around=false) {
  const d=distance(a,goal)
  if(d<1.04||d>14)return false
  const j={start:point(a),end:point(goal),t:0,key,target:e.id}
  if(around){
    j.around=point(e);j.angle=face(e,a);j.arc=arc(face(e,goal)-j.angle)
    j.startR=distance(e,a);j.endR=distance(e,goal)
  }else if(c.world.clear&&!c.world.clear(a.x,a.z,goal.x,goal.z))return false
  const steps=Math.ceil(d*3)
  for(let n=1;n<=steps;n++){
    const pos=pathAt(j,n/steps)
    if (c.world.walkable&&!c.world.walkable(pos.x,pos.z) || c.hazards.some(h=>inRange(h,pos,h.r+.1)&&h.left<1))return false
  }
  j.duration=clamp((d+(around?.68:0))/(a.role==='tank'?11.2:13.6),.25,.91)
  a.route=null; a.dash=j; a.dashing=true; a.dashProgress=0; a.inspect=null
  a.yaw=face(a,pathAt(j,.15));a.moving=true
  c.ev('dash',{source:a.id,target:e.id,key,total:j.duration,from:j.start,to:j.end})
  return true
}
export function advanceDash(c,a){
  const j=a.dash
  if(!j)return false
  const e=c.get(j.target)
  if(!living(e)||!e.active){a.dashing=false;a.dash=null;stop(a);return false}
  j.t+=STEP
  const t=a.dashProgress=Math.min(1,j.t/j.duration)
  const p=pathAt(j,t*(1+.62*(1-t)*(2*t-1)))
  a.speed=Math.min(13,distance(a,p)/STEP); a.moving=true
  if(t>.71)c.turn(a,e)
  else if(distance(a,p)>.002)c.turn(a,p)
  Object.assign(a,c.ground(p.x,p.z))
  if(t>=1){a.dashing=false;a.dash=null;stop(a);c.turn(a,e);return false}
  return true
}
