import {byId,clamp,dist,set,roles} from './util.js'
const orders=['focus','interrupt','move','regroup','hold','mark']
const labels=['Focus fire','Interrupt','Move','Regroup','Hold','Mark']
const verbs=['Attack together','Break cast or bind','To this ground','Back to Mara','Keep position','Priority target']
const symbols=['✦','ϟ','➤','⟲','Ⅱ','◆']
export function ordersUI(g){
 let root=byId('wheel')
 function start(toggle=false){
  if(g.hall){g.ui.err('Give orders beyond the hall');return}
  g.orbit=false;if(document.pointerLockElement)document.exitPointerLock()
  let x=g.mx<0?innerWidth/2:g.mx,y=g.my<0?innerHeight/2:g.my,target=g.under||g.v.pick(x,y)
  if(target?.friendly||!target||target.npc)target=g.foe()
  let origin=g.v.point(x,y)
  g.wheel={x,y,ox:clamp(x/g.scale,219,innerWidth/g.scale-219),oy:clamp(y/g.scale,209,innerHeight/g.scale-213),target,origin,toggle,who:g.who||0,choice:-1,dx:0,dy:0,since:performance.now()}
  document.body.style.cursor='none';paint()
 }
 function paint(){
  let w=g.wheel;if(!w)return
  let who=w.who===0?'Company':g.c.party[w.who].name,t=w.target,l=dist(g.c.p,w.origin)
  let a=Math.atan2(w.dy,w.dx),r=Math.hypot(w.dy,w.dx),i=w.choice
  let d=i===2?Math.ceil(l)+' m':i===3||i===4?'':t?t.name+' · '+Math.ceil(dist(g.c.p,t))+' m':'No foe'
  let cursorX=Math.cos(a)*Math.min(152,r),cursorY=Math.sin(a)*Math.min(152,r)
  root.style.left=w.ox+'px';root.style.top=w.oy+'px'
  set(root,'<div class="disc">'+labels.map((v,j)=>{let u=j*Math.PI/3;return '<span class="sector '+(j===i?'aimed':'')+'" style="transform:translate('+Math.sin(u)*128+'px,'+-Math.cos(u)*127+'px)"><strong>'+symbols[j]+'</strong>'+v+'</span>'}).join('')+
  '<div class="hub"><b>'+who+'</b><small>'+(i<0?'Drag to order':verbs[i])+'</small><span>'+d+'</span></div><div class="pointer" style="transform:translate('+cursorX+'px,'+cursorY+'px) rotate(45deg)"></div><footer>Scroll or Tab for ally &nbsp; · &nbsp; Esc cancels</footer></div>')
 }
 function move(e){
  let w=g.wheel;w.dx=(e.clientX-w.x)/g.scale;w.dy=(e.clientY-w.y)/g.scale
  w.choice=Math.hypot(w.dx,w.dy)<27?-1:(Math.round(Math.atan2(w.dx,-w.dy)*3/Math.PI)+6)%6
  paint()
 }
 function select(d){
  const w=g.wheel
  if(!w)return
  const index=w.choice<0?0:(w.choice+d+6)%6
  w.choice=index;w.dx=Math.sin(index*Math.PI/3)*129;w.dy=-Math.cos(index*Math.PI/3)*129;paint()
 }
 function cycle(d){let w=g.wheel;w.who=(w.who+d+5)%5;paint()}
 function finish(commit=true){
  let w=g.wheel;if(!w)return
  let i=w.choice;if(!w.toggle&&i<0&&performance.now()-w.since<230)i=5
  g.wheel=null;set(root,'');document.body.style.cursor=''
  if(commit&&i>=0){g.who=w.who;g.c.order(orders[i],roles[w.who]==='priest'?'all':roles[w.who],w.target?.id,w.origin)}
 }
 return {start,move,cycle,finish,paint,select}
}
