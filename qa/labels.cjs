// Isolated UI stress test, never starts the game. Place two to four threats and all
// four allies at progressively tighter projected screen positions.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),esbuild=require('esbuild')
const dir='review/refit/labels';fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']})
 try{
  const p=await browser.newPage()
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),b=path.resolve('app','.'+u.pathname)
   if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><link href="style.css" rel="stylesheet"><main id="screen"><div id="play"></div></main>'})
   return b.startsWith(path.resolve('app')+path.sep)&&fs.existsSync(b)?r.fulfill({path:b}):r.abort()
  })
  await p.goto('http://layout.invalid/')
  await p.addScriptTag({content:esbuild.buildSync({entryPoints:['src/field.js'],globalName:'Field',format:'iife',write:false,bundle:true}).outputFiles[0].text})
  const all=[]
  for(const [width,height] of [[1440,810],[1024,600],[1920,1080],[2560,1080]]){
   await p.setViewportSize({width,height})
   const stats=await p.evaluate(async()=>{
    await document.fonts.load('bold 16px Quill')
    const scale=Math.min(innerWidth/1440,innerHeight/810),root=document.getElementById('screen')
    Object.assign(root.style,{width:innerWidth/scale+'px',height:innerHeight/scale+'px',transform:'scale('+scale+')'})
    root.innerHTML='<div id="play"></div>'
    const party=['Mara','Bram','Nessa','Kit','Ione'].map((name,i)=>({name,id:i,friendly:true,x:i,action:i?{name:['','Shield edge','Red Thread','Long shot','Still Tongue'][i],target:6,windup:2,t:1}:null}))
    const enemies=['Bell Knight','Salt Cantor','Flood Shade','Kiln Breaker'].map((name,i)=>({name,x:i+5,id:i+5,active:true,hp:100,maxHp:200,action:{name:'Salt lance',target:2,windup:3,t:.4,interruptible:true}}))
    let dist=1,dy=0
    const c={p:party[0],enemies,party,active:true,get:id=>[...party,...enemies][id]}
    const g={c,scale,time:1,settings:{},v:{project:(x,h)=>({x:innerWidth/2+scale*dist*[0,-29,49,123,-207,-7,25,-64,79][x],y:scale*(201+dy-20*(h-1.8))})}}
    const bar=Field.field(g);bar.mount(root)
    let trials=0,missing=0,overlap=0,maxShift=0
    for(let n=4;n>=2;n--){
     c.enemies=enemies.slice(0,n)
     for(dist of [0,.12,.3,.7,1,1.32])for(dy of [61,30,9,-5,-22]){
      trials++
      bar.draw(c.enemies[0],null)
      const nodes=[...document.querySelectorAll('.unitName:not([hidden])')],boxes=nodes.map(e=>e.getBoundingClientRect())
      missing+=4+n-boxes.length
      for(let [i,a] of boxes.entries()){
       maxShift=Math.max(maxShift,parseFloat(nodes[i].style.getPropertyValue('--stem')))
       for(let b of boxes.slice(i+1))if(b.left<a.right&&b.right>a.left&&a.bottom>b.top&&a.top<b.bottom)overlap++
      }
     }
    }
    return {trials,missing,overlap,maxShift}
   })
   all.push({width,height,...stats})
  }
  console.log(all);fs.writeFileSync(dir+'/layout.json',JSON.stringify(all,null,2))
  if(all.some(r=>r.missing||r.overlap))process.exitCode=1
 }finally{await browser.close()}
})()
