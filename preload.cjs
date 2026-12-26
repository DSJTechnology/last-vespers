const {ipcRenderer,contextBridge}=require('electron')
contextBridge.exposeInMainWorld('ledger',{onRest:fn=>ipcRenderer.on('window-rest',()=>fn()),read:k=>ipcRenderer.sendSync('read',k),write:(k,d)=>ipcRenderer.sendSync('write',k,d),exit:()=>ipcRenderer.send('exit'),display:on=>ipcRenderer.send('display',on)})
