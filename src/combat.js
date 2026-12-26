import { SPELL, SPELLS, STATUS, FRIENDS, FOES, PACKS, STEP, EPS, distance, inRange, face, fx, point, living, actor, clamp } from './combat/data.js'
import { use, cancel, complete, tickSpell, checkQueue,preview } from './combat/spells.js'
import { tickAllies, issue, form, resolveAlly } from './combat/company.js'
import { special, command, wand, stepWand } from './combat/signatures.js'
import { resetStep } from './combat/motion.js'
import { tickFoes, resolveFoe, updateDanger } from './combat/foundry.js'
export { SPELLS }

function meter() {
  return Object.fromEntries(FRIENDS.map(a=>[a.role,{damage:0,healing:0,overheal:0,absorbed:0,taken:0,kills:0}]))
}
function add(c,id,key,value){
  if(!c.totals[id])return
  c.totals[id][key]+=value
  if(c.active)c.battle[id][key]+=value
}
export function createCombat(opts={}) { return new Company(opts) }

// Explicitly frame-independent rules. The renderer consumes action phases and
// the same one-shot contact events that cause damage, cures and interruptions.
class Company {
  constructor(opts) {
    this.emit = opts.emit ?? (()=>{})
    this.packs = opts.packs ?? []
    this.world = opts.world ?? {}
    this.hall = !!opts.hall
    this.reserve=opts.reserve||null
    this.rosterSpecified='reserve' in opts
    this.totals=meter();this.battle=meter();this.wandTarget=null;this.wandRecovery=0
    this.flags = opts.flags ?? {}
    this.trust = opts.trust ?? {}
    this.items = opts.items ?? {potion:3,drink:5,tonic:2,bread:2}
    this.cleared = new Set(opts.cleared)
    this.blocked = new Set()
    this.rescues = new Set()
    this.losses = new Set()
    this.noticed = new Set()
    this.time=0; this.elapsed=0; this.accum=0; this.active=false; this.wiped=false; this.pack=-1
    this.falls=[]; this.hazards=[]; this.flights=[]; this.enemies=[]
    this.gcd=0; this.cast=null; this.queue=null; this.cd={}
    for (const key in SPELL) this.cd[key]=0
    this.byId = new Map()
    this.party=FRIENDS.map((def,i)=>{
      const a=actor(def,def.role,{x:opts.x??0,z:opts.z??0})
      if (i) this.trust[a.id] ??= [0,70,52,61,65][i]
      if (i&&a.role===this.reserve) { a.reserve='trainee'; a.name='Perrin' }
      a.watch=null;a.specialMove=null;a.specialLeft=0;a.rest=null;a.restProgress=0
      this.byId.set(a.id,a)
      return a
    })
    this.p=this.party[0]
    this.equip(opts.stats,true)
    this.form()
    if (!this.hall) this.packs.forEach((loc,i)=>this.spawnPack(i))
  }
  get(id) { return this.byId.get(id) }
  ev(type,info) { this.emit({type,...info}) }
  fail(text) { this.ev('error',{text}); return false }
  say(a,text) { this.ev('bark',{source:a.id,text}) }
  ground(x,z) { return this.world.constrain?.(x,z) ?? {x,z} }
  turn(a,b) { if (a!==b && b) a.yaw=face(a,b) }
  form() { form(this) }
  approach(id,goal) {
    const a=this.get(id)
    if (!a?.friendly || a===this.p || a.dead || this.active) return false
    resetStep(a)
    a.approach=goal?this.ground(goal.x,goal.z):null
    a.interest=0; a.route=null; a.order=null; a.examine=null
    return true
  }
  equip(stats={},fill=false) {
    for (const a of this.party) {
      const s=stats[a.id] ?? {}
      const hp = a.base.hp+(s.hp??0), mana = a===this.p ? 450+(s.mana??0) : 0
      // Keep the fraction of each pool, including an empty tank. A sequence
      // of exchanges must never refill a missing resource by itself.
      a.hp=a.dead ? 0 : fill ? hp : clamp(a.hp*(hp/a.maxHp),.01,hp)
      if(Math.abs(a.hp-Math.round(a.hp))<1e-7)a.hp=Math.round(a.hp)
      a.mana=fill || !a.maxMana ? mana : clamp(a.mana*(mana/a.maxMana),0,mana)
      a.maxHp=hp; a.maxMana=mana
      a.power=1+clamp((s.power??0)*.01,-.5,1)
      a.armor=clamp((s.armor??0)*.01,-.5,.52)
      a.regen=s.regen??0
    }
  }
  spawnPack(pack) {
    if (this.cleared.has(pack)) return
    const [x,z]=this.packs[pack]
    PACKS[pack]?.forEach(([role,hp,dx,dz],i)=>this.spawn(pack,i,role,hp,x+dx,z+dz))
  }
  spawn(pack,i,role,hp,x,z) {
    const id='e'+pack+'_'+i
    if(this.flags.king)hp=Math.round(hp*1.08)
    const e=actor({...FOES[role],hp},id,this.ground(x,z),pack)
    e.home=point(e); e.index=i; e.cycle=0
    if (this.byId.has(id)) Object.assign(this.get(id),e)
    else { this.byId.set(id,e); this.enemies.push(e) }
    return this.get(id)
  }
  nearest() {
    let best=null,score=Infinity
    for (const e of this.enemies) {
      if (e.dead || this.active && !e.active) continue
      const d=distance(this.p,e)-(e.marked>0?6:0)-(e.action?.interruptible?3:0)
      if (d<score) { score=d; best=e }
    }
    return best
  }
  pull(pack) {
    if (this.active || this.wiped || this.hall || this.cleared.has(pack) || this.blocked.has(pack)) return false
    const enemies=this.enemies.filter(e=>e.pack===pack && !e.dead)
    if (!enemies.some(e=>inRange(e,this.p,25))) return false
    if (this.cast && ['drink','bread','rez'].includes(this.cast.key)) this.cancel()
    this.battle=meter()
    this.checkpoint=point(this.p)
    this.pack=pack; this.elapsed=0; this.active=true; this.falls=[]; this.beat=0; this.pulse=0
    const [x,z]=this.packs[pack]
    this.center={x,z}
    this.attackAngle=face(this.p,this.center)
    this.warned=false
    this.nextWave=[6.5,5.5,10,8,6,7,5.5,6][pack]
    this.nextDanger=[7.8,6.8,11.3,9.3,10.5,8.3,6.8,8][pack]
    this.nextChant=12
    this.dispersed=false
    for (const e of enemies) {
      e.active=true; e.nextHit=.3+.5*e.index; e.nextAbility=3.1+2.4*e.index
    }
    this.party.forEach((a,i)=>{
      resetStep(a)
      a.active=true; a.nextHit=[0,.12,.04,.55,1.21][i]; a.nextAbility=[0,.45,5,4,8][i]
      // A called pull bypasses the ordinary reaction. Nessa gives the
      // shield a head start after promising to wait, or darts out first.
      const impatient=this.flags.rush || this.flags.backed && !this.flags.wait
      a.engageAt=[0,impatient?.18:0,impatient?0:this.flags.wait?.31:.14,.26,.38][i]
      a.swings=0; a.control=0; a.goal=null; a.target=null
      if(a.watch?.target && !this.get(a.watch.target)?.active)a.watch=null
      a.approach=null; a.examine=null; a.dodgeAt=0; a.escape=null; a.route=null; a.interest=0
    })
    this.ev('pull',{pack})
    if (pack===1) {
      const duelist=this.party[2], mage=this.party[4]
      if (this.flags.control && living(mage) && enemies[1]) {
        this.buff(enemies[1],'chains',10,0,mage)
        this.say(mage,'Leave the singer still. I’ll hold her.')
      } else if (this.flags.rush && living(duelist)) {
        this.buff(duelist,'bless',8,0,duelist)
        this.say(duelist,this.flags.backed?'On your word, Mara!':'Keep up with me!')
      }
    }
    return true
  }
  end(wipe) {
    const pack=this.pack
    this.standDown()
    this.active=false; this.wiped=wipe
    this.hazards.length=this.flights.length=0
    if (wipe || this.cast && SPELL[this.cast.key].target==='enemy') this.cancel()
    for (const a of [...this.party,...this.enemies]) {
      a.active=false; a.incoming=0; a.order=null; a.goal=null; a.target=null
      if (a!==this.p || wipe) { a.action=null; a.speed=0; a.moving=false }
      if (!a.friendly || wipe) a.buffs=[]
      else a.buffs=a.buffs.filter(b=>!b.bad)
      if (!fx(a,'ward')) a.shield=0
    }
    if (!wipe) { this.cleared.add(pack); this.pack=-1 }
    this.ev(wipe?'wipe':'victory',{pack,falls:[...this.falls]})
  }
  resetFoes(pack) {
    for (const e of this.enemies) if (e.pack===pack) {
      e.dead=true; e.hp=0; e.active=false; e.action=null; e.buffs=[]
    }
    this.spawnPack(pack)
  }
  retreat() {
    if (!this.active) return
    const pack=this.pack
    this.standDown()
    this.cancel(); this.flights.length=this.hazards.length=0
    this.active=false; this.pack=-1; this.elapsed=0
    this.resetFoes(pack)
    for (const a of this.party) {
      a.active=false; a.action=null; a.order=null; a.target=null; a.incoming=0; a.route=null
      a.buffs=a.buffs.filter(b=>!b.bad)
      if (a.dead) Object.assign(a,this.ground(this.p.x+a.base.dx,this.p.z+a.base.dz))
    }
    this.ev('retreat',{pack,falls:[...this.falls]})
    const leader=this.party.slice(1).find(living)
    if (leader) this.say(leader,'Clear. We got everyone out. We can go back when you’re ready.')
  }
  retry(x,z) {
    if (!this.wiped) return false
    const pack=this.pack
    this.wiped=false; this.pack=-1; this.elapsed=0; this.gcd=0; this.queue=null
    for (const key in this.cd) this.cd[key]=0
    const [cx,cz]=this.packs[pack]
    let loc=this.checkpoint
    const d=Math.hypot(loc.x-cx,loc.z-cz)
    if (d<17) loc=this.ground(cx+(loc.x-cx)*17/(d||1),cz+(d?loc.z-cz:1)*17/(d||1))
    if (Math.hypot(loc.x-cx,loc.z-cz)<15) loc=pack===2?this.ground(cx-18,cz):this.ground(cx,cz+18)
    Object.assign(this.p,this.ground(x??loc.x,z??loc.z))
    for (const a of this.party) {
      a.specialLeft=0; a.control=0; a.dead=false; a.hp=a.maxHp; a.mana=a.maxMana; a.hit=a.block=0
    }
    this.resetFoes(pack); this.form()
    this.ev('retry',{pack}); return true
  }
  standDown() {
    this.wand(null);this.wandRecovery=0
    for(const a of this.party){
      resetStep(a)
      a.specialMove=null;a.watch=null;a.intent=null;a.following=false
      a.pauseAt=this.time+.35
    }
  }
  command(id) {return command(this,id)}
  special(id,enemyId) {return special(this,id,enemyId)}
  wand(id) {return wand(this,id)}
  preview(key,id) {return preview(this,key,id)}
  enemyTarget(id) {
    const e=this.get(id)
    if(!e?.active||e.friendly||e.dead)return null
    if(e.action&&!e.action.hit)return e.action.target
    return e.target||null
  }
  use(key,id) { return use(this,key,id) }
  cancel() { return cancel(this) }
  order(key,who='all',enemyId,loc) { return issue(this,key,who,enemyId,loc) }
  relation(a,delta,text) {
    const v=this.trust[a.id]??50
    this.trust[a.id]=clamp(v+delta,0,100)
    if (v!==this.trust[a.id]) this.ev('trust',{target:a.id,delta:this.trust[a.id]-v,text})
  }
  remove(a,key) {
    const i=a.buffs.findIndex(b=>b.key===key)
    if (i<0) return
    a.buffs.splice(i,1)
    if (key==='ward') a.shield=0
    if (key==='marked') a.marked=0
  }
  buff(a,key,total,value=0,source=this.p) {
    if (!living(a)) return
    this.remove(a,key)
    if (key==='ward') { a.shield=value; this.remove(a,'sunder') }
    if (key==='marked') a.marked=total
    if (key==='chains'||key==='stun') this.interrupt(a,'Held')
    const status={...STATUS[key],total,left:total,value,source:source.id,tick:2}
    a.buffs.push(status)
    this.ev('buff',{source:source.id,target:a.id,key,icon:status.icon})
  }
  heal(a,base,key,source=this.p) {
    if (!living(a)) return
    const attempted=Math.round(base)
    const amount=Math.min(a.maxHp-a.hp,attempted)
    const percent=a.hp/a.maxHp
    a.hp+=amount
    if(a.friendly){
      add(this,source.id,'healing',amount)
      add(this,source.id,'overheal',attempted-amount)
    }
    this.ev('heal',{source:source.id,target:a.id,key,amount,overheal:attempted-amount})
    if (a!==this.p && this.active && percent<=.25 && amount>0) {
      const id=this.pack+'/'+a.id
      if (!this.rescues.has(id)) { this.rescues.add(id); this.relation(a,1,'A close save') }
    }
  }
  forecast(a,raw) {return this.flags.king&&a.friendly ? raw*1.21 : raw}
  damage(source,a,raw,key) {
    if (!living(a)) return
    const ward=fx(a,'ward'), guard=fx(a,'guard'), blocked=!!guard
    const mul=(1-a.armor)*(fx(a,'sunder')?1.4:1)*(blocked?.5:1)
    const n=Math.round(this.forecast(a,raw)*mul)
    const absorbed=Math.min(a.shield,n)
    if (ward) {
      a.shield-=absorbed; ward.value=a.shield
      if (ward.value<=0) this.remove(a,'ward')
    }
    if (blocked) { this.remove(a,'guard'); a.block=.38 }
    const amount=Math.min(a.hp,n-absorbed)
    if (amount) { a.hp-=amount; a.hit=.24; this.remove(a,'chains') }
    if(a.friendly){
      add(this,a.id,'taken',amount)
      if(absorbed)add(this,ward?.source||this.p.id,'absorbed',absorbed)
    }else if(source.friendly) {
      add(this,source.id,'damage',amount)
      if(a.hp<=0)add(this,source.id,'kills',1)
    }
    this.ev('damage',{source:source.id,target:a.id,key,amount,absorbed,blocked})
    if (a.hp>0) return
    a.dead=true; a.hp=0; a.buffs=[]; a.incoming=a.shield=a.speed=0; a.moving=false; a.order=null
    if (a===this.p) this.cancel()
    if (a.friendly) { resetStep(a);a.specialMove=null;a.watch=null;a.target=null }

    this.interrupt(a,'Fallen')
    if (a.friendly) {
      const id=this.pack+'/'+a.id
      if (a!==this.p && !this.losses.has(id)) {
        this.losses.add(id); this.relation(a,-3,'Fell in battle')
      }
      this.falls.push(a.id)
      this.ev('fall',{source:source.id,target:a.id,pack:this.pack})
    }
  }
  act(a,target,key,name,windup,tail,extra={}) {
    a.action={key,name,target:target.id,t:0,duration:windup+tail,windup,progress:0,hit:false,interruptible:false,...extra}
    this.ev('windup',{source:a.id,target:target.id,key,total:windup})
  }
  interrupt(a,text) {
    if (!a.action) return
    const {key,hit}=a.action
    a.action=null
    if (!hit) this.ev('cancel',{source:a.id,key,text})
  }
  processAction(a) {
    const s=a.action
    if (!s || a.dead) return
    s.t+=STEP
    if (!s.hit && s.t+EPS>=s.windup) {
      s.hit=true; s.progress=.65
      const target=this.get(s.target)
      if (a===this.p) complete(this,s,target)
      else if (a.friendly) resolveAlly(this,a,s,target)
      else resolveFoe(this,a,s,target)
    }
    if (s.t+EPS>=s.duration) { if (a.action===s) a.action=null; return }
    s.progress=s.hit?.65+.35*(s.t-s.windup)/(s.duration-s.windup):.65*s.t/s.windup
  }
  step() {
    this.time+=STEP
    if (this.active) this.elapsed+=STEP
    tickSpell(this)
    for (const a of this.party) this.processAction(a)
    checkQueue(this)
    if (!this.hall) {
      for (const a of this.enemies) if (a.active) this.processAction(a)
      tickFoes(this)
      tickAllies(this)
      stepWand(this)
      updateDanger(this)
    }
    if (!this.active) return
    if (this.p.dead || !this.party.some((a,i)=>i && !a.dead)) this.end(true)
    else if (!this.enemies.some(e=>e.active && !e.dead)) this.end(false)
    else if (distance(this.p,this.center)>(this.pack===0?29:33)) this.retreat()
    else if (!this.warned && distance(this.p,this.center)>26) {
      this.say(this.party.slice(1).find(living),'Any farther and we’ll have to break off.')
      this.warned=true
    }
  }
  tick(dt) {
    if (this.wiped || !(dt>0)) return
    this.accum+=Math.min(dt,.5)
    while (this.accum+1e-9>=STEP) {
      this.accum-=STEP; this.step()
      if (this.wiped) { this.accum=0; break }
    }
  }
  snap() {
    return {
      reserve:this.reserve,totals:structuredClone(this.totals),battle:structuredClone(this.battle),
      time:this.time,cd:{...this.cd},gcd:this.gcd,
      losses:[...this.losses],rescues:[...this.rescues],noticed:[...this.noticed],
      party:this.party.map(a=>({id:a.id,specialLeft:a.specialLeft,watch:a.watch?{...a.watch}:null,hp:a.hp,mana:a.mana,buffs:a.buffs.map(b=>({...b})),shield:a.shield}))
    }
  }
  restore(s) {
    if (!s || this.active || this.wiped) return
    this.time=s.time??0; this.gcd=s.gcd??0
    Object.assign(this.cd,s.cd)
    if(s.totals)this.totals=structuredClone(s.totals)
    if(s.battle)this.battle=structuredClone(s.battle)
    if(!this.rosterSpecified&&s.reserve){
      this.reserve=s.reserve
      const sub=this.get(this.reserve)
      if(sub){sub.reserve='trainee';sub.name='Perrin'}
    }
    this.rescues=new Set(s.rescues); this.losses=new Set(s.losses)
    this.noticed=new Set(s.noticed)
    for (const row of s.party??[]) {
      const a=this.get(row.id)
      if (!a) continue
      a.specialLeft=row.specialLeft??0;a.watch=row.watch?{...row.watch}:null
      a.hp=clamp(row.hp,0,a.maxHp); a.mana=clamp(row.mana,0,a.maxMana)
      a.dead=!a.hp; a.buffs=row.buffs.map(b=>({...b})); a.shield=row.shield
    }
  }
}
