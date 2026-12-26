import {DUNGEON,HALL} from './layout.js'
import {chapters} from './estate.js'
import {dist} from './util.js'
const hints={
 bed:'Your own room on the south side of the hall. Use the bed for a full rest.',shop:'Find Vale at the east landing, opposite the ferry. Buy supplies or sell equipment.',
 main:'Bram engages as you approach. Pause on the bridge to drink or make a plan.',back:'The old threshold. Return to the hall, reset the foundry and retain the things you gathered.',
 exit:'Beyond the great bell. Gather everyone before heading back.',
 door:'Leave through the brass doors. Everyone follows when you’re ready.',supper:'The table in the northwest corner. Save room for Odel’s stew.',
 merchant:'Find Sabine at the apothecary. Trade spare gear, buy a flask or ask about her family.',
 east:'Find the chapel on the right of the Ropewalk. Lio’s handbell is still there.',
 ranger:'Kit keeps a list of names in his sleeve.',duelist:'Nessa wants to take the lead at the crossing.',mage:'Ione knows something about the way a voice sticks to brass.',
 tank:'Bram has been drawing the route on his cuff.',smith:'Jory works the forge.',reader:'Lew keeps the archive.',cook:'Odel is serving salt bread.',tender:'Tess keeps the hearth.',trainee:'Perrin is working on his footwork.'
}
const defs=`<defs>
<pattern id="grid" width="31" height="31" patternUnits="userSpaceOnUse"><path d="M0 31V0H31" fill="none" stroke="#aacac4" opacity=".11"/></pattern>
<pattern id="tide" width="24" height="18" patternUnits="userSpaceOnUse"><path d="M0 3q6 -5 12 0t12 0" stroke="#b6cfb6" fill="none" opacity=".085"/></pattern>
<radialGradient id="lagoon"><stop stop-color="#19434b"/><stop offset="1" stop-color="#0f2430"/></radialGradient></defs>
<rect x="3" y="3" width="550" height="459" fill="url(#lagoon)" stroke="#ad884f" rx="9"/>
<rect x="10" y="10" width="536" height="445" fill="url(#grid)" stroke="#b7975a" stroke-width=".5"/>`
const rose=`<g transform="translate(491 56)" stroke="#cc9d58"><circle fill="#142939" r="27"/><circle fill="none" r="21"/><path d="M0 -31L5 -5L31 0L5 5L0 31L-5 5L-31 0L-5 -5Z" fill="#ead186"/><path d="M0 -31V31L-5 5L-31 0L-5 -5Z" fill="#9c6533"/></g>`
const labels=(x,y,s,cls='',align='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" class="'+cls+'">'+s+'</text>'
const pin=(x,y,kind)=>'<g transform="translate('+x+','+y+')"><path d="M0 -10L7 0L0 10L-7 0Z" fill="'+kind+'" stroke="#fff1b9" stroke-width="1.3"/></g>'
export function chart(g){
 const p=g.c.p,c=g.c,list=g.compass.destinations(),target=g.compass.current()
 let shapes='',type='',dot='',world=g.hall?(x,z)=>[278+x*13,181+z*11.45]:(x,z)=>[280+x*3.41,433+z*1.19]
 function room(x,z,w,h,r=6,ink='#233842'){
  shapes+='<rect x="'+(x-w/2)+'" y="'+(z-h/2)+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+ink+'" stroke="#cea66e" stroke-width="1.3"/>'
 }
 function label(x,y,text,cls='',anchor){type+=labels(x,y,text,cls,anchor)}
 if(g.hall){
  room(278,181,257,294)
  room(278,383,173,110);label(278,421,'Mara’s room','gold')
  for(let x of [102,454])for(let z of [107,256])room(x,z,111,91)
  for(let x of [213,343]){room(x,71,51,16);room(x===213?179:377,266,29,37)}
  room(162,181,26,48,6,'#804225');room(390,181,36,44);room(278,180,42,284,3,'#562e2c')
  label(298,54,'Brass doors','gold','start');label(278,311,'Gathering hall','gold')
  label(101,78,'Library');label(101,228,'Kitchen');label(455,78,'Forge');label(455,228,'Training')
  for(let a of [...c.party.slice(1),...g.staff]){
   let [x,y]=world(a.x,a.z)
   shapes+='<circle cx="'+x+'" cy="'+y+'" r="4.1" fill="'+(a.npc?'#adcae3':'#8fe3b6')+'"/>'
   let align=a.id==='tender'?'end':a.id==='merchant'?'start':'middle'
   label(x+(align==='end'?-15:align==='start'?15:0),y+(align==='middle'?23:5),a.name,a.id===target.key?'gold':'',align)
  }
 }else{
  shapes+='<rect x="10" y="10" width="536" height="445" fill="url(#tide)"/><path d="M280 430V343L253 285V226L208 166V110L280 45 M280 343H460 M253 263H108" fill="none" stroke="#bc925a" stroke-width="9"/><path d="M280 430V343L253 285V226L208 166V110L280 45 M280 343H460 M253 263H108" fill="none" stroke="#392c23" stroke-width="5"/>'
  for(let [i,loc] of DUNGEON.packs.entries()){
   let [x,y]=world(...loc),cleared=c.cleared.has(i),boss=i===4||i===7
   room(x,y,boss?54:42,boss?39:30,boss?16:6,cleared?'#34624f':'#372d30')
   label(x,y+5,cleared?'✓':boss?'♛':'◆',cleared?'mint':'gold')
   const left=[0,1,7].includes(i)
   label(i===2?x:x+(left?-36:37),i===2?y+37:y+5,chapters[i],boss?'gold':'',i===2?'middle':left?'end':'start')
  }
  room(285,263,32,14);label(311,268,'Vale · Supplies','gold','start')
  room(112,263,24,49,12,'#493428');label(110,224,'Wick ferry','gold')
  label(307,437,'The threshold','gold','start')
  DUNGEON.notes.forEach(([x,z],i)=>{if(!g.s.flags['read'+i]){let [a,b]=world(x,z);shapes+=pin(a,b,'#b07c4f')}})
 }
 let [x,y]=world(p.x,p.z)
 dot+='<g transform="translate('+x+' '+y+') rotate('+g.v.yaw*180/Math.PI+')"><circle r="10" fill="#0b1721" stroke="#cdeaf0"/><path d="M0 -13L7 7L0 4L-7 7Z" fill="#8dffe5"/></g>'
 dot+=pin(...world(target.x,target.z),'#f5b348')
 let note=(target.key.startsWith('loot')?'Return to the fallen enemy and open the chest.':g.s.reserve===target.key?'Perrin is covering this role. Ask him to stand down to bring the other companion back.':target.key==='trainee'?'Talk here to change party members.':hints[target.key])||(target.key.startsWith('stitch')?'A personal effect on the ferry. Look for a red stitch.':'Read the brass lectern to learn about the people of Wick.')
 const options=list.map((v,i)=>'<button data-pick="route'+i+'" class="'+(v.key===target.key?'chosen':'')+'"><span>'+v.name+'</span><small>'+Math.round(dist(p,v))+' m</small></button>').join('')
 return '<div class="chart"><section><svg viewBox="0 0 556 465">'+defs+shapes+(!g.hall?rose:'')+type+dot+'</svg><p><em>▲ You</em> &nbsp; &nbsp; <b>◆ Tracking</b> &nbsp; &nbsp; North is up · sketch from Bram’s cuff</p></section><section><small class="rubric">'+(g.hall?'The Fifth Table':'The drowned foundry')+'</small><h2>'+target.name+'</h2><p>'+note+'</p><div class="rows">'+options+'</div><small class="soft">Click to track · Z faces the route in the world</small></section></div>'
}

