module.exports=async({p,shoot,key,step,click,drag,mode,wait,dir})=>{
 const assert=require('node:assert/strict'),sel=id=>'[data-pick="'+id+'"]'
 const text=()=>p.locator('#menu').innerText()
 if(mode==='drag'){
  await key('i');await shoot('bag')
  await drag(sel('bag0'),sel('eq1'));await shoot('reject');assert.match(await text(),/goes in the hands/)
  await drag(sel('bag0'),sel('who2'));await shoot('worn');assert.match(await text(),/Nessa equipped/)
  await drag(sel('eq2'),'.space');await shoot('stash')
  await drag(sel('bag1'),sel('eq2'));await shoot('fitted');assert.match(await text(),/Nessa equipped/)
  await p.locator('#owner').selectOption('tank');await wait(160);await drag(sel('bag2'),sel('eq2'));await shoot('exchange')
  await key('b');await shoot('prayers')
  await drag(sel('pickbell'),sel('slot7'));await shoot('hush')
  await drag(sel('slot7'),sel('slot0'));await shoot('swap');assert.match(await p.locator(sel('slot0')).innerText(),/Hush/)
  await key('Escape');await p.keyboard.down('Shift');await p.locator('[data-slot="0"]').click();await p.keyboard.up('Shift');await wait(260);await shoot('bind');await key('f');await shoot('rebound');assert.match(await text(),/bound to F/)
  await key('Escape');await key('Control+F5');await wait(220);await key('F9');await click('yes');await wait(950);await key('b');await shoot('loaded');assert.match(await p.locator(sel('slot0')).innerText(),/F · Hush/)
 }
}
const tests=module.exports
module.exports=async ctx=>{
 const {mode,p,shoot,key,step,wait,click,dir}=ctx
 if(mode!=='field'&&mode!=='chest')return tests(ctx)
 const {fight,read}=require('./healer.cjs'), assert=require('assert/strict')
 const cmd=async k=>{await p.locator('[data-cmd="'+k+'"]').click({timeout:2000});await wait(160)}
 const foe=()=>p.locator('.foeName').first()
 if(mode==='field'){
 await step('w',1680)
 await key('F5');await foe().click({timeout:1400});await cmd('special');await shoot('watch')
 await key('F2');await cmd('move');await p.mouse.click(591,401);await wait(350);await shoot('move')
 await key('F3');await cmd('special');await step('w',1630);await key('F2');await wait(460);await shoot('battle')
 await foe().click({button:'middle',timeout:1200});await wait(290);await p.locator('#enemy .foebuffs .status').first().hover({timeout:1500}).catch(()=>{});await shoot('mark')
 await foe().click({button:'right',timeout:1400});await wait(350);await shoot('wand')
 const res=await fight(p,{output:dir+'/gate.json'})
 console.log(res.result,res.seconds,res.confirmed);await wait(1450);await shoot('fallen')
 }
 await wait(800)
 for(let i=0;i<32;i++){
  const n=await p.locator('#near').innerText()
  if(n.includes('Loot'))break
  const mark=await p.locator('.way span').innerText()
  if(!/Loot/.test(mark)){await key('m',110);continue}
  const a=await p.locator('.way i').evaluate(e=>parseFloat(e.style.transform.slice(7)))
  await step(['w','wd','d','ds','s','as','a','aw'][(Math.round(a/45)+16)%8],290)
 }
 await shoot('found');await key('e');await shoot('loot');await click('who1');await click('wear');await key('i');await click('who1');await shoot('equipped');await key('Escape')
 await key('v',2200);await shoot('rest');await wait(6100);await shoot('recovered')
 await key('g',1300);await shoot('bread')
}
const field=module.exports
module.exports=async ctx=>{
 const {p,key,step,click,mode,wait,shoot}=ctx
 if(mode!=='rooms'&&mode!=='shop')return field(ctx)
 const assert=require('assert/strict')
 const near=()=>p.locator('#near').innerText()
 async function go(re,dest,center=true){
  for(let j=0;j<23;j++){
   if(re.test(await p.locator('.way span').innerText()))break
   await key('m',100)
  }
  if(center)await key('z',420)
  for(let j=0;j<48;j++){
   if(dest.test(await near()))return
   const [d,a]=await p.evaluate(()=>[Number(document.querySelector('.way span').innerText.match(/(\d+)\s*m$/)[1]),parseFloat(document.querySelector('.way i').style.transform.slice(7))])
   let path=['w','wd','d','ds','s','as','a','aw'][(Math.round(a/45)+16)%8]
   await step(path,d>5?455:d>=3?275:130)
  }
  throw Error('could not walk to '+re+' '+await near())
 }
 if(mode==='shop'){
  await go(/Vale/,/Buy and sell/);await shoot('stall');await key('e');await shoot('shop');await click('pickdrink');await click('more');await click('pay');await shoot('paid');return
 }
 await key('n');await shoot('chart');await key('Escape')
 await go(/Mara’s room/,/full rest/);await shoot('room');await key('e');await key('Space');await shoot('sleep');await key('1',2900);await shoot('awake')
 await go(/Perrin/,/Change party/);await shoot('yard');await key('e');await key('Space');await shoot('recruit');await key('3',1500);await shoot('picked')
 await key('j');await shoot('trust');assert.match(await p.locator('#menu').innerText(),/Perrin/);await key('Escape');await key('Control+F5')
 await key('F9');await click('yes');await wait(1500);await key('i');await click('who3');await shoot('newGear');assert.match(await p.locator('#menu').innerText(),/Perrin/);await key('Escape')
 await key('e');await key('Space');await shoot('dismiss');await key('1',1350);await shoot('returned')
 await key('j');await shoot('trustAfter')
}

const home=module.exports
module.exports=async ctx=>{
 const {p,key,step,click,mode,wait,shoot}=ctx
 if(mode!=='map')return home(ctx)
 const assert=require('assert/strict')
 await key('Escape');await click('navoptions');await click('optminimap');await shoot('option')
 await key('Escape');await wait(300);await shoot('chart')
 await step('w',1130);await shoot('explore')
 await p.mouse.click(370,376);await wait(240);await shoot('clear')
 assert.ok(!await p.locator('#focus').isVisible())
 await key('F3');await key('Tab');await shoot('dual')
 await key('h');await shoot('instructions');await key('Escape');await key('b');await shoot('book')
}

