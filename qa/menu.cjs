const {open}=require('./open.cjs'),fs=require('fs')
;(async()=>{
 const [tag='shops',build='app']=process.argv.slice(2),profile='walk-'+tag,{p,app}=await open(build,profile)
 let dir='review/'+tag;fs.mkdirSync(dir,{recursive:true})
 const wait=ms=>p.waitForTimeout(ms),key=async k=>{await p.keyboard.press(k);await wait(125)},walk=async(keys,ms)=>{for(const k of keys)await p.keyboard.down(k);await wait(ms);for(const k of keys)await p.keyboard.up(k);await wait(150)}
 const start=Date.now(),trace=[]
 async function sample(name){
  let s=await p.evaluate(()=>['menu','near','letters','denial','talkback'].map(id=>document.getElementById(id)?.innerText.replace(/\s+/g,' ')))
  trace.push({name,t:Date.now()-start,s});console.log(name,s.filter(Boolean).join(' | ').slice(-210))
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:91,scale:'css'})
 }
 let click=async id=>{await p.locator('[data-pick="'+id+'"]').click({timeout:2500});await wait(130)}
 try{
  await wait(2050);await key('i');await sample('bag');await click('who2');await click('equip');await sample('equipped')
  await key('b');await sample('spells');await click('slot7');await click('pickbell');await click('assign');await click('bind');await key('f');await sample('key')
  await key('l');await sample('talent');await click('gift1');await sample('learned');await key('j');await sample('journal')
  await key('h');await sample('keys');await click('navoptions');await sample('options')
  await click('navpause');await click('write');await sample('save');await key('Escape')
  await walk('w',1140);await walk('d',1010);await sample('counter');await key('e');await wait(1010);await sample('merchant')
  await key('Space');await key('1');await sample('shop');await click('pickdrink');await click('more');await click('pay');await sample('purchase')
  await click('pickblue');await sample('comparison');await click('pay');await sample('bought');await click('pickmantle');await sample('short');await click('sell');await click('pick0');await click('pay');await sample('sold');await click('buy');await key('Escape');await key('i');await sample('inventory')
  await key('Escape');await key('F9');await click('yes');await wait(1000);await key('i');await sample('restored')
 }finally{fs.writeFileSync(dir+'/trace.json',JSON.stringify(trace,null,2));await app.close()}
})()
