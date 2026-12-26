const {execFileSync}=require('child_process')
const [tag,n,...paths]=process.argv.slice(2)
let files=paths.map(p=>'review/'+(p.includes('/')?p:tag+'/'+p)+(p.endsWith('.png')||p.endsWith('.jpg')?'':'.jpg'))
let filter=files.map((f,i)=>'['+i+':v]scale=480:270:force_original_aspect_ratio=decrease,pad=480:270:(ow-iw)/2:(oh-ih)/2[a'+i+']').join(';')+';'+files.map((_,i)=>'[a'+i+']').join('')+'xstack=inputs='+files.length+':layout='+files.map((_,i)=>(i%n*480)+'_'+(Math.floor(i/n)*270)).join('|')+':fill=black,format=yuvj420p'
execFileSync('ffmpeg',['-y','-v','error',...files.flatMap(f=>['-i',f]),'-filter_complex',filter,'-q:v','2','-frames:v','1','review/'+tag+'/contact.jpg'])
