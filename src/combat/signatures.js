import {STEP,EPS,point,living,fx,distance,inRange,clamp} from './data.js'
import {resetStep,stop,walk,dash} from './motion.js'

const signatures={
  tank:{key:'charge',name:'Breakwater',cd:24,fast:18,raw:32,strong:40,wind:.44,tail:.56},
  duelist:{key:'lunge',name:'Red Thread',cd:18,fast:15,raw:52,strong:72,wind:.28,tail:.38},
  ranger:{key:'peel',name:'Draw Fire',cd:22,fast:17,raw:25,strong:35,wind:.52,tail:.49},
  mage:{key:'counter',name:'Still Tongue',cd:22,fast:16,raw:0,strong:0,wind:.28,tail:.42}
}
const verbs={move:'Moving',hold:'Holding',regroup:'Regrouping',interrupt:'Breaking cast',focus:'Focusing'}
const response=(c,a,key,status,text,foe)=>c.ev('order',{source:a.id,key,status,text,target:foe?.id})
const power=(a,x)=>Math.round(x*a.power*(fx(a,'bless')?1.35:1))
const readyCast=e=>e?.action?.interruptible&&!e.action.hit
const clear=(c,a,b)=>!c.world.sight||c.world.sight(a.x,a.z,b.x,b.z)

export function command(c,id){
  const a=c.get(id),s=signatures[a?.role]
  if(!s)return null
  const upgraded=c.trust[id]>=70,cd=upgraded?s.fast:s.cd
  const raw=power(a,upgraded?s.strong:s.raw)
  const desc={
    charge:'Charge for '+raw+' damage. Draw ordinary attacks for 6 s and brace against the next hit.',
    lunge:'Dash to the foe and strike for '+raw+' damage.',
    peel:'Shoot for '+raw+' damage and draw the foe’s ordinary attacks away from the group for 6 s.',
    counter:'Watch for the next breakable cast. Press again to stand down. No pull.'
  }[s.key]
  const armed=!!a.watch
  const watched=c.get(a.watch?.target)
  const target=a.specialMove?.target||a.watch?.target||a.order?.target||a.target||null
  const doing=a.dead?'Fallen':a.rest?'Resting':a.specialMove?s.name:
    armed?'Watching '+(watched?.name||'for a cast'):a.order?verbs[a.order.key]:a.intent||'Ready'
  return {key:s.key,name:s.name,desc,cd,left:a.specialLeft||0,armed,upgraded,target,doing,damage:raw,threshold:70}
}
export function special(c,id,enemyId){
  const a=c.get(id),s=signatures[a?.role]
  if(!s)return c.fail('Choose a companion.')
  const refuse=text=>{response(c,a,s.key,'refused',text);return false}
  if(c.hall||c.wiped)return refuse('Save that for the field.')
  if(a.dead)return refuse('Recall me when it’s safe.')
  if(a.watch){
    if(a.action?.signature&&!a.action.hit)c.interrupt(a,'Standing down')
    a.watch=null
    response(c,a,s.key,'done','I’ll stand down.')
    return true
  }
  if(a.specialMove)return refuse('Already on it.')
  if(a.specialLeft>EPS)return refuse('I need '+Math.ceil(a.specialLeft)+' more seconds.')
  const counter=s.key==='counter'
  const e=c.get(enemyId)
  if(!e&&(!counter||enemyId))return refuse('Point me at a foe.')
  if(e&&(!living(e)||e.friendly))return refuse('I need a living foe.')
  if(e&&(!inRange(c.p,e,24)||!clear(c,c.p,e)))return refuse('I need a clear target within 24 m.')
  if(e&&c.active&&!e.active)return refuse('Finish this fight first.')
  if(e&&c.blocked.has(e.pack))return refuse('Let’s hear everyone out first.')
  if(counter){
    a.watch={target:e?.id||null}
    response(c,a,s.key,'accepted','Watching '+(e?.name||'all foes')+' for the next breakable cast.',e)
    if(c.active)ability(c,a)
    return true
  }
  if(!c.active&&!c.pull(e.pack))return refuse('We can’t reach that group yet.')
  c.interrupt(a,'Changed orders');resetStep(a)
  a.examine=a.order=a.approach=null
  a.target=e.id
  a.specialMove={target:e.id,expires:c.time+7,key:s.key}
  response(c,a,s.key,'accepted',s.name+' · '+e.name,e)
  return true
}
function abandon(c,a,text) {
  const target=c.get(a.specialMove?.target||a.watch?.target)
  response(c,a,signatures[a.role].key,'done',text,target)
  if(a.action?.signature)c.interrupt(a,'Lost target')
  a.specialMove=null;a.watch=null
}
export function cancelSpecial(c,a){
  if(a.specialMove||a.watch)abandon(c,a,'Changing orders.')
  resetStep(a)
}
function commit(c,a,e,s,wind=s.wind){
  c.interrupt(a,'Special')
  stop(a);c.turn(a,e);a.target=e.id
  c.act(a,e,s.key,s.name,wind,s.tail,{signature:true,locked:s.key==='counter'?e.action:null})
  a.nextHit=Math.max(a.nextHit,.68)
}
export function ability(c,a){
  if(!a.specialMove&&!a.watch)return false
  if(a.action?.signature)return true
  const s=signatures[a.role]
  if(a.watch){
    if(a.watch.target&&!living(c.get(a.watch.target))){abandon(c,a,'My target’s down.');return false}
    if(!c.active)return false
    const e=a.watch.target?c.get(a.watch.target):
      c.enemies.find(e=>living(e)&&e.active&&readyCast(e))
    if(!e?.active||!readyCast(e))return false
    if(!inRange(a,e,24)||!clear(c,a,e)){
      if(a.order?.key==='hold')return false
      c.interrupt(a,'Taking a clear line')
      walk(c,a,e,a.base.pace,.6)
      return true
    }
    // The interrupt lands first on the final simultaneous simulation tick.
    commit(c,a,e,s,clamp(e.action.windup-e.action.t-.02,STEP,s.wind))
    return true
  }
  const q=a.specialMove,e=c.get(q.target)
  if(!living(e)||!e.active||q.expires<c.time){
    abandon(c,a,e?.dead?'Target already down.':'I couldn’t get in reach.')
    return false
  }
  const range=s.key==='peel'?24:a.base.reach+(e.boss?.52:0)
  if(!inRange(a,e,range)||!clear(c,a,e)){
    const d=distance(a,e)
    const g=c.ground(e.x+(a.x-e.x)*1.24/Math.max(d,.1),e.z+(a.z-e.z)*1.24/Math.max(d,.1))
    if(s.key!=='peel'&&d>2.8&&d<15&&!q.dashed&&dash(c,a,e,g,s.key)){q.dashed=true;return true}
    walk(c,a,e,a.base.pace*1.25,.61)
    return true
  }
  commit(c,a,e,s)
  return true
}
export function resolveSignature(c,a,s,e){
  if(!living(e)||!e.active){abandon(c,a,'It’s already down.');return}
  const skill=signatures[a.role],up=c.trust[a.id]>=70
  if(s.key==='counter'){
    if(!readyCast(e)||e.action!==s.locked) {
      if(a.watch)response(c,a,s.key,'accepted','That cast ended. Still watching.',e)
      return
    }
    c.buff(e,'stun',e.boss?.36:2.7,0,a)
    a.watch=null
  } else {
    if(!inRange(a,e,s.key==='peel'?25:a.base.reach+1))return
    // A direct strike order overrides a previous bind on this foe.
    c.remove(e,'chains')
    if(s.key==='charge'||s.key==='peel'){
      c.buff(e,'drawn',6,0,a)
      const strike=e.action
      if(strike&&!strike.hit&&['strike','slash','crush','curse'].includes(strike.key)){
        strike.target=a.id
        c.turn(e,a)
      }
      e.target=a.id
      if(s.key==='charge')c.buff(a,'guard',6,0,a)
      if(s.key==='peel'){a.post=null;a.escape=null;a.dodgeAt=0}
    }
    const raw=power(a,up?skill.strong:skill.raw)
    if(s.key==='peel')c.flights.push({a,b:e,key:s.key,raw,left:distance(a,e)/31})
    else c.damage(a,e,raw,s.key)
    a.specialMove=null
  }
  a.specialLeft=up?skill.fast:skill.cd
  c.ev('release',{source:a.id,target:e.id,key:s.key})
  response(c,a,s.key,'done',(s.key==='counter'?'Interrupted':skill.name)+' · '+e.name,e)
  // Reward one completed request per named companion per descent. Failed
  // commands and repeated checkpoint attempts cannot farm relationship gains.
  const credit='command/'+a.id
  if(!c.noticed.has(credit)){
    c.noticed.add(credit)
    c.relation(a,1,'Trusted with '+skill.name)
  }
}
export function wand(c,id){
  const foe=c.get(id)
  if(!id||c.wandTarget===id){c.wandTarget=null;c.p.wandPhase=undefined;return false}
  if(!c.active||!living(foe)||!foe.active||foe.friendly)return c.fail('Choose a foe in the fight.')
  c.wandTarget=id
  c.p.wandPhase=undefined
  return true
}
export function stepWand(c){
  if(!c.wandTarget)return
  const p=c.p,e=c.get(c.wandTarget)
  if(!c.active||!living(e)||!living(p)){wand(c,null);return}
  c.wandRecovery=Math.max(0,c.wandRecovery-STEP)
  if(p.moving||c.cast||c.queue||c.gcd>EPS||p.action||!inRange(p,e,24)||fx(e,'chains')){
    p.wandPhase=undefined
    return
  }
  if(p.wandPhase==null){
    if(c.wandRecovery>EPS||!clear(c,p,e))return
    p.wandPhase=0
  }
  c.turn(p,e)
  const previous=p.wandPhase
  p.wandPhase+=STEP/.78
  if(previous<.65&&p.wandPhase>=.65&&clear(c,p,e)){
    c.wandRecovery=2.18
    c.flights.push({a:p,b:e,key:'wand',raw:power(p,6),left:distance(p,e)/27})
    c.ev('release',{source:p.id,target:e.id,key:'wand'})
  }
  if(p.wandPhase>=1)p.wandPhase=undefined
}
