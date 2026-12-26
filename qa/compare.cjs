const cp=require('child_process'),fs=require('fs')
let [tag,prior,view='choir',prev=view,reference='Target.png']=process.argv.slice(2)
let dir='review/'+tag
let files=['review/'+reference,'review/'+prior+'/'+prev+'.jpg',dir+'/'+view+'.jpg']
let filter=files.map((f,i)=>'['+i+':v]scale=576:324:force_original_aspect_ratio=decrease,pad=576:324:(ow-iw)/2:(oh-ih)/2[a'+i+']').join(';')+';[a0][a1][a2]hstack=inputs=3,format=yuvj420p'
cp.execFileSync('ffmpeg',['-y','-v','error',...files.flatMap(f=>['-i',f]),'-filter_complex',filter,'-q:v','2','-frames:v','1',dir+'/compare.jpg'])

