import fs from 'node:fs'
import {Resvg} from '@resvg/resvg-js'
import {NtExecutable,NtExecutableResource} from 'pe-library'
import {Resource,Data} from 'resedit'
const file=process.argv[2],svg=fs.readFileSync('studio/vespers.svg')
const sizes=[16,24,32,48,64,128,256]
const header=Buffer.alloc(6+16*sizes.length);header[2]=1;header[4]=sizes.length
let pointer=header.length
const images=sizes.map((n,i)=>{
 const b=new Resvg(svg,{fitTo:{mode:'width',value:n}}).render().asPng(),off=6+i*16
 header[off]=header[off+1]=n%256;header[off+4]=1;header[off+6]=32
 header.writeUInt32LE(b.length,off+8);header.writeUInt32LE(pointer,off+12);pointer+=b.length
 return b
})
const icons=Buffer.concat([header,...images])
fs.writeFileSync('assets/vespers.ico',icons)
if(file){
 const exe=NtExecutable.from(fs.readFileSync(file)),res=NtExecutableResource.from(exe)
 for(let group of Resource.IconGroupEntry.fromEntries(res.entries))
  Resource.IconGroupEntry.replaceIconsForResource(res.entries,group.id,group.lang,Data.IconFile.from(icons).icons.map(i=>i.data))
 for(const vi of Resource.VersionInfo.fromEntries(res.entries)){
  vi.setFileVersion(1,1,0,0,1033);vi.setProductVersion(1,1,0,0,1033)
  vi.setStringValues({lang:1033,codepage:1200},{FileDescription:'Last Vespers',OriginalFilename:'Last Vespers.exe',InternalName:'Last Vespers',ProductName:'Last Vespers',CompanyName:'',Comments:'The Names Under Brass'})
  vi.outputToResourceEntries(res.entries)
 }
 res.outputResource(exe)
 fs.writeFileSync(file,Buffer.from(exe.generate()))
}
