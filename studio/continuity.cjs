// Offline story state test. Run from project root with node studio/continuity.cjs.
// Use the same chapter, interaction, script, scene and state handlers as the build.
// Substitute only positions, collision, drawing, sound, combat and file storage.
const assert=require('node:assert/strict'),esbuild=require('esbuild')
const code=esbuild.buildSync({
 stdin:{contents:['story','watch','house','estate','chapter','ferry','util','layout'].map(file=>"export * from './src/"+file+".js'").join('\n'),resolveDir:process.cwd()},
 bundle:true,write:false,format:'cjs',platform:'node'
}).outputFiles[0].text
let mod={exports:{}}
const stub=()=>{}
const dom={addEventListener:stub,querySelector(){return {}},replaceChildren:stub,append:stub}
new Function('module','require','document','setTimeout',code)(mod,require,{getElementById:()=>dom,createElement:()=>({})},stub)
const {journey,nextTrip,story,chapter,roster,perrin,callUp,meet,slip,roles,names,npcs,pos,HALL,inventory}=mod.exports
const member=roles.slice(1), results={paths:0,reserve:[],choices:['rush','control','wait','broke'],chapel:['kept','opened','skipped'],returns:['win','withdraw'],lines:0,examples:{}}
function exercise(role,vote,chapel,retreat){
 const s=journey(),barks=[],alerts=[]
 const g={s,time:3,y:0,settings:{cps:0},release:stub,
  ui:{bark:(who,t)=>barks.push(t),err:t=>alerts.push(t),toast:t=>alerts.push(t)},
  v:{actors:new Map(),cam:{position:{clone:stub},quaternion:{clone:stub}}},
  w:{constrain:(x,z)=>({x,z}),cameraLimit:(_,p)=>p},audio:{play:stub}}
 g.people=()=>[...g.c.party,...g.staff]
 g.init=()=>{
  g.hall=s.zone==='hall'
  g.staff=Object.entries(npcs).map(([id,name])=>({id,npc:true,role:id,name,...pos(HALL[id]),yaw:0}))
  if(s.reserve)Object.assign(g.staff.find(a=>a.id==='trainee'),{name:names[roles.indexOf(s.reserve)],bench:s.reserve})
  const party=roles.map((id,i)=>({id,name:id===s.reserve?'Perrin':names[i],reserve:id===s.reserve,role:id,friendly:true,yaw:0,...(i?pos((s.ending&&HALL.home[id])||HALL[id]):pos(HALL.start))}))
  g.c={get:id=>party.find(a=>a.id===id),cancel:stub,blocked:new Set(),cleared:new Set(),approach:stub,pull:stub,ev:stub,equip:stub,party,p:party[0],snap:()=>({party:party.map(({id})=>({id}))})}
  g.arrive()
 }
 chapter(g);g.save=stub;g.travel=stub;g.init()
 const script=story(g),now=id=>g.c.get(id).name
 const text=()=>g.talk.lines.map(line=>line[1]).join(' '),answers=()=>g.talk.options.map(o=>o[0]).join(' ')
 function choose(index=-1){
  let t=g.talk;assert(t)
  for(let [speaker,line] of t.lines){
   assert(g.people().some(a=>a.id===speaker));assert(line&&!/undefined|\bnull\b/.test(line));results.lines++
  }
  while(!t.last)g.scene.advance()
  if(index!==-1)assert(t.options[index])
  else assert.equal(t.options.length,0)
  g.scene.advance(index)
  assert.notEqual(t,g.talk)
 }
 if(role){
  roster(g);choose(member.indexOf(role))
  assert.equal(now(role),'Perrin')
 }
 if(role==='duelist'){perrin(g);choose(0)}
 else {
  script.hall('duelist');choose(0)
  assert(text().includes(now('tank')));assert(answers().includes(now('tank')+' goes first'))
  choose(0);choose()
 }
 assert.equal(s.pledge,'lead')
 nextTrip(g);g.init()
 for(let id of member){
  g.privateTalk={id,until:0};meet(g)
  if(id==='duelist'&&role==='tank')assert(text().includes('Bram onto the ferry'))
  if(id==='tank'&&role==='duelist')assert(answers().includes('Nessa made me start'))
  if(id===role)assert(!/my father|my brother|my sister/i.test(text()))
  choose(id==='tank'&&role!=='tank'?2:0);choose()
 }
 if(vote==='broke')s.trust.duelist=30
 script.patrol();choose(0)
 assert(answers().includes(now('duelist')+', hold. We go when '+now('tank')))
 assert(answers().includes(now('mage')+', silence the singer. '+now('duelist')))
 choose({wait:0,control:1,rush:2,broke:0}[vote]);choose()
 assert.equal(s.flags.choice,vote);assert.equal(s.flags.rush,vote==='broke'||vote==='rush')
 if(retreat){s.flags.failedRope=true;s.flags.firstRopeLoss=['tank','priest'];s.wipes++}
 script.aftermath()
 if(retreat)assert(text().includes(now('tank')+' fell'))
 else if(vote==='control')assert(text().includes(now('mage')+' caught'))
 choose(0);choose();assert(s.journal[0].includes(now('duelist')))
 if(chapel!=='skipped'){
  script.relic()
  if(role==='ranger')assert(text().includes('Tom was Kit’s father'))
  if(role==='duelist')assert(!/my sister/.test(text()))
  const keep=chapel==='kept'
  choose(keep?0:1);choose()
  assert.equal(s.flags.kept,keep);assert(alerts.some(t=>t.startsWith(inventory[keep?'voice':'torch'][0])))
 }
 const item=results.choices.indexOf(vote)%3
 g.c.cleared.add(3)
 const marks=[]
 slip(g,(_,label,visit)=>marks.push(visit))
 assert.equal(marks.length,3)
 for(let i=0;i<3;i++){
  marks[i]()
  if(role==='ranger')assert(text().includes('Kit')&&!text().includes('my father'))
  choose(i===2?item:-1)
 }
 choose();assert.equal(s.flags.keepsake,item+1)
 for(let repeat of [false,true]){
  if(repeat)s.cleared=[]
  g.c.enemies=[{pack:4,x:0,z:0}]
  g.event({type:'victory',pack:4})
 }
 assert.equal(barks.filter(t=>t.includes('prayer inside')).length,1)
 if(retreat){script.door();choose(0)}
 else {
  g.c.party[1].dead=true;script.ending();assert(!g.talk)
  g.c.party[1].dead=false;script.ending();choose(chapel==='skipped'?1:0)
 }
 g.init()
 assert.equal(s.last.reserve,role||undefined)
 assert.equal(s.last.choice,vote)
 roster(g);assert(!answers());choose()
 if(role){perrin(g);assert(!answers());choose()}
 Object.assign(g.c.p,{x:-5,z:-8.65})
 g.update(0);assert.equal(g.near.name,'Supper');g.interact()
 if(chapel==='skipped')assert(text().includes('I’m here, '+now('tank')))
 if(chapel==='kept')assert(text().includes('Let me ring it'))
 if(role&&vote==='control'&&chapel==='kept'&&!retreat)results.examples[role]=text()
 choose(0)
 assert(s.heard.dinner)
 if(role){
  perrin(g);assert(text().includes('dry road'));choose(g.talk.options.length-1)
  assert(!s.reserve)
  script.hall(role)
  if(role==='ranger')assert(text().includes(['buckle','glove','tiller'][item]))
  else assert(text().includes('Perrin'))
  g.scene.stop()
 }
 if(role!=='tank'){
  script.hall('tank')
  if(role==='duelist'&&!retreat&&vote==='rush')assert(text().includes('trusted Perrin'))
  g.scene.stop()
 }
 if(role!=='duelist'){
  script.hall('duelist')
  if(role==='mage'&&vote==='control')assert(text().includes('Perrin stopped'))
  if(vote==='broke')assert(text().includes('tell me to hold'))
  g.scene.stop()
 }
 results.paths++
}
for(let role of [null,...member]){
 results.reserve.push(role)
 for(let vote of results.choices)for(let chapel of results.chapel)for(let retreat of [false,true]){
  try{exercise(role,vote,chapel,retreat)}
  catch(e){console.error({role,vote,chapel,retreat});throw e}
 }
}
console.log(JSON.stringify(results,null,2))
