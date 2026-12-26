const fs=require('fs')
async function record(app,p,file){
 await app.evaluate(({BrowserWindow})=>{
  let w=BrowserWindow.getAllWindows()[0]
  w.webContents.session.setDisplayMediaRequestHandler((req,cb)=>{if(req.frame!==w.webContents.mainFrame)return cb({});cb({video:w.webContents.mainFrame})})
 })
 await p.addInitScript(()=>{
  const old=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(to,...a){
   if(to instanceof AudioDestinationNode){window.mix=this.context.createMediaStreamDestination();old.call(this,window.mix)}
   return old.call(this,to,...a)
  }
 })
 const dest=fs.createWriteStream(file)
 await p.exposeFunction('saveSlice',b=>dest.write(Buffer.from(b,'base64')))
 await p.reload();await p.waitForTimeout(1300)
 await p.evaluate(async()=>{
  const stream=await navigator.mediaDevices.getDisplayMedia({audio:false,video:{frameRate:{ideal:30,max:30},width:{ideal:1440,max:1440},height:{ideal:810,max:810}}})
  const rec=new MediaRecorder(new MediaStream([stream.getVideoTracks()[0],mix.stream.getAudioTracks()[0]]),{mimeType:'video/webm; codecs=vp8,opus',videoBitsPerSecond:6000000})
  let saving=Promise.resolve()
  rec.ondataavailable=e=>{if(!e.data.size)return
   saving=saving.then(async()=>{
    let d=new Uint8Array(await e.data.arrayBuffer()),s=''
    for(let i=0;i<d.length;i+=30000)s+=String.fromCharCode(...d.subarray(i,i+30000))
    await window.saveSlice(btoa(s))
   })
  }
  rec.start(1000)
  window.finishCapture=()=>new Promise(resolve=>{rec.onstop=async()=>{
   await saving
   stream.getTracks().forEach(t=>t.stop());resolve()
  };rec.stop()})
 })
 return async()=>{await p.evaluate(()=>window.finishCapture());await new Promise(r=>dest.end(r))}
}
module.exports={record}
