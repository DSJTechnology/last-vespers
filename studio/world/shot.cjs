const {chromium}=require('playwright'), build=require('esbuild'), fs=require('node:fs'), path=require('node:path')
const dest=path.resolve(__dirname,'../../review/refit/world')
const content=build.buildSync({entryPoints:[path.resolve(__dirname,'shot.js')],write:false,bundle:true,format:'iife'}).outputFiles[0].text
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--enable-gpu']})
 try{
 const page=await browser.newPage({viewport:{width:1600,height:900}})
 page.on('console',s=>console.log(s.text()));page.on('pageerror',e=>console.log(e))
 await page.setContent('<body style="margin:0"></body>')
 await page.addScriptTag({content})
 for(let a of JSON.parse(process.argv[2]??fs.readFileSync(path.join(__dirname,'refit.json'),'utf8'))){
   let name=a.shift();console.log(name)
   let bytes=await page.evaluate(args=>window.capture(...args),a)
   fs.writeFileSync(path.join(dest,name+'.png'),Buffer.from(bytes.split(',')[1],'base64'))
 }
 }finally{await browser.close()}
})()
