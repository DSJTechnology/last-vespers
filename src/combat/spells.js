import { SPELL, EPS, STEP, inRange, distance, fx, living, clamp, getDeficit } from './data.js'

function check(c,s,a) {
  if (!s || (s.key==='flower' && !c.flags.flower)) return 'This prayer is still sealed.'
  const p=c.p
  if (c.wiped || p.dead) return 'You have fallen.'
  if (s.cast && p.moving) return 'Stand still to begin.'
  if (s.item && !(c.items[s.key]>0)) return 'None left. Restock at the hall.'
  if (s.key==='drink' || s.key==='bread' || s.key==='rez') {
    if (c.active) return 'Wait until the fighting ends.'
  }
  if (s.key==='potion' || s.key==='drink') {
    if (p.mana>=p.maxMana-EPS) return 'Mana is full.'
  }
  if (s.key==='tonic' && p.hp===p.maxHp) return 'You are unhurt.'
  if (s.key==='bread' && !c.party.some(t=>!t.dead && t.hp<t.maxHp)) return 'No one needs food.'
  if (p.mana+EPS<s.cost) return 'Not enough mana.'
  if (!a) return s.target==='enemy'?'Choose a foe.':'Choose a friend.'
  if (s.target==='enemy') {
    if (a.friendly || a.dead) return 'Choose a living foe.'
    if (c.blocked.has(a.pack)) return 'Hear the company out first.'
    if (c.active && !a.active) return 'Finish this fight first.'
    if (s.key==='chains' && a.boss) return 'The chains cannot hold this one.'
    if (s.key==='bell' && !(a.action?.interruptible && !a.action.hit)) return 'Wait for a breakable cast.'
  } else {
    if (!a.friendly) return 'Choose a friend.'
    if (s.target==='dead') {
      if (!a.dead || a===p) return 'Recall needs a fallen companion.'
    } else if (a.dead) return a.name+' has fallen. Recall after combat.'
    if (s.key==='cleanse' && !fx(a,'curse')) return 'No drowned curse on '+a.name+'.'
  }
  if (a!==p) {
    if (!inRange(p,a,s.range)) return a.name+' is too far away.'
    if (!(c.world.sight??c.world.clear??(()=>true))(p.x,p.z,a.x,a.z)) return 'No clear line to '+a.name+'.'
  }
  return ''
}

// Resolved amounts are shared with preview. A refreshed Ivy or Evergreen
// replaces the old effect. Future deficits and damage cannot be predicted.
function treatment(c,k,a) {
  const p=c.p,s=SPELL[k],power=p.power
  let people=[a],raw=0,perTick=0,ticks=0,shield=0,duration=0
  if(k==='choir'||k==='flower'||k==='bread') {
    people=c.party.filter(b=>!b.dead && (k==='bread'||inRange(p,b,s.range)&&
      (c.world.sight??c.world.clear??(()=>true))(p.x,p.z,b.x,b.z)))
    if (k==='flower') people.sort((x,y)=>getDeficit(y)-getDeficit(x)).splice(3)
  }
  switch(k) {
    case 'quick': raw=Math.round(48*power); break
    case 'slow': raw=Math.round(68*power); break
    case 'hot': perTick=Math.round(12*power); ticks=5; duration=10; break
    case 'flower': raw=Math.round(24*power); perTick=Math.round(12*power); ticks=4; duration=8; break
    case 'choir': raw=Math.round(38*power); break
    case 'ward': shield=Math.round(52*power); duration=9; break
    case 'rez': raw=a?.dead?Math.ceil(a.maxHp/2):0; break
    case 'tonic': raw=60; break
    case 'bread': raw=45; break
    default: people=[]
  }
  return {people,raw,perTick,ticks,shield,duration}
}
export function preview(c,k,id) {
  const def=SPELL[k],a=def?.target==='self'?c.p:c.get(id)
  if(!def)return null
  const {people,raw,perTick,ticks,shield,duration}=treatment(c,k,a)
  const delay=c.cast?.key===k?c.cast.left:def.cast
  const result={hp:0,shield:0,total:0,overheal:0,raw,perTick,ticks,duration,delay,range:def.range,targets:[]}
  for(const b of people) {
    if(!b||!b.friendly||b.dead!==(k==='rez'))continue
    if(b!==c.p && def.target!=='party' && k!=='bread' && (!inRange(c.p,b,def.range)||
      !(c.world.sight??c.world.clear??(()=>true))(c.p.x,c.p.z,b.x,b.z)))continue
    const need=getDeficit(b),amount=raw+perTick*ticks
    const row={id:b.id,hp:Math.min(raw,need),shield,total:Math.min(need,amount),overheal:Math.max(0,amount-need)}
    result.targets.push(row)
    for(const field of ['hp','shield','total','overheal'])result[field]+=row[field]
  }
  return result
}

export function updateRest(c) {
  const k=c.cast?.key,rest=k==='drink'||k==='bread'?k:null
  for(const a of c.party) {
    a.rest=a.dead?null:rest
    a.restProgress=a.rest?c.cast.t/c.cast.total:0
    if (a.rest&&a!==c.p) { a.moving=false; a.speed=0; a.inspect=null }
  }
}

export function use(c,key,id,fromQueue=false) {
  const s=SPELL[key]
  if (!s) return c.fail('Unknown prayer.')
  const a=['party','self'].includes(s.target)?c.p:c.get(id)
  const wait=Math.max(c.gcd,c.cast?.left??0,c.cd[key]??0)
  if (wait>EPS) {
    if (!fromQueue && wait<=.21 && a) {
      if (!c.queue) c.queue={key,id:a.id}
      return true
    }
    return c.fail(c.cd[key]>EPS?'Ready in '+Math.ceil(c.cd[key])+' s.':c.cast?'Already casting.':'Recovering.')
  }
  const reason=check(c,s,a)
  if (reason) return c.fail(reason)
  c.p.wandPhase=undefined
  c.gcd=1.15
  c.queue=null
  c.act(c.p,a,key,s.name,s.cast,s.cast?.43:.53)
  if (s.cast) c.cast={key,name:s.name,target:a.id,t:0,total:s.cast,left:s.cast}
  else {
    c.p.action.hit=true; c.p.action.progress=.65
    complete(c,c.p.action,a)
  }
  updateRest(c)
  return true
}

export function checkQueue(c) {
  const q=c.queue
  if (!q || c.cast || c.gcd>EPS || c.cd[q.key]>EPS) return
  c.queue=null
  use(c,q.key,q.id,true)
}
export function cancel(c,text='Interrupted') {
  const didQueue=!!c.queue
  c.queue=null
  if (!c.cast) return didQueue
  c.cast=null; c.gcd=0; c.interrupt(c.p,text)
  updateRest(c)
  return true
}
export function complete(c,s,a) {
  const p=c.p, def=SPELL[s.key], k=s.key
  const rest=k==='drink'||k==='bread'
  // Natural recovery can finish during a rest. Keep the item if everyone
  // already has the benefit. End all five poses on the same simulation tick.
  if (rest&&!c.active&&!p.dead&&!p.moving&&
      (k==='drink'?p.mana>=p.maxMana-EPS:c.party.every(b=>b.dead||b.hp>=b.maxHp))) {
    c.cast=null;p.action=null;updateRest(c)
    c.say(p,k==='drink'?'Full again. I’ll keep the flask.':'Everyone’s well. Let’s save the bread.')
    return
  }
  const reason=check(c,def,a)
  if (reason) {
    s.hit=false; cancel(c,reason); c.fail(reason); return
  }
  if (!a.friendly && !c.active && !c.pull(a.pack)) {
    s.hit=false; cancel(c,'Pull failed'); c.fail('Unable to reach that foe.'); return
  }
  c.cast=null
  if(rest)p.action=null
  updateRest(c)
  p.mana=Math.max(0,p.mana-def.cost)
  c.cd[k]=def.cd
  if (def.item) {
    c.items[k]--
    if (k==='tonic'||k==='potion') c.cd.tonic=c.cd.potion=def.cd
    c.ev('consume',{key:k})
  }
  c.ev('release',{source:p.id,target:a.id,key:k})
  const power=p.power
  switch (k) {
    case 'quick': case 'slow': case 'ward': case 'hot':
    case 'choir': case 'flower': case 'tonic': case 'bread': {
      const care=treatment(c,k,a)
      for (const b of care.people) {
        if (care.raw) c.heal(b,care.raw,k)
        if (care.perTick) c.buff(b,k,care.duration,care.perTick)
        if (care.shield) c.buff(b,k,care.duration,care.shield)
      }
      break
    }
    case 'cleanse': c.remove(a,'curse'); break
    case 'bless': c.buff(a,k,16); break
    case 'rez':
      a.dead=false; a.hp=Math.ceil(a.maxHp/2); a.hit=0; a.order=null
      c.ev('revive',{source:p.id,target:a.id})
      break
    case 'bolt': c.flights.push({a:p,b:a,key:k,raw:Math.round(50*power*(fx(p,'bless')?1.35:1)),left:distance(p,a)/31}); break
    case 'chains': c.buff(a,'chains',8); break
    case 'bell': c.buff(a,'stun',a.boss?.32:2); break
    case 'potion': p.mana=Math.min(p.maxMana,p.mana+145); break
    case 'drink': p.mana=p.maxMana; break
  }
}

function tickEffects(c,a) {
  if (a.dead) return
  a.hit=Math.max(0,a.hit-STEP)
  a.block=Math.max(0,a.block-STEP)
  a.control=Math.max(0,a.control-STEP)
  if(a.specialLeft>0)a.specialLeft=a.specialLeft<=STEP+EPS?0:a.specialLeft-STEP
  a.marked=Math.max(0,a.marked-STEP)
  a.nextHit=Math.max(0,a.nextHit-STEP)
  a.nextAbility=Math.max(0,a.nextAbility-STEP)
  // Trigger on the last instant before expiry. damage() can remove other
  // statuses, so iterate a shallow snapshot of this actor's status list.
  if (!a.buffs.length) return
  for (const b of a.buffs.slice()) {
    if (a.dead) break
    b.left-=STEP
    b.tick-=STEP
    const source=c.get(b.source) ?? c.p
    if (b.tick<=EPS) {
      b.tick+=2
      if (b.key==='hot'||b.key==='flower') c.heal(a,b.value,b.key,source)
      if (b.key==='bleed') c.damage(source,a,b.value,'bleed')
    }
    if (b.left<=EPS) {
      c.remove(a,b.key)
      if (b.key==='curse') c.damage(source,a,b.value,b.key)
    }
  }
}
export function tickSpell(c) {
  if (c.cast) {
    if (c.p.moving) cancel(c)
    else { c.cast.t+=STEP; c.cast.left=Math.max(0,c.cast.total-c.cast.t) }
  }
  if (c.cast)updateRest(c)
  c.gcd=Math.max(0,c.gcd-STEP)
  for (const key in c.cd) c.cd[key]=Math.max(0,c.cd[key]-STEP)
  const p=c.p
  const gain=(c.hall?22:c.active?1.35:3.8)+p.regen
  if (!p.dead) p.mana=clamp(p.mana+gain*STEP,0,p.maxMana)
  for (const a of c.party) tickEffects(c,a)
  for (const a of c.enemies) if (a.active || a.marked>0 || a.buffs.length) tickEffects(c,a)
  for (let i=c.flights.length-1;i>=0;i--) {
    const f=c.flights[i]
    f.left-=STEP
    if (f.left>EPS) continue
    c.flights.splice(i,1)
    if (living(f.b) && !(f.a.friendly && (f.a!==p||f.key==='wand') && fx(f.b,'chains'))) c.damage(f.a,f.b,f.raw,f.key)
  }
}
