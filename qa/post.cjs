// Run on a profile that reached the Fifth Table through the expedition.
const {open}=require('./open.cjs'),fs=require('fs')
;(async()=>{
 const [tag,build,profile]=process.argv.slice(2),{p,app}=await open(build,profile)
 const dir='review/'+tag;fs.mkdirSync(dir,{recursive:true})
 const wait=m=>p.waitForTimeout(m),key=async k=>{await p.keyboard.press(k);await wait(190)}
 const pick=async q=>{await p.locator('[data-pick="'+q+'"]').click({timeout:2800});await wait(200)}
 const line=()=>p.evaluate(()=>document.querySelector('#scene').innerText.replace(/\s+/g,' '))
 const trace=[]
 async function snap(name){
  const labels=await p.evaluate(()=>['menu','scene','mission','near','notices','denial'].map(k=>document.getElementById(k).innerText.replace(/\s+/g,' ')))
  trace.push({name,labels});console.log(name,labels[0].slice(-122)||labels[1]||labels[2])
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:92})
 }
 async function walk(query,when){
  for(let j=0;j<20;j++){
   if(query.test(await p.locator('.way span').innerText()))break
   await key('m')
  }
  for(let i=0;i<55;i++){
   let s=await p.evaluate(()=>[document.getElementById('near').innerText,parseFloat(document.querySelector('.way i').style.transform.slice(7))])
   if(when.test(s[0])){await snap('at'+i);await key('e');await wait(580);return}
   let path=['w','wd','d','sd','s','as','a','aw'][(16+Math.round(s[1]/45))%8]
   for(let k of path)await p.keyboard.down(k)
   await wait(275);for(let k of path)await p.keyboard.up(k)
   await wait(135)
  }
  throw Error('Travel failed')
 }
 async function choose(n=1){
  for(let i=0;i<12;i++){
   let s=await line()
   if(!s)return
   if(!/Next|Continue|Reveal/.test(s)){await key(String(n));return}
   if(!/Reveal/.test(s))trace.push({name:'heard',s})
   await key('Space')
  }
 }
 try{
  await wait(3950);await snap('resumed');await key('j');await snap('history');await key('Escape')
  await key('i');await pick('who1');await p.locator('.bagrows button').filter({hasText:'Wardplate'}).click();await snap('compareGear')
  await pick('equip');await snap('fitted');await pick('who2')
  await p.locator('#owner').selectOption('tank');await wait(200);await pick('bag1');await snap('partyGear');await pick('equip');await snap('swapped');await key('Escape')
  await walk(/Sabine/,/Sabine/);await choose();await snap('wares');await pick('pickdrink');await pick('more');await pick('pay');await snap('restock');await key('Escape')
  await key('Control+F5');if(await p.locator('[data-pick="yes"]').isVisible()){await pick('yes');await key('Escape')}await snap('written');await key('j');await snap('before');await key('Escape')
  await walk(/Brass/,/expedition/);await choose(process.env.KING?2:1);await wait(3000);await snap('again');if(process.env.KING){await key('j');await snap('king');await key('Escape');return}
  await key('F9');await snap('load');await pick('yes');await wait(1800);await key('j');await snap('after')
  let prior=trace.find(a=>a.name==='before').labels[0],post=trace.at(-1).labels[0]
  console.log('Journal text identical',prior===post);trace.push({name:'journal equality',same:prior===post})
  await key('i');await pick('who2');await snap('gearAfter');await key('Escape')
 }catch(e){console.error(e);await snap('trouble');process.exitCode=1}
 finally{fs.writeFileSync(dir+'/trace.json',JSON.stringify(trace,null,2));await app.close()}
})()
