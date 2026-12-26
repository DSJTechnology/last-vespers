const {_electron:E}=require("playwright"),path=require('path'),fs=require('fs');
async function open(build='app',profile='test'){
const dir=path.resolve('qa/profiles',profile);fs.mkdirSync(dir,{recursive:true})
const app=await E.launch({executablePath:path.resolve(build==='app'?'node_modules/electron/dist/electron.exe':'release/'+build+'/Last Vespers.exe'),args:[...(build==='app'?['app']:[]),'--user-data-dir='+dir],env:{...process.env,APPDATA:dir},timeout:30000})
const p=await app.firstWindow();p.on("console",m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,500))});p.on('pageerror',e=>console.error(e.stack))
await p.waitForLoadState('load');return {app,p,dir}
}
module.exports={open}
if(require.main===module)(async()=>{let{app,p}=await open(process.argv[2]);try{await p.waitForTimeout(1100);console.log(await p.evaluate(()=>{let gl=document.querySelector('#view').getContext('webgl2');return [innerWidth,innerHeight,gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]}));await p.screenshot({path:'review/boot.png'});console.log(await app.evaluate(({app})=>app.getPath('userData')))}finally{await app.close()}})()
