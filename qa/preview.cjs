// Isolated art blocking ONLY. No save files and no gameplay evidence.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path')
const [tag,mode='altar',opt='2']=process.argv.slice(2),dir='review/'+tag
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const {journey}=await import('../src/estate.js')
 const start=journey()
 Object.assign(start,{zone:'dungeon',x:53.65,z:-76,yaw:1.571,runs:1,cleared:[0,1,2],flags:{choice:'control'}})
 if(mode==='hands')Object.assign(start,{x:0,z:-25,yaw:0,cleared:[0],flags:{}})
 if(mode==='steps')Object.assign(start,{x:0,z:-104,yaw:0})
 if(mode==='seats')Object.assign(start,{zone:'hall',ending:true,last:{outcome:opt==='3'?'returned':'won',falls:[],side:opt!=='3',kept:opt==='1'},x:-5,z:-7.9,yaw:0})
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--autoplay-policy=no-user-gesture-required']})
 try{
  const p=await browser.newPage({viewport:{width:1440,height:810}})
  p.on('pageerror',e=>console.error(e.stack))
  await p.route('**/*',r=>{
   const f=new URL(r.request().url()),local=path.resolve('app','.'+f.pathname)
   return f.host==='review.invalid'&&local.startsWith(path.resolve('app')+path.sep)&&fs.existsSync(local)?r.fulfill({path:local}):r.abort()
  })
  await p.addInitScript(data=>{window.ledger={read:k=>k==='journey'?data:null,write:()=>true,display:()=>{}}},start)
  await p.goto('http://review.invalid/index.html'); const wait=ms=>p.waitForTimeout(ms)
  const key=async k=>{await p.keyboard.press(k);await wait(130)}
  const shot=async k=>p.screenshot({path:dir+'/'+k+'.jpg',quality:91})
  await wait(2800);await shot('approach')
  await key(mode==='hands'?'k':'e')
  await p.locator('.speaker').waitFor({state:'visible',timeout:6800})
  for(let i=0;i<12;i++){
    if(mode==='seats'&&i===3&&opt==='1'){await wait(90);await shot('ring')}
    await wait(i===0&&mode==='hands'?1310:mode==='seats'?1080:730)
    if(!await p.locator('.speaker').count())break
    if(await p.getByText(/Reveal/).count())await key('Space')
    let text=await p.locator('#scene').innerText()
    console.log(i,text.slice(0,69).replaceAll('\n',' '));await shot('line'+i)
    const n=await p.locator('.options button').count()
    if(n>1)await key(String(Math.min(n,+opt)));else await key('Space')
  }
  await wait(420);await shot('back')
 }finally{await browser.close()}
})()
