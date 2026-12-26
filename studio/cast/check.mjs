import {chromium} from 'playwright';
import {build} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
const out=path.resolve('review/cast');
const b=await build({entryPoints:['studio/cast/view.js'],bundle:true,format:'iife',write:false});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--use-angle=d3d11','--ignore-gpu-blocklist']});
try{
 const page=await browser.newPage({viewport:{width:736,height:896}});
 page.on('pageerror',e=>console.log('ERROR',e));page.on('console',x=>console.log(x.text()));
 await page.addScriptTag({content:b.outputFiles[0].text});
 for(let role of (process.argv[2]||'priest').split(',')){
 const shots={
    press:[.14,'whole',{action:'run',speed:5.35}],press2:[.14,'whole',{action:'run',speed:5.35}],press3:[.14,'whole',{action:'run',speed:5.35}],press4:[.14,'whole',{action:'run',speed:5.35}],checker:[2.81,'whole',{checker:true}],toll:[.56,'far',{action:'attack',progress:.39,spell:'toll'}],pulse:[.28,'far',{action:'attack',progress:.38,spell:'pulse',phase:2}],ring:[.19,'far',{action:'attack',progress:.65,spell:'toll',phase:3}],gear:[1.18,'far',{phase:2}],crown:[.28,'far',{phase:3}],duet:[.28,'far',{phase:2}],single:[.28,'far',{phase:1}],mug:[1.34,'bust',{seated:true,time:4.07}],sip:[.474,'whole',{seated:true,time:4.07}],hold:[.46,'whole',{seated:true,time:1.2}],seat:[1.57,'whole',{seated:true}],dine:[.42,'whole',{hall:true,dinner:true,seated:true,action:'talk',talk:true}],dineback:[2.68,'whole',{hall:true,dinner:true,seated:true,action:'listen'}],seal:[-.25,'bust',{hall:true,charm:'seal'}],voice:[-.3,'bust',{hall:true,charm:'voice'}],torch:[-.23,'bust',{hall:true,charm:'torch'}],sun:[-.18,'bust',{hall:true,charm:'sun'}],sunback:[Math.PI,'bust',{hall:true,charm:'sun'}],none:[-.25,'bust',{hall:true,charm:null}],home:[.652,'whole',{hall:true}],homeback:[2.755,'whole',{hall:true}],dinner:[-.61,'whole',{hall:true,action:'rest'}],draw:[1.02,'whole',{action:'attack',progress:.58}],brace:[.61,'whole',{brace:true}],front:[0,'whole',{}],side:[1.57,'whole',{}],back:[Math.PI,'whole',{}],three:[.70,'whole',{}],face:[-.35,'face',{}],talk:[.32,'bust',{action:'talk',mood:'angry'}],
    cast:[Math.PI,'back',{action:'cast',progress:.82}],aim:[-.77,'whole',{action:'cast',progress:.82}],chase:[Math.PI,'chase',{action:'cast',progress:.82}],
    strike:[1.24,'far',{action:'attack',progress:.65}],ready:[-.5,'far',{action:'attack',progress:.32}],work:[1.1,'whole',{action:'work',time:2.476}],act:[-.4,'whole',{action:'work',time:2.476}],
    run:[2.34,'whole',{action:'run',speed:4.8}],left:[1.57,'whole',{action:'run',speed:4.8}],jump:[3.2,'whole',{action:'jump',speed:4.8,air:2}],down:[1.33,'whole',{action:'down'}],
    half:[0,'bust',{action:'talk',mood:'happy'}],drink:[1.1,'bust',{action:'drink',progress:.5}]};
 const taken=[];
 for(const name of (process.argv[3]||'front,side,back,three,face,cast,aim,run,left,down').split(',')){
   const desc=await page.evaluate(([role,params])=>window.pose(role,...params,32),[role,shots[name]]);
   if(name==='front'||name==='cast'||name==='strike')console.log(role,name,JSON.stringify(desc));
   taken.push({name,...desc});
   const png=await page.evaluate(()=>window.capture());
   fs.writeFileSync(path.join(out,role+'-'+name+'.png'),Buffer.from(png,'base64'));
   if(process.argv[4]==='glb'&&name==='front'){
     const base64=await page.evaluate(()=>window.glb());
     fs.writeFileSync(path.join(out,role+'.glb'),Buffer.from(base64,'base64'));
   }
 }
 fs.writeFileSync(path.join(out,role+'-stats.json'),JSON.stringify(taken,null,2));
 }
}finally{await browser.close()}
