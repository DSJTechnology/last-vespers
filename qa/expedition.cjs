const {open}=require('./open.cjs'),fs=require('fs'),{read,fight,concise}=require('./healer.cjs')
const [tag,build,mode='support',profile='trip-'+tag]=process.argv.slice(2)
const named=mode.includes('orders'),rush=mode.includes('rush'),dir='review/'+tag
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const started=Date.now(),{p,app}=await open(build,profile)
 const measure=process.env.PERF?await require('./measure.cjs').measure(app,p,started,dir+'/performance.json'):null
 let steps=0,shot=0,rec
 const key=k=>p.keyboard.press(k),wait=n=>p.waitForTimeout(n),now=()=>new Date().toISOString()
 const log=(...args)=>{console.log(...args);fs.appendFileSync(dir+'/log.txt',[now(),...args.map(a=>typeof a==='string'?a:JSON.stringify(a))].join(' ')+'\n')}
 const photo=async name=>{await p.screenshot({path:dir+'/'+name+'.jpg',quality:91,scale:'css'})}
 const observe=()=>p.evaluate(()=>{
  const label=s=>(document.querySelector(s)?.innerText||'').replace(/\s+/g,' ').trim()
  const heading=label('.way span'),angle=document.querySelector('.way i')?.style?.transform
  const d=Number(heading.match(/(\d+)\s*m$/)?.[1])
  const options=[...document.querySelectorAll('.options button')].map(a=>a.innerText)
  return {heading,angle:((parseFloat(angle?.slice(7))%360+540)%360)-180,d,near:label('#near'),goal:label('#mission'),speaker:label('.speaker'),line:label('.lineText'),options,menu:label('#menu').slice(0,60),denial:label('#denial'),talk:label('#talkback')}
 })
 const move=async (keys,n)=>{for(let k of keys)await p.keyboard.down(k);await wait(n);for(let k of keys)await p.keyboard.up(k);await wait(90)}
 async function speak(){
  await wait(390)
  for(let i=0;i<26;i++){
   let s=await observe()
   if(!s.speaker)return
   if(/^Reveal/i.test(s.options[0])){await wait(+process.env.LINE||1420);s=await observe();if(/^Reveal/i.test(s.options[0]))await key('Space');await wait(145)}
   s=await observe()
   log('dialogue',s.speaker,s.line,s.options)
   if(process.env.SHOTS||i===0||s.options.length>1||i===2)await photo('conversation'+(++shot))
   if(s.options.length>1){
    let choices=[/I was counting/,/I’ve had to choose/,/Five people/,/the canaries/,/Why does it have/,named?/Bram goes first/:/back you/,process.env.KING?/King tide/:/Open the door|Go out together/,/Give me the mitten/,/What can you hear|How long do we/,rush?/Go on, Ness/:named?/Ione, silence/:/Nessa, hold/,named?/find out what/:/take him home|If we find his bell/,named?/Open the bell/:/Wrap it in/,named?/stays between/:/Tell Wick/,named?/Wake me/:/wash up/,/Sit with me/,/join us tonight|sit with me another/,/need from us/,/names together/,/Tell me/,/call for you/,/Take a loaf/,/Take a full/]
    let ix=choices.map(re=>s.options.findIndex(o=>re.test(o))).find(n=>n>=0)
    if(process.env.DECIDE){
     let file=dir+'/response-'+shot+'.txt'
     log('awaiting',file)
     while(!fs.existsSync(file))await wait(300)
     ix=Number(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'').trim())-1
     if(!Number.isInteger(ix)||!s.options[ix])throw Error('Invalid choice '+ix)
    }
    if(ix==null)throw Error('Unknown response '+s.options)
    log('pick',s.options[ix]);await wait(670);await key(String(ix+1))
   }else {await wait(480);await key('Space')}
   await wait(180)
  }
  throw Error('Dialogue limit')
 }
 async function pin(re){
  for(let j=0;j<19;j++){
   const s=await observe()
   if(re.test(s.heading))return s
   if(s.menu||s.speaker||!s.heading)throw Error('No compass '+JSON.stringify(s))
   await key('m');await wait(130)
  }
  throw Error('No marker '+re)
 }
 async function walk(re,near,limit=90){
  let a=await pin(re),stuck=0,dist=1000
  log('destination',a)
  for(let n=1;n<=limit;n++){
   const s=await observe()
   if(s.menu){log('resuming',s.menu);await key('Escape');await wait(280);continue}
   if(s.speaker)return 'talk'
   if(near?.test(s.near))return 'arrived'
   if((await read(p)).active)return 'fight'
   if(!s.heading||!re.test(s.heading)){log('transition',s);await wait(500);continue}
   if(s.d===dist)stuck++;else stuck=0
   if(stuck>=7||s.d===0){log('blocked',s);break}
   dist=s.d
   const path=['w','wd','d','ds','s','as','a','aw'][(Math.round(s.angle/45)+16)%8]
   if(!(n%8))log('passing',s.heading,s.angle,path,s.near,s.denial)
   if(process.env.CENTER&&Math.abs(s.angle)>34&&dist>6&&stuck<2){await key('z');await wait(410);continue}
   if(!path)throw Error('bearing '+JSON.stringify(s))
   await move(path,dist>5?445:dist>=3?250:135)
  }
  throw Error('navigation at '+JSON.stringify(await observe()))
 }
 async function visit(re,near){
  let outcome=await walk(re,near);log('arrived',outcome,await observe());await photo('visit'+(++shot))
  if(outcome==='arrived'){
    if(/Lift the little/.test(String(near))&&process.env.WARD){
      const state=await read(p)
      await p.mouse.move(state.safe.x,state.safe.y);await key('F2');await wait(130);await key('4');await wait(770)
      log('ward before', (await read(p)).team.map(a=>[a.name,a.status]));await photo('ward-before')
    }
    if(/Lift the little/.test(String(near))&&process.env.BELLCOPY){
      await key('Control+F5');await wait(320)
      let src='qa/profiles/'+profile+'/FifthTable/manual.json'
      let target='qa/profiles/chapel-'+tag+'/FifthTable'
      fs.mkdirSync(target,{recursive:true})
      fs.copyFileSync(src,target+'/journey.json',fs.constants.COPYFILE_EXCL)
    }
    await key('e')
   }
  else if(outcome!=='talk')throw Error('unexpected fight')
  await speak();await wait(500)
 }
 async function rest(){
  let s=await read(p)
  if(!s.visible||s.active||s.defeat)return
  if(s.cast){await wait(s.remaining*1000+440);s=await read(p);if(!s.visible)return}
  for(let a of s.team.filter(a=>a.fallen)){
   await p.mouse.move(a.x,a.y);await key('r');await wait(730);await photo('calling-'+a.name);await wait(2600);await photo('risen-'+a.name);log('recalled',a.name,concise(await read(p)))
  }
  s=await read(p);if(!s.visible)return
  await p.mouse.move(s.safe.x,s.safe.y)
  if(s.team.filter(a=>a.loss>=21).length>=2){await key('g');await wait(3250)}
  if(s.maxMana-s.mana>100&&s.items.find(i=>i.key==='V')?.count!=='0'){
   await wait(1040);await key('v');await wait(8300)
   let ending=await read(p)
   if(ending.visible&&ending.maxMana-ending.mana>100)log('flask did not complete',ending.denial,ending.cast)
  }
  s=await read(p)
  if(s.visible)log('recovered',concise(s),s.denial,s.items)
 }
 const tried=new Set()
 async function battle(name){
  const passive=process.env.NEGLECT&&['gate','patrol'].includes(name)&&!tried.has(name)
  tried.add(name)
  if(passive&&name==='patrol')name='trial'
  let idx=0,seen=new Set()
  log('fighting',name)
  const r=await fight(p,{passive,orders:named&&!passive,who:name==='patrol'?'Ione':'Nessa',order:name==='patrol'?'Interrupt':'Focus fire',output:dir+'/'+name+'.json',onWheel:()=>photo(name+'-wheel'),onEvent:async e=>{
   if(e.type==='order'||e.type==='fall')log(e)
   if(e.type==='fall')await photo(name+'-'+e.name+'-down')
   if(e.type!=='hud')return
   let label=e.hazard?'danger':e.enemy.includes('III')?'third':e.enemy.includes(' II')?'second':e.cast.includes('Choir')?'choir':e.ms>800?'early':null
   if(label&&!seen.has(label)){seen.add(label);await photo(name+'-'+label)}
  }})
  log('resolved',name,r.result,r.end,'seconds',r.seconds,'falls',r.falls,'mana low',r.minMana,'casts',r.confirmed,'dodges',r.dodges.length)
  await photo(name+'-end')
  if(r.result==='wipe'){await key('e');await wait(1800);log('rally',await observe(),concise(await read(p)));await photo(name+'-rally');return 'wipe'}
  if(r.result==='timeout'||r.result==='not started')throw Error('fight '+r.result)
  await wait(240);return 'clear'
 }
 try{
  if(process.env.FILM)rec=await require('./record.cjs').record(app,p,dir+'/live.webm')
  await wait(2950);log('start',build,mode,await observe());await photo('start'+(process.env.RESUME||''))
  if(process.env.MAP){await key('n');await wait(450);await photo('map');await key('Escape');await wait(390)}
  if(process.env.ALTAR){await visit(/Handbell/,/Lift the little/);if(process.env.WARD){log('ward after',(await read(p)).team.map(a=>[a.name,a.status]));await photo('ward-after')};await wait(1950);await photo('empty');return}
  if(!process.env.RESUME){
   if(!process.env.REPEAT)await visit(/Nessa/,/Nessa/)
   if(process.env.SOCIAL){
    for(let re of [/Sabine/,/Bram/,/Kit/,/Ione/,/Odel/])await visit(re,re)
   }
   await visit(/Brass doors/,/expedition/)
   await wait(2500)
  }
  const route=[['gate',/First Bell/],['patrol',/Ropewalk/],['chapel',/Chapel/],['steps',/Choir Steps/],['warden',/Warden/],['kilns',/Kilns/],['court',/Last Court/],['sovereign',/Sovereign/]]
  let retry=false
  for(let i=Number(process.env.RESUME||0);i<route.length;i++){
   let [name,re]=route[i]
   if(i===2&&mode.includes('skip'))continue
   if(!process.env.SKIPREST)await rest()
   if(!retry&&process.env.QUIET&&[1,3,4,6].includes(i)&&i!==Number(process.env.ALREADY)){
    await key(({1:'F2',3:'F3',4:'F4',6:'F5'})[i]);await wait(200);await key('k');await wait(350)
    let beginning=Date.now()
    while(!(await observe()).speaker&&Date.now()-beginning<5100)await wait(190)
    if((await observe()).speaker)await speak();else log('no aside',await observe())
    await key('F2');await wait(170)
   }
   if(i===3&&process.env.MAP){await key('n');await wait(550);await photo('lower-map');await key('Escape');await wait(400)}
   let outcome=await walk(re)
   if(outcome==='talk'){
    await speak();await wait(380)
    if(!(await read(p)).active)outcome=await walk(re)
   }
   if(process.env.CENTER){await key('z');await wait(400)}
   if(await battle(name)==='wipe'){i--;retry=true;continue}
   retry=false
   if([1,2,7].includes(i)&&(await read(p)).team?.some(a=>a.fallen))await rest()
   if(i===1){
    await wait(4500);await speak();await wait(800)
   }
   if(process.env.LOOT&&i!==2){
    let st=await read(p);if(st.cast)await wait(st.remaining*1000+360)
    if(!/Loot/.test((await observe()).near))await walk(/Loot ·/,/Loot/,35)
    await wait(1150);await photo(name+'-chest');await key('e');await wait(460);await photo(name+'-loot')
    const take=p.locator('[data-pick="take"]')
    if(await take.isVisible()){log('claim',name,await p.locator('.spoils h1').innerText());await take.click();await wait(410)}
    else throw Error('No chest '+JSON.stringify(await observe()))
   }
   if(process.env.RESTSHOTS&&i===0){
    await key('j');await wait(450);await photo('ledger-gate');await key('Escape')
   }
   if(i===2)await visit(/Handbell/,/Lift the little/)
   if(i===3&&mode.includes('ferry')){
    for(let mark of [/buckle/,/mitten/,/oar/])await visit(mark,/Examine/)
   }
   if(i===3&&process.env.SHOP){
    await walk(/Vale/,/Buy and sell/);await photo('trader');await key('e');await wait(350)
    for(let x of ['pickdrink','more','pay'])await p.locator('[data-pick="'+x+'"]').click({timeout:3000})
    await photo('market');log('restock',await p.locator('.book footer').innerText());await key('Escape')
   }
   if(process.env.STOP===name)break
  }
  if(!process.env.STOP){
   if(!process.env.SUPPER){await visit(/Way home/,/Follow the light/);await wait(4300);await photo('home')}
   if(process.env.SUPPER!=='done'){await visit(/Supper/,/Sit down/);await wait(2400);await photo('complete')}
   await visit(/Nessa/,/Nessa/)
   if(process.env.REUNION){await visit(/Sabine/,/Sabine/);await visit(/Bram/,/Bram/);await visit(/Kit/,/Kit/);await visit(/Ione/,/Ione/)}
   await key('j');await wait(680);await photo('memories');const history=await p.locator('#menu main').innerText();await key('Escape')
   if(process.env.SAVECHECK){
    await key('Control+F5');await wait(660);await key('F9');await p.locator('[data-pick="yes"]').click({timeout:3000});await wait(1700);await key('j');await wait(580)
    const loaded=await p.locator('#menu main').innerText()
    log('memory check',history===loaded,{history,loaded});await photo('reloaded');await key('Escape')
    await key('i');await wait(450);await photo('fullbag');await key('Escape')
   }
   await wait(1150);log('finish',await observe(),concise(await read(p)))
  }
 }catch(e){log(String(e),e.stack,await observe());await photo('trouble'+Date.now());process.exitCode=1}
 finally{try{if(measure)await measure();if(rec)await rec()}finally{await app.close()}}
})()

