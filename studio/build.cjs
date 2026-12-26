const fs=require('fs'),path=require('path'),b=require('esbuild')
const flags=process.argv.slice(2),name=flags.find(s=>s[0]!=='-')||'Last Vespers',pack=flags.includes('--pack')
fs.mkdirSync('app',{recursive:true})
b.buildSync({entryPoints:['src/game.js'],bundle:true,outfile:'app/game.js',format:'iife',target:'chrome144',sourcemap:pack?false:'linked',minify:pack,legalComments:'external',define:{__BUILD__:JSON.stringify(name)},external:[]})
for(let f of ['main.cjs','preload.cjs','index.html','src/style.css'])fs.copyFileSync(f,'app/'+path.basename(f))
fs.writeFileSync('app/package.json',JSON.stringify({name:'last-vespers',productName:'Last Vespers',version:'1.1.0',main:'main.cjs'}))
for(let [font,weight,as] of [['cormorant-garamond',700,'title'],['alegreya-sans',500,'text'],['alegreya-sans',700,'bold']]){
 let dir='node_modules/@fontsource/'+font+'/'
 fs.copyFileSync(dir+'files/'+font+'-latin-'+weight+'-normal.woff2','app/'+as+'.woff2')
 fs.copyFileSync(dir+'LICENSE','app/'+font+'.txt')
}
fs.copyFileSync('node_modules/three/LICENSE','app/three.txt')
fs.cpSync('assets','app/assets',{recursive:true,force:true})
if(pack){
 let dest='release/'+name
 if(!fs.existsSync(dest+'/Last Vespers.exe')){
 fs.cpSync('node_modules/electron/dist',dest,{recursive:true})
 fs.renameSync(dest+'/electron.exe',dest+'/Last Vespers.exe')
 if(fs.existsSync(dest+'/resources/default_app.asar'))fs.unlinkSync(dest+'/resources/default_app.asar')
 }
 require('node:child_process').execFileSync(process.execPath,['studio/identity.mjs',dest+'/Last Vespers.exe'])
 fs.cpSync('app',dest+'/resources/app',{recursive:true,filter:p=>!p.endsWith('.map')})
 require('./guide.cjs')(dest)
 for(const doc of ['Guide.md','Credits.md'])if(fs.existsSync(doc))fs.copyFileSync(doc,dest+'/'+doc)
}
console.log('Bundled',name,new Date().toISOString())
