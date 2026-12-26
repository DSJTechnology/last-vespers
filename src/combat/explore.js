import { DUNGEON } from '../layout.js'
import { STEP, inRange, living } from './data.js'

// Each investigation sends one companion to the nearest dry edge of a real
// landmark. History is expedition state; backtracking should not repeat a line.
const coord = ([x,z])=>({x,z})
const notes=DUNGEON.notes.map(coord), relic=coord(DUNGEON.relic)
function look(c,a,at,location,seconds) {
  if (!living(a) || a.order || a.approach) return
  a.examine={at,goal:c.ground(location.x,location.z),left:seconds}
  a.route=null; a.interest=0
}
export function investigate(c,a,move) {
  const q=a.examine
  if (!inRange(c.p,q.goal,8.4) || q.left<=0) { a.examine=null; return false }
  if (move(c,a,q.goal,Math.min(5.6,a.base.pace+.4),.24)) {
    c.turn(a,q.at)
    q.left-=STEP
  }
  return true
}

export function notice(c) {
  if (c.packs.length<8) return
  const [p,bram,nessa,kit,ione]=c.party
  function once(key,test,action) {
    if (test && !c.noticed.has(key)) { c.noticed.add(key); action() }
  }
  function line(a,text) { if (living(a)) c.say(a,text) }
  const near=(x,z,r)=>inRange(p,{x,z},r)
  once('gate',near(0,-11,2.4) && !c.cleared.has(0),()=>{
    line(bram,'First blow’s mine. If a ring opens under you, step out.')
  })
  once('patrol',p.z<=-52 && p.z>=-58 && !c.cleared.has(1),()=>{
    if (living(nessa) && !nessa.order) {
      line(nessa,c.flags.backed?'Patrol. You said I could take the lead.':'Patrol ahead. I can get to the singer.')
      look(c,nessa,coord(c.packs[1]),{x:1.58,z:-59.7},7)
    } else line(bram,'Two by the crossing. Give them room.')
  })
  once('branch',c.cleared.has(1) && near(0,-80,4.5),()=>{
    if (c.flags.side) return
    look(c,kit,relic,{x:4.8,z:-77.2},3.4)
    line(kit,'Tracks across the right-hand span. One set went over. None came back.')
  })
  once('relic',c.cleared.has(2) && !c.flags.side && near(54,-76,6.2),()=>{
    look(c,ione,relic,{x:54.2,z:-77.5},4.2)
    line(ione,'Listen. There’s one voice still caught here.')
  })
  once('choir',near(-8,-106,4) && !c.cleared.has(3),()=>{
    line(ione,'I can stop one singer. If the others get a verse out, we’ll all feel it.')
  })
  once('warden',near(-8,-156,3.7) && !c.cleared.has(4),()=>{
    line(bram,'See the split in his hammer? Put a ward on me before it falls.')
  })
  once('brutes',near(-16,-203,5.6) && !c.cleared.has(5),()=>{
    line(nessa,'Two hammers this time. '+bram.name+', you take the pretty one.')
  })
  once('court',near(-21,-255,2.9) && !c.cleared.has(6),()=>{
    line(kit,'I’ll draw the shade off your back. Watch for that purple knot.')
  })
  once('throne',near(-3,-306,5.2) && !c.cleared.has(7),()=>{
    line(ione,c.flags.side?'One less voice in that choir. You’ll hear the gap.':'All those mouths. And only one song.')
    look(c,bram,coord(c.packs[7]),{x:-3.5,z:-308.2},2.4)
  })
  for (let i=0;i<notes.length;i++) {
    const n=notes[i]
    once('note'+i,inRange(p,n,6.9),()=>{
      const a=[ione,kit,ione,nessa][i]
      look(c,a,n,{x:n.x-Math.sign(n.x-p.x)*1.24,z:n.z+.19},[3.2,1.6,3.7,2.1][i])
    })
  }
}
