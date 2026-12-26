import {byId,element,dist,set,roles,round,shortKey,icon,fmt,clamp} from './util.js'
import {SPELLS} from './combat/data.js'
export const spell=k=>SPELLS.find(v=>v.key===k)
export function describe(s,g){const tip=s.key==='bless'&&g?` Try ${g.c.get('duelist').name}, your duelist.`:'';return '<b>'+s.name+'</b><p>'+s.desc+tip+'</p><em>'+s.cost+' mana &nbsp; ◆ &nbsp; '+(s.cast?s.cast+' s · stand still':'Instant')+' &nbsp; ◆ &nbsp; '+s.range+' m'+(s.cd?' &nbsp; ◆ &nbsp; '+s.cd+' s cooldown':'')+'</em>'}
const bar=(v,max,cls='')=>'<div class="meter '+cls+'"><i style="width:'+clamp(100*v/max,0,100)+'%"></i></div>'
function fx(b){return '<span class="status '+(b.bad?'bad':'')+'">'+(b.key==='guard'?'<i class="bracing"></i>':icon(b.icon))+'<b>'+round(b.left)+'</b></span>'}
function frame(a,g,full){
 const self=a===g.c.p,n=Math.ceil(a.hp),def=a.maxHp-n,pct=100*n/a.maxHp,inc=Math.min(a.incoming||0,n)*100/a.maxHp
 let text=full?n+' / '+a.maxHp:def?'−'+def:'',extra=a.shield?' <span class="sky">+'+a.shield+'</span>':''
 let heal=g.nextHeal?.get(a.id),gain=Math.max(0,Math.min(100-pct,(heal?.hp||0)*100/a.maxHp))
 const job=full&&!self?'<div class="roleTag">'+g.field.job(a)+'<span>'+g.field.target(a)+'</span></div>':''
 return '<div class="dots">'+(a.cleansed>g.time?'<span class="cleaned">Absolved</span>':'')+a.buffs.slice().sort((a,b)=>b.bad-a.bad).map(fx).join('')+'</div>'+
 '<div class="line"><span>'+(full?'':'<small>F'+(roles.indexOf(a.id)+1)+'</small> ')+a.name+'</span><strong>'+extra+' '+(a.dead?'FALLEN':text)+'</strong></div>'+
 '<div class="meter '+(pct<33?'low':pct<58?'half':'')+'"><i style="width:'+pct+'%"></i><em style="left:'+pct+'%;width:'+gain+'%"></em><u style="width:'+inc+'%;left:'+(pct-inc)+'%"></u><s style="width:'+Math.min(100,a.shield*100/a.maxHp)+'%"></s></div>'+
 job+(self&&full?'<div class="mp">'+bar(a.mana,a.maxMana,'mana')+'<b>'+Math.floor(a.mana)+' / '+a.maxMana+'</b></div>':'')
}
function h(s){return '<span class="keystone">'+s+'</span>'}
export function hud(g){
 let root=byId('screen')
 root.innerHTML='<div id="vignette"></div><div id="play"><div id="markers"></div><div id="mission"></div><div id="help"></div><div id="enemy"></div><div id="readout"></div><div id="floats"></div><div id="talkback"></div><div id="near"></div><div id="notices"></div><div id="unit" class="plate flank"></div><div id="party"></div><div id="focus" class="plate flank"></div><div id="casting"></div><div id="actions"></div><div id="pocket"></div><div id="denial"></div></div><div id="wheel"></div><div id="scene"></div><div id="menu"></div><div id="tooltip"></div>'
 g.field.mount(root)
 let party=roles.slice(1).map(id=>{let f=element('plate',byId('party'));f.dataset.ally=id;return f})
 let actions=Array.from({length:8},(_,i)=>{let b=element('slot',byId('actions'));b.dataset.slot=i;return b})
 const notes=[],words=[],numbers=[]
 function toast(text){notes.unshift({t:g.time+4.4,text});notes.length=Math.min(4,notes.length)}
 function bark(who,text){words.unshift({t:g.time+4.5,text,who});words.length=Math.min(4,words.length)}
 function absolved(a){
  for(let j=words.length-1;j>=0;j--)if(words[j].who===a.name&&words[j].text.includes('get this thing off'))words.splice(j,1)
  if(g.error?.includes(a.name))g.errorAt=0
 }
 function err(text){g.error=text;g.errorAt=g.time+1.6}
 function pop(a,text,col){if(!a)return
  let e=element('float',byId('floats'),text);e.style.color=col;numbers.push({e,a,start:g.time})}
 function tooltip(html){let box=byId('tooltip');set(box,html)
  if(html){let x=g.mx/g.scale,y=g.my/g.scale
   let right=x<innerWidth/g.scale*.42,edge=right?innerWidth/g.scale-282:19
   let messages=byId(right?'notices':'talkback')
   box.style.left=edge+'px';box.style.top=Math.max(right?176:168,Math.min(350,messages.offsetTop-box.offsetHeight-16))+'px'}}
 function update(){
  const c=g.c,t=g.time,selected=c.get(g.target),hover=g.hover,e=g.foe()
  byId('play').hidden=!!g.talk||!!g.menu
  if(g.talk||g.menu){tooltip('');return}
  let preview=c.cast&&c.preview?.(c.cast.key,c.cast.target)
  g.nextHeal=new Map((preview?.targets||[]).map(v=>[v.id,v]))
  function unit(el,a,full){
   el.dataset.ally=a.id;set(el,frame(a,g,full))
   el.classList.toggle('selected',selected===a);el.classList.toggle('hovered',hover===a)
   el.classList.toggle('pending',c.cast?.target===a.id)
   el.classList.toggle('distant',dist(c.p,a)>24);el.classList.toggle('dead',a.dead)
  }
  party.forEach((el,i)=>unit(el,c.party[i+1],false));unit(byId('unit'),c.p,true);byId('focus').hidden=!selected||selected===c.p;if(selected&&selected!==c.p)unit(byId('focus'),selected,true)
  const ailment=a=>a.buffs.find(b=>b.key==='curse')||a.buffs.find(b=>b.key==='sunder')
  const patient=c.active&&c.party.find(b=>!b.dead&&b.buffs.some(t=>t.key==='curse'))||c.active&&c.party.find(b=>!b.dead&&ailment(b))
  const remedy=patient&&(ailment(patient).key==='curse'?'cleanse':'ward')
  actions.forEach((el,i)=>{
   let s=spell(g.s.bar[i]),cd=c.cd[s.key]||0,gcd=c.gcd
   let rest=cd>0?cd/s.cd:gcd/1.15
   el.classList.toggle('remedy',remedy===s.key)
   el.classList.toggle('poor',c.p.mana<s.cost);el.classList.toggle('live',c.cast?.key===s.key)
   set(el,icon(s.icon)+(rest>0?'<div class="cd" style="height:'+Math.min(100,rest*100)+'%"></div>':'')+(cd>0?'<b>'+round(cd)+'</b>':'')+h(shortKey(g.settings.keys[i])))
  })
  const a=e?.action
  byId('enemy').dataset.foe=e?.id||''
  set(byId('enemy'),e?'<div class="plate"><div class="line">'+e.name+' '+(e.boss?' · '+['','I','II','III'][e.phase]:'')+'<b>'+round(100*e.hp/e.maxHp)+'%</b></div>'+bar(e.hp,e.maxHp,'blood')+'<span class="tot">'+g.field.target(e)+'</span></div>'+
   (a&&!a.hit?'<div class="phrase '+(a.interruptible?'interrupt':'')+'">'+bar(a.t,a.windup,'orange')+'<div class="line">'+(a.interruptible?'◆ ':'')+a.name+' → '+(c.get(a.target)?.name||'')+'<b>'+fmt(Math.max(0,a.windup-a.t))+' s</b></div></div>':'')+'<div class="foebuffs">'+e.buffs.map(fx).join('')+'</div>':'')
  let k=c.cast
  set(byId('casting'),k?'<div class="phrase">'+bar(k.t,k.total,'casting')+'<div class="line">'+k.name+' &nbsp; · &nbsp; '+(spell(k.key)?.target==='party'?'Company':c.get(k.target)?.name||'Mara')+g.field.estimate(preview)+'<b>'+fmt(k.left)+' s</b></div></div>':'')
  set(byId('denial'),g.errorAt>t?g.error:'')
  let threat=c.hazards.find(h=>dist(h,c.p)<=h.r)
  set(byId('readout'),threat?'Step clear &nbsp; '+fmt(threat.left)+' s':c.p.mana<50?(c.active?(g.s.items.potion&&!c.cd.potion?'Low mana · Q for river water':'Low mana'):(g.s.items.drink?'Low mana · V to drink':'Rest to recover mana')):'')
  set(byId('near'),g.near?'<kbd>E</kbd> '+g.near.label:'')
  set(byId('notices'),notes.filter(x=>x.t>t).map(x=>'<div>'+x.text+'</div>').join(''))
  set(byId('talkback'),words.filter(x=>x.t>t).map(x=>'<div><b>'+x.who+'</b> &nbsp; '+x.text+'</div>').join(''))
  let goal=g.objective?.()||''
  if(patient){
   const slot=g.s.bar.indexOf(remedy)
   const action=slot===-1?'':('<kbd>'+shortKey(g.settings.keys[slot])+'</kbd> '+spell(remedy).name)
   goal+='<div class="aid">'+patient.name+' · '+ailment(patient).name+' &nbsp; '+action+'</div>'
  }
  for(const enemy of c.enemies){
   const b=enemy.active&&enemy.buffs.find(b=>b.key==='chains'||b.key==='stun')
   if(b)goal+='<div class="bound">'+enemy.name+' · '+b.name+' &nbsp; '+round(b.left)+' s</div>'
  }
  set(byId('mission'),goal)
  set(byId('help'),c.active?'':'<b>N</b> Map &nbsp; <b>Z</b> Face &nbsp; <b>M</b> Track &nbsp; <b>J</b> Journal &nbsp; <b>B</b> Prayers &nbsp; <b>I</b> Satchel &nbsp; <b>H</b> Help &nbsp; <b>Esc</b> Menu')
  set(byId('pocket'),[['Q','potion'],['T','tonic'],['V','drink'],['G','bread']].map(([key,id],i)=>c.cd[id]>0||c.active&&i>1?'':'<span class="slot" data-use="'+id+'">'+icon(i,true)+h(key)+'<b>'+(c.cd[id]>0?round(c.cd[id])+'s':g.s.items[id])+'</b></span>').join(''))
  for(let i=numbers.length-1;i>=0;i--){
   let {e,a,start}=numbers[i],u=t-start,p=g.v.project(a.x,1.9+u*.87,a.z)
   if(!p||u>1){e.remove();numbers.splice(i,1);continue}
   e.style.transform='translate('+p.x/g.scale+'px,'+p.y/g.scale+'px)';e.style.opacity=Math.min(1,(1-u)*2.4)
  }
  let tt=g.field.draw(e,selected)
  if(g.overSlot!=null){let i=+g.overSlot;tt=describe(spell(g.s.bar[i]),g)+'<p>'+(g.settings.hover&&g.settings.each[i]?'Mouseover first · ':'')+'Click to cast · Shift-click to rebind · B to arrange</p>'}
  if(hover?.friendly){tt='<b>'+hover.name+'</b> · '+g.field.job(hover)+' &nbsp; '+Math.ceil(hover.hp)+' / '+hover.maxHp+' &nbsp; · &nbsp; '+round(dist(c.p,hover))+' m'+(hover.dead?'<p>Recall with R after battle.</p>':'')+g.field.detail(hover)+hover.buffs.map(b=>'<p>'+b.name+' · '+fmt(b.left)+' s<br>'+b.desc+'</p>').join('')}
  if(hover&&selected&&hover!==selected&&g.settings.hover)tt+='<p><em>Mouseover &nbsp; · &nbsp; '+selected.name+' stays selected</em></p>'
  if(g.overUse)tt=({potion:'River water · Restore 145 mana',tonic:'Red tonic · Restore 60 health',drink:'Flask · Sit for 8 s outside battle for full mana',bread:'Share bread for 3 s · Restore 45 health to the party'})[g.overUse]
  tooltip(g.wheel||g.orbit?'':tt)
 }
 function clear(){notes.length=0;words.length=0;g.errorAt=0;numbers.length=0;byId('floats').replaceChildren();tooltip('')}
 return {update,toast,bark,pop,err,tooltip,clear,absolved}
}
