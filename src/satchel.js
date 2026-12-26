import {inventory,slots} from './estate.js'
import {roles,icon} from './util.js'
export function squares(g,who,sel,side,filter,button,label,members,compare,title){
 const s=g.s,w=s.worn[roles[who]],a=g.c.party[who],locked=g.c.active||g.c.cast
 const keys=side==='bag'?s.bag:s.worn[side],worn=sel.startsWith('eq'),selected=worn?w[+sel.slice(2)]:sel?keys[+sel.slice(3)]:null
 const rows=keys.map((key,index)=>({key,index})).filter(row=>row.key&&(filter==='All'||slots[inventory[row.key][4]]===filter))
 const stacked={}
 for(let {key,index} of rows){const row=stacked[key]??={key,index,count:0};row.count++;if(sel==='bag'+index)row.index=index}
 const cells=Object.values(stacked).sort((a,b)=>inventory[a.key][4]-inventory[b.key][4]||a.index-b.index)
 function tile(key,j,equipped=false,count=1){
  let item=inventory[key],id=(equipped?'eq':'bag')+j
  return button(id,(item?icon(item[1],true):'<i class="emptySlot">◇</i>')+(count>1?'<strong>×'+count+'</strong>':'')+
   '<span>'+(equipped?'<small>'+slots[j]+'</small>':'')+(item?item[0]:'Empty')+'</span>',id===sel)
 }
 let stats=title+' &nbsp; · &nbsp; '+a.maxHp+' health &nbsp; · &nbsp; '+Math.round(a.power*100)+'% power &nbsp; · &nbsp; '+Math.round(a.armor*100)+'% guard'
 return members()+'<p class="soft">'+stats+'</p><div class="columns kitgrid"><section>'+label('Worn by '+a.name)+'<div class="worn">'+w.map((item,i)=>tile(item,i,true)).join('')+'</div></section><section>'+
 '<div class="satTitle">'+label('Shared equipment')+'<span>'+keys.filter(Boolean).length+(keys.filter(Boolean).length===1?' item':' items')+'</span></div>'+
 '<select id="owner"><option value="bag">In the satchel</option>'+roles.map((id,j)=>j!==who?'<option value="'+id+'" '+(side===id?'selected':'')+'>Swap with '+g.c.party[j].name+'</option>':'').join('')+'</select>'+
 '<div class="kitFilter">'+['All',...slots].map(slot=>button('filter'+slot,slot,filter===slot)).join('')+'</div>'+
 '<div class="squares" data-stash="1">'+cells.map(o=>tile(o.key,o.index,false,o.count)).join('')+Array.from({length:Math.max(1,12-cells.length)},()=>'<div class="space"></div>').join('')+'</div>'+
 '<small class="soft">Drag to a slot or name. Drop gear here to stow it.</small></section>'+
 '<section>'+(selected?compare(selected,worn)+button('equip',worn?'Put in satchel':side==='bag'?'Equip on '+a.name:'Exchange with '+g.c.get(side).name,true,!!locked):'<article><h2>Compare equipment</h2><p>Pick a square to compare an item with what '+a.name+' wears.</p></article>')+
 '<hr>'+label('Shared provisions')+'<div class="ration">'+Object.entries(s.items).map(([k,n])=>button('use'+k,icon(inventory[k][1],true)+n,false,!n||!!locked)).join('')+'</div></section></div>'
}

// Custom pointer drag keeps positions in viewport pixels, even with UI scaling.
export function grip(el,page,drop){
 let grab,ghost,over,swallow=false
 function clear(){
  ghost?.remove();ghost=null;grab=null;over?.classList.remove('landing');over=null
  el.classList.remove('dragging')
 }
 function locate(e){return document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pick],[data-stash]')}
 el.addEventListener('pointerdown',e=>{
  swallow=false
  if(e.button||!['bag','spells'].includes(page()))return
  let hit=e.target.closest('[data-pick]'),id=hit?.dataset.pick
  if(!hit?.querySelector('.pic')||!(page()==='bag'?/^(bag|eq)\d+$/:/^(slot|pick)/).test(id))return
  grab={hit,id,x:e.clientX,y:e.clientY}
 })
 window.addEventListener('pointermove',e=>{
  if(!grab)return
  if(!grab.hit.isConnected)return clear()
  if(!ghost){
   if(Math.hypot(e.clientX-grab.x,e.clientY-grab.y)<6)return
   ghost=grab.hit.querySelector('.pic').cloneNode(true);ghost.classList.add('ghost');document.body.append(ghost)
   el.classList.add('dragging')
  }
  ghost.style.transform='translate('+(e.clientX-24)+'px,'+(e.clientY-24)+'px)'
  const dest=locate(e)
  if(over!==dest){over?.classList.remove('landing');over=dest;dest?.classList.add('landing')}
 })
 window.addEventListener('pointerup',e=>{
  if(!grab)return
  const id=grab.id,b=locate(e),target=b?.dataset.pick||(b?.dataset.stash?'stash':null)
  swallow=!!ghost;clear()
  if(swallow&&target&&id!==target)drop(id,target)
 })
 el.addEventListener('click',e=>{if(swallow){e.stopImmediatePropagation();e.preventDefault();swallow=false}},true)
 window.addEventListener('blur',clear);window.addEventListener('pointercancel',clear)
 window.addEventListener('keydown',e=>{if(grab&&e.key==='Escape'){e.stopImmediatePropagation();clear()}},true)
}

