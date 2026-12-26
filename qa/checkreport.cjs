const {chromium}=require('playwright'),{pathToFileURL,fileURLToPath}=require('url'),path=require('path'),fs=require('fs')
async function audit(file,name){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const misses=[]
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900}})
  p.on('requestfailed',r=>{if(!/media/i.test(r.resourceType()))misses.push([r.url(),r.failure().errorText])})
  p.on('pageerror',e=>misses.push(String(e)))
  await p.goto(pathToFileURL(path.resolve(file)).href)
  await p.evaluate(async()=>{await document.fonts.ready;for(let i of document.images)i.loading='eager';await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))})
  let r=await p.evaluate(()=>{
   const links=Array.from(document.querySelectorAll('a[href],img[src],video[src],source[src],audio[src]')).map(a=>a.href||a.src)
   return {title:document.title,images:document.images.length,broken:[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src),links,overflow:document.documentElement.scrollWidth>innerWidth}
  })
  const target=r.links.filter(l=>l.startsWith('file:')).map(fileURLToPath)
  misses.push(...target.filter(f=>!fs.existsSync(f)),...r.broken);r.links=r.links.length;r.missing=misses
  await p.screenshot({path:'review/'+name+'.jpg',quality:90})
  if(name.startsWith('guide')){await p.locator('table').last().scrollIntoViewIfNeeded();await p.screenshot({path:'review/'+name+'-table.jpg',quality:90})}
  fs.writeFileSync('review/'+name+'.json',JSON.stringify(r,null,2))
  console.log(r)
  if(misses.length||r.overflow)process.exitCode=1
 }finally{await browser.close()}
}
audit(process.argv[2],process.argv[3])
