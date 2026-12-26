import {take} from './finds.js'
import {inventory,equip,slots,stats,bonus,talents,journey,chapters} from './estate.js'
import {roles,byId,names,icon,shortKey,clamp,pos} from './util.js'
import {DUNGEON,HALL} from './layout.js'
import {SPELLS} from './combat.js'
import {describe,spell} from './hud.js'
import {grip,squares} from './satchel.js'
import {chart} from './map.js'
const tabs={journal:'Journal',map:'Map',bag:'Satchel',spells:'Prayers',gifts:'Talents',guide:'Controls',options:'Settings',pause:'Journey'}
const button=(id,title,chosen=false,disabled=false)=>'<button data-pick="'+id+'" '+(chosen?'class="chosen"':'')+(disabled?' disabled':'')+'>'+title+'</button>'
const label=t=>'<small class="rubric">'+t+'</small>'
function row(key,title,sub,image,selected=false,item=false){
 return button(key,icon(image,item)+'<span><b>'+title+'</b><small>'+sub+'</small></span>',selected)
}
const roleTitles=['Priest','Shield bearer','Duelist','Ranger','Frost mage']
export function menus(g){
 const el=byId('menu'),cfg=g.settings,L=window.ledger
 let filter='All',who=0,sel='',side='bag',count=1,action=0,bind=-1,info='',back='',confirm=null,helpPage=0
 const settings=()=>L.write('settings',cfg)
 const role=()=>roles[who]
 function open(page){
  if(g.talk||g.wheel||g.staged())return
  g.release();g.menu=page;bind=-1;sel='';count=1;info='';confirm=null
  if(page==='bag'){filter='All';side='bag';sel=g.s.bag.length?'bag0':'eq0'}
  if(page==='spells')sel=g.s.bar[action]
  if(page==='loot')who=0
  if(page==='trade'){who=0;side='buy';sel='potion'}
  if(page==='overwrite'){g.menu='pause';confirm='write'}
  if(page==='reload'){g.menu='pause';confirm='manual'}
  g.audio.play('linen',null,.48);draw()
 }
 function close(){
  if(!g.menu)return
  g.menu=null;el.innerHTML='';g.release();bind=-1;g.save();g.audio.play('linen',null,.33)
 }
 function members(){
  return '<div class="strip people">'+g.c.party.map((a,i)=>button('who'+i,a.name,i===who)).join('')+'</div>'
 }
 function compare(key,wear=false){
  let p=inventory[key],old=g.s.worn[role()][p[4]],a=inventory[old]
  return '<article class="compare">'+icon(p[1],true)+'<div>'+label(slots[p[4]]||'Provisions')+'<h2>'+p[0]+'</h2></div><p>'+p[3]+'</p>'+
   (p[5]?'<em>'+bonus(p[5])+'</em>'+(wear?'<p class="soft">Equipped by '+g.c.party[who].name+'</p>':'<hr>'+label(g.c.party[who].name+' wears')+'<p>'+(a?a[0]+' &nbsp; · &nbsp; '+bonus(a[5]):'Empty')+'</p>'+difference(p[5],a?.[5]||{}))+(who&&p[5].mana?'<p class="minus">Only Mara uses mana.</p>':''):'')+'</article>'
 }
 function difference(a,b){
  return [...new Set([...Object.keys(a),...Object.keys(b)])].map(k=>{let n=(a[k]||0)-(b[k]||0);if(!n)return ''
   return '<span class="'+(n>0?'plus':'minus')+'">'+(n>0?'▲ ':'▼ ')+bonus({[k]:Math.abs(n)}).slice(1)+' &nbsp; </span>'}).join('')
 }
 function listBag(){return squares(g,who,sel,side,filter,button,label,members,compare,roleTitles[who])}
 function loot(){
  const item=g.loot.item
  return '<div class="spoils">'+label(chapters[g.loot.pack])+'<h1>'+inventory[item][0]+'</h1>'+members()+compare(item)+
   '<div class="strip">'+button('take','Take',true)+button('wear','Equip on '+g.c.party[who].name,false,g.c.party[who].dead)+button('close','Leave for now')+'</div><small class="soft">If you move on, the company packs this in your shared satchel.</small></div>'
 }
 function trade(){
  let s=g.s,buy=side==='buy',list=buy?Object.keys(s.stock):s.bag
  let key=buy?sel:s.bag[+sel],it=inventory[key],price=it?(buy?it[2]:Math.floor(it[2]/2)):0
  return '<div class="strip">'+button('buy','Buy',buy)+button('sell','Sell',!buy)+'<span>'+(g.hall?'Sabine’s counter':'Vale’s stall')+' &nbsp; · &nbsp; '+s.gold+' gold in the purse</span></div><div class="columns trade"><div class="rows">'+list.map((k,j)=>row('pick'+(buy?k:j),inventory[k][0],(buy?inventory[k][2]+' gold &nbsp; · &nbsp; '+s.stock[k]+' left':Math.floor(inventory[k][2]/2)+' gold'),inventory[k][1],sel===(buy?k:String(j)),true)).join('')+(list.length?'':'Your spare equipment has all been sold.')+'</div><section>'+members()+(it?compare(key)+(it[5]?'':'<p>Carrying '+s.items[key]+'</p>')+'<div class="strip">'+(buy?button('less','−')+' &nbsp; '+count+' &nbsp; '+button('more','+'):'')+button('pay',(buy?'Buy':'Sell')+' for '+price*count+' gold',true,buy&&(s.gold<price*count||s.stock[key]<count))+'</div>'+(buy&&s.gold<price*count?'<p class="minus">You need '+(price*count-s.gold)+' more gold.</p>':''):'')+'</section></div>'
 }
 function transact(){
  let s=g.s,buy=side==='buy',k=buy?sel:s.bag[+sel],it=inventory[k];if(!it)return
  if(buy){
   if(count<1||count>s.stock[k]||it[2]*count>s.gold)return
   s.gold-=it[2]*count;s.stock[k]-=count
   if(it[5])for(let i=0;i<count;i++)s.bag.push(k)
   else s.items[k]+=count
   info='Bought '+count+' × '+it[0]+'   /   '+s.gold+' gold left'
  }else{
   s.gold+=Math.floor(it[2]/2);s.bag.splice(+sel,1);s.stock[k]=(s.stock[k]||0)+1;sel='0'
   info='Sold '+it[0]+'   /   '+s.gold+' gold in the purse'
  }
  count=1;g.audio.play('satchel');g.save()
 }
 function prayers(){
  let s=g.s,n=spell(sel)
  return label('Drag a prayer onto a slot · Drag slots to swap · Select a slot to rebind')+'<div class="bindings">'+s.bar.map((k,i)=>button('slot'+i,icon(spell(k).icon)+shortKey(cfg.keys[i])+' · '+spell(k).name,i===action)).join('')+'</div><div class="columns prayers"><div class="spellgrid rows">'+SPELLS.map(x=>row('pick'+x.key,x.name,x.key==='flower'&&!s.flags.flower?'Sealed · Warden':x.cost+' mana · '+(x.cast?x.cast+' s':'instant'),x.icon,sel===x.key)).join('')+'</div><section><article>'+icon(n.icon)+describe(n,g)+'</article><div class="strip">'+button('assign','Set slot '+(action+1),true,g.c.active||sel==='flower'&&!s.flags.flower)+button('bind',bind===action?'Press a key…':'Rebind key · '+shortKey(cfg.keys[action]))+'</div><p>'+button('each','Mouseover for this slot · '+(cfg.each[action]?'On':'Off'),cfg.each[action])+'</p><small class="soft">Mouseover uses the friendly frame or character beneath the pointer. A cast keeps its first recipient. Clicking an action uses your selection.</small></section></div>'
 }
 function gifts(){
  let s=g.s
  return '<h2>Ordained at the river</h2><p>'+s.points+(s.points===1?' point':' points')+' available &nbsp; · &nbsp; Learn the prayer above a branch to open it.</p><div class="tree">'+talents.map(([name,desc,st,prev,im],i)=>{
   const known=s.gifts.includes(i),yes=s.gifts.includes(prev)
   return button('gift'+i,icon(im)+'<b>'+name+'</b><small>'+desc+'</small><em>'+bonus(st)+'</em><small>'+(known?'Learned':yes?'1 point':'Requires '+talents[prev]?.[0])+'</small>',known,known||g.c.active||!yes||!s.points)
  }).join('')+'</div><p>'+button('reset','Retrain at the hall · 15 gold',false,!g.hall||s.gold<15||s.gifts.length<2)+'</p>'
 }
 function journal(){
  const c=g.c,s=g.s
  return '<div class="columns journal"><section>'+label('Company · trust')+c.party.slice(1).map((a,i)=>'<div class="trust"><b>'+a.name+'</b> &nbsp; '+roleTitles[i+1]+'<strong>'+s.trust[a.id]+' / 100</strong><div class="meter"><i style="width:'+s.trust[a.id]+'%"></i></div><small>'+(s.trust[a.id]<45?'Uneasy · may hesitate. Talk at supper or pull them back from the brink.':['Holds a shield line and protects you.','Closes fast and gambles on the fourth cut.','Keeps his distance and finishes the wounded.','Holds a counter for a singer.'][i])+'</small></div>').join('')+'<p class="soft">'+(g.hall?'Odel cooks in the southwest. Sabine trades on the right. The brass doors lead to the foundry.':'J closes this book. E reads a lectern or takes a bell.')+'</p></section><section>'+label('Chapter XI · '+(g.hall?'Guild chronicle':'The flooded foundry'))+'<h2>'+g.objective().split('</b>')[0].slice(3)+'</h2><div class="ledger">'+s.journal.map(t=>'<p>'+t+'</p>').join('')+'</div></section></div>'
 }
 function options(){
  function range(k,n,low=0,high=100,inc=1){return '<label>'+n+'<input data-setting="'+k+'" type="range" min="'+low+'" max="'+high+'" step="'+inc+'" value="'+cfg[k]+'"><output>'+cfg[k]+'</output></label>'}
  return '<div class="columns optionsmenu"><section>'+label('Sound')+range('music','Music')+range('effects','Effects')+range('voice','Voices')+range('room','Ambience')+button('optmute',cfg.mute?'Unmute':'Mute all')+'</section><section>'+label('Camera, casting and reading')+range('sensitivity','Mouse',.3,2,.1)+range('render','Render scale',.6,1,.1)+range('cps','Text / second',0,82,2)+'<small class="soft">Slide to zero for immediate dialogue.</small><div class="toggles">'+['hover','reduced','large','full','noCompass','minimap'].map((k,i)=>button('opt'+k,['Mouseover','Reduced motion','Larger dialogue','Full screen','Hide needle','Minimap'][i]+' · '+(cfg[k]?'On':'Off'),cfg[k])).join('')+'</div></section></div>'
 }
 function guide(){
  return '<div class="columns guide"><section>'+label('In the world')+'<p>W A S D &nbsp; Walk with Shift, jump with Space. Hold the right button to look, scroll to zoom. Arrows turn. Z faces the enemy or your route.</p><p>N opens the map. M cycles tracked destinations on the brass needle. Press E near people, lecterns and the brass doors. Click or press Space to reveal a line, then advance. Pick a numbered reply.</p><p>Hold the middle button over a foe or ground, drag to an order and release. Scroll while held to address one ally. Tap to mark. C opens the wheel. Tab picks a friend. Arrows aim. Enter confirms. Esc cancels.</p><p>J journal · I satchel · B spellbook · L talents. K talks to a selected companion on quiet spans. Ctrl+F5 writes a manual save outside battle. F9 reloads it.</p></section><section>'+label('At the bell')+'<p>F1–F5 or click to select a friend. Hover another to heal them. Click a foe or Tab to target it separately. Empty ground clears both. Shift-click a foe to focus fire. Tap right mouse on a foe to toggle wand.</p><p>Alt 1 uses your friend’s signature move. Alt 2 attacks, Alt 3 aims Move, Alt 4 holds and Alt 5 regroups. Abilities improve at 70 trust. Ione can watch the next interruptible cast.</p><p>Move or X cancels a cast. Stripes predict damage, blue caps show shields and pale green predicts healing. Shift-click a slot to rebind it.</p><p>Use Absolve for a purple skull, Ivy for bleeding and Pall for cracked armour. The gold diamond marks interruptible casts. Leave red ground before the ring fills.</p><p>Q mana · T health · G bread (3 s) · V drink (8 s). R recalls a fallen friend. E opens a chest. I and B support drag and drop.</p></section></div>'
 }
 function pause(){
  const s=L.read('manual'),auto=L.read('journey')
  if(confirm)return '<div class="center"><h2>'+({manual:'Load your manual save?',journey:'Return to the last checkpoint?',fresh:'Begin this chapter again?',write:'Replace your manual save?',exit:'Leave the Table?'})[confirm]+'</h2><p>'+(confirm==='write'?'Your previous manual entry will be replaced.':confirm==='fresh'?'Your automatic checkpoint will be replaced. The manual page will stay.':'Unsaved actions will be lost.')+'</p>'+button('yes','Continue',true)+button('no','Go back')+'</div>'
  return '<div class="center">'+label('XI    /    THE NAMES UNDER BRASS')+'<h1>Last Vespers</h1><p>'+button('close','Return to play',true)+'</p><p>'+button('write','Save manually',false,g.c.active||g.c.cast||g.y>0)+button('manual','Load manual',false,!s)+'</p><small>'+(s?new Date(s.saved).toLocaleString()+' · Level '+s.level+' · '+s.zone:'No manual save yet')+'</small><p>'+button('journey','Load checkpoint',false,!auto)+button('fresh','New chapter')+'</p><p>'+button('credits','Credits')+button('exit','Quit game')+'</p></div>'
 }
 function draw(){
  let m=g.menu,s=g.s,content=({pause,guide,options,bag:listBag,spells:prayers,journal,map:()=>chart(g),gifts,trade,loot,credits:()=>'<div class="center"><h1>Last Vespers</h1><p>Original game and script developed with Codex.</p><p>Original music, voices and Foley created with Sound.<br>Painted icons and visual studies created with ImageGen.</p><p>Three.js · Electron · Cormorant Garamond · Alegreya Sans</p><p>Full acknowledgments in Credits.md.</p></div>'})[m]()
  const scroll=el.querySelector('.rows')?.scrollTop||0,sc=el.querySelector('.squares')?.scrollTop||0
  el.innerHTML='<div class="book"><header>'+label(m==='trade'?(g.hall?'Sabine   /   Unclaimed goods':'Vale   /   The east landing'):'THE FIFTH TABLE')+'<span>Level '+s.level+' &nbsp; · &nbsp; '+s.xp+' / 1000 XP &nbsp; &nbsp; ◆ &nbsp; '+s.gold+' gold</span>'+button('close','Close   ×')+'</header>'+
   (['trade','loot'].includes(m)?'':'<nav>'+Object.entries(tabs).filter(([id])=>['pause','guide','options','credits'].includes(m)?['pause','guide','options'].includes(id):!['pause','guide','options'].includes(id)).map(([k,t])=>button('nav'+k,t+(k==='gifts'&&s.points?' +'+s.points:''),m===k)).join('')+'</nav>')+
   '<main>'+content+'</main><footer>'+(info||(g.c.active?'Battle paused. Equipment and prayers can change after the fight.':'Esc to return'))+'</footer></div>'
  if(el.querySelector('.rows'))el.querySelector('.rows').scrollTop=scroll
  if(el.querySelector('.squares'))el.querySelector('.squares').scrollTop=sc
 }
 function click(k){
  let s=g.s;info='';bind=-1
  if(k==='close')return close()
  if(g.menu==='loot'&&(k==='take'||k==='wear')){take(g,g.loot,k==='wear'?role():null);close();return}
  if(k.startsWith('nav'))return open(k.slice(3))
  if(k.startsWith('route')){let v=g.compass.destinations()[+k.slice(5)];if(v){s.pin=v.key;info='Tracking '+v.name;if(cfg.noCompass){cfg.noCompass=false;settings()}}}
  if(k==='credits')return open(k)
  if(k.startsWith('who')){who=+k[3];if(g.menu==='bag'&&side===role()){side='bag';sel='eq0'}}
  if(k.startsWith('pick')){sel=k.slice(4);count=1}
  if(k.startsWith('eq')&&k!=='equip'||k.startsWith('bag'))sel=k
  if(k.startsWith('filter')){filter=k.slice(6);sel='';}
  if(k==='equip'&&!g.c.active&&!g.c.cast){
   if(sel.startsWith('eq')){let w=s.worn[role()],i=+sel[2];if(!w[i])return;s.bag.push(w[i]);w[i]=null;side='bag';sel='bag'+(s.bag.length-1);info='Returned to the satchel';g.c.equip(stats(s))}
   else {let ix=+sel.slice(3),key=(side==='bag'?s.bag:s.worn[side])[ix];info=equip(g,role(),ix,side==='bag'?null:side);if(key)sel='eq'+inventory[key][4]}
  }
  if(k.startsWith('use')){close();g.c.use(k.slice(3));return}
  if(k==='buy'||k==='sell'){side=k;sel=k==='buy'?'potion':'0';count=1}
  if(k==='more'||k==='less')count=clamp(count+(k==='more'?1:-1),1,Math.max(1,s.stock[sel]))
  if(k==='pay')transact()
  if(k.startsWith('slot')){action=+k[4];sel=s.bar[action]}
  if(k==='assign'&&!g.c.active&&!(sel==='flower'&&!s.flags.flower)){
   let j=s.bar.indexOf(sel);if(j>=0)s.bar[j]=s.bar[action];s.bar[action]=sel;info=spell(sel).name+' on '+shortKey(cfg.keys[action])
  }
  if(k==='bind')bind=action
  if(k==='each'){cfg.each[action]=!cfg.each[action];settings()}
  if(k.startsWith('gift')){let i=+k[4];if(!s.gifts.includes(i)&&s.points&&s.gifts.includes(talents[i][3])){s.gifts.push(i);s.points--;g.c.equip(stats(s));info='Learned '+talents[i][0];g.audio.play('bloom');g.save()}}
  if(k==='reset'&&s.gold>=15&&g.hall){s.points+=s.gifts.length-1;s.gifts=[0];s.gold-=15;g.c.equip(stats(s));info='Talents returned';g.save()}
  if(k.startsWith('opt')){let name=k.slice(3);cfg[name]=!cfg[name];settings();if(name==='full')L.display(cfg.full);g.audio.volume()}
  if(k==='no')confirm=null
  if(['exit','manual','fresh','journey'].includes(k))confirm=k
  if(k==='write'){if(L.read('manual'))confirm='write';else info=g.save('manual')?'Manual save written':'Wait for a safe moment.'}
  if(k==='yes'){
   let task=confirm;confirm=null
   if(task==='exit'){g.save();L.exit();return}
   else if(task==='write')info=g.save('manual')?'Manual save written':'Wait for a safe moment.'
   else {const data=task==='fresh'?journey():L.read(task);if(data){el.innerHTML='';g.init(data);g.save();g.sign(g.hall?'The Fifth Table':'Drowned foundry','CHAPTER XI');return}}
  }
  draw()
 }
 function menuKey(k){
  if(bind>=0){
   info='Binding cancelled'
   if(k!=='Escape'){
    if(!/^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|BracketLeft|BracketRight|Minus|Equal|Semicolon|Comma|Period)$/.test(k)||/^Key[WASDXECTVGRQIBJLHMZNK]$/.test(k)){info='That key is in use. Try another.';draw();return}
    let prev=cfg.keys.indexOf(k);if(prev>=0)cfg.keys[prev]=cfg.keys[bind]
    cfg.keys[bind]=k;settings()
    info=spell(g.s.bar[bind]).name+' bound to '+shortKey(k)+(prev>=0&&prev!==bind?' · '+spell(g.s.bar[prev]).name+' moved to '+shortKey(cfg.keys[prev]):'')
   }
   bind=-1;draw();return
  }
  if(k==='Escape'){if(confirm){confirm=null;draw()}else close();return}
  let menu={KeyI:'bag',KeyJ:'journal',KeyN:'map',KeyH:'guide',KeyL:'gifts',KeyB:'spells'}[k]
  if(g.menu==='loot'&&k==='KeyE'){click('take');return}
  if(menu){if(g.menu===menu)close();else if(g.menu!=='trade')open(menu)}
 }
 el.addEventListener('click',e=>{let b=e.target.closest('[data-pick]');if(b&&!b.disabled)click(b.dataset.pick)})
 el.addEventListener('change',e=>{if(e.target.id==='owner'){side=e.target.value;sel='bag0';draw()}})
 el.addEventListener('input',e=>{let k=e.target.dataset.setting;if(!k)return;cfg[k]=Number(e.target.value);e.target.nextElementSibling.textContent=cfg[k];if(k==='render')g.v.resize();g.audio.volume();settings()})
 grip(el,()=>g.menu,(source,to)=>{
  const s=g.s
  const reject=msg=>{info=msg;draw()}
  if(g.c.active||g.c.cast)return reject('Finish the fight or cast before changing your loadout.')
  if(g.menu==='spells'){
   if(!to.startsWith('slot'))return reject('Drop a prayer onto one of the eight slots.')
   const prayer=source.startsWith('slot')?s.bar[+source.slice(4)]:source.slice(4)
   if(!spell(prayer)||prayer==='flower'&&!s.flags.flower)return reject('Defeat the Bell Warden to unlock this prayer.')
   action=Number(to.slice(4));sel=prayer;click('assign');g.audio.play('linen');return
  }
  const worn=source.startsWith('eq'), i=Number(source.slice(worn?2:3)),from=worn?role():side==='bag'?null:side
  const item=from?s.worn[from][i]:s.bag[i]
  if(!item)return
  const slot=inventory[item][4]
  if(to==='stash'||to.startsWith('bag')){
   if(!from)return
   s.bag.push(item);s.worn[from][slot]=null;side='bag';filter='All';sel='bag'+(s.bag.length-1);info=inventory[item][0]+' returned to the satchel'
   g.c.equip(stats(s));g.audio.play('satchel')
  }else if(to.startsWith('eq')||to.startsWith('who')){
   if(to.startsWith('eq')&&+to[2]!==slot)return reject('This goes in the '+slots[slot].toLowerCase()+' slot.')
   const dest=to.startsWith('who')?+to[3]:who
   if(roles[dest]===from)return
   info=equip(g,roles[dest],i,from);who=dest;sel='eq'+slot;side='bag';filter='All'
  }else return
  g.save();draw()
 })
 return {open,close,menuKey,bindSlot(i){action=i;open('spells');if(g.menu==='spells')click('bind')}}
}
