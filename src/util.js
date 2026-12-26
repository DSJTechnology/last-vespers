export const roles=['priest','tank','duelist','ranger','mage'], names=['Mara','Bram','Nessa','Kit','Ione']
export const npcs={merchant:'Sabine',smith:'Jory',cook:'Odel',reader:'Lew',tender:'Tess',trainee:'Perrin'}
export const byId=id=>document.getElementById(id),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),round=Math.ceil
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),face=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z),pos=([x,z])=>({x,z}),delta=a=>Math.atan2(Math.sin(a),Math.cos(a)),lerp=(a,b,t)=>a+(b-a)*t;
export const set=(el,html)=>{if(el.old!==html){el.innerHTML=html;el.old=html}}
export function icon(n,item=false){
 const relic=item&&n>=16
 if(relic)n-=16
 if(relic){
  // Measured boundaries on the hand-painted 1254 px sheet.
  const row=Math.floor(n/3)
  return '<i class="pic relic" style="background-size:300% '+[321.54,301.44,289.38][row]+'%;background-position:'+(n%3)*50+'% '+[0,46.78,98.72][row]+'%"></i>'
 }
 return '<i class="pic '+(item?'goods':'')+'" style="background-position:'+((n%4)*100/3)+'% '+(Math.floor(n/4)*100/3)+'%"></i>'
}
export function shortKey(k){return ({BracketLeft:'[',BracketRight:']',Minus:'−',Equal:'=',Semicolon:';',Comma:',',Period:'.'})[k]||k.replace('Key','').replace('Digit','').replace('Numpad','N').replace('Backquote','~').replace('Arrow','')}
export function element(cls,parent,html=''){let e=document.createElement('div');e.className=cls;e.innerHTML=html;parent.append(e);return e}
export const guest=a=>a.friendly||a.npc,fmt=n=>n>=10?String(round(n)):n.toFixed(1)
