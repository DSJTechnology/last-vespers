import {salvage} from './finds.js'
import {roles,pos,names,clamp} from './util.js'
import {HALL,DUNGEON} from './layout.js'
import {SPELLS} from './combat/data.js'
export const slots=['Head','Body','Hands','Feet','Charm']
export const stock={potion:4,tonic:4,drink:8,bread:6,blue:1,bracer:1,gaiters:1,mantle:1,torch:1}
export const inventory={
 potion:['River water',0,10,'Recover 145 mana in a fight. Shares a minute of recovery with Red tonic.'],
 tonic:['Red tonic',1,7,'Restores 60 of your health immediately. Shares recovery with River water.'],
 drink:['Pilgrim’s flask',2,4,'Sit and drink for 8 seconds between fights to refill mana. Moving saves the flask.'],
 bread:['Salt loaf',3,3,'Rest together for 3 seconds. Every living companion recovers 45 health.'],
 circlet:['Votive fillet',4,8,'The silver is rubbed smooth above both ears.',0,{hp:3}],
 mail:['River watch coat',10,8,'Worn by the watch before the bridge went down.',1,{armor:1}],
 cuffs:['Rope wraps',6,6,'First lesson on the river. Protect your hands.',2,{power:1}],
 shoes:['Towpath boots',12,7,'In good repair, for their age.',3,{hp:3}],
 seal:['Fifth Table seal',8,9,'The names of five friends scratched into the back.',4,{hp:2}],
 blue:['Floodmark',16,24,'The blue stone holds a breath for you.',0,{mana:42,hp:4}],
 bracer:['Hearth gloves',11,22,'Lined with Jory’s softest leather.',2,{armor:3,hp:5}],
 gaiters:['Greaves of rush',7,19,'The river bends. So must we.',3,{power:3,hp:5}],
 mantle:['Candle mantle',5,33,'Illuminated with a hundred little suns.',1,{hp:12,mana:25}],
 torch:['Lampblack pin',13,28,'Set with a coal from the long winter.',4,{power:5}],
 knot:['Mooring cuffs',17,14,'A knot like the one Lio taught you.',2,{power:3,hp:4}],
 oak:['Ferryman’s boots',19,16,'The soles still smell of tar.',3,{hp:13}],
 voice:['Bell keeper’s knot',18,32,'A strand of the red cord from Lio’s bell, tied around a brass ring.',4,{mana:40,regen:.18}],
 hood:['Choir hood',9,22,'One note for every voice.',0,{power:3,hp:6}],
 kiln:['Wardplate',20,43,'Split along the seam and carefully mended.',1,{armor:6,hp:14}],
 claw:['Tongue of fire',21,23,'The brass will outlast the hand inside it.',2,{power:5,hp:7}],
 mirror:['Glass slippers',22,24,'Every step leaves a trace of frost.',3,{armor:3,hp:11}],
 sun:['Last light',23,51,'A place at the table, as long as the lamp burns.',4,{power:6,hp:12,mana:30}]
}
export const talents=[
 ['Ordination','A little more life', {hp:9},-1,0],
 ['Patience','Hold a deeper reserve',{mana:45},0,2],
 ['Zeal','Strengthen every prayer',{power:7},0,6],
 ['Tidepool','Recover mana each second',{regen:.55},1,11],
 ['Harbour','Weather the crossing',{hp:14,armor:5},1,3],
 ['Daybreak','Heal for more',{power:9},2,1],
 ['In company','Arm all four companions',{power:4,armor:2},2,4]
]
export function bonus(st={}){
 return Object.entries(st).map(([k,v])=>'+'+v+({mana:' mana',hp:' health',power:'% power',armor:'% guard',regen:' mana/s'})[k]).join('  ·  ')||'No bonus'
}
export function stats(s){
 let out={}
 function add(role,b){for(let [k,v] of Object.entries(b))out[role][k]=(out[role][k]||0)+v}
 for(let role of roles){
  out[role]={hp:(s.level-11)*2}
  for(let key of s.worn[role])if(key)add(role,inventory[key][5])
  for(let t of s.gifts)if(t===6?role!=='priest':role==='priest')add(role,talents[t][2])
 }
 return out
}
export const chapters=['The First Bell','The Ropewalk','Chapel of Voices','The Choir Steps','The Warden','Twin Kilns','The Last Court','The Sovereign']
export function journey(){
 return {version:1,zone:'hall',...pos(HALL.start),yaw:0,trust:{tank:73,duelist:53,ranger:69,mage:61},
  items:{potion:3,tonic:2,drink:5,bread:3},bar:SPELLS.slice(0,8).map(s=>s.key),
  level:11,xp:560,points:1,gifts:[0],gold:47,stock:{...stock},bag:['knot'],
  worn:Object.fromEntries(roles.map(r=>[r,['circlet','mail','cuffs','shoes','seal']])),
  stories:[],journal:['Eleven months ago Lio died getting us out of Wick. Now people are drowning again. The Sovereign uses the great bell to lure them into the river with the voices of the dead. Break the bell and bring back proof of what happened to Lio.'],
  runs:0,flags:{},cleared:[],falls:[],wipes:0,heard:{},last:null,minutes:0}
}
export function remember(g,text){
 g.s.journal.unshift(text);g.s.journal.length=Math.min(g.s.journal.length,80)
}
export function reward(g,e){
 const s=g.s,n=e.pack;if(s.cleared.includes(n))return
 s.cleared.push(n)
 const amount=Math.round([8,12,9,11,21,14,12,37][n]*(s.flags.king?1.5:1)),item=['knot','oak',null,'hood','kiln','claw','mirror','sun'][n]
 let before=s.level,xp=[95,115,90,135,280,130,165,400][n]
 s.gold+=amount;s.xp+=xp
 if(item){
  const foe=g.c.enemies.filter(a=>a.pack===n).sort((a,b)=>(b.boss?1:0)-(a.boss?1:0)||(b.deathTime??Infinity)-(a.deathTime??Infinity))[0]
  const spot=g.w.constrain(foe.x+.65,foe.z+.75)
  ;(s.spoils??=[]).push({item,pack:n,x:spot.x,z:spot.z})
 }
 else s.items.drink+=2
 const loot=(item?'Loot · '+inventory[item][0]:'2 flasks')+' · '+amount+' gold · '+xp+' XP'
 g.ui.toast(loot);if(item)g.ui.toast('Open the chest · E')
 remember(g,chapters[n]+'   /   '+loot)
 if(s.xp>=1000&&s.level<20){s.xp-=1000;s.level++;if(s.gifts.length+s.points<7)s.points++
  g.ui.toast('Level '+s.level+(s.points?' · Talent available [L]':''));g.c.equip(stats(s))
 }
 if(n===4&&!s.flags.flower){s.flags.flower=true;g.ui.toast('Learned Evergreen · B to prepare')}
 if(n===7){s.flags.victory=true;g.ui.toast('The last bell falls silent')}
}
export function equip(g,who,idx,from){
 let s=g.s,key=from?s.worn[from][idx]:s.bag[idx];if(!key||who===from)return
 let slot=inventory[key][4],old=s.worn[who][slot]
 if(from)s.worn[from][idx]=old
 else if(old)s.bag[idx]=old
 else s.bag.splice(idx,1)
 s.worn[who][slot]=key;g.c.equip(stats(s));g.audio.play('satchel')
 return inventory[key][0]+' · '+g.c.get(who).name+' equipped'
}
export function changeTrust(g,id,d,text){
 let s=g.s,b=s.trust[id];s.trust[id]=clamp(b+d,0,100)
 if(s.trust[id]!==b)g.c.ev('trust',{target:id,delta:s.trust[id]-b,text})
}
export function nextTrip(g,king=false){
 const s=g.s;s.runs++;s.pin=null;s.zone='dungeon';Object.assign(s,pos(DUNGEON.start))
 s.yaw=0;s.sketch=[];s.cleared=[];s.snap=null;s.falls=[];s.wipes=0
 s.flags={king,flower:!!s.flags.flower,backed:s.pledge==='lead',pledge:s.pledge,asked:s.asked};s.pledge=null;s.asked=false
 s.ending=false;remember(g,'Descent '+s.runs+(king?'   /   King tide. Five went in.':'   /   Five went in.'))
}
export function goHome(g,retreat=false){
 salvage(g,true);let s=g.s;s.pin=null;s.zone='hall';Object.assign(s,pos(HALL.start));s.yaw=0;s.snap=null
 let result={reserve:s.reserve,king:s.flags.king,outcome:retreat?'returned':'won',side:!!s.flags.side,pledge:s.flags.pledge,choice:s.flags.choice,falls:[...s.falls],wipes:s.wipes,runs:s.runs,kept:s.flags.kept,verdict:s.flags.verdict,keepsake:s.flags.keepsake,confided:s.flags.confided}
 s.stories.unshift(result);s.last=result;s.ending=true
 s.stock={...stock};s.flags={flower:!!s.flags.flower};s.cleared=[];s.heard={}
 if(!retreat&&result.king)remember(g,'We survived the king tide. The river took none of us.')
 remember(g,retreat?'Back at the Table. The bells are still calling.':'We came back from the foundry. '+(result.kept?'The little bell came with us.':'For the first night in eleven months, the river is quiet.'))
}
