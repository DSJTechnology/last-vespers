const {app,BrowserWindow,ipcMain,Menu}=require('electron'),path=require('path'),fs=require('fs');
app.setName('Last Vespers');
app.setPath('userData',app.commandLine.getSwitchValue('user-data-dir') || path.join(app.getPath('appData'),'LastVespers'));
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.commandLine.appendSwitch('force_high_performance_gpu');
const saves=()=>path.join(app.getPath('userData'),'FifthTable');
function file(slot){if(!['journey','reserve','manual','settings'].includes(slot))throw Error('Unknown page');return path.join(saves(),slot+'.json')}
function load(f){try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch{return null}}
ipcMain.on('read',(e,k)=>{const f=file(k);e.returnValue=load(f)||load(f+'.bak')});
ipcMain.on('write',(e,k,data)=>{try{
 fs.mkdirSync(saves(),{recursive:true});const f=file(k),t=f+'.new';fs.writeFileSync(t,JSON.stringify(data),{flush:true});
 if(load(f))fs.copyFileSync(f,f+'.bak');fs.renameSync(t,f);e.returnValue=true
}catch{e.returnValue=false}});
ipcMain.on('exit',()=>app.quit());
ipcMain.on('display',(e,on)=>BrowserWindow.fromWebContents(e.sender).setFullScreen(on));
// Serialize writers per profile. A second launch brings the running window back.
if(!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(()=>{
 Menu.setApplicationMenu(null);
 const w=new BrowserWindow({icon:path.join(__dirname,'assets/vespers.ico'),width:1440,height:810,useContentSize:true,minWidth:1024,minHeight:600,show:false,title:'Last Vespers',backgroundColor:'#071623',autoHideMenuBar:true,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,preload:path.join(__dirname,'preload.cjs')}});
 app.on('second-instance',()=>{if(w.isDestroyed())return;if(w.isMinimized())w.restore();w.show();w.focus()})
 const pause=()=>{if(!w.webContents.isDestroyed())w.webContents.send('window-rest')}
 w.on('blur',pause);w.on('minimize',pause)
 w.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 w.webContents.on('will-navigate',e=>e.preventDefault());
 w.loadFile('index.html');w.once('ready-to-show',()=>w.show())
});app.on('window-all-closed',()=>app.quit());

