import wave, array, pathlib, math, json, subprocess,sys
for f in pathlib.Path('studio/sound').glob('*.wav'):
  with wave.open(str(f)) as inp:
    a=array.array('h',inp.readframes(inp.getnframes()))
    n=inp.getframerate()*inp.getnchannels()//100
  v=[sum(x*x for x in a[i:i+n:8])/n for i in range(0,len(a),n)]
  peak=max(v)
  if len(v)<1500:
    hits=[]
    for i,x in enumerate(v):
      if x>peak*.035 and (not hits or i-hits[-1]>12) and x>max([0]+v[max(0,i-4):i])*1.8:hits.append(i)
    print(f.stem,hits[:24], 'peak',v.index(peak),round(max(a)/32768,2))
  if '--build' in sys.argv:
    target='assets/audio/'+f.stem+'.ogg'
    if not pathlib.Path(target).exists():
      subprocess.run(['ffmpeg','-v','error','-n','-i',str(f),'-c:a','libvorbis','-q:a','5',target],check=True)

