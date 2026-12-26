import {roles,names,byId} from './util.js'
import {remember,stats,changeTrust} from './estate.js'
const rolesInParty=['staff','shield','blade','bow','spellbook']
export const replacement=s=>s.reserve&&names[roles.indexOf(s.reserve)]
export function callUp(g,id){
 const s=g.s
 if(!g.hall||g.c.active||g.c.cast||g.talk)return
 const bench=s.bench??={trust:51,worn:['circlet','mail','cuffs','shoes','seal'],heard:false}
 function swap(role){
  ;[s.trust[role],bench.trust]=[bench.trust,s.trust[role]]
  ;[s.worn[role],bench.worn]=[bench.worn,s.worn[role]]
  ;[s.heard[role],bench.heard]=[bench.heard,s.heard[role]]
 }
 let previous=s.reserve
 if(previous)swap(previous)
 if(id)swap(id)
 if(previous==='duelist'||id==='duelist')s.pledge=null
 s.reserve=id
 const desc=id?'Perrin takes '+names[roles.indexOf(id)]+'’s place.':names[roles.indexOf(previous)]+' is back with us.'
 remember(g,desc)
 const snap=g.c.snap()
 snap.reserve=id
 for(let row of snap.party)if(row.id===id||row.id===previous)Object.assign(row,{hp:9999,shield:0,buffs:[],specialLeft:0,watch:null})
 Object.assign(s,{x:g.c.p.x,z:g.c.p.z,yaw:g.v.yaw,snap,pin:null})
 g.init(s);g.ui.toast(desc);g.save();g.audio.play('linen')
}
// The party coming through the door are the people seated in the return scene.
const supperDue=g=>g.s.ending&&!g.s.heard.dinner
export function roster(g){
 if(supperDue(g))return g.scene.run([['trainee','Your food’s getting cold. Come see me after supper and we’ll sort out who goes next.']])
 const s=g.s,off=replacement(s)
 const line=off?'I can go back out, Mara. Want me to take my place again?':'I know the foundry. I ran supplies down to the watch for three years. If anyone needs a night off, I can cover.'
 const options=off?[[off+', take your place again.',()=>{g.scene.stop();callUp(g,null)}]]:
  roles.slice(1).map((id,i)=>[names[i+1]+' can stay here. Take '+(i===3?'the spellbook':i===2?'the bow':i===1?'the blade':'the shield')+'.',()=>{g.scene.stop();callUp(g,id)}])
 options.push(['Keep the group as it is.',()=>{}])
 g.scene.run([['trainee',line]],options)
}
export function perrin(g){
 const s=g.s,id=s.reserve,last=s.last,returning=last?.reserve===id
 const name=replacement(s),lines=[],options=[]
 if(returning){
  const heard=last.confided?.[id]
  lines.push([id,last.falls.includes(id)?'I owe you one. When I went down back there I thought that was it.':'Tell '+name+' I brought everything back in one piece. Even me.'])
  if(heard)lines.push([id,heard===1?'You told me to speak up. I think we ought to put a watch on the dry road before that river rises again.':'Thanks for keeping me close. I don’t think I’ve ever been so glad to hear someone call my name.'])
 }else lines.push([id,'I’ll take the '+rolesInParty[roles.indexOf(id)]+'. '+name+' can look after the hall.'])
 if(supperDue(g))return g.scene.run([...lines,[id,'Let’s eat. We can talk about who goes next after supper.']])
 if(id==='duelist'&&!s.pledge){
  lines.push([id,'There’s a gap in the patrol at the Ropewalk. Should I go for the singer first?'])
  function pledge(lead){
   s.pledge=lead?'lead':'wait'
   remember(g,lead?'I promised Perrin the lead at the Ropewalk.':'I asked Perrin to wait for the shield.')
   if(!s.heard[id])changeTrust(g,id,lead?3:1,'A plan for the crossing')
   s.heard[id]=true
  }
  options.push(['I’ll back you. Take the lead at the Ropewalk.',()=>pledge(true)],['Wait for the shield.',()=>pledge(false)])
 }else{
  lines.push([id,'Meet you at the brass doors?'])
  options.push(['See you there.',()=>{}])
 }
 options.push(['Ask '+name+' to take over again.',()=>{g.scene.stop();callUp(g,null)}])
 g.scene.run(lines,options)
}
export function sleep(g){
 g.scene.run([['priest',g.s.ending?'The others are downstairs. I could use an hour to myself.':'I can get a few hours of sleep before we go.']],[
 ['Sleep in my room · full rest',()=>{
  g.scene.stop();g.release()
  const el=byId('load');el.querySelector('b').textContent='MARA’S ROOM';el.querySelector('small').textContent='THE FIFTH TABLE   /   REST'
  g.traveling=true;el.style.transition='opacity .45s';el.style.opacity=1;g.audio.play('linen')
  setTimeout(()=>{
   g.c.equip(stats(g.s),true);for(let k in g.c.cd)g.c.cd[k]=0
   for(let a of g.c.party){a.buffs=[];a.shield=0;a.specialLeft=0}
   g.c.gcd=0;g.v.yaw=0;g.v.pitch=.325;g.vx=g.vz=0;g.c.p.yaw=Math.PI;g.traveling=false
   el.style.transition='opacity .8s';el.style.opacity=0;g.ui.toast('Rested · Health and mana restored');g.save()
  },1570)
 }],['Stay up a little longer.',()=>{}]
 ])
}

