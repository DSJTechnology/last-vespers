// Regression probe for equipping a max-mana item after spending almost everything.
import {createCombat} from '../../src/combat.js'
import {journey,stats} from '../../src/estate.js'
import {writeFileSync} from 'node:fs'
const s=journey()
s.worn.priest[0]='blue'
s.worn.priest[4]='voice'
const c=createCombat({stats:stats(s)})
const probe=[]
for (const n of [0,1,10,80,82,270,532]) {
  c.p.mana=n
  const before=c.p.mana
  s.worn.priest[0]=s.worn.priest[4]=null
  c.equip(stats(s))
  const bare=c.p.mana
  s.worn.priest[0]='blue'
  s.worn.priest[4]='voice'
  c.equip(stats(s))
  const after=c.p.mana
  probe.push({before,bare,after,gained:after-before})
}
const hp=[]
const startingMax=c.p.maxHp
for(const n of [0,1,10,80,startingMax-1,startingMax]){
  c.p.dead=n===0
  c.p.hp=n
  const before=c.p.hp
  for(let i=0;i<200;i++){
    s.worn.priest[0]=s.worn.priest[4]=null
    c.equip(stats(s))
    s.worn.priest[0]='blue'
    s.worn.priest[4]='voice'
    c.equip(stats(s))
  }
  hp.push({before,after:c.p.hp,gained:c.p.hp-before,dead:c.p.dead})
}
const result={capacity:c.p.maxMana,probe,maxHp:startingMax,hp,pass:[...probe,...hp].every(r=>Math.abs(r.gained)<1e-5)&&hp[0].dead}
console.table(probe)
console.table(hp)
console.log(result.pass?'PASS':'FAIL')
if (process.argv[2])writeFileSync(new URL('../../review/refit/tactics/'+process.argv[2]+'.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
if(!result.pass)process.exitCode=1
