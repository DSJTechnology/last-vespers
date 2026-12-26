// Probe actor overlap, reachability and avoidance using the dungeon navigation mesh.
// This synthetic test keeps HP at max; use route.mjs for independent balance data.
import {createCombat} from '../../src/combat.js'
import {distance} from '../../src/combat/data.js'
import {DUNGEON} from '../../src/layout.js'
import {createWorld} from '../../src/world.js'
import {Scene} from 'three'
import {writeFileSync} from 'node:fs'
const world=createWorld(new Scene(),'dungeon')
const results=[]
for (let pack=0;pack<8;pack++) for (const offset of [[0,9],[-9,0],[5,-8],[0,19]]) {
  const [x,z]=DUNGEON.packs[pack]
  const start=world.constrain(x+offset[0],z+offset[1])
  const c=createCombat({packs:DUNGEON.packs,world,...start})
  let timer=0,farthest=0,off=0,close={},attacks={},blocked=0,blind=0,threat=0,speeds={}
  c.pull(pack)
  while (timer<60*230 && c.active) {
    c.tick(1/60);timer++
    const actors=c.party.concat(c.enemies.filter(e=>e.active && !e.dead))
    for (const a of actors) {
      if (!world.walkable(a.x,a.z)) off++
      if (a.friendly) a.hp=a.maxHp
      if (a!==c.p && a.friendly) {
        farthest=Math.max(farthest,distance(c.p,a))
        if (timer%6===0 && !world.sight(c.p.x,c.p.z,a.x,a.z)) blind+=6
        if (distance(c.p,a)>24) blocked++
      }
      if (a.friendly && a!==c.p && a.action && !a.action.hit) attacks[a.id]=(attacks[a.id]||0)+1/60
      if (a.friendly && a!==c.p && a.moving) speeds[a.id]=(speeds[a.id]||0)+1/60
    }
    for (const [i,a] of actors.entries()) for (const b of actors.slice(i+1)) {
      if (distance(a,b)<.64) {
        const pair=a.id+'-'+b.id
        close[pair]=(close[pair]||0)+1/60
      }
    }
    if (c.hazards.length) threat++
  }
  const round=x=>Math.round(x*10)/10
  const group=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,round(v)]))
  results.push({pack,dx:offset[0],dz:offset[1],seconds:round(timer/60),result:c.cleared.has(pack)?'cleared':'failed',maxRange:round(farthest),blockedSec:round(blocked/60),blindSec:round(blind/60),off,overlapSec:round(Object.values(close).reduce((a,b)=>a+b,0)),close:group(close),attacks:group(attacks),moving:group(speeds)})
}
console.table(results.map(({close,attacks,moving,...r})=>r))
if(process.argv[2])writeFileSync('review/refit/tactics/'+process.argv[2]+'.json',JSON.stringify(results,null,2))
