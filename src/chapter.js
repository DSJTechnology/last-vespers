import {HALL,DUNGEON} from './layout.js'
import {dist,clamp,face,pos,delta,roles,names,byId,set,element} from './util.js'
import {story} from './story.js'
import {chapters,remember,reward,stats,journey,changeTrust} from './estate.js'
import {scenes} from './scenes.js'
import {ordersUI} from './orders.js'
import {meet,asideHint} from './watch.js'
import {routines,visit} from './commons.js'
import {roster,sleep,perrin} from './house.js'
import {finds} from './finds.js'
import {slip,westAvailable} from './ferry.js'
const notes=[
 ['Salt-cut ledger','The first casting','In good weather you could hear the first bell twelve miles up the valley. The lock keeper could sound every alarm in Wick from this room.','The entry for the night of the flood is missing. Someone cut it out with a knife.'],
 ['Carver’s chalk','The last ferry','The salvage crew left a list. Lio Venn, ferry bell number twelve. They found it under the boards at Wick.','There’s an arrow pointing east to the chapel. That’s where they took the bell.'],
 ['A broken mould','The Warden’s instruction','If a casting cracks, put a second skin over it before the next blow. If the second skin cracks, go home to your family.','Ione has added a tiny annotation. “Pall works on people as well.”'],
 ['The rope register','Two ends','The night watch was ordered off the north gate an hour before the flood.','The order came from the lock house. The signature page of the register should be in the last chamber.']
]
const jobs={smith:[.78,1.62,'hammer'],cook:[1.12,3.28,'block'],reader:[3.65,6.4,'linen'],merchant:[2.24,4.55,'satchel'],tender:[1.45,3.86,'steel'],trainee:[1.05,2.18,'block']}
export function chapter(g){
 const ui=g.ui;g.scene=scenes(g);g.dialogueCamera=g.scene.camera;g.orders=ordersUI(g)
 const script=story(g)
 let markers=[],stage=null,bag=[],greeting=null,locked=false
 function save(k='journey'){
  if(g.traveling||g.privateTalk||g.c.wiped||g.c.active||g.talk||g.c.cast||g.y>.05||stage||locked)return false
  let s=g.s
  Object.assign(s,{x:g.c.p.x,z:g.c.p.z,yaw:g.v.yaw,snap:g.c.snap(),saved:new Date().toISOString()})
  let ok=window.ledger.write(k,s);if(!ok)ui.err('Could not write to the save folder.')
  return ok
 }
 function sign(title,subtitle){
  let el=element('titlecard',byId('screen'),'<small>'+subtitle+'</small>'+title)
  setTimeout(()=>el.remove(),4200)
 }
 function travel(title){
  if(g.traveling)return
  // Paint the crossing before the synchronous scene and shadow setup.
  // Keep the current camera stable while the previous party is being retired.
  const cover=byId('load'),home=g.s.zone==='hall'
  g.traveling=true;g.release();g.audio.play('door')
  cover.querySelector('b').textContent=home?'THE FIFTH TABLE':'DROWNED FOUNDRY'
  cover.querySelector('small').textContent=home?'THE RETURN CROSSING':'XI   /   THE NAMES UNDER BRASS'
  cover.style.transition='opacity .18s ease';cover.style.opacity=1
  setTimeout(()=>{
   g.init(g.s);g.traveling=false;save()
   sign(title,g.hall?'RETURN TO THE GUILD':'THE DROWNED FOUNDRY')
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    cover.style.transition='opacity .45s ease';cover.style.opacity=0
   }))
  },245)
 }
 function arrive(){
  g.privateTalk=null;markers=[];byId('markers').replaceChildren();stage=null;g.near=null;locked=false
  if(!g.s.flags.choice)g.c.blocked.add(1)
  if(g.hall){
   routines(g)
   g.staff.forEach(a=>{a.doing='work';a.work=0})
   greeting=g.s.ending&&!g.s.heard.dinner?{left:5,actor:'tank',words:g.s.last.outcome==='won'?'Seven chairs. Come on over.':'The water can wait. Come and sit.'}:null
   for(let a of [...g.c.party.slice(1),...g.staff]){a.home=a.yaw;a.phase=Math.random();a.clock=g.time+1+a.phase*7}
  }else greeting=null
 }
 function event(e,a,b){
  let s=g.s
  if(e.type==='trust')remember(g,b.name+'   /   '+e.text+'   '+(e.delta>0?'+':'')+e.delta)
  if(e.type==='fall'){s.falls.push(e.target);remember(g,b.name+' fell at '+chapters[e.pack]+'.')}
  if(e.type==='wipe'){if(e.pack===1){s.flags.failedRope=true;s.flags.firstRopeLoss??=[...e.falls];s.flags.atRope=[...(s.flags.atRope||[]),...e.falls]}s.wipes++;remember(g,'Fell back at '+chapters[e.pack]+'.')}
  if(e.type==='victory'){
   const learned=s.flags.flower
   reward(g,e)
   if(e.pack===1){s.flags.patrolFalls=[...new Set([...(s.flags.atRope||[]),...e.falls])];s.flags.pending=true}
   if(e.pack===3){remember(g,'The red stitch   /   Look for the Wick ferry west of the broken mould.');g.ui.bark(g.c.get('ranger').name,'That’s the Wick ferry, west of here. Let’s see what washed up.')}
   if(e.pack===4&&!learned)g.ui.bark(g.c.get('mage').name,'I found a prayer inside the mould. Check your spellbook.')
   if(e.pack===7)g.ui.bark(g.c.get('tank').name,'The way home is open, just past the throne.')
   g.due=g.time+.75
  }
  if(e.type==='retry'||e.type==='revive'||e.type==='retreat')g.due=g.time+1
 }
 function objective(){
  let s=g.s,c=g.c,p=c.p,f=s.flags
  if(c.wiped)return '<b>The company has fallen</b>E &nbsp; Rally and try again'
  if(g.hall)return s.ending?'<b>Back at the Fifth Table</b>'+(s.heard.dinner?'Restock or go out again · '+(s.plans==='Wick'?'Wick at dawn':s.plans==='The locks'?'Visit the locks at dawn':s.plans==='Scout'?(s.last?.reserve==='ranger'?'Perrin':'Kit')+' scouts at dawn':'Rest until dawn'):'Join the others at supper · northwest table'):'<b>The Names Under Brass</b>'+(s.pledge?'Gather supplies or leave by the brass doors.':'Speak with '+c.party[2].name+' or leave by the brass doors.')+(s.points?'<br>L &nbsp; '+s.points+' talent '+(s.points===1?'point':'points')+' available':'')
  if(c.active)return '<b>'+(f.king?'King tide · ':'')+chapters[c.pack]+'</b>'+(
   c.pack===0?'Toll · Step out before the bell falls.':c.pack===4?'Pall mends the fracture.':c.pack===7?'Watch for the double toll.':'Select a friend and foe · Alt 1 ability')
  if(c.party.some(a=>a.dead))return '<b>One at a time</b>Select the fallen · R to Recall'
  if(c.cleared.has(7))return '<b>The water runs clear</b>Go through the light beyond the throne.'
  if(g.privateTalk)return '<b>A quiet word</b>Let them come over.'
  if(f.pending)return '<b>A word with '+c.party[2].name+'</b>Wait a moment.'
  if(p.x < -28&&p.z<=-121&&p.z>=-163&&westAvailable(g))return '<b>The red stitch</b>Search the ferry · '+(f.effects?.filter(Boolean).length||0)+' of 3'
  if(p.x>14&&!f.side)return '<b>Chapel of Voices</b>Find the bell at the eastern rail.'
  let n=[0,1,3,4,5,6,7].find(i=>!c.cleared.has(i)),aside=asideHint(g)
  return '<b>'+chapters[n]+'</b>'+(n===0?'Cross the causeway · '+c.party[1].name+' will engage.':n===1?'Approach the patrol together.':n===4&&westAvailable(g)?'Wick ferry west · Trader east':n===3&&!f.side?'Chapel to the right · choir straight ahead':'Follow the lit arches.')+(c.p.mana<c.p.maxMana*.75?'<br>V &nbsp; Drink &nbsp; · &nbsp; G &nbsp; Share bread':aside?'<br>'+aside:'')
 }
 function selectNear(){
  let c=g.c,s=g.s,p=c.p,f=s.flags
  const places=[]
  function place(a,name,fn,r=2.9,label=name,colour=''){
   const d=dist(a,p);places.push({a,d,r,name,label,fn,colour})
  }
  if(g.hall){
   for(let a of [...c.party.slice(1),...g.staff])place(a,a.name,()=>a.id==='trainee'?roster(g):a.reserve?perrin(g):script.hall(a.id),2.6,a.name+(a.id==='trainee'?' · Change party':a.id==='merchant'?' · Trade and talk':' · Talk'),a.npc?'':'friend')
   place(pos(HALL.bed),'Mara’s bed',()=>sleep(g),2.85,'Sleep · full rest','quest')
   place(pos(HALL.door),'Brass doors',()=>script.door(),3.15,'Open the brass doors · expedition','quest')
   if(s.ending&&!s.heard.dinner)place({x:-5,z:-8.65},'Supper',dinner,2.4,'Sit down together','quest')
  }else{
   if(!c.active){
    place(g.staff[0],'Vale · Supplies',()=>g.open('trade'),3.2,'Vale · Buy and sell','quest')
    finds(g,place);slip(g,place)
    place(pos(DUNGEON.door),'The Fifth Table',()=>script.door(),2.4,'Return home','quest')
    if(c.cleared.has(7))place(pos(DUNGEON.exit),'Home',()=>script.ending(),4,'Follow the light home','quest')
    if(!f.side&&c.cleared.has(2))place(pos(DUNGEON.relic),'Handbell',()=>script.relic(),3,'Lift the little bell','quest')
    for(let [i,n] of notes.entries())place(pos(DUNGEON.notes[i]),n[0],()=>read(i),2.8,'Read · '+n[1])
   }
  }
  bag=places
  const available=places.filter(q=>q.d<q.r).sort((a,b)=>a.d-b.d)
  g.near=available.find(q=>q.a.item)||g.hall&&s.pin&&available.find(q=>q.a.id===s.pin)||available[0]
 }
 function read(i){
  let n=notes[i],f=g.s.flags
  let id=g.c.party.find(a=>a.id!=='priest'&&!a.dead)?.id||'priest'
  g.scene.run([[id,n[2]],[id,n[3]]],[],()=>{if(!f['read'+i]){f['read'+i]=true;remember(g,n[1]+'   /   '+n[2])}})
 }
 function dinner(){
  let r=g.s.last
  const back=[...g.c.party,...g.staff.filter(a=>a.id==='merchant'||a.id==='cook')].map(a=>[a,{x:a.x,z:a.z,yaw:a.yaw}])
  const setTable=seated=>{
   for(let [a,home] of back){
    const seat=a.id==='merchant'?[-5,-10.51,0]:a.id==='cook'?[-7.46,-9.76,Math.PI/2]:HALL.feast[a===g.c.p?'hero':a.id]
    Object.assign(a,seated?{...pos(seat),yaw:seat[2]}:home)
    a.seated=seated;a.speed=0;a.moving=false
    const actor=g.v.actors.get(a.id);if(actor)actor.dir=a.yaw
   }
   g.vx=g.vz=0
  }
  setTable(true)
  const end=r.verdict==='wick'?'I’ll take the names to Wick at first light. Come with me?':'Tomorrow we tell the families at the landing. One door at a time.'
  const rest=r.outcome!=='won'
  const returnLines=rest?[
   ['ranger',r.keepsake?'I’m glad we stopped at the landing, even if we had to turn back.':'I could go down to the first span in the morning. See how high the water is.'],
   ['mage',r.wipes?'I keep seeing all five of us go under. Before we try it again, sleep. Please.':'No heroics before breakfast. That includes you, '+g.c.get('ranger').name+'.','neutral','ranger'],
   ['tank','One more bowl for the road, Mara. We’ll take your lead.']
  ]:[['ranger','The register says North Lock opened an hour early. Someone knew the landing would still be full of people.'],
   ['mage','The lock keeper made two copies of every order. We can check his copy tomorrow.','happy'],['tank',end]]
  g.scene.run([['tank',r.outcome==='won'?r.king?'We rowed home into a king tide. I want to see the bottoms of seven bowls.':'That’s seven. No one starts till Sabine sits down.':'Another tide tomorrow. We’ve come back with the full set of fingers, at least.','happy'],
   ['duelist',g.s.reserve==='duelist'?r.side?'We found Lio’s bell, Sabine. He did sound the warning.':'We couldn’t get the bell, Sabine.':r.side?r.kept?'We found Lio’s bell. I wanted to wait until we were all here.':'He rang the warning, Sabine. And then he laughed. You remember that little snort he made when he was scared?':'We couldn’t get the handbell. I’m sorry, Sabine.','sad'],
   ['merchant',r.side?r.kept?'Let me ring it. Just once.':'He did? Tomorrow I’ll take you to the watch captain. I want him to hear it from you.':'I’m here, '+g.c.get('tank').name+'. Pass me the heel before you bury it in the broth.',r.side?'sad':'happy'],
   ...(r.kept?[['merchant','Oh. That laugh. Even at the end. I wish Mum could have heard that.','happy','duelist','bell']]:[]),
   ...returnLines],
   rest?[
    [g.c.get('ranger').name+', wake me for the first watch. We’ll go together.',()=>{g.s.plans='Scout';remember(g,'Scout the span with '+g.c.get('ranger').name+' before we go back.')}],
    ['We’ll have breakfast here, all of us.',()=>{g.s.plans='Rest';remember(g,'Nobody leaves before breakfast.')}]
   ]:[['I’ll go. You wash up.',()=>{g.s.plans='Wick';remember(g,'At dawn, take the river road to Wick.')}],
    ['Wake me early. We’ll visit the lock keeper first.',()=>{g.s.plans='The locks';remember(g,'At dawn, visit the lock keeper. Take '+g.c.get('ranger').name+' and a copy of the register.')}]],()=>{
     setTable(false);if(r.kept)g.s.heard.rang=true;g.s.heard.dinner=true;sign('The Fifth Table','CHAPTER XI   /   '+(r.outcome==='won'?'COMPLETE':'AT REST'))
   },true)
 }
 function interact(){
  if(g.c.cast||g.c.active||g.y>0||stage||g.privateTalk)return
  if(!g.near){ui.err('Move closer to speak or examine.');return}
  g.near.fn()
 }
 function social(dt){
  let p=g.c.p,t=g.time
  for(let a of g.staff){
   if(a.bench){a.doing='idle';a.yaw=dist(a,p)<3?face(a,p):a.home;continue}
   if(a.seated){a.doing='listen';continue}
   let working=!g.talk||g.talk.speaker!==a.id
   if(!working)continue
   let close=dist(a,p)<2.3
   if(close&&!a.noticed){a.wait=t+1.35;a.noticed=true}
   if(!close)a.noticed=false
   a.doing=a.wait>t&&close?'idle':'work';a.yaw=a.doing==='work'?a.home:face(a,p)
   let [off,period,k]=jobs[a.id],tick=Math.floor((t-off)/period)
   if(a.doing==='work'&&a.work!=null&&a.work!==tick&&dist(a,p)<11)g.audio.play(k,a,a.role==='smith'?.55:.24)
   a.work=tick
  }
  for(let a of g.c.party.slice(1)){
   if(g.talk&&(g.talk.speaker===a.id||g.talk.listener===a.id))continue
   if(visit(g,a,dt))continue
   let partner=g.c.party[a.id==='ranger'?4:a.id==='tank'?2:a.id==='duelist'?1:3]
   if(a.seated){a.doing='listen';continue}
   let interested=dist(a,p)<2.2
   if(t>a.clock){a.lookUntil=t+1.6+a.phase*1.8;a.clock=t+6+a.phase*7}
   a.yaw=interested?face(a,p):a.lookUntil>t?face(a,partner):a.home
   a.doing=g.s.ending?'rest':a.lookUntil>t?(a.phase>.5?'talk':'listen'):'idle'
  }
  if(greeting&&!g.talk&&!g.menu){greeting.left-=dt;if(greeting.left<=0){g.ui.bark(g.c.get(greeting.actor).name,greeting.words);greeting=null}}
 }
 function begin(name){
  let c=g.c,p=c.p
  if(c.cast||p.moving&&g.y)return
  g.release();p.moving=false;p.speed=0;g.vx=g.vz=0
  let next=name==='patrol';stage={name,until:g.time+(next?1.45:2.1)}
  c.approach('duelist',g.w.constrain(p.x+1,p.z-1.62))
  if(next)c.approach('tank',g.w.constrain(p.x-1,p.z-1.55))
 }
 function update(dt){
  let s=g.s,c=g.c,p=c.p,f=s.flags
  if(g.hall&&!g.menu)social(dt)
  if(!g.hall&&g.staff[0]){let a=g.staff[0],close=dist(a,p)<4;a.yaw=close?face(a,p):DUNGEON.shop[2];a.doing=close?'idle':'work'}
  if(g.talk){g.scene.update(dt);return}
  if(g.menu||c.wiped)return
  if(g.privateTalk){meet(g);return}
  if(g.due&&g.time>g.due&&save())g.due=0
  if(!g.hall&&!c.active){
   if(!stage&&!c.party.some(a=>a.dead)){
    if(!f.choice&&p.z<=-56.5)begin('patrol')
    else if(f.pending&&!c.cast)begin('aftermath')
   }
   if(stage&&g.time>=stage.until){
    let name=stage.name;stage=null
    if(name==='aftermath'){f.pending=false;c.approach('duelist',null)}
    script[name]()
   }
  }
  selectNear()
 }
 function render(){
  const root=byId('markers')
  let visible=0
  if(!g.menu&&!g.talk&&!g.c.active)for(let q of bag){
   let a=q.a;if(a.item&&q===g.near)continue;if(q.d>(q.colour==='quest'?27:g.hall?16:9)||q.d<1)continue
   let p=g.v.project(a.x,a.item?1.7:a.npc||a.friendly?(heights[a.id]||2.06):2.36,a.z);if(!p||p.y<91*g.scale||p.y>innerHeight*.74||p.x<343*g.scale&&p.y<185*g.scale)continue
   let el=markers[visible++]??=element('sign',root)
   set(el,(q.colour==='quest'?'✦ ':'')+q.name)
   el.className='sign '+q.colour+(q===g.near?' close':'')
   el.style.left=p.x/g.scale+'px';el.style.top=p.y/g.scale+'px'
  }
  for(let j=visible;j<markers.length;j++)markers[j].style.top='-120px'
 }
 const heights={tank:2.21,mage:2.08}
 function barrier(x,z){
  if(g.hall)return
  const c=g.c
  const pack=[0,1,3,4,5,6,7].find(i=>!c.cleared.has(i))
  if(pack!=null){
   let fence=DUNGEON.packs[pack][1]-(pack===1&&!g.s.flags.choice?-18:10)
   if(z<fence){z=fence;ui.err(pack===1&&!g.s.flags.choice?'Recall everyone before the patrol.':'Clear this court to open the next crossing.')}
   if(pack===1&&x>11){x=11;ui.err('Clear the Ropewalk before crossing.')}
  }
  return g.w.constrain(x,z)
 }
 Object.assign(g,{save,travel,event,arrive,objective,interact,render,update,barrier,sign,stats:()=>stats(g.s),staged:()=>!!g.traveling||!!stage||!!g.privateTalk})
}
