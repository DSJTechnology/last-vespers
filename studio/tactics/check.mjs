import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {createCombat,SPELLS} from '../../src/combat.js'
import {DUNGEON} from '../../src/layout.js'
import {navigation} from '../../src/world/nav.js'
import {distance,fx} from '../../src/combat/data.js'

const tests=[],world=navigation('dungeon')
function test(name,f) {
  const result=f()
  tests.push({name,result:result??'ok'})
}
function init(pack=-1,opts={}) {
  const [x,z]=pack<0?[0,-9]:DUNGEON.packs[pack]
  const events=[]
  const c=createCombat({packs:DUNGEON.packs,world,x,z:z+9,...opts,emit:e=>events.push({time:c.time,...e})})
  c.events=events
  c.byType=t=>events.filter(e=>e.type===t)
  c.run=n=>{for(let t=0;t<n;t++)c.tick(1/60)}
  if (pack>=0) assert(c.pull(pack))
  return c
}
test('Lock, release and shared recovery through early input',()=>{
  const c=init()
  const b=c.party[1],k=c.party[3]
  k.hp-=70; b.hp-=50
  assert(c.use('quick','ranger'))
  c.run(70)
  assert.equal(c.p.mana,450)
  assert(!c.use('quick','tank'))
  c.run(9)
  assert(c.use('hot','tank'))
  c.run(10)
  assert.equal(c.cast.target,'ranger')
  assert.equal(k.maxHp-k.hp,70)
  c.run(1)
  assert.equal(k.maxHp-k.hp,22)
  assert(fx(b,'hot')); assert(!fx(k,'hot'))
  assert.equal(c.p.mana,409)
  assert.equal(c.byType('release').filter(e=>e.source==='priest').length,2)
  assert(!c.use('bless','duelist'))
  c.run(120)
  assert.equal(b.maxHp-b.hp,38)
  return {time:c.time,hp:k.hp,actions:c.byType('release')}
})
test('Movement and explicit cancellation interrupt casts and queued use without spending',()=>{
  const c=init()
  c.use('choir');c.run(155);c.use('hot','tank')
  c.p.moving=true;c.run(1)
  assert.equal(c.cast,null);assert.equal(c.gcd,0);assert.equal(c.queue,null)
  assert(!c.use('slow','tank'))
  c.p.moving=false;c.use('slow','tank');c.run(42);c.cancel();c.run(155)
  assert.equal(c.p.mana,450);assert.equal(c.byType('cancel').length,2)
  assert.equal(c.byType('release').length,0)
})
test('Check range on release and reject dead or invalid recipients',()=>{
  const c=init(-1,{hall:true}),k=c.party[3]
  c.use('slow','ranger');c.run(141)
  k.x=34;c.run(4)
  assert.equal(c.p.mana,450)
  assert.equal(c.byType('release').length,0)
  k.x=1;k.dead=true;k.hp=0
  assert(!c.use('hot',k.id));assert(!c.use('cleanse','mage'))
  assert(!c.use('quick','nobody'));assert(!c.use('flower'))
})
test('Pall, Ivy, curse, Quickening, bleed, shatter and dispel coexist',()=>{
  const c=init(0),a=c.party[3],foe=c.get('e0_0')
  c.buff(a,'curse',6,58,foe);c.buff(a,'bleed',8,8,foe)
  c.buff(a,'sunder',9,0,foe);c.buff(a,'bless',14);c.buff(a,'hot',10,12)
  assert(c.use('ward','ranger'))
  assert.equal(a.buffs.length,5);assert(!fx(a,'sunder'))
  c.damage(foe,a,21,'strike')
  assert.equal(a.shield,31)
  c.run(70)
  assert(c.use('cleanse','ranger'))
  assert(!fx(a,'curse'));assert(fx(a,'bleed'));assert.equal(a.buffs.length,4)
  return a.buffs.map(b=>b.key)
})
test('Combat death, single postfight resurrection and trust charged once',()=>{
  const c=init(0),b=c.get('tank'),d=c.get('duelist')
  const trust=c.trust.tank
  c.damage(c.enemies[0],b,900,'crush');c.damage(c.enemies[0],d,900,'crush')
  assert(!c.use('rez','tank'));assert(!c.use('hot','tank'))
  c.damage(c.p,c.enemies[0],9000,'bolt');c.run(1)
  assert(c.cleared.has(0));assert.equal(c.trust.tank,trust-3)
  assert(c.use('rez','tank'));c.run(179);assert(b.dead);c.run(1)
  assert(!b.dead);assert(d.dead);assert.equal(b.hp,b.maxHp/2)
  assert(!c.pull(0));assert.equal(c.byType('victory').length,1)
})
test('Wipe, rally, re-engage, no repeated penalty or duplicate reward',()=>{
  const outcomes=[]
  for (let i=0;i<8;i++) {
    const c=init(i),trust=c.trust.tank
    for (let j=0;j<2;j++) {
      if (j) assert(c.pull(i))
      const foe=c.enemies.find(e=>e.active)
      c.damage(foe,c.get('tank'),900,'crush');c.damage(foe,c.p,900,'crush')
      c.run(1);assert(c.wiped);assert(c.retry());c.run(300)
      assert.equal(c.trust.tank,trust-3)
      assert(!c.active);assert(!c.cleared.has(i))
      assert(!c.retry());assert.equal(c.byType('victory').length,0)
      assert(c.party.every(a=>a.hp===a.maxHp && !a.dead))
    }
    outcomes.push({pack:i,check:[c.p.x,c.p.z],wipes:c.byType('wipe').length,loss:c.trust.tank-trust})
  }
  return outcomes
})
test('Active escape warns then resets without spending more resources or granting loot',()=>{
  const c=init(0);c.use('hot','mage')
  for(let n=0;n<230 && c.active;n++) {
    c.p.z+=.09;c.tick(1/60)
  }
  assert(c.byType('bark').length>0)
  assert(!c.active);assert.equal(c.byType('retreat').length,1)
  assert.equal(c.byType('victory').length,0)
  assert(!c.cleared.has(0));assert(c.p.mana<450)
})
test('Individual control and hold, party mark and regroup',()=>{
  const c=init(1),e=c.get('e1_1')
  assert(c.order('interrupt','mage',e.id))
  assert(c.order('hold','ranger'))
  assert(!c.get('tank').order)
  c.run(40)
  assert(fx(e,'chains'));assert.equal(c.get('ranger').order.key,'hold')
  assert(c.order('mark','all','e1_0'));assert(c.get('e1_0').marked>0)
  assert(c.order('focus','duelist','e1_0'));c.run(1)
  assert.equal(c.get('duelist').target,'e1_0')
  assert(c.order('regroup','all'));c.run(90)
  assert(c.party.every(a=>!a.dead))
  return c.byType('order').map(e=>[e.source,e.key,e.status])
})
test('Trust and hazard affect order acceptance with a reason',()=>{
  const c=init(0,{trust:{duelist:32,tank:42}})
  assert(!c.order('hold','duelist'))
  assert(c.order('move','tank',null,{x:1,z:-22}))
  c.run(482)
  assert(!c.order('move','ranger',null,{x:c.p.x,z:c.p.z}))
  const log=c.byType('order')
  assert(log.some(e=>e.status==='hesitated' && e.text));assert(log.some(e=>e.status==='refused'&&e.text))
  return log
})
test('Consumables respect shared cooldown, restrictions, and interrupted drinking',()=>{
  const c=init(-1,{hall:false}),p=c.p
  p.mana=35;p.hp=80
  assert(c.use('potion'));assert.equal(p.mana,180);c.run(80)
  assert(!c.use('tonic'));assert.equal(c.items.tonic,2)
  c.use('drink');c.run(150);c.cancel();assert.equal(c.items.drink,5)
  c.use('drink');c.run(480);assert.equal(p.mana,p.maxMana);assert.equal(c.items.drink,4)
  const b=c.get('tank');b.hp-=80;c.use('bread');c.run(180);assert.equal(b.maxHp-b.hp,35)
})
test('Safe snapshot round trip through JSON preserves status, cooldown, down state and history',()=>{
  const c=init();c.p.mana=41;c.use('potion');c.run(75);c.use('hot','tank')
  c.damage(c.p,c.get('duelist'),900,'crush')
  const a=JSON.parse(JSON.stringify(c.snap()))
  const d=init();d.restore(a)
  assert.deepEqual(a,d.snap())
  assert(!d.use('tonic'))
})
test('Fixed-step replay is identical at 30, 60, 120 and simulated hitches',()=>{
  const out=[]
  for(const steps of [[1/30],[1/60],[1/120],[.2,1/120,1/120,1/30]]) {
    const c=init(0)
    let n=0,t=0
    while(t<25-1e-6) {const dt=Math.min(steps[n++%steps.length],25-t);c.tick(dt);t+=dt}
    out.push({hp:c.party.map(a=>a.hp),foe:c.get('e0_0').hp,damage:c.byType('damage').length,t:c.time})
  }
  for(const r of out) assert.deepEqual(r,out[0])
  return out[0]
})
test('Manual interrupt, lethal impact, sidestep and range miss',()=>{
  const c=init(0),b=c.get('tank'),foe=c.get('e0_0')
  c.act(foe,b,'pulse','Ringing',2,.4,{interruptible:true,raw:100})
  assert(c.use('bell',foe.id))
  assert(!foe.action && fx(foe,'stun'))
  c.run(20);assert.equal(b.hp,b.maxHp)
  c.remove(foe,'stun')
  c.act(foe,b,'strike','Strike',.1,.4,{raw:110});c.run(6)
  assert.equal(b.hp,b.maxHp)
  c.run(470);assert(c.hazards.length)
  const hp=c.p.hp
  for(let t=0;t<44;t++){c.p.x+=.08;c.run(1)}
  c.run(120);assert.equal(c.p.hp,hp)
})
test('Exploration awareness triggers once, honors patrol warning, and walks in',()=>{
  const c=init(-1,{x:0,z:-50,cleared:[0]})
  c.blocked.add(1)
  for(let n=0;n<70;n++){c.p.z-=.08;c.tick(1/60)}
  const d=c.get('duelist')
  c.run(50)
  assert(c.noticed.has('patrol'));assert(d.z<c.p.z-2.5)
  assert(c.approach('duelist',{x:1,z:-56.3}));c.run(90)
  assert(distance(d,{x:1,z:-56.3})<.3)
  assert.equal(c.byType('bark').filter(e=>e.text.startsWith('Patrol')).length,1)
  assert(!c.pull(1))
})
console.log(tests.length+' rules tests passed')
writeFileSync('review/refit/tactics/rules.json',JSON.stringify(tests,null,2))
