// Rules-only player proxies, intentionally separate from release and playthroughs.
// Deterministic model uses private state. Does not verify rendering, controls
// or human readability. Run from project root with node studio/tactics/route.mjs.
import {createCombat,SPELLS} from '../../src/combat.js'
import {DUNGEON} from '../../src/layout.js'
import {createWorld} from '../../src/world.js'
import {Scene} from 'three'
import {writeFileSync} from 'node:fs'
import {distance,fx} from '../../src/combat/data.js'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

const world=createWorld(new Scene(),'dungeon')
export const fit=Object.fromEntries(['priest','tank','duelist','ranger','mage'].map((role,i)=>[role,
  i===0?{hp:10,mana:25,power:8,regen:.16}:i===1?{hp:24,armor:7,power:1}:{hp:10,power:5,armor:3}
]))
const dt=1/60, tenth=x=>Math.round(10*x)/10
export function run(pack,mode='care',opts={}) {
  const [x,z]=DUNGEON.packs[pack]
  const flags={flower:pack>4,wait:true,side:true,...opts.flags}
  const events=[],acts=[],manaByKey={},healByKey={},hurtByKey={}
  const startX=x+(pack===2?-9:0), startZ=z+(pack===2?0:9)
  const c=createCombat({
    packs:DUNGEON.packs,world,x:startX,z:startZ,flags,
    stats:opts.stats??{},trust:opts.trust??{},
    items:{potion:opts.potions??3,tonic:2,drink:4,bread:4},
    emit(e) {
      if (['order','error','bark','victory','phase','wipe','fall','trust','cancel'].includes(e.type)) events.push([tenth(c.time),e])
      if (e.type==='release' && e.source==='priest') {
        acts.push([tenth(c.time),e.key,e.target])
        manaByKey[e.key]=(manaByKey[e.key]||0)+(SPELLS.find(s=>s.key===e.key)?.cost??0)
      }
      if (e.type==='heal') {
        healed+=e.amount; overheal+=e.overheal
        healByKey[e.key]=(healByKey[e.key]||0)+e.amount
      }
      if (e.type==='damage' && c.get(e.target).friendly) {
        hurt+=e.amount; absorbed+=e.absorbed
        hurtByKey[e.key]=(hurtByKey[e.key]||0)+e.amount
      }
    }
  })
  const p=c.p
  p.mana=opts.mana??p.maxMana
  let healed=0,overheal=0,hurt=0,absorbed=0,atCap=0,dry=0,cancelled=0,refused=0,drinks=0,gain=0,combatStart=p.mana
  let move=0,dir=1,ordered=false,recall=false
  c.pull(pack)
  const strategy=mode==='care'||mode==='orders'||mode==='bolt'||mode==='single'
  const interval=opts.interval??21
  const use=(key,id)=>{
    const ok=c.use(key,id)
    if (!ok) refused++
    if (ok && key==='potion') drinks++
    return ok
  }
  for (let tick=0;tick<60*300 && c.active;tick++) {
    const before=p.mana
    const step=tick%interval===0
    if (step && mode==='orders') {
      if (!ordered) {
        const foelist=c.enemies.filter(e=>e.active && !e.dead)
        const target=foelist.find(e=>e.role==='cantor')??foelist[0]
        if (!target.boss) c.order('interrupt','mage',target.id)
        c.order('focus','duelist',foelist[0].id); ordered=true
      }
      const casting=c.enemies.find(e=>e.action?.key==='pulse' && !e.action.hit)
      if (casting && c.get('ranger').control===0 && !c.get('ranger').order) c.order('interrupt','ranger',casting.id)
    }
    if (step && strategy && !opts.still && !move && c.hazards.some(h=>distance(h,p)<=h.r && h.left<(c.cast?c.cast.left+1.17:2.36))) {
      move=.8; dir=p.x>startX+1?-1:1
      if (c.cast) cancelled++
    }
    p.moving=move>0
    if (move>0) {
      Object.assign(p,world.constrain(p.x+dir*4.8*dt,p.z))
      move=Math.max(0,move-dt)
    }
    if (step && !c.cast && c.gcd<.01) {
      const living=c.party.filter(a=>!a.dead)
      const ranked=living.map(a=>({a,h:(a.hp+a.shield-a.incoming*.68)/a.maxHp,need:a.maxHp-a.hp}))
        .sort((a,b)=>a.h-b.h)
      const urgent=ranked[0]
      const curse=living.find(a=>fx(a,'curse'))
      const fracture=living.find(a=>fx(a,'sunder'))
      const hurtCount=ranked.filter(r=>r.need>25).length
      const nearFull=ranked.every(r=>r.need<18)
      const tank=c.get('tank')
      const low=urgent?.a
      const healOnly=mode==='single'
      if (mode==='panic') {
        if (p.mana<30 && !c.cd.potion && c.items.potion) use('potion')
        else if (urgent && p.mana>=28) use('quick',low.id)
      } else if (mode==='choir') {
        if (p.mana>=42) use('choir')
      } else if (strategy && urgent) {
        if (p.mana<83 && !c.cd.potion && c.items.potion) use('potion')
        else if (urgent.h<.3 && !c.cd.ward && !low.shield) use('ward',low.id)
        else if (!healOnly && curse && !c.cd.cleanse && fx(curse,'curse').left<5.95) use('cleanse',curse.id)
        else if (fracture && !c.cd.ward) use('ward',fracture.id)
        else if (!move && urgent.need>43 && urgent.h<.31) use('quick',low.id)
        else if (!move && !healOnly && hurtCount>=3 && flags.flower && !c.cd.flower) use('flower')
        else if (!move && !healOnly && hurtCount>=3) use('choir')
        else if (!move && urgent.need>=55) use('slow',low.id)
        else if (!c.cd.hot && !fx(low,'hot') && urgent.need>32) use('hot',low.id)
        else if (!c.cd.hot && !tank.dead && !fx(tank,'hot') && (tank.hp<tank.maxHp-10 || tank.incoming>20)) use('hot',tank.id)
        else if (!move && mode==='bolt' && nearFull && p.mana>285) use('bolt',c.nearest()?.id)
        else if (mode!=='single' && !c.cd.bless && c.get('duelist').hp>0 && p.mana>310 && !fx(c.get('duelist'),'bless')) use('bless','duelist')
      }
    }
    c.tick(dt)
    if (p.mana>=p.maxMana-1e-5) atCap+=dt
    if (p.mana<14) dry+=dt
    const delta=p.mana-before
    if (delta>0 && delta<.4) gain+=delta
  }
  const spend=Object.values(manaByKey).reduce((a,b)=>a+b,0)
  const summary={
    mode,pack,result:c.active?'timeout':c.wiped?'wipe':'win',sec:tenth(c.time),
    falls:c.falls.join(','),start:combatStart,end:tenth(p.mana),spent:spend,regen:tenth(p.mana-combatStart+spend-145*drinks),
    potions:drinks,cap:tenth(atCap),dry:tenth(dry),
    healed,overheal,hurt,absorbed,casts:acts.length,refused,cancelled,
  }
  return {summary,manaByKey,hurtByKey,healByKey,hp:c.party.map(a=>a.hp),events,acts}
}
if (resolve(process.argv[1]||"")===fileURLToPath(import.meta.url)) {
  const report={}
  for (const [id,mode,opts] of [
    ['idle','idle',{}],['panic','panic',{}],['choir','choir',{}],
    ['care','care',{}],['blind','care',{still:true}],['sideSkipped','care',{flags:{side:false}}],
    ['kit','care',{stats:fit}],['orders','orders',{}],['bolt','bolt',{}],['single','single',{}],
    ['slower','care',{interval:59}],['stillSlow','care',{interval:55,still:true}],
  ]) {
    const result=Array.from({length:8},(_,i)=>run(i,mode,opts))
    report[id]=result
    if (!process.argv[3] || process.argv.slice(3).includes(id)) {
      console.log(id,tenth(result.reduce((a,b)=>a+b.summary.sec,0)))
      console.table(result.map(r=>r.summary))
    }
  }
  if (process.argv[2]) writeFileSync('review/refit/tactics/'+process.argv[2]+'.json',JSON.stringify(report,null,2))
}
