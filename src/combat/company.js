import { STEP, EPS, clamp, distance, face, fx, inRange, living, point } from './data.js'
import { cover } from '../world/nav.js'
import { notice } from './explore.js'
import { travelLog, travel, resetStep, stop, walk, form, dash, advanceDash } from './motion.js'
import { ability, resolveSignature, cancelSpecial } from './signatures.js'

export { stop, walk, form }

const replies={
  mark:['On the mark.','I see it.','Marked.','I see it too.'],
  focus:['I’ll take its weight.','Mine.','I have the angle.','All my ice on it.'],
  move:['Moving the line.','Right there.','A better perch.','Give me a step.'],
  hold:['Shields here.','Fine. I’ll wait.','String drawn.','Rooted.'],
  regroup:['Back to Mara.','Coming back.','Covering you.','On my way.'],
  interrupt:['Shield coming up.','I’ll cut in.','I can pin it.','I’ll still it.']
}
function answer(c,a,key,status,text) { c.ev('order',{source:a.id,key,status,text}) }
function finish(c,a,text) {
  if (!a.order) return
  answer(c,a,a.order.key,'done',text); a.order=null; a.goal=null
}
export function issue(c,key,who,id,loc) {
  if (c.hall || c.wiped) return c.fail('Orders are for the field.')
  if (!(key in replies)) return c.fail('Choose an order.')
  const targeted=['mark','focus','interrupt'].includes(key)
  const foe=c.get(id)
  if (targeted && (!foe || foe.dead || foe.friendly || !inRange(foe,c.p,24))) return c.fail('Point at a foe within 24 m.')
  if (targeted && c.active && !foe.active) return c.fail('Finish the current fight first.')
  if (targeted && c.blocked.has(foe.pack)) return c.fail('Hear the company out first.')
  if (key==='move' && (!loc || !inRange(c.p,loc,23))) return c.fail('Choose ground within 23 m.')
  const actors=c.party.slice(1).filter(a=>who==='all'||a.id===who)
  if (!actors.length) return c.fail('Choose a companion.')
  if (key==='interrupt' && who==='all') {
    const caster=[c.party[4],c.party[3],c.party[2],c.party[1]].find(a=>!a.dead && !a.control)
    if (!caster) return c.fail('No one can interrupt yet.')
    return issue(c,key,caster.id,id,loc)
  }
  let n=0
  for (const a of actors) {
    const i=c.party.indexOf(a)
    const refusal=text=>answer(c,a,key,'refused',text)
    if (a.dead) { refusal('Fallen. Recall when safe.'); continue }
    if (key==='interrupt' && a.control>0) { refusal('I need '+Math.ceil(a.control)+' seconds.'); continue }
    if (key==='interrupt' && foe.boss && !(foe.action?.interruptible && !foe.action.hit)) {
      refusal('Too heavy. Wait for a breakable cast.'); continue
    }
    const risk=key==='move'&&c.hazards.some(h=>inRange(loc,h,h.r+.25))
    if (risk && (a.role==='ranger'||c.trust[a.id]<45)) {
      refusal('That ground is about to break. Try the edge.'); continue
    }
    if (key==='hold' && a.role==='duelist' && c.trust[a.id]<36 && !c.flags.wait && c.active) {
      refusal('You left me once. I’ll stay by the shield.'); continue
    }
    if (key==='focus' && a.role==='tank' && c.p.hp<c.p.maxHp*.32 && c.trust.tank<42 && !inRange(c.p,foe,8)) {
      refusal('You’re hurt. I won’t leave you exposed.'); continue
    }
    const hesitant=c.trust[a.id]<45 && ['move','hold','focus'].includes(key)
    const delay=hesitant?.84:0
    answer(c,a,key,hesitant?'hesitated':'accepted',hesitant?'Give me a breath. Last time was close.':(targeted?foe.name+' · ':'')+replies[key][i-1])
    n++
    if (key==='mark') {
      if (n===1) {
        for (const e of c.enemies) c.remove(e,'marked')
        c.buff(foe,'marked',16,0,a)
      }
      continue
    }
    if (targeted && !c.active) c.pull(foe.pack)
    if(a.specialMove||a.watch&&key==='interrupt')cancelSpecial(c,a)
    else resetStep(a)
    const g=key==='move'?c.ground(loc.x+(who==='all'?a.base.dx*.55:0),loc.z+(who==='all'?1.25-a.base.dz*.7:0)):point(a)
    a.target=targeted?id:null
    a.order={key,delay,left:{move:9,hold:12,focus:14,interrupt:6,regroup:6}[key],target:targeted?id:null,point:g}
    a.goal=null; a.interest=0; a.approach=null; a.examine=null; a.escape=null
    if (key!=='focus' || a.action?.target!==id) c.interrupt(a,'New order')
  }
  return !!n
}

function obey(c,a,i) {
  const o=a.order
  if (!o) return false
  o.left-=STEP
  if (o.delay>0) { o.delay-=STEP; stop(a); return true }
  const foe=c.get(o.target)
  if (o.key==='focus')a.target=o.target
  if (o.left<=EPS || (['focus','interrupt'].includes(o.key) && !living(foe))) {
    finish(c,a,o.left<=EPS?'Order expired.':'It’s down.'); return false
  }
  if (o.key==='interrupt') {
    if (a.action?.key==='control') return true
    const reach=a.base.reach
    if (!inRange(a,foe,reach)) {
      walk(c,a,foe,a.base.pace*1.12,reach*.91); return true
    }
    c.turn(a,foe); stop(a); a.control=17
    c.act(a,foe,'control','Break',i===4?.42:.24,.41)
    return true
  }
  if (o.key==='move'||o.key==='regroup') {
    if (o.key==='regroup') o.point=c.ground(c.p.x+a.base.dx*.67,c.p.z+(1.5-a.base.dz)*.6)
    if (!inRange(a,o.point,.36)) { walk(c,a,o.point,a.base.pace*1.12,.32); return true }
    finish(c,a,'In position.')
    a.order={key:'hold',point:o.point,left:o.key==='move'?5:1.6,delay:0}
  }
  if (a.order?.key==='hold') {
    if(c.active&&evade(c,a,i))return true
    if(!a.action&&!inRange(a,a.order.point,.57)&&
       !c.hazards.some(h=>inRange(a.order.point,h,h.r+.1))) {
      walk(c,a,a.order.point,a.base.pace,.41);return true
    }
    if(!c.active){stop(a);return true}
  }
  return false
}
function priority(c,a,i) {
  let winner=null,best=-Infinity
  for (const e of c.enemies) {
    const forced=a.order?.key==='focus' && a.order.target===e.id
    if (!e.active || e.dead || (fx(e,'chains') && !forced)) continue
    const d=distance(a,e)
    if (a.order?.key==='hold' && d>a.base.reach+.2) continue
    let score=-d*.38+(a.target===e.id?2:0)+(e.marked>0?14:0)
    if (forced) score+=100
    if (i===1) score+=e.boss?14:e.role==='brute'||e.role==='knight'?10:e.target==='priest'?8:0
    if (i===2) score+=e.role==='cantor'?8:0
    if (i===3) score+=e.role==='shade'?8:0
    if (i===4) score+=e.role==='brute'?8:0
    if (i===2 || i===3) score+=6*(1-e.hp/e.maxHp)
    if (score>best) {best=score; winner=e}
  }
  return winner
}
function evade(c,a,i) {
  const h=c.hazards.find(b=>inRange(b,a,b.r+.09) && b.left<b.total-[0,.31,.58,.12,.23][i])
  if (!h || a.action && !a.action.hit && a.action.windup-a.action.t<.24 && h.left>1) return false
  if (a.action) c.interrupt(a,'Sidestep')
  const theta=face(h,a)
  for (const dir of [theta,theta+1.15,theta-1.15,theta+Math.PI]) {
    const g=c.ground(h.x+Math.sin(dir)*(h.r+.48),h.z+Math.cos(dir)*(h.r+.48))
    if (inRange(g,h,h.r+.11)) continue
    walk(c,a,g,a.base.pace*1.15); return true
  }
  return false
}
// A ranged companion takes one lateral escape path, then commits to shooting.
// Straight backpedalling would drag the whole melee down the preceding bridge.
function stepAside(c,a,e,i) {
  if (a.escape) {
    if (!walk(c,a,a.escape,a.base.pace,.25)) return true
    a.escape=null
    return false
  }
  if (c.time<a.dodgeAt || !inRange(a,e,2.75)) return false
  const side=i===3?1:-1, dir=c.attackAngle
  let choice, best=-Infinity
  for (const k of [0,1,-1,2,-2,3,-3,4]) {
    const theta=dir+k*Math.PI*.25*side
    const g=c.ground(a.x+Math.sin(theta)*3.75,a.z+Math.cos(theta)*3.75)
    const dx=g.x-c.p.x,dz=g.z-c.p.z
    const front=dx*Math.sin(dir)+dz*Math.cos(dir)
    const alignment=(dz*Math.sin(dir)-dx*Math.cos(dir))*side
    if (front<.8 || Math.hypot(dx,dz)>8.5 || c.hazards.some(h=>inRange(h,g,h.r+.6))) continue
    const score=distance(e,g)-Math.abs(alignment-3.8)*.6-Math.abs(front-3)*.65
    if (score>best) { best=score; choice=g }
  }
  a.dodgeAt=c.time+(i===3?5:8)
  if (choice) { a.escape=choice; return !walk(c,a,choice,a.base.pace,.25) }
  return false
}
// Kit chooses a piece of broken brass with a view to both the target and
// the priest. Positions are in the court's coordinates, never the camera's.
function perch(c,a,e) {
  const theta=c.attackAngle
  const fallback=(side,forward)=>c.ground(
    c.p.x-Math.cos(theta)*side+Math.sin(theta)*forward,
    c.p.z+Math.sin(theta)*side+Math.cos(theta)*forward)
  const sight=(g,b)=>!c.world.sight||c.world.sight(g.x,g.z,b.x,b.z)
  if(c.pack!==2){
    const [x,z]=cover[c.pack-(c.pack>2?1:0)]
    const hide=c.ground(x-.07,z+1.15)
    const peek=c.ground(x-1.31,z+.88)
    if(inRange(hide,c.p,14)&&inRange(hide,e,a.base.reach-.7)&&
       inRange(peek,e,a.base.reach-.45)&&sight(hide,c.p)&&sight(peek,e)) {
      a.post=hide;a.peek=peek;a.cover=true
      return
    }
  }
  a.cover=false; a.peek=null
  a.post=fallback(4.05,2.76)
  if(!inRange(a.post,e,a.base.reach-.76)||!sight(a.post,e)) {
    const dir=face(e,c.p)
    a.post=c.ground(e.x+Math.sin(dir+.48)*9,e.z+Math.cos(dir+.48)*9)
  }
}
function danger(c,p){return c.hazards.some(h=>inRange(h,p,h.r+.26))}
function archer(c,a,e){
  const near=inRange(a,e,2.75)
  if(a.escape||near&&c.time>=a.dodgeAt) {
    a.intent='Breaking away'
    if(stepAside(c,a,e,3)){a.post=null;return true}
  }
  if(!a.post||c.time>=a.anchorAt){
    perch(c,a,e);a.anchorAt=c.time+2.4
  }
  if(!inRange(a,e,a.base.reach)){
    a.intent='Seeking a shot'
    walk(c,a,e,a.base.pace)
    return true
  }
  // Follow through on a pair of shots while the enemy is looking away.
  // Duck between shots when targeted or affected by the drowned curse.
  const exposed=e.target===a.id||fx(a,'curse')
  const peeking=a.peek&&(a.nextHit<.51||!exposed&&a.swings%3===2)
  const to=peeking?a.peek:a.post
  if(!danger(c,to)&&!inRange(a,to,.23)&&!near){
    a.intent=a.cover?(peeking?'Leaning out':'Taking cover'):'Finding a perch'
    walk(c,a,to,a.base.pace,.18)
    return true
  }
  a.intent=a.cover?'Shooting from cover':'Lining up a shot'
  if(a.cover)a.inspect='crouch'
  return false
}
function mage(c,a,e){
  if(a.escape||inRange(a,e,2.75)&&c.time>=a.dodgeAt) {
    a.intent='Making space'
    if(stepAside(c,a,e,4)){a.anchor=point(a);return true}
  }
  const dir=c.attackAngle
  if(!a.anchor){
    const side=c.pack===0?-3.22:-3.72,forward=2.62
    const left=c.ground(c.p.x+Math.sin(dir)*forward-Math.cos(dir)*side,
                         c.p.z+Math.cos(dir)*forward+Math.sin(dir)*side)
    const first=c.ground(c.center.x-3.23,c.center.z+5.24)
    a.anchor=c.pack===0&&inRange(c.p,first,11.5)?first:left
  }
  // Finish walking to a safe casting position. Merely crossing the range
  // boundary must not strand the mage at the rear of a long causeway.
  if(!a.swings&&!danger(c,a.anchor)&&!inRange(a,a.anchor,.42)&&inRange(a.anchor,e,15.8)){
    a.intent='Taking position'
    walk(c,a,a.anchor,4.86,.33)
    return true
  }
  if(!inRange(a,e,a.base.reach-.08) || !inRange(c.p,a,14)){
    a.intent='Stepping into range'
    walk(c,a,inRange(c.p,a,14)?e:c.p,a.base.pace)
    a.anchor=point(a)
    return true
  }
  a.intent=a.watch?'Watching for a cast':'Gathering frost'
  return false
}
function melee(c,a,i,e,reach) {
  const d=distance(a,e),tank=i===1
  const angle=face(e,c.p)+(tank?-1.23:1.02)
  const near=c.ground(e.x+Math.sin(angle)*reach*.91,e.z+Math.cos(angle)*reach*.91)
  a.intent=tank?'Shielding the line':'Finding a flank'
  const atPost=inRange(a,near,.29)
  if(d>reach || (a.swings===0&&!atPost&&d>reach*.68&&c.elapsed<2.35)) {
    if(c.time>=a.motionAt&&d>(tank?3.42:2.68)&&dash(c,a,e,near,tank?'charge':'lunge')) {
      a.motionAt=c.time+(tank?8:3.4)
      return true
    }
    const pursuit=atPost||c.time-a.motionAt>4&&d>reach
    walk(c,a,pursuit?e:near,a.base.pace,pursuit?reach*.86:.13)
    return true
  }
  if(!tank&&a.swings!==a.footwork&&a.nextHit>.43&&a.swings%2===0){
    a.footwork=a.swings
    const offset=(a.swings%4===0?-.82:1.05)
    const theta=face(e,a)+offset
    const point=c.ground(e.x+Math.sin(theta)*reach*.91,e.z+Math.cos(theta)*reach*.91)
    if(!danger(c,point)&&!inRange(point,c.party[1],1.16)&&dash(c,a,e,point,'lunge',true))return true
  }
  // Bram braces rather than rotating around the target with each of Mara’s
  // steps. He closes again only if the target changes or moves out of reach.
  return false
}
function fight(c,a,i) {
  if (evade(c,a,i)) {a.intent='Sidestepping';return}
  if (a.action) {
    stop(a)
    a.target=a.action.target
    if(i===3&&a.cover)a.inspect='crouch'
    return
  }
  const e=priority(c,a,i)
  if (!e) {a.target=null;a.intent='Waiting';stop(a);return}
  const d=distance(a,e), close=i<3, hold=a.order?.key==='hold'
  const reach=a.base.reach+(close&&e.boss?.5:0)
  a.target=e.id
  if(!a.order && c.elapsed<a.engageAt){
    a.intent=i===2?'Waiting for the shield':i===1?'Raising shield':i===3?'Sighting':'Finding a line'
    stop(a);c.turn(a,e);return
  }
  if(!hold) {
    if(close?melee(c,a,i,e,reach):i===3?archer(c,a,e):mage(c,a,e))return
  } else a.intent='Holding'
  stop(a); c.turn(a,e)
  if (a.nextAbility<=EPS) {
    if (i===1) {
      c.buff(a,'guard',4,0,a)
      a.nextAbility=10
    } else if (i===4 && !a.watch && e.action?.interruptible && !e.action.hit && e.action.windup-e.action.t>.52 && !a.control) {
      c.act(a,e,'control','Rime',.46,.42)
      a.control=22; a.nextAbility=24; return
    }
  }
  if (a.nextHit>EPS || d>reach+.12) return
  const {key,windup,tail,beat}=a.base
  a.nextHit=beat
  c.act(a,e,key,{chop:'Shield edge',slash:'Riposte',shot:'Long shot',frost:'Rime'}[key],windup,tail)
}

const width={priest:.43,tank:.48,duelist:.39,mage:.42,ranger:.42,knight:.5,cantor:.42,shade:.4,brute:.55,warden:.67,sovereign:.73}
function yieldFooting(c,a,dx,dz) {
  if (a===c.p) return
  const x=a.x+dx,z=a.z+dz
  if (c.world.walkable && !c.world.walkable(x,z)) Object.assign(a,c.ground(x,z))
  else { a.x=x; a.z=z }
}
// Keep the player's desired path intact. Approaching actors yield first, a
// planted weapon has priority over a jog, and neither may cross the kerb.
function untangle(c) {
  const group=c.party.concat(c.active?c.enemies.filter(e=>e.active):[])
  for (let i=0;i<group.length;i++) {
    const a=group[i]
    if (a.dead) continue
    for (let j=i+1;j<group.length;j++) {
      const b=group[j]
      if (b.dead) continue
      const dx=a.x-b.x,dz=a.z-b.z,min=width[a.role]+width[b.role]
      if (Math.abs(dx)>=min || Math.abs(dz)>=min) continue
      const d=Math.hypot(dx,dz)
      if (d>=min-.005) continue
      const ax=d?dx/d:1,az=d?dz/d:0
      const push=Math.min(.115,(min-d)*.87)
      const wa=a===c.p?0:a.moving?1:a.action?.12:.31
      const wb=b.moving?1:b.action?.12:.31
      const ma=Math.min(a.moving?.093:.025,push*wa/(wa+wb))
      const mb=Math.min(b.moving?.093:.025,push*wb/(wa+wb))
      // Small tangent keeps two actors on opposite courses from deadlocking.
      const tangent=(a.moving || b.moving) ? .57 : 0
      yieldFooting(c,a,ma*(ax+az*tangent),ma*(az-ax*tangent))
      yieldFooting(c,b,-mb*(ax+az*tangent),-mb*(az-ax*tangent))
    }
  }
}
export function tickAllies(c) {
  if (c.hall) return
  travelLog(c)
  if (!c.active) notice(c)
  for (let i=1;i<c.party.length;i++) {
    const a=c.party[i]
    if (a.dead || a.rest) continue
    a.inspect=null
    if(advanceDash(c,a))continue
    if(ability(c,a))continue
    if(obey(c,a,i))continue
    if (c.active) fight(c,a,i)
    else travel(c,a,i)
  }
  untangle(c)
}
export function resolveAlly(c,a,s,e) {
  if(s.signature)return resolveSignature(c,a,s,e)
  if (!living(e) || !e.active) return
  c.ev('release',{source:a.id,target:e.id,key:s.key})
  if (!inRange(a,e,a.base.reach+(e.boss?.79:.29))) return
  if (s.key==='control') {
    if (e.action?.interruptible && !e.action.hit || !e.boss) {
      const multiple=c.enemies.some(foe=>foe.active && foe!==e && !foe.dead)
      const key=!e.boss && a.role==='mage' && multiple?'chains':'stun'
      c.buff(e,key,e.boss?.33:key==='chains'?7:2.8,0,a)
      finish(c,a,e.boss?'Cast broken.':'Held.')
    } else finish(c,a,'The cast slipped through.')
    return
  }
  if (fx(e,'chains')) {
    if (a.order?.key!=='focus' || a.order.target!==e.id) return
    c.remove(e,'chains')
  }
  a.swings++
  let raw=a.base.damage*a.power*(fx(a,'bless')?1.35:1)
  if (a.role==='duelist' && a.swings%4===0) raw*=1.54
  if (a.role==='ranger' && e.hp/e.maxHp<.22) raw*=1.25
  if (a.role==='ranger'||a.role==='mage') c.flights.push({a,b:e,key:s.key,raw,left:distance(a,e)/26})
  else c.damage(a,e,raw,s.key)
}
