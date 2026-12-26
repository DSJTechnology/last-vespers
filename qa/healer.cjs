// Normal-speed, visible HUD only. No engine imports, state reads, clock changes,
// injected commands or save manipulation. Call after walking into each pull.
// Assumes mouseover enabled and the basic support spells on the action bar.
const fs = require('node:fs')
const path = require('node:path')
const icon = ['Mercy','Stillwater','Ivy','Pall','Choir','Absolve','Quickening','Daystar','Hush','Recall','Moor','Evergreen']
const costs=[28,14,13,20,42,8,14,15,12,24,18,29]
const timed = new Set(['Mercy','Stillwater','Choir','Evergreen'])

async function read(p) {
  return p.evaluate(()=>{
    const el=(s,r=document)=>r?.querySelector(s)
    const list=(s,r=document)=>[...(r?.querySelectorAll(s)||[])]
    const label=o=>(o?.innerText||'').replace(/\s+/g,' ').trim()
    const text=(s,r=document)=>label(el(s,r))
    const box=o=>o?.getBoundingClientRect()
    const center=o=>{const r=box(o);return r?{x:r.x+r.width/2,y:r.y+r.height/2}:null}
    const numberPair=s=>(s.match(/(\d+)\s*\/\s*(\d+)/)||[]).slice(1).map(Number)
    const atEnd=s=>Number(s.match(/([\d.]+)\s*s$/i)?.[1]||0)
    const visible=o=>!!(box(o)?.height && box(o)?.width && getComputedStyle(o).visibility!=='hidden')
    // The 4x4 illustrations are shared between the visible action bar and statuses.
    const sprite=o=>{
      const pic=el('.pic',o)
      if (!visible(pic)) return -1
      const style=getComputedStyle(pic)
      return Math.round(parseFloat(style.backgroundPositionX)*.03)+4*Math.round(parseFloat(style.backgroundPositionY)*.03)
    }
    const activeUI=visible(el('#unit'))&&visible(el('#party'))
    if (!activeUI) return {dialogue:text('#scene'),menu:text('#menu').slice(0,130),visible:false}
    const frame=o=>{
      const name=text('.line > span',o).replace(/^F\d\s*/,'')
      const data=text('.line strong',o)
      const [hp,max]=numberPair(data)
      const shield=Number(data.match(/\+(\d+)/)?.[1]||0)
      const lost=Number(data.match(/[−-](\d+)/)?.[1]||0)
      const bar=el('.meter',o)
      const ratio=sel=>Math.min(1,(box(el(sel,bar))?.width||0)/Math.max(1,bar.clientWidth*box(bar).width/bar.offsetWidth))
      const pct=max?hp/max:ratio('i')
      const status=list('.dots .status',o).map(b=>[sprite(b),Number(text('b',b))])
      return {name,...center(o),hp,max,pct,loss:max?max-hp:lost,shield,incoming:ratio('u'),
        fallen:/FALLEN/i.test(data),dim:Number(getComputedStyle(o).opacity)<.87,status}
    }
    const team=[frame(el('#unit')),...list('#party > .plate').map(frame)]
    const selected=frame(el('#focus'))
    const focus=team.find(a=>a.name===selected.name)
    if(focus && selected.max)Object.assign(focus,{hp:selected.hp,max:selected.max,pct:selected.pct,loss:selected.loss})
    const [mana,maxMana]=numberPair(text('#unit .mp b'))
    const slots=list('#actions .slot').map(o=>{
      const shade=el('.cd',o)
      return {key:text('.keystone',o),icon:sprite(o),cd:text('b',o),shade:box(shade)?.height||0}
    })
    const items=list('#pocket .slot').map(o=>({key:text('.keystone',o),count:text('b',o)}))
    const threat=text('#readout'),cast=text('#casting'),enemy=text('#enemy .plate'),warning=text('#enemy .phrase')
    const help=text('#help'),goal=text('#mission'),talk=text('#talkback'),loot=text('#notices')
    const defeat=/company has fallen|rally and try again/i.test(goal+' '+talk)
    return {visible:true,team,selected:selected.name,mana,maxMana,slots,items,threat,danger:/step clear/i.test(threat)?atEnd(threat):0,
      cast,remaining:atEnd(cast),enemy,warning,help,goal,talk,loot,denial:text('#denial'),defeat,
      active:!!enemy && !help && !defeat,aim:{x:innerWidth*.5,y:innerHeight*.365},safe:{x:innerWidth*.86,y:innerHeight*.147}}
  })
}

function concise(s) {
  if(!s?.visible) return {visible:false,dialogue:s?.dialogue,menu:s?.menu}
  return {health:Object.fromEntries(s.team.map(a=>[a.name,a.fallen?'fallen':a.hp!=null?a.hp+'/'+a.max:Math.round(a.pct*100)+'% (−'+a.loss+')'])),
    mana:s.mana,maxMana:s.maxMana,selected:s.selected,enemy:s.enemy,goal:s.goal}
}

async function wheel(p,s,opts) {
  const intended=opts.who||'Nessa',requested=opts.order||'Focus fire'
  const hub=async()=>p.evaluate(()=>{
    const root=document.querySelector('#wheel .disc')
    if (!root) return null
    const label=q=>(root.querySelector(q)?.innerText||'').replace(/\s+/g,' ').trim()
    return {name:label('.hub b'),target:label('.hub span'),selected:label('.sector.aimed'),
      choices:[...root.querySelectorAll('.sector')].map(o=>{const r=o.getBoundingClientRect()
        return {text:o.innerText,x:r.x+r.width/2,y:r.y+r.height/2}})}
  })
  const order={intended,requested,recipientBefore:s.selected}
  let cancel=true
  await p.mouse.move(s.aim.x,s.aim.y)
  await p.mouse.down({button:'middle'})
  try {
    await p.waitForTimeout(100)
    let w=await hub()
    // Cycle via the mouse wheel, even when this ally was used on the last pull.
    for(let n=0;w && n<5;n++){
      await p.mouse.wheel(0,100);await p.waitForTimeout(76)
      w=await hub()
      if(w?.name===intended)break
    }
    const target=w?.choices.find(a=>a.text.toLowerCase().includes(requested.toLowerCase()))
    if(w?.name!==intended || !target) return {...order,issue:'Recipient or action not visible'}
    await p.mouse.move(target.x,target.y,{steps:5})
    await p.waitForTimeout(opts.wheelDelay??250)
    w=await hub()
    if (!w?.selected.toLowerCase().includes(requested.toLowerCase()))return {...order,issue:'Sector not highlighted'}
    order.named=w.name;order.sector=w.selected;order.target=w.target
    if(opts.onWheel)await opts.onWheel(order)
    cancel=false
  } finally {
    if(cancel)await p.keyboard.press('Escape')
    await p.mouse.up({button:'middle'})
  }
  await p.waitForTimeout(145)
  const after=await read(p)
  return {...order,reply:after.talk,recipientAfter:after.selected}
}

const has=(a,n)=>a.status.some(([id])=>id===n)
function choose(s,opts) {
  const living=s.team.filter(a=>!a.fallen&&!a.dim)
  if(!living.length)return
  const ready=n=>s.slots.some(t=>t.icon===n && !t.cd && t.shade<.5) && s.mana>=costs[n]
  const available=k=>s.items.some(i=>i.key===k&&Number(i.count)>0)
  const list=living.map(a=>({...a,risk:a.pct+.005*a.shield-.74*a.incoming})).sort((a,b)=>a.risk-b.risk)
  const low=list[0],tank=living.find(a=>a.name==='Bram'),duel=living.find(a=>a.name==='Nessa')
  const curse=list.find(a=>has(a,12)),crack=list.find(a=>has(a,14)),blood=list.find(a=>has(a,13)&&!has(a,2))
  const hurt=list.filter(a=>a.loss>=24)
  if(opts.spam) return ready(0)?[0,low]:null
  if(low.risk<.27 && !low.shield && ready(3)) return [3,low]
  if(curse && ready(5))return [5,curse]
  if(crack && ready(3))return [3,crack]
  if(s.mana<85 && available('Q') && opts.potion!==false)return ['Q',s.team[0]]
  if(low.risk<.34 && low.loss>38 && ready(0)) return [0,low]
  if(hurt.length>=3 && ready(11))return [11,s.team[0]]
  if(hurt.length>=3 && ready(4))return [4,s.team[0]]
  if(low.loss>=53 && ready(1))return [1,low]
  if(blood && ready(2))return [2,blood]
  if(low.loss>=31 && !has(low,2) && ready(2))return [2,low]
  if(tank && !has(tank,2) && ready(2) && (tank.loss>=11 || tank.incoming>.09)) return [2,tank]
  if(duel && !has(duel,6) && ready(6) && s.mana>308 && opts.bless!==false)return [6,duel]
}

async function fight(p,options={}) {
  const start=Date.now(),now=()=>Date.now()-start
  const trace=[],orders=[],casts=[],falls=[]
  const report={result:'not started',startedAt:new Date().toISOString(),casts,orders,falls,trace,
    targetStable:true,minMana:Infinity,dodges:[],strafeMs:0}
  const log=async(type,obs={})=>{const e={ms:now(),type,...obs};trace.push(e);if(options.onEvent)await options.onEvent(e)}
  let last=null,begin=null,prevCue='',side=options.firstSide||'d',nextInput=0,lastSample=-2000
  let pending=null,after=0
  const deadline=options.timeout??280000
  try {
    while (now()<deadline) {
      const s=await read(p)
      if (!s.visible) {
        if(begin!=null){report.result='scene';report.scene=s.dialogue?.slice(0,130)||s.menu;break}
        if(now()>(options.waitForPull??14000))break
        await p.waitForTimeout(120);continue
      }
      if(s.defeat) {report.result='wipe';last=s;break}
      if(!s.active) {
        if(begin!=null) {
          if(s.help || ++after>=4) {
            report.result=/break off|got everyone out/i.test(s.talk)&&!/way is clear/i.test(s.loot)?'retreat':'ended'
            last=s;await log('safe',{...concise(s),loot:s.loot});break
          }
        }else if(now()>(options.waitForPull??14000)) {last=s;break}
        await p.waitForTimeout(110);continue
      }
      after=0
      if(begin==null) {begin=now();report.start=concise(s);await log('start',report.start)}
      last=s;report.minMana=Math.min(report.minMana,s.mana)
      if(s.selected!==report.start.selected) report.targetStable=false
      for(const a of s.team)if(a.fallen && !falls.includes(a.name)){falls.push(a.name);await log('fall',{name:a.name})}
      const cue=[s.cast.replace(/[\d.]+\s*s$/,''),s.warning.replace(/[\d.]+\s*s$/,''),s.denial,s.threat?'warning':'',s.talk].join('|')
      if(now()-lastSample>1950 || cue!==prevCue) {
        prevCue=cue;lastSample=now()
        await log('hud',{...concise(s),cast:s.cast,warning:s.warning,hazard:s.threat,denial:s.denial,talk:s.talk,
          status:s.team.filter(a=>a.status.length).map(a=>[a.name,a.status])})
      }
      if(options.passive){await p.waitForTimeout(190);continue}
      if(pending) {
        if(s.cast && !pending.shown)pending.shown=s.cast
        if(s.denial && s.denial!==pending.oldError)pending.feedback=s.denial
        if(!s.cast && (now()-pending.ms>300 || pending.shown)) {
          pending.afterMana=s.mana;pending.recipientAfter=s.selected
          pending.confirmed=pending.item?s.mana>pending.beforeMana:s.mana<pending.beforeMana
          if(pending.shown && !pending.confirmed) pending.interrupted=true
          pending=null
        }
      }
      if(s.danger && options.dodge!==false && (!s.cast || s.remaining+.98>s.danger)) {
        const key=side;side=key==='d'?'a':'d'
        const tick=now()
        await p.keyboard.down(key)
        let moved
        try {await p.waitForTimeout(options.dodgeMs??678)}
        finally {await p.keyboard.up(key);moved=now()-tick}
        report.strafeMs+=moved*(key==='d'?1:-1)
        const post=await read(p)
        const ev={key,moved,cast:s.cast,before:s.threat,after:post.threat}
        report.dodges.push(ev);await log('sidestep',ev)
        nextInput=now()+80
        await p.waitForTimeout(90);continue
      }
      if(options.orders && !orders.length && !s.cast && !s.danger && now()-begin>450) {
        const o=await wheel(p,s,options)
        orders.push(o);await log('order',o)
        continue
      }
      if (!s.cast && !pending && now()>=nextInput && !s.slots.every(t=>t.shade>.5)) {
        const pick=choose(s,options)
        if(pick) {
          const [n,a]=pick,item=typeof n==='string'
          const key=item?n:s.slots.find(t=>t.icon===n)?.key
          const ability=item?'River water':icon[n]
          if(key && (!s.danger || !timed.has(ability))) {
            const hover=a.name!==s.selected
            await p.mouse.move(hover?a.x:s.safe.x,hover?a.y:s.safe.y)
            await p.waitForTimeout(55)
            await p.keyboard.press(/^[A-Z]$/.test(key)?key.toLowerCase():key)
            pending={ms:now(),ability,key,item,target:[4,11].includes(n)?'Company':a.name,
              selected:s.selected,mouseover:hover,beforeMana:s.mana,oldError:s.denial}
            casts.push(pending)
            await log('press',{ability,key,hover:a.name,selected:s.selected})
            await p.waitForTimeout(90)
            if(hover) await p.mouse.move(s.safe.x,s.safe.y)
            nextInput=now()+245
          }
        }
      }
      await p.waitForTimeout(options.interval??110)
    }
    if(begin!=null&&report.result==='not started')report.result='timeout'
    if(last?.visible) {
      report.end=concise(last)
      for(const a of last.team) if(a.fallen && !falls.includes(a.name))falls.push(a.name)
      if(report.start && last.selected!==report.start.selected)report.targetStable=false
      report.minMana=Math.min(report.minMana,last.mana)
    }
    report.confirmed=casts.filter(e=>e.confirmed).length
    report.seconds=Math.round((now()-(begin??0))/100)/10
    if(options.output)fs.writeFileSync(options.output,JSON.stringify(report,null,2))
    return report
  }finally{
    await p.keyboard.up('a').catch(()=>{})
    await p.keyboard.up('d').catch(()=>{})
  }
}

module.exports={fight,read,wheel,concise}

