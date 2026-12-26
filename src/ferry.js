import {DUNGEON} from './layout.js'
import {pos} from './util.js'
import {changeTrust,remember} from './estate.js'

const labels=['Copper buckle','Tarred mitten','Red-bound oar']
const marks=[
 [['ranger','I know this buckle. My father stamped his initials on it after he got his boots mixed up with Lio’s.'],
  ['duelist','They spent half a shift complaining that their feet hurt.','happy','ranger']],
 [['ranger','That’s Dad’s glove. See how the thumb sticks out? He broke it in the winch when I was ten.'],
  ['priest','I remember. He made me swear I wouldn’t tell you.'],
  ['ranger','You didn’t have to. I was the one who pulled his hand out.']],
 [['ranger','That’s the first oar he made for me. I had to stand on a crate to use it.'],
  ['tank','He kept it all these years?','neutral','ranger'],
  ['ranger','He said he used it to stir the paint. There’s no paint on it.','sad']]
]
export function westAvailable(g){
 return !g.hall&&g.c.cleared.has(3)&&!g.s.flags.keepsake
}
export function bearings(g,add){
 if(!westAvailable(g))return
 const f=g.s.flags
 labels.forEach((name,i)=>{if(!f.effects?.[i])add('stitch'+i,g.c.p.x<=-35||f.effects?'Ferry · '+name:'West slip · '+name,DUNGEON.effects[i])})
}
export function slip(g,place){
 if(!westAvailable(g))return
 const f=g.s.flags
 labels.forEach((name,i)=>{if(!f.effects?.[i])place(pos(DUNGEON.effects[i]),name,()=>examine(g,i),2.6,'Examine · '+name,'quest')})
}
function examine(g,i){
 const f=g.s.flags
 if(g.c.get('ranger').dead){g.ui.err('Recall '+g.c.get('ranger').name+' first.');return}
 if(g.c.party.some(a=>a.dead)){g.ui.err('Bring your companions back before you board.');return}
 const effects=f.effects?.slice()||[false,false,false];effects[i]=true
 const n=effects.filter(Boolean).length
 const found=()=>{
  f.effects=effects
  remember(g,'The red stitch    /    '+labels[i]+'   ·   '+n+' of 3')
  g.ui.toast(n===3?'Three lengths of the same red thread':'The red stitch · '+n+' of 3')
 }
 const substitute=g.s.reserve==='ranger'
 const lines=substitute?[["ranger",['Tom’s initials. Kit asked me to look for his dad’s kit.','Kit drew this glove for me. The long thumb makes it easy to spot.','That’s a child’s oar. Kit learned to row on this boat.'][i]]]:marks[i].map(line=>[...line])
 if(n===1)lines.push(['ranger','The ferry crew marked their things with red thread. Will you help me check the other two piles?'])
 if(n!==3)return g.scene.run(lines,[],found)
 lines.push(['ranger',substitute?'We can bring Kit something of his dad’s. Which would you pick?':'I thought I’d want to take everything home. I don’t think I could stand seeing it all by the door again. Could we just keep one thing?','sad'])
 function finish(kind){
  found();f.keepsake=kind+1
  changeTrust(g,'ranger',3,'Stayed aboard with him')
  remember(g,['We kept Tom’s buckle for Kit.','We folded the mitten into my satchel.','We saved the red binding from the oar.'][kind])
  g.scene.run([[
   ['ranger',substitute?'I’ll give it to Kit first thing.':'I think I’ll put it on my boots. He’d like that.','happy'],
   ['priest','I’ll give this to Sabine. She’ll know how to get the tar out.'],
   ['tank','I’ll tie it to the tiller on the new boat.','happy','ranger']
  ][kind]],[],null,true)
 }
 g.scene.run(lines,[
  ['Let’s take the buckle. Leave the boot.',()=>finish(0)],
  ['Give me the mitten for Sabine to mend.',()=>finish(1)],
  ['Can you carry the binding?',()=>finish(2)]],null,true)
}
export function onShore(last){
 return [
  'I cleaned Tom’s buckle for Kit. I can still read the initials.',
  'I washed Tom’s glove. Kit asked me to leave the thumb just the way it was.',
  'I saw that red cord on the new boat. I’m glad Kit kept something of his dad’s.'
 ][last.keepsake-1]
}

