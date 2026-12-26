import {chromium} from 'playwright';
import {build} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const out=path.resolve('review/cast',process.argv[3]||'audit');
fs.mkdirSync(out,{recursive:true});
const b=await build({entryPoints:['studio/cast/audit-view.js'],bundle:true,format:'iife',write:false});
const browser=await chromium.launch({channel:'chrome',headless:true});
const roles=(process.argv[2]||'priest,tank,duelist,ranger,mage,smith,cook,merchant,reader,tender,trainee,knight,brute,cantor,shade,warden,sovereign').split(',');
const validate=path.join(process.env.USERPROFILE,'.codex','skills','game-studio','scripts','validate_asset.py');
const blender=process.env.BLENDER_BIN||'C:/Program Files/Blender Foundation/Blender 4.5/blender.exe';
const report=[];
try{
 const page=await browser.newPage();
 page.on('pageerror',e=>console.log('ERROR',e));page.on('console',x=>console.log(x.text()));
 await page.addScriptTag({content:b.outputFiles[0].text});
 for(const role of roles){
   const result=await page.evaluate(r=>window.exportActor(r),role);
   const file=path.join(out,role+'.glb'),check=path.join(out,role+'.json');
   if(fs.existsSync(check))throw Error('Choose an empty audit folder');
   fs.writeFileSync(file,Buffer.from(result.data,'base64'));
   execFileSync(blender,['--background','--threads','1','--factory-startup','--disable-autoexec','--python-exit-code','1','--python',validate,'--',file,'--out',check,'--require-uv','--require-rig','--max-tris','70000','--max-materials','6','--max-texture-size','512'],{windowsHide:true});
   const src=JSON.parse(fs.readFileSync(check,'utf8'));
   const metrics={...result.report,errors:src.errors,warnings:src.warnings,tris:src.meshes.reduce((n,m)=>m.triangles+n,0),maxError:Math.max(...Object.values(result.report.clips).map(v=>v.peakJointPositionError))};
   report.push(metrics);
   fs.writeFileSync(path.join(out,'run.json'),JSON.stringify(report,null,2));
   console.log(role,metrics.tris,metrics.maxError,src.errors,src.warnings);
 }
}finally{await browser.close()}
