import { STEP, EPS, clamp, distance, point, inRange, fx, living } from './data.js'
import { stop, walk } from './company.js'

const idlePatrol = (c,e) => {
  if (![1,3,5,6].includes(e.pack)) return
  const phase=(c.time*.39+e.index*1.21+e.pack)
  const g={
    x:e.home.x+Math.sin(phase)*(e.pack===1?4.2:2.8),
    z:e.home.z+Math.cos(phase*.64)*1.6
  }
  walk(c,e,g,1.45,.03)
}
function startContact(c) {
  for (const e of c.enemies) {
    if (e.dead || c.blocked.has(e.pack) || !inRange(c.p,e,10)) continue
    if (c.world.clear && !c.world.clear(c.p.x,c.p.z,e.x,e.z)) continue
    c.pull(e.pack); break
  }
}
function vulnerable(c,index) {
  return [c.party[index],c.party[2],c.party[3],c.party[4],c.party[1],c.p].find(living)
}

function zone(c,e,b,r,total,damage,key,echo=false) {
  const h={...point(b),key,name:key==='toll'?'Toll':'Foundry fire',r,left:total,total,source:e.id,damage,echo}
  c.hazards.push(h)
  c.ev('hazard',{...h})
}
function phased(c,e) {
  const f=e.hp/e.maxHp
  const phase=e.role==='warden'?(f<.53?2:1):(f<.33?3:f<.68?2:1)
  if (phase===e.phase) return
  const w=e.role==='warden'
  e.phase=phase
  let text
  if (w) text='The Warden splits his hammer. Ward the fractures.'
  else if (phase===2) {
    text=c.flags.side?'One voice is free. Only one shade answers.':'The choir wakes. Two shades answer.'
    const count=c.flags.side?1:2
    for (let i=0;i<count;i++) {
      const child=c.spawn(c.pack,i+1,'shade',270,e.x+(i?3.5:-3.5),e.z-1.5)
      child.active=true; child.nextHit=2; child.nextAbility=4
    }
  } else {
    text='The last toll echoes. Keep moving after the first ring.'
    // A fresh cadence in the final third. Finish the current action, then
    // make room to dodge twice and recover before the first full chorus.
    e.cycle=0
    c.pulse=1
    c.nextDanger=c.elapsed+(c.hazards.length?6:2.5)
    c.nextChant=c.nextDanger+5
  }
  c.ev('phase',{source:e.id,phase,text})
  if (!w && phase===2) c.nextChant=c.elapsed+1.6
}
function schedule(c) {
  if (!living(c.p)) return
  const live=c.enemies.filter(e=>e.active && living(e))
  const free=live.filter(e=>!fx(e,'chains')&&!fx(e,'stun'))
  if (!live.length) return
  const lead=live[0]
  if (lead.boss) phased(c,lead)
  const src=free.find(e=>e.role==='cantor')??free[0]
  if (!src) return
  const t=c.elapsed,pack=c.pack, boss=lead.boss
  if (t+EPS>=c.nextWave) {
    const index=[3,2,4,3,0,2][c.beat%6]
    const victim=vulnerable(c,index)
    if (victim) {
      if (pack===2 || pack===5 || pack===4) c.buff(victim,'bleed',10,boss?9:7,src)
      else {
        c.buff(victim,'curse',6.5,boss?68:58,src)
        if (pack===0 && !c.beat && victim.role==='ranger') c.say(victim,'Mara, get this thing off me!')
      }
    }
    c.beat++
    c.nextWave=t+[18,14,17,15,16,16,14,lead.phase===3?11:14][pack]
  }
  if (t+EPS>=c.nextDanger) {
    const total=lead.phase===3?2.35:2.8
    if (lead.action && !lead.action.hit && (lead.action.interruptible || lead.action.key==='pulse')) return
    if (src.action) c.interrupt(src,'Toll')
    stop(src)
    const echo=lead.phase===3 && lead.cycle++%2===0
    c.act(src,c.p,'toll',echo?'Echoing toll':lead.phase===3?'Split toll':'Toll',total,.5,{raw:boss?55:49})
    zone(c,src,c.p,2.75,total,boss?55:49,'toll',echo)
    const second=vulnerable(c,3)
    if ((pack===3 || pack===6 || lead.phase===3 && !echo) && second && second!==c.p) zone(c,src,second,2.5,total+.45,39,'cleave')
    c.nextDanger=t+[18,14,18,17,17,15,14,lead.phase===3?11:15][pack]
  }
  if (t+EPS>=c.nextChant && [1,3,4,6,7].includes(pack)) {
    if (src.action) return
    stop(src)
    const power=[0,12,0,18,16,0,19,lead.phase===1?15:lead.phase===2?24:27][pack]
    const interruptible=pack!==7 || lead.phase!==3 || c.pulse%2===0
    c.act(src,c.p,'pulse',interruptible?'Drowned chorus':'Deep chorus',2.55,.62,{raw:power,interruptible})
    c.pulse++
    c.nextChant=t+[0,22,0,18,20,0,17,lead.phase===1?22:lead.phase===2?13:11][pack]
  }
}
function opponent(c,e) {
  const role=e.role, tank=c.party[1]
  const draw=fx(e,'drawn')
  const forced=c.get(draw?.source)
  if(living(forced))return forced
  if (role==='shade' && (e.swings%4<2 || !living(tank))) return vulnerable(c,2+e.index%3)
  if (role==='cantor') return vulnerable(c,[3,4,2,0][e.swings%4])
  if (c.pack===1 && c.flags.rush && c.elapsed<6) return vulnerable(c,2)
  if (role==='brute' && e.index===1 && e.swings%3===0) return vulnerable(c,2)
  return living(tank)?tank:vulnerable(c,2)
}
function attack(c,e) {
  if (e.action || fx(e,'stun') || fx(e,'chains')) { stop(e); return }
  const b=opponent(c,e)
  if (!b) return
  const {key,reach,beat,damage,windup,tail,pace}=e.base
  e.target=b.id
  if (!inRange(e,b,reach)) { walk(c,e,b,pace,reach*.91); return }
  stop(e); c.turn(e,b)
  if (e.nextHit>EPS) return
  e.nextHit=beat
  if (e.nextAbility<EPS && (e.boss || e.role==='brute')) {
    c.act(e,b,'shatter','Fracture',1.67,.77,{raw:e.boss?44:34})
    e.nextAbility=e.phase>1?10:15
    return
  }
  if (e.nextAbility<EPS && e.role==='knight') {
    c.act(e,b,'cleave','Bell edge',1.3,.64,{raw:33})
    e.nextAbility=12
    return
  }
  c.act(e,b,key,e.role==='cantor'?'Salt lance':key==='crush'?'Crush':'Strike',windup,tail,{raw:damage,interruptible:e.role==='cantor'})
}
export function tickFoes(c) {
  for (const e of c.enemies) if (!e.active && !e.dead) idlePatrol(c,e)
  if (!c.active) startContact(c)
  if (!c.active) return
  schedule(c)
  for (const e of c.enemies) if (e.active && !e.dead) attack(c,e)
}
export function resolveFoe(c,e,s,b) {
  if (!e.active) return
  c.ev('release',{source:e.id,target:s.target,key:s.key})
  if (s.key==='toll') return // danger resolves once at the ground point below
  if (s.key==='pulse') {
    for (const a of c.party) c.damage(e,a,s.raw,s.key)
    return
  }
  if (!living(b) || !inRange(e,b,e.base.reach+.44)) return
  e.swings++
  if (e.base.reach>4) {
    c.flights.push({a:e,b,key:s.key,raw:s.raw,left:distance(e,b)/24})
    return
  }
  const protectedTarget=b.shield>0
  c.damage(e,b,s.raw,s.key)
  if (!protectedTarget && s.key==='shatter') c.buff(b,'sunder',9,0,e)
  if (s.key==='cleave') {
    for (const a of c.party) if (a!==b && inRange(a,e,3.35)) c.damage(e,a,13,'cleave')
  }
}
export function updateDanger(c) {
  for (const a of c.party) a.incoming=0
  for (let i=c.hazards.length-1;i>=0;i--) {
    const h=c.hazards[i],src=c.get(h.source)
    h.left-=STEP
    if (!living(src) || fx(src,'chains') || fx(src,'stun')) { h.cancelled=true; c.hazards.splice(i,1); continue }
    for (const a of c.party) if (!a.dead && inRange(a,h,h.r)) {
      if (h.left<=EPS) c.damage(src,a,h.damage,h.key)
      else a.incoming+=c.forecast(a,h.damage)
    }
    if (h.left<=EPS) {
      c.hazards.splice(i,1)
      // Sample Mara's new position once. The ring is stationary for the
      // entire warning, so a second sidestep always works.
      if (h.echo && living(c.p)) {
        zone(c,src,c.p,2.55,2.2,39,'cleave')
        const scout=vulnerable(c,3)
        if (scout!==c.p && src.cycle===1) c.say(scout,'Mara! Move again!')
      }
    }
  }
  for (const e of c.enemies) {
    const s=e.action
    if (!e.active || !s || s.hit || s.key==='toll') continue
    for (const a of c.party) if (!a.dead && (s.key==='pulse'||s.target===a.id)) a.incoming+=c.forecast(a,s.raw??0)
  }
  for (const f of c.flights) if (f.b.friendly && !f.b.dead) f.b.incoming+=Math.round(c.forecast(f.b,f.raw))
  for (const a of c.party) {
    const curse=fx(a,'curse')
    if (curse && curse.left<2.5) a.incoming+=c.forecast(a,curse.value)
  }
}
