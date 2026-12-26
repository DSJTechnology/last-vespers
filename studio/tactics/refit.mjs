// Rules-only regression. Does not launch the app or inspect rendered output.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {createCombat} from '../../src/combat.js'
import {DUNGEON} from '../../src/layout.js'
import {createWorld} from '../../src/world.js'
import {Scene} from 'three'
import {STEP,distance,fx,point} from '../../src/combat/data.js'

const world=createWorld(new Scene(),'dungeon'),packs=DUNGEON.packs
const roles=['tank','duelist','ranger','mage']
const results=[]
function test(name,f){
  let metrics
  try{metrics=f()}catch(err){console.error('Failure',name);throw err}
  results.push({name,passed:true,...metrics})
}
function build(pack=0,dist=11,opt={}){
  const log=[],[x,z]=packs[pack]
  const c=createCombat({packs,world,x:x-(pack===2?dist:0),z:z+(pack===2?0:dist),...opt,
    emit:e=>log.push({at:c.time,...e})})
  c.log=log
  return c
}
const near=(actual,expected,tol=.0001)=>assert(Math.abs(actual-expected)<tol,actual+' expected '+expected+' ±'+tol)
function tick(c,n=1,cb=null){
  for(let i=0;i<n;i++){c.tick(STEP);cb?.(i)}
}
function until(c,seconds,done){
  for(let i=0;i<60*seconds&&!done();i++)c.tick(STEP)
  assert(done(),'Timeout at '+c.time.toFixed(2)+' for '+done)
}
const clone=x=>JSON.parse(JSON.stringify(x))
function move(c,dx,dz,n,cb){
  c.p.moving=!!(dx||dz)
  for(let i=0;i<n;i++){
    Object.assign(c.p,world.constrain(c.p.x+dx*STEP,c.p.z+dz*STEP))
    c.tick(STEP); cb?.(i)
  }
}
const target=(c,name,key)=>c.log.find(e=>e.type===name&&e.key===key)
const fallen=a=>{a.hp=0;a.dead=true}

test('Every substitution round trips a safe save and an explicit return to the original lineup',()=>{
  for(const id of roles){
    const c=build(0,15,{reserve:id})
    assert.equal(c.get(id).role,id)
    assert.equal(c.get(id).reserve,'trainee')
    c.get(id).specialLeft=7.5
    const s=clone(c.snap()),copy=build()
    copy.restore(s)
    assert.equal(copy.get(id).name,'Perrin')
    assert.equal(copy.party.filter(a=>a.reserve).length,1)
    near(copy.command(id).left,7.5)
    const back=build(0,15,{reserve:null})
    back.restore(s)
    assert(!back.party.some(a=>a.reserve||a.name==='Perrin'))
    for (const row of s.party){delete row.specialLeft;delete row.watch}
    delete s.reserve;delete s.totals; delete s.battle
    const before=build();before.restore(s)
    assert.equal(before.command(id).left,0)
    assert.equal(before.totals[id].damage,0)
  }
})

test('Drink, bread, movement, pull and cancellation preserve items until the last tick',()=>{
  for(const [key,n] of [['drink',480],['bread',180]]) {
    for(const stop of ['release','move','cancel','pull']){
      const c=build(0,14),stock=c.items[key],a=c.party[1]
      c.p.mana=90;a.hp=35
      fallen(c.party[4])
      assert(c.use(key))
      tick(c,n-1)
      assert(c.party.slice(0,4).every(a=>a.rest===key))
      assert(!c.party[4].rest)
      near(a.restProgress,(n-1)/n)
      assert.equal(c.items[key],stock)
      if(stop==='move')c.p.moving=true
      if(stop==='cancel')c.cancel()
      if(stop==='pull')c.pull(0)
      tick(c)
      assert(!c.cast&&!c.party.some(a=>a.rest))
      assert.equal(c.items[key],stock-(stop==='release'?1:0))
      if(stop==='release'){
        if(key==='drink')assert.equal(c.p.mana,c.p.maxMana)
        else assert.equal(a.hp,80)
      }
    }
  }
})
test('Preview amounts, caps, targets and full duration match applied healing and absorption',()=>{
  const runs=[]
  for (const key of ['quick','slow','ward','choir','hot','flower','bread','tonic']){
    const c=build(0,17,{flags:{flower:true},stats:{priest:{power:14}}})
    c.party.forEach((a,i)=>a.hp-=[22,112,39,91,12][i])
    const id='tank'
    const p=c.preview(key,id)
    assert(c.use(key,id))
    if(c.cast){
      tick(c,13)
      const now=c.preview(key,c.cast.target)
      near(now.delay,p.delay-13*STEP)
      assert.deepEqual(now.targets,p.targets)
    }
    tick(c,12*60)
    const heals=c.log.filter(e=>e.type==='heal')
    near(c.totals.priest.healing,p.total)
    near(c.totals.priest.overheal,p.overheal)
    if(key==='ward')assert.equal(p.shield,59)
    if(key==='flower')assert.deepEqual(p.targets.map(a=>a.id),['tank','ranger','duelist'])
    for(const row of p.targets)near(heals.filter(e=>e.target===row.id).reduce((sum,e)=>sum+e.amount,0),row.total)
    runs.push({key,hp:p.hp,total:p.total,overheal:p.overheal,shield:p.shield})
  }
  const c=build(),a=c.get('ranger')
  fallen(a); const rez=c.preview('rez',a.id)
  assert(c.use('rez',a.id));tick(c,180);near(a.hp,rez.hp)
  const shield=c.preview('ward',a.id)
  assert(c.use('ward',a.id))
  c.damage(c.nearest(),a,70,'test')
  near(c.totals.priest.absorbed,shield.shield)
  near(c.totals.ranger.taken,70-shield.shield)
  return {runs}
})

test('Named signatures can open a pull. Trust upgrades both damage and cooldown',()=>{
  const metrics=[]
  for(const id of roles.slice(0,3))for(const trust of [69,70]){
    const c=build(0,14,{trust:{[id]:trust},reserve:trust===69?id:null})
    const a=c.get(id),e=c.nearest(),skill=c.command(id)
    assert.equal(skill.upgraded,trust===70)
    assert(c.special(id,e.id)); assert(c.active)
    assert(!c.special(id,e.id))
    until(c,6,()=>!!target(c,'damage',skill.key))
    const contact=target(c,'damage',skill.key)
    near(contact.amount,skill.damage)
    assert(c.command(id).left>skill.cd-.75)
    assert(!c.special(id,e.id))
    if(id!=='ranger')assert(c.log.some(r=>r.type==='dash'&&r.source===id))
    if(id!=='duelist'){
      assert.equal(fx(e,'drawn')?.source,id)
      assert.equal(c.enemyTarget(e.id),id)
    }
    if(id==='tank')assert(fx(a,'guard')||a.block>0)
    assert.equal(c.trust[id],trust+1)
    metrics.push({id,key:skill.key,trust,cd:skill.cd,damage:skill.damage,hitAt:contact.at})
    c.retreat()
    const b=build()
    b.restore(clone(c.snap()))
    near(b.command(id).left,c.command(id).left)
    assert.deepEqual(c.totals,b.totals)
    assert.equal(c.get(id).specialMove,null)
    tick(c,26*60)
    assert(c.special(id,e.id))
    until(c,6,()=>c.command(id).left>0)
    assert.equal(c.trust[id],trust+1)
  }
  return {metrics}
})

test('Ranger peels an active priest attack, no lost target, threat returns after six seconds',()=>{
  const c=build(1,11),e=c.get('e1_1')
  c.pull(1)
  c.act(e,c.p,'curse','Salt lance',1.3,.5,{raw:12,interruptible:true})
  assert.equal(c.enemyTarget(e.id),'priest')
  assert(c.special('ranger',e.id))
  tick(c,34)
  assert.equal(c.enemyTarget(e.id),'ranger')
  tick(c,84)
  assert(c.log.some(r=>r.type==='damage'&&r.source===e.id&&r.target==='ranger'&&r.key==='curse'))
  tick(c,300)
  assert(!fx(e,'drawn'))
})
test('Still Tongue waits through unbreakable actions, interrupts on the last beat and can be recalled',()=>{
  for (const mode of ['prearmed','one tick','disarmed','untargeted']){
    const c=build(4,11),e=c.get('e4_0')
    const arm=()=>c.special('mage',mode==='untargeted'?undefined:e.id)
    if(mode!=='one tick')assert(arm())
    assert(!c.active)
    assert(c.pull(4))
    c.act(e,c.p,'pulse','Deep chorus',.8,.25,{raw:12,interruptible:false})
    tick(c,69)
    assert(c.log.some(r=>r.type==='damage'&&r.key==='pulse'))
    c.act(e,c.p,'pulse','Drowned chorus',1.6,.5,{raw:15,interruptible:true})
    if(mode==='one tick'){tick(c,95);assert(arm())}
    if(mode==='disarmed'){tick(c,4);assert(arm())}
    tick(c,102)
    const release=target(c,'release','counter')
    assert.equal(!!release,mode!=='disarmed')
    assert.equal(c.command('mage').armed,false)
    assert.equal(c.command('mage').left>0,mode!=='disarmed')
    assert.equal(c.log.filter(r=>r.type==='release'&&r.key==='pulse').length,mode==='disarmed'?2:1)
  }
})
test('Still Tongue watches a real Warden chant and an active Salt Cantor on the field',()=>{
  const out=[]
  for(const [pack,id] of [[4,'e4_0'],[1,'e1_1']]){
    const c=build(pack,11,{trust:{mage:72}})
    assert(c.special('mage',id))
    const next=build(pack,11,{trust:{mage:72}})
    next.restore(clone(c.snap()))
    assert(next.command('mage').armed)
    assert(next.pull(pack))
    until(next,19,()=>!!target(next,'release','counter'))
    assert.equal(next.command('mage').left,16)
    assert(!next.command('mage').armed)
    const release=target(next,'release','counter')
    out.push({pack,at:release.at,target:release.target})
  }
  return {out}
})

test('Fallen, blocked and distant allies or foes receive a refusal and never begin combat',()=>{
  const c=build(0,13)
  for(const id of roles){
    const a=c.get(id),e=c.nearest()
    assert(!c.special(id,'e7_0'))
    c.blocked.add(0)
    assert(!c.special(id,e.id))
    c.blocked.clear()
    fallen(a)
    assert(!c.special(id,e.id))
    assert(!c.active)
  }
  assert.equal(c.log.filter(r=>r.type==='order'&&r.status==='refused').length,12)
})
test('An optional wand waits for movement and casts, never drains mana or damages a bound foe',()=>{
  const c=build(0,12),e=c.nearest()
  assert(!c.wand(e.id))
  c.pull(0)
  assert(c.wand(e.id))
  c.p.moving=true;tick(c,55)
  assert(!c.p.wandPhase)
  c.p.moving=false
  c.buff(e,'chains',2)
  tick(c,118);assert(!c.p.wandPhase)
  tick(c,13);assert(c.p.wandPhase>0)
  c.party[1].hp-=100
  assert(c.use('quick','tank'));assert(!c.p.wandPhase)
  tick(c,89);assert(!target(c,'release','wand'))
  tick(c);assert(target(c,'release','quick'))
  const mana=c.p.mana
  until(c,2,()=>!!target(c,'damage','wand'))
  assert(c.p.mana>=mana)
  assert.equal(c.battle.priest.damage,6)
  assert.equal(c.totals.priest.damage,6)
  assert(!c.wand(e.id))
  assert(!c.wandTarget)
  tick(c,181)
  assert.equal(c.battle.priest.damage,6)
})

test('Each companion accepts move, hold and regroup independently in the middle of a fight',()=>{
  const ranges=[]
  for(const id of roles){
    const c=build(0,11),a=c.get(id)
    assert(c.pull(0));tick(c,88)
    const spot=c.ground(id==='ranger'?5.2:-5.2,c.p.z-2.2)
    assert(c.order('move',id,undefined,spot))
    until(c,5,()=>a.order?.key==='hold')
    const d=distance(a,spot)
    assert(d<.45,'Missed '+id+' by '+d)
    const others=c.party.slice(1).filter(b=>b!==a)
    assert(!others.some(b=>b.order))
    assert(c.order('hold',id))
    const h=point(a)
    tick(c,94);assert(distance(a,h)<.65)
    assert(c.order('regroup',id))
    until(c,5,()=>a.order?.key==='hold')
    assert(distance(a,c.p)<2.85)
    ranges.push({id,moveError:d,returnRange:distance(a,c.p)})
  }
  return {ranges}
})
test('Four opening focus orders select the designated foe and reach weapon contact',()=>{
  const metrics=[]
  for(const id of roles){
    const c=build(3,13),a=c.get(id)
    const e=c.get(id==='tank'?'e3_0':'e3_2')
    assert(c.order('focus',id,e.id));assert(c.active)
    assert.equal(c.command(id).target,e.id)
    const strike=()=>c.log.find(r=>r.type==='damage'&&r.source===id)
    until(c,7,()=>!!strike())
    assert.equal(strike().target,e.id)
    metrics.push({id,enemy:e.name,at:strike().at})
  }
  return {metrics}
})
test('Group movement across a clear court, danger refusal and recovery preserve distinct posts',()=>{
  const c=build(0,4,{cleared:[0]})
  const spot={x:5.1,z:-32}
  assert(c.order('move','all',null,spot))
  until(c,7,()=>c.party.slice(1).every(a=>a.order?.key==='hold'))
  const offsets=c.party.slice(1).map(a=>distance(a,spot))
  assert(offsets.every(n=>n<3))
  assert(c.order('regroup','all'))
  until(c,6,()=>c.party.slice(1).every(a=>a.order?.key==='hold'))
  assert(c.party.slice(1).every(a=>distance(a,c.p)<3))
  c.hazards.push({...spot,r:2.8})
  assert(!c.order('move','ranger',null,spot))
  assert.equal(c.log.at(-1).status,'refused')
  return {offsets}
})
test('Low-trust hesitation delays a real move and risky ground is refused',()=>{
  const c=build(0,15,{trust:{mage:33}}),a=c.get('mage')
  const spot={x:3.5,z:-16},start=point(a)
  assert(c.order('move','mage',null,spot))
  assert.equal(c.log.at(-1).status,'hesitated')
  tick(c,48);near(distance(start,a),0)
  tick(c,22);assert(distance(start,a)>.78)
  c.hazards.push({...spot,r:2})
  assert(!c.order('move','mage',null,spot))
})
test('A 5.35 m/s crossing starts in stages. A stationary camera turn never rotates the formation',()=>{
  const c=build(0,-3,{cleared:[0]})
  const starts={},snapshot=[],idle=[],distanceByRole={}
  const positions=()=>c.party.slice(1).map(a=>({id:a.id,x:a.x,lead:c.p.z-a.z,doing:a.intent}))
  move(c,0,-5.35,225,i=>{
    for(const a of c.party.slice(1)){
      if(a.moving&&!(a.id in starts))starts[a.id]=c.time
      const d=distance(c.p,a)
      distanceByRole[a.id]=Math.max(distanceByRole[a.id]??0,d)
      assert(world.walkable(a.x,a.z))
    }
    if([0,60,120,180,224].includes(i))snapshot.push({at:c.time,poses:positions()})
  })
  assert.equal(Object.keys(starts).length,4)
  assert(new Set(Object.values(starts)).size===4)
  assert(starts.duelist<starts.tank&&starts.tank<starts.ranger&&starts.ranger<starts.mage)
  assert(snapshot.at(-1).poses[0].lead>.7)
  assert(snapshot.at(-1).poses[1].lead>2)
  assert(Object.values(distanceByRole).every(d=>d<9))
  move(c,0,0,60)
  const heading=c.heading
  move(c,0,0,960,i=>{
    c.p.yaw+=.1
    if(i%60===0)idle.push({at:c.time,poses:positions()})
    for(const a of c.party.slice(1))assert(world.walkable(a.x,a.z))
  })
  near(heading,c.heading)
  for(let i=0;i<roles.length;i++){
    const probes=idle.map(r=>r.poses[i].x)
    assert(Math.max(...probes)-Math.min(...probes)>.24)
  }
  assert(c.party.slice(1).every(a=>distance(a,c.p)<6.75))
  return {starts,distanceByRole,snapshot,idle}
})
test('First Bell. Two distinct opening dashes, flank changes, repeated peeks and a planted mage',()=>{
  const c=build(0,24.6),frames=[]
  let moves=0,hidden=0,peeks=0,frame=0
  move(c,0,-5.35,205)
  assert(c.active)
  move(c,0,0,860,i=>{
    const [p,tank,blade,kit,mage]=c.party
    for(const a of c.party)assert(world.walkable(a.x,a.z))
    if(c.elapsed>4){
      frame++
      if(mage.moving)moves++
      if(kit.cover&&kit.x>4.17)hidden++
      if(kit.cover&&kit.x<3.69&&kit.action?.key==='shot')peeks++
    }
    if(c.elapsed>8.4&&c.elapsed<9.5){
      for(const a of [mage,kit]){
        assert(Math.abs(a.x-p.x)<4.4)
        assert(Math.abs(a.z-p.z)<2)
      }
      if(i%12===0)frames.push({elapsed:c.elapsed,party:c.party.map(point)})
    }
  })
  const dashes=c.log.filter(r=>r.type==='dash').map(r=>({at:r.at,role:r.source,kind:r.key,duration:r.total}))
  assert(dashes.some(r=>r.role==='tank'))
  assert(dashes.filter(r=>r.role==='duelist').length>=3)
  assert(hidden>22&&peeks>40)
  assert(moves/frame<.2)
  const sum=Object.values(c.battle).reduce((n,r)=>n+r.damage,0),e=c.get('e0_0')
  near(sum,e.maxHp-e.hp)
  return {frames,dashes,mageStationary:1-moves/frame,hidden:STEP*hidden,peekingShots:STEP*peeks,meter:c.battle}
})
test('Manual charges respect actual floor and no actor escapes the floor in eight openings',()=>{
  const summary=[]
  for(let pack=0;pack<8;pack++){
    const c=build(pack,13)
    const e=c.get('e'+pack+'_0')
    assert(c.special('tank',e.id),'Failed at '+pack)
    const travelled={},predict={}
    for(const id of roles)travelled[id]=0
    let rolling=c.party.slice(1).map(point)
    tick(c,780,()=>{
      for(const a of [...c.party,...c.enemies.filter(e=>e.active)]){
        assert(world.walkable(a.x,a.z),'Illegal position '+a.name+' at '+a.x+' '+a.z)
      }
      const now=c.party.slice(1).map(point)
      now.forEach((pos,j)=>travelled[roles[j]]+=distance(pos,rolling[j]))
      rolling=now
      for(const id of roles){
        const a=c.get(id)
        if(a.action&&!(id in predict))predict[id]=c.time
      }
    })
    assert.equal(Object.keys(predict).length,4)
    assert(Object.values(c.battle).slice(1).every(r=>r.damage>0))
    summary.push({pack,travelled,predict,damage:Object.fromEntries(roles.map(id=>[id,c.battle[id].damage]))})
  }
  return {summary}
})

test('A flask or loaves survive a rest that finishes with everyone already full',()=>{
  for(const key of ['drink','bread']){
    const c=build(0,17),a=c.party[2],stock=c.items[key]
    c.p.mana-=9
    a.hp-=5
    c.buff(a,'hot',10,12)
    assert(c.use(key))
    tick(c,key==='bread'?180:480)
    assert.equal(c.items[key],stock)
    assert(!c.cast&&!c.p.action&&!c.party.some(b=>b.rest))
    assert.equal(c.log.at(-1).type,'bark')
  }
})
test('Each replacement can fight under its own name and execute its assigned role',()=>{
  const outcomes=[]
  for(const role of roles){
    const c=build(1,13,{reserve:role,trust:{[role]:81}}),a=c.get(role)
    const e=c.get(role==='mage'?'e1_1':'e1_0')
    const k=c.command(role)
    assert(c.special(role,e.id))
    if(role==='mage')assert(c.pull(1))
    until(c,10,()=>!!target(c,'release',k.key))
    tick(c,205)
    assert(c.battle[role].damage>0)
    assert.equal(a.name,'Perrin')
    assert.equal(c.trust[role],82)
    outcomes.push({role,name:a.name,ability:k.name,release:target(c,'release',k.key).at,damage:c.battle[role].damage})
  }
  return {outcomes}
})
test('A forced victory and wipe close watches and wand, then retry clears cooldowns and pull meter',()=>{
  const c=build(0,14),e=c.nearest()
  assert(c.special('mage',e.id))
  assert(c.special('tank',e.id))
  assert(c.wand(e.id))
  until(c,5,()=>!!target(c,'damage','charge'))
  const amount=c.battle.tank.damage
  c.damage(e,c.p,500,'probe')
  tick(c)
  assert(c.wiped&&!c.wandTarget&&!c.command('mage').armed)
  assert(c.retry())
  assert.equal(c.command('tank').left,0)
  assert(c.pull(0))
  assert(c.battle.tank.damage===0&&c.totals.tank.damage===amount)
  assert(c.special('mage',e.id))
  assert(c.wand(e.id))
  c.damage(c.party[2],e,5000,'probe')
  tick(c)
  assert(c.cleared.has(0)&&!c.wandTarget&&!c.command('mage').armed)
  assert(c.battle.duelist.kills===1)
})
test('Blocked heal, moving recipient and actual party preview use identical sight and range',()=>{
  const c=build(0,17),a=c.get('ranger')
  a.hp-=70
  const next=c.preview('slow',a.id)
  assert(next.hp>0)
  assert(c.use('slow',a.id))
  tick(c,125)
  Object.assign(a,{x:0,z:-37})
  assert.equal(c.preview('slow',a.id).targets.length,0)
  assert(!c.preview('choir').targets.some(b=>b.id===a.id))
  tick(c,19)
  assert(!target(c,'heal','slow'))
  assert(c.log.some(r=>r.type==='error'&&r.text.includes('far away')))
  Object.assign(a,{x:1,z:-12})
  const blind={...world,sight:()=>false}
  c.world=blind
  assert.equal(c.preview('slow',a.id).targets.length,0)
  assert(!c.use('slow',a.id))
})
test('A lunge waits behind a promised shield and an early strike is braced',()=>{
  const timing=[]
  for(const early of [true,false]){
    const c=build(0,9,{flags:early?{backed:true}:{wait:true}})
    c.pull(0)
    tick(c,290)
    const events=c.log.filter(r=>r.type==='dash')
    assert.equal(events[0].source,early?'duelist':'tank')
    assert(events[1].at>events[0].at)
    const blows=c.log.filter(r=>r.type==='damage'&&r.target==='tank')
    const caught=blows.find(r=>r.blocked)
    assert.equal(caught,blows[0])
    timing.push({backed:early,first:events[0].source,brace:caught.at,blow:blows.indexOf(caught)+1})
  }
  return {timing}
})

test('Control applied at the final simulation tick cancels a telegraphed hit and its impact flag',()=>{
  const c=build(0,9),e=c.nearest()
  c.pull(0)
  until(c,11,()=>c.hazards[0]?.left<=STEP+.00001)
  const h=c.hazards[0],before=c.p.hp
  c.buff(e,'stun',.42)
  tick(c)
  assert(h.cancelled)
  assert(!c.hazards.includes(h))
  assert.equal(c.p.hp,before)
  assert(!target(c,'damage','toll'))
})

writeFileSync(new URL('../../review/refit/tactics/refit.json',import.meta.url),JSON.stringify(results,(k,v)=>typeof v==='number'?+v.toFixed(4):v,2)+'\n')
console.log('Passed',results.length,'companion, spell and equipment regressions')
