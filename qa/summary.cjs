// Summarize after play. Input is only the recorded player-facing observations.
const fs=require('node:fs')
const labels=['gate','trial','patrol','chapel','steps','warden','kilns','court','sovereign']
const runs=process.argv.slice(2)
function report(paths){
 const files=paths.split('+').map(tag=>'review/'+tag)
 const entries={}
 for(let name of labels){
  let path=files.map(f=>f+'/'+name+'.json').find(p=>fs.existsSync(p))
  if(!path) continue
  const r=JSON.parse(fs.readFileSync(path,'utf8')),casts=r.casts.filter(c=>c.confirmed)
  entries[name]={path:path.slice(7),result:r.result,seconds:r.seconds,orders:r.orders,falls:r.falls,minMana:r.minMana,confirmed:r.confirmed,targetsStable:r.targetStable,abilities:casts.map(c=>c.ability),mouseover:casts.filter(c=>c.mouseover).length}
 }
 const rows=Object.values(entries),lines=files.flatMap(f=>fs.readFileSync(f+'/log.txt','utf8').trim().split(/\r?\n/))
 const summary={paths,segments:files.length,combats:rows.length,combatSeconds:+rows.reduce((n,r)=>n+r.seconds,0).toFixed(1),inputs:rows.reduce((n,r)=>n+r.confirmed,0),mouseover:rows.reduce((n,r)=>n+r.mouseover,0),abilities:[...new Set(rows.flatMap(r=>r.abilities))],orders:rows.flatMap(r=>r.orders).length,allStable:rows.every(r=>r.targetsStable),falls:rows.flatMap(r=>r.falls),minimum:Math.min(...rows.map(r=>r.minMana)),lines:lines.filter(l=>l.includes(' dialogue ')).length,finish:lines.some(l=>l.includes(' finish ')),choices:lines.filter(l=>l.includes(' pick ')).map(s=>s.split(' pick ')[1])}
 console.log(summary)
 return {summary,entries}
}
fs.writeFileSync(process.env.SUMMARY||'review/playthroughs.json',JSON.stringify(runs.map(report),null,2))
