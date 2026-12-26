import {element,byId,set,dist,clamp,fmt,round,roles} from './util.js'
const titles={priest:'Priest',tank:'Tank',duelist:'Duelist',mage:'Frost mage',ranger:'Ranger'}
const action={chop:'Shield cut',slash:'Cut',frost:'Ice lance',shot:'Aimed shot',charge:'Breakwater',lunge:'Red Thread',peel:'Draw Fire',counter:'Still Tongue',control:'Interrupt'}
const colors=['#e1c890','#8ec5ff','#ffa490','#a4e395','#c9afff']
export function field(g){
 let layer,command,score,prompt,trustFeed,labels=[],lastBattle=false,until=0
 function mount(root){
  let play=byId('play')
  layer=element('nameLayer',play)
  command=element('ordersBar',play);command.id='command'
  score=element('score',play);score.dataset.cmd='score'
  prompt=element('movehelp',play)
  trustFeed=element('trustFeed',root)
 }
 function reset(){g.noFoe=null;g.movingAlly=null;lastBattle=false;until=0;trustFeed?.replaceChildren();labels.forEach(el=>el.hidden=true)}
 const job=a=>titles[a.role]||''
 const aimed=a=>g.c.get((!a.action?.hit&&a.action?.target)||a.target||(!a.friendly&&g.c.enemyTarget?.(a.id)))
 function target(a){
  let b=aimed(a)
  return b&&!b.dead&&b!==a?'→ '+b.name:''
 }
 function detail(a){
  let k=g.c.command?.(a.id)
  return (a.incoming?'<p class="minus">Stripes · '+Math.ceil(a.incoming)+' incoming damage</p>':'')+
   (g.nextHeal?.get(a.id)?.hp?'<p class="plus">Pale green · +'+Math.round(g.nextHeal.get(a.id).hp)+' on completion</p>':'')+
   (a!==g.c.p&&k?'<p>'+k.name+' · '+g.s.trust[a.id]+' trust<br><em>'+k.desc+'</em></p>':'')
 }
 function trust(a,e){
  if(!a)return
  let el=element(e.delta>0?'up':'down',trustFeed,'<b>'+a.name+'</b> &nbsp; '+(e.delta>0?'+':'')+e.delta+' trust &nbsp; · &nbsp; '+e.text)
  if(trustFeed.children.length>4)trustFeed.firstChild.remove()
  setTimeout(()=>el.remove(),4600)
 }
 function estimate(p){
  if(!p?.targets?.length)return ''
  let value=p.targets.reduce((n,r)=>n+r.hp,0)
  return value>0?'<span class="forecast">+'+Math.round(value)+' health</span>':''
 }
 function execute(key){
  let c=g.c,who=g.target&&g.target!==c.p.id?g.target:'all',foe=g.foe()
  if(key==='score'){g.settings.hideMeter=!g.settings.hideMeter;window.ledger.write('settings',g.settings);return}
  if(key==='cancelWand'){c.wand?.(null);return}
  if(g.hall||c.wiped)return
  if(key==='special'){
   if(who==='all')return g.ui.err('Select a companion first · F2–F5')
   return c.special?.(who,foe?.id)
  }
  if(key==='move'){g.movingAlly=who;return}
  c.order(key,who,foe?.id,null)
 }
 function plates(e){
  const c=g.c,w=innerWidth/g.scale,h=innerHeight/g.scale,used=[]
  let i=0
  if(!g.hall&&!c.wiped){
   let actors=c.enemies.filter(a=>!a.dead&&(a.active||!c.active&&dist(a,c.p)<22)).sort((a,b)=>Number(b===e)-Number(a===e))
   if(c.active)actors.push(...c.party.slice(1).filter(a=>!a.dead))
   for(let a of actors){
    const friendly=a.friendly,xz=g.v.project(a.x,a.boss?3.9:friendly?2.12:2.82,a.z)
    if(!xz||xz.x<0||xz.x>innerWidth||xz.y<0||xz.y>innerHeight*.73)continue
    let k=a.action,spell=k&&!k.hit&&(k.name||action[k.key]),mark=a.marked>0
    let span=friendly?106:a.boss?184:154,hh=friendly?41:59
    let x=clamp(xz.x/g.scale,span/2+5,w-span/2-5),y=clamp(xz.y/g.scale,114+hh,h-368)
    // Leave the room for a windup even on the quiet frames. A plate should
    // stay still as the cast fills and should not sit across a neighbour's face.
    const sx=x,sy=y,half=span/2,top=115+hh,low=h-355
    const valid=(x,y)=>x>=half+4&&x<=w-half-4&&y>=top&&y<=low&&
      (x-half>=315||y-hh>=160)&&(x+half<=w-220||y-hh>=180)&&
      !used.some(b=>Math.abs(b.x-x)<b.span/2+half+5&&y>b.y-b.hh-5&&y-hh<b.y+5)
    if(!valid(sx,sy)){
     let best=Infinity
     // Test aligned edges first, then a second row. Reserve the top strip
     // for the main cast and keep the centre below the fight free.
     const xs=[sx],ys=[sy]
     for(let b of used){
      const pad=half+b.span/2+6
      xs.push(b.x-pad,b.x+pad)
      ys.push(b.y-b.hh-6,b.y+hh+6)
     }
     ys.push(top,184+hh)
     for(let ty of ys)for(let tx of xs){
      const score=Math.abs(sx-tx)+(sy<ty?2.3:.86)*Math.abs(sy-ty)
      if(score<best&&valid(tx,ty)){x=tx;y=ty;best=score}
     }
     if(best===Infinity&&friendly)continue
    }
    used.push({x,y,span,hh})
    let el=labels[i]??=element('unitName',layer);i++
    el.hidden=false;el.className='unitName '+(friendly?'friendName':a===e?'foeName chosenFoe':'foeName')
    el.style.left=x+'px';el.style.top=y+'px';el.style.width=span+'px'
    const anchor=g.v.project(a.x,a.boss?3.14:friendly?1.84:2.24,a.z)||xz
    const dx=anchor.x/g.scale-x,dy=anchor.y/g.scale-y,len=Math.hypot(dx,dy)
    el.style.setProperty('--stem',len>40?Math.max(0,len-8)+'px':'0px')
    if(len>40)el.style.setProperty('--bearing',Math.atan2(dy,dx)+'rad')
    if(friendly){delete el.dataset.foe;el.dataset.ally=a.id}else{delete el.dataset.ally;el.dataset.foe=a.id}
    let fill=spell?Math.round(clamp(100*k.t/k.windup,0,100)):0
    let aimedAt=aimed(a)
    set(el,(mark?'<strong>◆ </strong>':'')+a.name+(!friendly&&aimedAt?.friendly?'<small> → '+aimedAt.name+'</small>':'')+
      (!friendly?'<div class="sliver"><i style="width:'+Math.round(a.hp/a.maxHp*100)+'%"></i></div>':'')+
      (spell?'<div class="tinyCast" style="--pct:'+fill+'%">'+(k.interruptible?'◆ ':'')+spell+'</div>':''))
   }
  }
  for(;i<labels.length;i++)labels[i].hidden=true
 }
 function draw(e,sel){
  const c=g.c,party=c.party
  if(c.active&&!lastBattle)until=Infinity
  if(!c.active&&lastBattle){until=g.time+12;g.movingAlly=null}
  lastBattle=c.active
  let who=sel&&sel!==c.p?sel:null,stat=who&&c.command?.(who.id)
  let rows=party.map((a,i)=>({a,i,d:Math.round(c.battle?.[a.id]?.damage||0)})).sort((a,b)=>b.d-a.d)
  const meter=c.active||until>g.time
  score.style.top=c.active?'23px':g.settings.minimap?'248px':'67px'
  set(score,meter?'<div class="meterHead">'+(c.active?'Damage':'Last fight')+'<span>'+(g.settings.hideMeter?'+':'−')+'</span></div>'+(g.settings.hideMeter?'':rows.map(({a,i,d})=>'<div style="--pct:'+Math.round(100*d/Math.max(1,rows[0].d))+'%;--dye:'+colors[i]+'"><b>'+a.name+'</b><span>'+d+'</span></div>').join('')):'')
  let cmd=(k,t,hint,extra='')=>'<button class="'+extra+'" data-cmd="'+k+'">'+t+(hint?'<small>'+hint+'</small>':'')+'</button>'
  let special=stat?(stat.armed?'Watching':stat.name)+(stat.left>0?' · '+round(stat.left):stat.upgraded?' +':''):'Select ally'
  set(command,g.hall||c.wiped?'':'<div class="commandHead">'+(who?who.name+' · '+job(who):'Company')+(stat?.doing?' &nbsp; / &nbsp; '+stat.doing:'')+'</div><div class="direct">'+cmd('special',special,'Alt 1',!stat||stat.left>0?'muted':stat.armed?'armed':'signature')+cmd('focus','Attack','Alt 2')+cmd('move','Move','Alt 3')+cmd('hold','Hold','Alt 4')+cmd('regroup','Return','Alt 5')+'</div>')
  set(prompt,g.movingAlly?'Click ground for '+(c.get(g.movingAlly)?.name||'the company')+' &nbsp; · &nbsp; Esc cancels':c.wandTarget?cmd('cancelWand','Wand firing · Stop'):'')
  plates(e)
  const cmdKey=g.tool?.dataset.cmd
  if(cmdKey){
   if(cmdKey==='score')return ''
   if(cmdKey==='special')return stat?'<b>'+stat.name+'</b> · '+stat.cd+' s<p>'+stat.desc+'</p><em>'+who.name+' · '+g.s.trust[who.id]+' trust · '+(stat.upgraded?'Improved':'Improves at 70')+'</em>':'<b>Companion ability</b><p>Select a friend, then a foe. Press Alt 1.</p>'
   return '<b>'+(who?.name||'Company')+'</b><p>'+({focus:'Focus fire on the selected enemy. You can also Shift-click the enemy.',move:'Click here, then click a spot on the ground within 23 m.',hold:'Hold your ground.',regroup:'Break off and come back to Mara.',cancelWand:'Stop shooting between prayers.'})[cmdKey]+'</p>'
  }
  let foe=g.under
  return foe&&!foe.npc&&!foe.friendly?'<b>'+foe.name+'</b> · '+round(dist(foe,c.p))+' m<p>'+round(foe.hp)+' / '+foe.maxHp+' &nbsp; '+target(foe)+'</p>'+foe.buffs.map(b=>'<p>'+b.name+' · '+fmt(b.left)+' s<br>'+b.desc+'</p>').join('')+'<em>Click to target · Shift-click to focus<br>Right-click in combat to toggle wand</em>':''
 }
 return {mount,draw,reset,job,target,estimate,execute,trust,detail}
}
