// Run from the project root with node studio/tactics/ledger.mjs.
// Scripted rule probes. No renderer, intercepted runtime or player-input hooks.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {createCombat} from '../../src/combat.js'
import {STEP, EPS, SPELL, fx, distance} from '../../src/combat/data.js'
import {DUNGEON} from '../../src/layout.js'
import {createWorld} from '../../src/world.js'
import {Scene} from 'three'
import {journey, reward, stats, inventory, talents, chapters} from '../../src/estate.js'

import {salvage} from '../../src/finds.js'

const world=createWorld(new Scene(),'dungeon')
const branches={unspent:[0],reserve:[0,1,3],power:[0,2,5],departure:[0,1,3],replay:[0,1,3,2],mature:[0,1,2,3,4,5,6]}
const rosters={}
const load=(id,branch,gear=false)=>{
  const s=journey()
  const mock={s,w:world,ui:{toast(){}},audio:{play(){}},
    c:{equip(){},enemies:DUNGEON.packs.map(([x,z],pack)=>({x,z,pack}))}}
  const clear=pack=>{reward(mock,{pack});salvage(mock,true)}
  // Earn the normal points and drops, buy at most one of each shop item per trip.
  let runs=0
  do {
    runs++
    if (gear) for (const key of runs===1?['blue','gaiters']:runs===2?['gaiters','mantle']:['gaiters']) {
      s.gold-=inventory[key][2]
      assert(s.gold>=0)
      s.bag.push(key)
    }
    s.cleared=[]
    if(branch==='departure'&&runs===2) break
    for(let n=0;n<5;n++) clear(n)
    s.bag.push('voice')
    if (branch!=='departure'&&(branch==='replay'?runs===2:branch!=='mature'||s.level===20)) break
    for(let n=5;n<=7;n++) clear(n)
    assert(runs<15)
  } while (true)
  assert.equal(s.level,branch==='mature'?20:branch==='replay'?13:12)
  assert.equal(s.cleared.length,branch==='departure'?0:5)
  for (const t of branches[branch].slice(1)) {
    assert(s.gifts.includes(talents[t][3])&&s.points>0)
    s.gifts.push(t)
    s.points--
  }
  const equip=(role,...keys)=>{
    for(const key of keys) {
      const index=s.bag.indexOf(key)
      assert(index>=0,'Missing '+key+' for '+role)
      s.bag[index]=s.worn[role][inventory[key][4]]
      s.worn[role][inventory[key][4]]=key
    }
  }
  if (branch==='mature') {
    equip('priest','blue','mantle','claw','gaiters','voice')
    for(const role of ['tank','duelist','ranger','mage']) equip(role,'hood','kiln','claw','gaiters','sun')
  } else if (branch==='departure') {
    equip('priest','blue','mantle','knot','gaiters','voice')
    equip('tank','kiln','oak')
    equip('duelist','sun','claw','gaiters','hood')
    equip('ranger','knot','mirror')
  } else if (branch==='replay') {
    equip('priest','blue','mantle','knot','gaiters','voice')
    equip('tank','kiln','oak')
    equip('duelist','sun','claw','gaiters','hood')
    equip('ranger','knot','mirror','hood')
    equip('mage','knot','kiln')
  } else if (gear) {
    equip('priest','blue','knot','voice')
    equip('tank','kiln','oak')
    equip('ranger','knot')
    equip('mage','hood')
    equip('duelist','gaiters')
  }
  rosters[id]={trip:runs,level:s.level,gifts:s.gifts.map(x=>talents[x][0]),worn:s.worn,stats:stats(s)}
}
for(const branch of ['unspent','reserve','power']){
  load(branch,branch)
  load(branch+'Gear',branch,true)
}
load('mature','mature',true)
load('replay','replay',true)
load('departure','departure',true)
load('unequipped','unspent')
{
  const s=journey()
  s.level=12
  for(const r in s.worn)s.worn[r].fill(null)
  rosters.unequipped.worn=s.worn
  rosters.unequipped.stats=stats(s)
}

const plus=(map,k,add=1)=>map[k]=(map[k]||0)+add
const sum=map=>Object.values(map).reduce((x,y)=>x+y,0)
const checkBalance=m=>assert(Math.abs(m.start+sum(m.gain)-sum(m.cost)-m.end)<1e-6,JSON.stringify(m))
function meter(c,name) {
  return {name,seconds:0,combat:0,safe:0,cap:0,capInCombat:0,idleInCombat:0,moving:0,dryInCombat:0,
    max:c.p.maxMana,start:c.p.mana,min:c.p.mana,end:null,cost:{},gain:{},cast:{},supply:{},
    heal:{},overheal:{},hurt:0,absorbed:0,failed:{},errors:{},cancel:{},falls:[],revived:[],
    hpBefore:c.party.map(a=>a.hp),hpAfter:null,lowPct:100}
}
function finish(c,m){
  m.end=c.p.mana
  m.hpAfter=c.party.map(a=>a.hp)
  m.spent=sum(m.cost)
  m.overhealPct=100*sum(m.overheal)/Math.max(1,sum(m.heal)+sum(m.overheal))
  checkBalance(m)
}
function run({build='unspent',mode='support',packs=[5,6,7],supplies=true,side=true,lowTrust=false,
              interval=30,waiting=false,retry=false,zero=false,at=0,tide=0}={}) {
  const state=journey()
  const king=tide===.21
  const flags={flower:true,wait:true,side,king}
  const trust=lowTrust?{tank:0,duelist:0,ranger:0,mage:0}:state.trust
  const items=supplies?state.items:{potion:0,drink:0,tonic:0,bread:0}
  const segments=[]
  let total,m,ignored=false,move=0,dir=1
  const emit=e=>{
    if(!m) return
    for(const x of [m,total]) {
      if (e.type==='release'&&e.source==='priest') {
        const spell=SPELL[e.key]
        if (spell.cost) plus(x.cost,e.key,spell.cost)
        if (spell.item) plus(x.supply,e.key)
        else plus(x.cast,e.key)
        const gap=p.maxMana-p.mana
        if (e.key==='potion') plus(x.gain,'potion',Math.min(145,gap))
        if (e.key==='drink') plus(x.gain,'flask',gap)
        x.min=Math.min(x.min,p.mana)
      }
      if(e.type==='heal'){
        plus(x.heal,e.key,e.amount)
        plus(x.overheal,e.key,e.overheal)
      }
      if(e.type==='damage'&&c.get(e.target).friendly) {
        x.hurt+=e.amount
        x.absorbed+=e.absorbed
        const a=c.get(e.target)
        x.lowPct=Math.min(x.lowPct,100*a.hp/a.maxHp)
      }
      if(e.type==='cancel'&&e.source==='priest') plus(x.cancel,ignored?'afterVictory':e.text)
      if(e.type==='error') plus(x.errors,e.text)
      if(e.type==='fall') x.falls.push(e.target)
      if(e.type==='revive') x.revived.push(e.target)
    }
  }
  const [x,z]=DUNGEON.packs[packs[0]]
  const c=createCombat({x,z:z+9,cleared:Array.from({length:packs[0]},(_,i)=>i),
    flags,items,world,packs:DUNGEON.packs,stats:rosters[build].stats,trust,emit})
  // The comparison at +18% alone uses a hypothetical overlay scoped to this Company.
  // +21% always invokes the production King tide toggle with no injected multipliers.
  // Apply the same factor to physical attacks, curses, periodic and ground damage.
  // Armor, blocks, fractures, shield arithmetic and rounding use the normal rules.
  if(tide===.18){
    const applyHp=e=>{
      e.maxHp=e.hp=Math.round(e.maxHp*1.08)
      e.base={...e.base,hp:e.maxHp}
      return e
    }
    c.enemies.forEach(applyHp)
    const spawn=c.spawn.bind(c),damage=c.damage.bind(c)
    c.spawn=(...args)=>applyHp(spawn(...args))
    c.damage=(s,a,raw,key)=>damage(s,a,raw*(a.friendly?1+tide:1),key)
  }
  if(king) assert.equal(c.forecast(c.p,100),121)
  const p=c.p
  if(zero) p.mana=0
  c.time=at
  total=meter(c,'Total')
  const begin=name=>{m=meter(c,name);segments.push(m)}
  const end=()=>{finish(c,m);m=null}
  const use=(key,id=p.id)=>{
    const ok=c.use(key,id)
    if(!ok)for(const x of [m,total]) plus(x.failed,key)
    return ok
  }
  const step=()=>{
    // Regeneration precedes releases. Attribute the final clipped tick proportionally.
    const combat=c.active,base=combat?1.35:3.8,pool=base+p.regen
    const talent=rosters[build].gifts.includes('Tidepool')?.55:0
    const gear=p.regen-talent
    const h=p.dead?0:Math.min(STEP,(p.maxMana-p.mana)/pool)
    for(const x of [m,total]){
      x.seconds+=STEP
      x[combat?'combat':'safe']+=STEP
      plus(x.gain,combat?'combat':'rest',base*h)
      if(talent) plus(x.gain,'Tidepool',talent*h)
      if(gear>EPS) plus(x.gain,'bell',gear*h)
      if(p.mana>=p.maxMana-EPS){
        x.cap+=STEP
        if(combat)x.capInCombat+=STEP
      }
      if(combat&&p.mana<14) x.dryInCombat+=STEP
      if(combat&&!c.cast&&c.gcd<=EPS) x.idleInCombat+=STEP
      if(combat&&p.moving) x.moving+=STEP
    }
    c.tick(STEP)
  }
  const ready=()=>!c.cast&&c.gcd<=EPS
  const waitFor=pred=>{
    for(let t=0;!pred();t++){
      assert(t<60*200&&!c.active&&!c.wiped,'Recovery timed out')
      step()
    }
  }
  const rest=()=>{
    begin('Between pulls')
    p.moving=false
    waitFor(ready)
    for(const a of c.party.filter(a=>a.dead)){
      waitFor(()=>ready()&&p.mana>=24)
      assert(use('rez',a.id))
      waitFor(ready)
      assert(!a.dead)
    }
    if(items.bread && c.party.reduce((s,a)=>s+a.maxHp-a.hp,0)>=90){
      assert(use('bread'))
      waitFor(ready)
    }
    if(items.drink && p.maxMana-p.mana>=130) {
      assert(use('drink'))
      waitFor(ready)
    }
    // Optional unlimited safe rests also recover party health at the cost of time.
    if(waiting){
      for(const a of c.party){
        while(a.hp<a.maxHp){
          waitFor(()=>ready()&&p.mana>=14)
          assert(use('slow',a.id))
          waitFor(ready)
        }
      }
      waitFor(()=>p.mana===p.maxMana)
    }
    for(let t=0;t<720;t++)step()
    end()
  }

  function decide(strategy) {
    if (strategy==='none') return
    if (strategy==='emergency'&&c.elapsed<13) return
    const living=c.party.filter(a=>!a.dead)
    const ranked=living.map(a=>({a,h:(a.hp+a.shield-.68*a.incoming*(king?1:1+tide))/a.maxHp,need:a.maxHp-a.hp}))
      .sort((a,b)=>a.h-b.h)
    const worst=ranked[0],low=worst.a
    const curse=living.find(a=>fx(a,'curse'))
    const fracture=living.find(a=>fx(a,'sunder'))
    const hurt=ranked.filter(v=>v.need>25).length
    const tank=c.get('tank')
    const cheap=strategy==='cheap'
    if(strategy==='hush'&&p.mana>=12&&!c.cd.bell){
      const foe=c.enemies.find(a=>a.active&&!a.dead&&a.action?.key==='pulse'&&a.action.interruptible&&!a.action.hit)
      if(foe)return use('bell',foe.id)
    }
    const still=!p.moving
    if(p.mana<83&&!c.cd.potion&&items.potion) return use('potion')
    if (strategy==='spam') return still&&use('quick',low.id)
    if (strategy==='choir') return use('choir')
    if (strategy==='bram') return tank.hp<tank.maxHp-45&&!tank.dead&&use('slow','tank')
    if (strategy==='slow'){
      const target=living.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]
      return target.hp<target.maxHp*.70&&use('slow',target.id)
    }
    if(worst.h<.30&&!c.cd.ward&&!low.shield&&p.mana>=20) return use('ward',low.id)
    if(curse&&!c.cd.cleanse&&p.mana>=8) return use('cleanse',curse.id)
    if(fracture&&!c.cd.ward&&p.mana>=20) return use('ward',fracture.id)
    if(still&&!cheap&&strategy!=='hush'&&worst.need>43&&worst.h<.31&&p.mana>=28) return use('quick',low.id)
    if(still&&!cheap&&hurt>=3&&!c.cd.flower&&p.mana>=29) return use('flower')
    if(still&&!cheap&&hurt>=3&&p.mana>=42) return use('choir')
    if(still&&worst.need>=55&&p.mana>=14) return use('slow',low.id)
    if(!c.cd.hot&&p.mana>=13){
      if(!fx(low,'hot')&&worst.need>32) return use('hot',low.id)
      if(!tank.dead&&!fx(tank,'hot')&&(tank.hp<tank.maxHp-10||tank.incoming>20)) return use('hot',tank.id)
    }
    if(!cheap&&!c.cd.bless&&!c.get('duelist').dead&&p.mana>310&&!fx(c.get('duelist'),'bless')) return use('bless','duelist')
  }
  function fight(pack,strategy){
    const [cx,cz]=DUNGEON.packs[pack]
    Object.assign(p,{x:cx+(pack===2?-9:0),z:cz+(pack===2?0:9),yaw:Math.PI,moving:false})
    move=0
    c.form()
    begin(chapters[pack])
    m.strategy=strategy
    assert(c.pull(pack))
    const dodges=['support','cheap','emergency','spam','hush'].includes(strategy)
    for(let i=0;c.active;i++){
      assert(i<60*450,'Combat timed out')
      const respond=i%interval===0
      if(respond&&dodges&&!move&&c.hazards.some(h=>distance(h,p)<=h.r && h.left<(c.cast?c.cast.left+1.17:2.36))) {
        move=48
        dir=p.x>cx+1?-1:1
      }
      p.moving=move>0
      if(p.moving){
        Object.assign(p,world.constrain(p.x+dir*4.8*STEP,p.z))
        move--
      }
      if(respond&&ready())decide(strategy)
      step()
    }
    if(!c.wiped) assert(c.cleared.has(pack))
    if(c.cast){
      ignored=true
      c.cancel()
      ignored=false
    }
    m.outcome=c.wiped?'wipe':'clear'
    end()
  }
  let retries=[]
  for(let i=0;i<packs.length;i++){
    const pack=packs[i]
    if(i)rest()
    fight(pack,mode)
    if(c.wiped&&retry){
      const checkpoint={pack,before:p.mana,items:{...items},cleared:[...c.cleared],trust:{...trust}}
      assert(c.retry())
      assert.deepEqual(c.items,checkpoint.items)
      assert.deepEqual([...c.cleared],checkpoint.cleared)
      assert.deepEqual(c.trust,checkpoint.trust)
      assert(c.party.every(a=>!a.dead&&a.hp===a.maxHp&&a.mana===a.maxMana))
      assert(!Object.values(c.cd).some(v=>v!==0))
      checkpoint.after=p.mana
      plus(total.gain,'retry',p.mana-checkpoint.before)
      retries.push(checkpoint)
      fight(pack,'cheap')
    }
    if(c.wiped)break
  }
  finish(c,total)
  const outcome=c.wiped?'wipe '+c.pack:'clear'
  return {build,mode,packs,tide,king,supplies,side,lowTrust,interval,waiting,zero,outcome,retries,total,segments}
}

const tideMode=process.argv.includes('--tide')
const gauntlet=process.argv.includes('--gauntlet')
const historical=process.argv.includes('--historical')
const cases={}
const test=(id,options)=>{cases[id]=run(options)}
if(gauntlet){
  for(const tide of (historical?[0,.18,.21]:[0,.21])){
    const root=Math.round(100*tide)+'-'
    for(const build of ['unspent','unequipped','replay','mature']){
      for(const mode of ['support','cheap','hush']){
        test(root+build+'-skip-empty-'+mode,{build,mode,packs:[7],side:false,supplies:false,lowTrust:true,tide})
      }
    }
    // Freeze builds and normalize supplies for the complete eight-fight replay.
    // Every replay target can own Evergreen before the gate.
    for(const build of ['unspent','departure','mature']){
      for(const mode of ['support','cheap','hush','slow']){
        test(root+build+'-all-'+mode,{build,mode,packs:[0,1,2,3,4,5,6,7],tide})
      }
    }
  }
} else if(tideMode){
  for(const tide of (historical?[.18,.21]:[.21])){
    for(const build of ['unspent','reserveGear','powerGear','replay','mature']) {
      const root=Math.round(100*tide)+'-'+build+'-'
      for(const interval of [21,30,43,60]){
        for(const mode of ['support','cheap','hush','slow','spam']){
          test(root+mode+'-'+interval,{build,mode,interval,tide})
        }
      }
      for (const mode of ['support','cheap','hush']){
        for(const side of [true,false]){
          test(root+'boss-'+mode+(side?'':'-skip'),{build,mode,packs:[7],side,tide})
        }
      }
      test(root+'none',{build,mode:'none',tide})
      test(root+'dry-rest',{build,mode:'cheap',tide,supplies:false,waiting:true})
    }
  }
} else {
for(const build of Object.keys(rosters)){
  test('boss-'+build,{build,packs:[7]})
  for(const mode of ['support','cheap','emergency','spam','none','bram','slow','choir']){
    test('chain-'+build+'-'+mode,{build,mode})
    if(['none','bram','slow','choir','spam'].includes(mode))test('boss-'+build+'-'+mode,{build,mode,packs:[7]})
  }
  for(const mode of ['support','cheap']){
    test('dry-'+build+'-'+mode,{build,mode,supplies:false})
  }
}
for (const build of ['unspent','mature']){
  test('rest-'+build,{build,supplies:false,waiting:true,mode:'cheap'})
  test('retry-'+build,{build,supplies:false,zero:true,retry:true,mode:'none',packs:[7],side:false,lowTrust:true})
  for(const interval of [21,43,60]){
    for(const mode of ['support','cheap','slow','spam'])test('cadence-'+build+'-'+mode+'-'+interval,{build,mode,interval})
  }
}
test('retry-bare',{build:'unequipped',supplies:false,zero:true,retry:true,mode:'none',packs:[7],side:false,lowTrust:true})
}
function row([id,r]){
  const t=r.total
  const fmt=n=>+n.toFixed(1)
  return {id,result:r.outcome,sec:fmt(t.combat),rest:fmt(t.safe),start:t.start,end:fmt(t.end),
    spent:t.spent,cap:fmt(t.capInCombat),dry:fmt(t.dryInCombat),idle:fmt(t.idleInCombat),
    oh:fmt(t.overhealPct),p:t.supply.potion||0,d:t.supply.drink||0,
    fail:sum(t.failed),cancel:t.cancel.Interrupted||0,fall:t.falls.length,minHP:fmt(t.lowPct)}
}
console.table(Object.entries(cases).filter(([id])=>new RegExp((tideMode||gauntlet)?process.argv[3]||'.*':process.argv[2]||'.*').test(id)).map(row))
const out={partyHpOrder:['Mara','Bram','Nessa','Kit','Ione'],rosters,cases}
writeFileSync(new URL('../../review/refit/tactics/'+(gauntlet?'gauntlet':tideMode?'tide':'ledger')+'.json',import.meta.url),JSON.stringify(out,(k,v)=>typeof v==='number'?+v.toFixed(4):v,2)+'\n')
console.log('Validated '+Object.keys(cases).length+' cases, '+Object.values(cases).reduce((n,c)=>n+c.segments.length,0)+' segments.')
