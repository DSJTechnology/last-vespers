// Deterministic isolated pose sheets at 60 Hz. No Electron or save access.
import {chromium} from 'playwright';
import {build} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
const batch=process.argv[2];
if(!/^[a-zA-Z0-9-]+$/.test(batch))throw new Error('Use a fresh batch name');
const out=path.resolve('review/refit/cast',batch);
fs.mkdirSync(out,{recursive:true});
const bundle=await build({entryPoints:['studio/cast/refit-view.js'],bundle:true,write:false});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--use-angle=d3d11','--ignore-gpu-blocklist']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.on('pageerror',e=>console.error(e));
 await page.addScriptTag({content:bundle.outputFiles[0].text});
 const selected=process.argv[3]?.split(',')||await page.evaluate(()=>window.scenes);
 for(const key of selected){
  const file=path.join(out,key);
  if(fs.existsSync(file+'.png'))throw new Error('Choose a fresh review batch');
  const result=await page.evaluate(key=>window.study(key),key);
  fs.writeFileSync(file+'.png',Buffer.from(result.strip,'base64'));
  fs.writeFileSync(file+'.json',JSON.stringify(result.track,null,2));
  console.log(key,result.track.length);
 }
} finally {await browser.close()}
