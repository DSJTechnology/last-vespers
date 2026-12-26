import {chromium} from 'playwright';
import {build} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const out=path.resolve('review/cast',process.argv[3]||'performance01');
fs.mkdirSync(out,{recursive:true});
const b=await build({entryPoints:['studio/cast/play.js'],bundle:true,format:'iife',write:false});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--use-angle=d3d11','--ignore-gpu-blocklist']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.on('pageerror',e=>console.log('ERROR',e));page.on('console',x=>console.log(x.text()));
 await page.addScriptTag({content:b.outputFiles[0].text});
 for(const sc of (process.argv[2]||'defense,flurry,bow,prayer,stride,conversation').split(',')){
   await page.evaluate(sc=>window.setup(sc),sc);
   await page.keyboard.press('Space');await page.waitForFunction(()=>window.finished);
   const result=await page.evaluate(()=>window.result);
   console.log(sc,result.frames.length,result.trace.filter(k=>k.step));
   fs.writeFileSync(path.join(out,sc+'.webm'),Buffer.from(result.video,'base64'));
   fs.writeFileSync(path.join(out,sc+'.json'),JSON.stringify(result.trace,null,2));
   for(let i=0;i<result.frames.length;i++)fs.writeFileSync(path.join(out,sc+i+'.jpg'),Buffer.from(result.frames[i],'base64'));
   execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',sc+'%d.jpg','-vf','scale=400:225,tile=4x'+Math.ceil(result.frames.length/4),'-frames:v','1',sc+'.png'],{cwd:out,windowsHide:true});
 }
}finally{await browser.close()}
