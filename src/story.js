import {changeTrust,remember,nextTrip,goHome,inventory} from './estate.js'
import {roles,names} from './util.js'
import lines from '../studio/lines.json'
import {recall} from './watch.js'
import {onShore} from './ferry.js'
const D='duelist',B='tank',K='ranger',I='mage',S='merchant'
const first=(id,n=0,m='neutral')=>[id,lines[id][n],m]
const friend=id=>names[roles.indexOf(id)]
export function story(g){
 const say=(...a)=>g.scene.run(...a),log=t=>remember(g,t),trust=(id,n,t)=>changeTrust(g,id,n,t)
 // Let current party members take orders and the returning company remember
 // its own trip. Names in recollections of Wick belong to that older story.
 const now=id=>g.c.get(id).name
 const then=id=>g.s.last?.reserve===id?'Perrin':friend(id)
 const one=(id,t,m='neutral',fn=null)=>say([[id,t,m]],[],fn)
 function hall(id){
  let s=g.s,last=s.last,old=!!s.heard[id]
  function mark(){s.heard[id]=true}
  function bond(n,t){if(!old){trust(id,n,t);mark()}}
  if(id===S){
   let greeting=last&&!old?(last.side?last.kept?s.heard.rang?'Thank you for sitting with me while I rang it. Once was enough.':'You found it. Can we listen together after supper?':'So he did sound the warning. I want the watch to correct the notice before my mother sees it.':'I heard you couldn’t get to the bell. Were there any other records?'):'Blue for mana, red for wounds. I’ve got a few flasks left if you’re going all the way down.'
   return say([[S,greeting,last?'sad':'happy'],...(last?.keepsake&&!old?[[S,onShore(last),'happy']]:[])],[
    ['Let me see your supplies.',()=>{mark();g.scene.stop();g.open('trade')}],
    [last?s.heard.dinner?'Will you sit with me another minute?':'Will you join us tonight?':'What do you need from us, Sabine?',()=>{mark();say(last?[[S,s.heard.dinner?'I’ll take a towel. I like the sound the spoons make in that big basin.':'I thought you’d never ask. Save me the heel of the loaf. The twins used to fight for it.','happy']]:[[S,'The watch says my brother never rang the flood warning. They’ve put that on his death notice, Mara.'],[S,'Every ferry bell keeps the last words spoken near it. Find Lio’s in the east chapel. I want to know what actually happened.','sad']],[],()=>{
     if(!last){
      if(!s.asked)log('Sabine asked for the bell kept east of the Ropewalk.')
      s.asked=true
     }else if(s.heard.dinner){
      if(!s.heard.towel)log('Sabine stayed with me to dry the spoons.')
      s.heard.towel=true
     }else{
      if(!s.heard.invited)log('I saved a place for Sabine at supper.')
      s.heard.invited=true
     }
    })}],
    ['Another time.',mark]
   ])
  }
  if(id==='cook')return say([['cook',s.heard.dinner?'Seven bowls, and not a spoonful left. If you want more, you can peel the carrots.':last?'All seven places laid. Somebody bring that company in before the soup grows a skin.':'You carried Bram out of Wick on a door. He came by this morning to ask if I’d ever got the door back.','happy'],['cook','Bread first. If you can keep bread down, you can go back to work.']],s.heard.loaf?[]:[['Take a loaf for the party.',()=>{s.heard.loaf=true;s.items.bread++;g.ui.toast('Salt loaf · +1')}],['I’ll eat when I come back.',mark]])
  if(id==='smith')return say([['smith','Hold the ring of that staff up to your ear. Hear the little click?'],['smith','I left space for the gold to stretch. It’s the same with shields. Make ’em too stiff and the first real blow comes through the arm.'],['smith','When you see a split plate, put Pall over it. Stops the crack spreading.']])
  if(id==='tender')return say([['tender','You look worn out. Your room’s through the south arch. Or stay here and warm up.'],['tender','Pull up a chair for a minute.']], [['Take a full rest.',()=>{g.c.equip(g.stats(),true);g.ui.toast('Rested at the hearth')}],['Keep it burning for us.',mark]])
  if(id==='reader')return say([['reader','The foundry supplied the entire valley with alarm bells. All of them answer to the big one.'],['reader','The Sovereign can use them to imitate anyone who died in the flood.'],['reader','Three people followed familiar voices into the water last night. We got two of them back.','sad']])
  if(last&&last.reserve===id&&s.reserve!==id){
   if(id===D)return s.pledge?one(D,s.pledge==='lead'?'I’ll go first. You watch my left.':'I’ll wait for the shield.'):say([[D,'Perrin told me about the crossing. I’d like to lead us through it next time.']],pledges())
   if(id===K&&last.keepsake)return one(K,['Perrin gave me Dad’s buckle. I’m going to put it on my own boots.','Sabine’s mending Dad’s glove. I told her to leave the thumb the way it was.','I like seeing Dad’s red binding on the new tiller. Good choice, Mara.'][last.keepsake-1])
   return one(id,'Perrin filled me in. I’ll take the next watch so the rest of you can get some sleep.','neutral',mark)
  }
  if(last&&!old){
   let fell=last.falls.includes(id),won=last.outcome==='won',weary=last.wipes>0
   let intro=({
    tank:won?s.heard.dinner?[B,s.plans==='Wick'?'Two bowls left. I promised to wash up before Wick, didn’t I?':'I asked Odel to pack us something for the locks. She said we’d have to take the whole pot.','happy']:first(B,5,'happy'):[B,'I was glad when you turned us round. I’d been trying to find the words all the way down the span.'],
    duelist:first(D,5,'sad'),ranger:won?first(K,4,'happy'):[K,'I left a white mark on the last safe stone. We’ll know where to start.'],
    mage:won?[I,'It’s broken. The Sovereign can’t call anyone else into the water.','happy']:[I,'We still have all our names. That is a perfectly serviceable outcome.']
   })[id]
   let personal={
    tank:fell?'When the shield hit the ground I could hear my mother calling across the marsh. I’m glad it was your voice I followed.':weary?'Coming back after that first bad pull took more nerve than going in. There’s a reason I keep my back to you.':last.choice==='broke'?then(D)+' ignored you. I’ll have a word before we go out again.':last.choice==='rush'?'You trusted '+then(D)+' to choose the moment. I spent the first three blows angry at you. Wasted three good blows.':last.choice?'Thank you for giving me time to get my shield up at the crossing.':'You can tell how tired a person is by the weight of their armour when you take it off them.',
    duelist:fell?'I remember every boot that went past when I was down. Then your hand, here, on my forehead. I can’t be cross at you. I did try.':last.choice==='broke'?'I heard you tell me to hold. You shouldn’t have had to run after me.':last.choice==='control'?'When '+then(I)+' stopped that song, I could hear the knight coming up behind us. Saved my hide.':last.choice==='rush'?'I’d been waiting eleven months to make that run. I’m glad you came with me.':last.choice==='wait'?'I hated you for making me wait. Then I saw what came round the corner behind her.':'Next time we go down there I want to take point.',
    ranger:fell?'I saw the ceiling for rather longer than I liked. Thank you for coming back for me.':last.side?'I’m taking that rubbing to the watch. Let’s see them leave Dad off the crew list now.':'That path to the east will still be there. I tied a bit of my sleeve on the rail.',
    mage:fell?'How long was I gone? You can tell me. I had time to finish a page of a book I’ve never read.':last.kept?'The handbell’s safe now. I checked twice. Nothing else can speak through it.':won?'The gates were opened from upstream. The order would still be on file at the lock house.':'I’ll ask the watch to put a guard on the riverbank until we get back.'
   }[id]
   let talk=[intro,[id,personal,fell?'sad':'neutral']]
   let memory=recall(last,id);if(memory)talk.push([id,memory,'happy'])
   if(id===K&&last.keepsake)talk.push([K,['I’ve polished the buckle a bit. You can see where Dad’s hand slipped on the T.','Sabine wants to fix the thumb. I asked her to leave it. Otherwise it’ll just look like anybody’s glove.','That red binding’s on the new tiller now. I wish Dad could see her.'][last.keepsake-1],'happy'])
   if(id===D&&last.pledge==='lead'&&last.choice&&!['rush','broke'].includes(last.choice))talk.push([D,'I keep going back to what you told me by the training room. If you’re afraid I’ll get myself killed, tell me that. Don’t promise.','sad'])
   if(id===D&&last.side)talk.push([D,last.kept?s.heard.rang?'Sabine rang it once. He was laughing. Did you know he was laughing when he cut that rope?':'Come sit with us when she rings it, will you? I don’t want to hear it on my own.':s.heard.dinner?'Sabine’s coming with me to see the watch captain. He’ll have to look us in the eye when we tell him.':'I’ll tell Sabine how he laughed. Will you stay with me while I do it?','happy'])
   return say(talk,[['Sit with me a while.',()=>{bond(3,'Made time at supper');one(id,({tank:'Only if I get the chair without the wobble.',duelist:'You take the heel. I’ve had enough fights for one day.',ranger:'Let me get two spoons.',mage:'I was hoping you’d ask.'})[id],'happy')}],['We’ll talk after we rest.',()=>{bond(1,'Came home together')} ]])
  }
  if(id===D){
   if(s.pledge)return one(D,s.pledge==='lead'?'I’ll be first over the rope. If you change your mind, say my name.':'I’ll wait for the shield. Call me in when it’s safe.')
   if(last){
    const line=last.choice==='rush'?'I’ve been thinking about what it cost you to let me go first.':last.choice==='control'?'I keep going over '+then(I)+'’s timing. Bet I could get between them just as the singer takes a breath.':last.choice==='wait'?'Next time I’ll check the arch first.':'I’d still like to take the lead at the Ropewalk.'
    return say([[D,line],[D,'If you had to do it again, would you send me first?']],pledges())
   }
   return say([[D,'Mara, we lost another man last night. He heard his wife calling from the river. She’s been dead since Wick.'],[D,'My brother Lio cut the ferry loose to get us out. Eleven months later the watch still blames him for missing the flood warning.','sad'],[D,'Now the Sovereign’s using his voice too. Sabine and I want our brother’s bell back. I can get us past the patrol to the east chapel.']],[
    ['Why does it have to be you?',()=>say([[D,'I worked that landing with Lio for six summers. The patrol turns its back when the shift bell rings.','sad'],[D,'I can get to the singer in that gap. '+now(B)+' can’t run that fast in plate.']],pledges())],...pledges()])
  }
  function pledges(){return [['I’ll back you. Take the lead at the Ropewalk.',()=>{s.pledge='lead';bond(4,'Trusted her to lead');log('I promised Nessa she could lead at the Ropewalk.');one(D,'Then keep an eye on my left. Same as Wick.','happy')}],[now(B)+' goes first at the Ropewalk. Stay beside me until then.',()=>{s.pledge='wait';bond(1,'Asked her to stay close');log('I asked Nessa to let '+now(B)+' lead.');one(D,'Beside you. All right. I can do that.')}]]}
  if(last&&old){
   const home={
    tank:last.wipes?'I’m going to leave a lamp on that stone. I want to be able to see you when you come back for me.':'My arm’s sore from holding that shield. How’s your hand?',
    ranger:last.keepsake?'I’ll mend the little boat tomorrow. It’s a very small hole, if you look at it from the right side.':last.side?'I’ve put the charcoal rubbing in the register. Between the good pages.':'If we go back, I’d like to take the eastern span.',
    mage:s.plans==='The locks'?'I shall bring the canaries. They know the sound of a guilty man clearing his throat.':'If anyone asks, you saw me go upstairs an hour ago. There’s a book I want to finish.'
   }
   return one(id,home[id],'happy')
  }
  if(id===B)return say([first(B),[B,'She set one for Lio again. That blue bowl with the chip.'],[B,'I used to give him the heel of my loaf under the table. He always said he wasn’t hungry.','sad']],[
   ['Tell Odel you remember the bowl.',()=>{bond(3,'Remembered Lio');one(B,'I might just sit with her while she cooks.','happy')}],
   ['Tell me what we’re walking into.',()=>{bond(1,'Asked for counsel');say([[B,'One plated bellman at the gate. Behind him, a patrol. If you see a purple knot on '+now(K)+', use Absolve before it bursts.'],[B,'Save the whole-company prayers for the heavy tolls. I can stand a few bruises.']])}]
  ])
  if(id===K)return say([[K,'I’ve been through the watch reports. They left my father off the list of ferry crew.'],[K,'There’s a chapel on the east span where they keep the little bells. I want to look under the bell for his name.'],[K,'He was working the far bank with Lio. I want proof he was there.']], [['We’ll look for their names together.',()=>{bond(3,'Named the missing');s.asked=true;log('Kit wants to search the chapel east of the patrol.');one(K,'Bring a bit of charcoal. The letters on those things are tiny.','happy')}],['How far is the chapel?',()=>one(K,'Turn right at the Ropewalk. Count three arches and look for the red cord.')]])
  return say([first(I),[I,'The little bells record the last call for help. The Sovereign plays those voices back through the great bell to lure people into the river.'],[I,'Break the great bell and the voices stop. Until then, pick a singer and ask me to watch her. I’ll catch her next spell.']], [['I’ll call for you when we reach them.',()=>{bond(3,'Asked her to listen');one(I,'I’ll wait for your signal.','happy')}],['How do you stop a spell in flight?',()=>one(I,'Watch for a gold diamond on the cast. Use Hush yourself, or ask me to watch the next cast with Still Tongue.')]])
 }
 function door(){
  let s=g.s
  if(g.hall){
   let prep=s.items.drink?'We have '+s.items.drink+(s.items.drink===1?' flask and ':' flasks and ')+s.items.potion+(s.items.potion===1?' blue bottle.':' blue bottles.'):'We’re out of flasks. Bring a little river water at least.'
   const veteran=s.stories.some(r=>r.outcome==='won')
   function descend(king){g.scene.stop();nextTrip(g,king);g.travel(king?'King tide':'The First Bell')}
   say([[B,(s.runs?veteran?'The foundry’s flooded again. ':'We know the way back into the foundry. ':'Three people walked into the river last night. The Sovereign is using the voices of the dead to call them in. We need to break the great bell. ')+prep+(veteran?' The river’s high. We can wait it out or risk it. Jory’s paying extra for salvage.':'')]],[
    [s.runs?'Go out together again.':'Open the door to the drowned foundry.',()=>descend(false)],
    ...(veteran?[['King tide  ·  Stronger enemies, 50% more gold.',()=>descend(true)]]:[]),
    ['Give me another moment.',()=>{}]
   ])
  }else if(g.c.cleared.has(7))return ending()
  else say([[g.c.party.slice(1).find(a=>!a.dead)?.id||'priest','This way takes us home. If we leave, the guard will be back on duty by the time we return.']],[
   ['Take the company home.',()=>home(true)],['Stay in the foundry.',()=>{}]])
 }
 function home(retreat=false){g.scene.stop();goHome(g,retreat);g.travel('The Fifth Table')}
 function patrol(){
  let s=g.s,f=s.flags
  function vote(key){
   let broken=f.backed&&key!=='rush'
   const refused=key==='wait'&&s.trust.duelist<36
   f.choice=refused?'broke':key;f.control=key==='control';f.wait=key==='wait'&&!refused;f.rush=key==='rush'||refused
   let line=key==='rush'?(f.backed?'You kept your word. On my heel!':'I thought you’d never say it.'):broken?'You promised me the lead. I heard you, even if you didn’t.':key==='control'?'I’ll cover '+now(I)+'. Keep the knight busy.':'I can wait. I’m not going to like it.'
   if(refused)line='I’m not standing here until she spots me. I’m going.'
   if(!refused||broken)trust(D,broken?-4:key==='rush'?3:1,broken?'A broken promise':'The crossing')
   if(f.pledge==='wait'&&key==='control')line+=' '+now(B)+', take the first blow, like we agreed.'
   if(!refused)trust(B,key==='rush'?-2:2,'The crossing')
   if(f.control)trust(I,3,'A timely silence')
   log(refused?now(D)+' went ahead after I asked for a hold.':key==='control'?'I asked '+g.c.get(I).name+' to bind the singer.':key==='wait'?'I asked '+g.c.get(D).name+' to wait.':'I backed '+g.c.get(D).name+' at the crossing.')
   say([[D,line,broken?'sad':'neutral']],[],()=>{for(let id of [B,D])g.c.approach(id,null);g.c.blocked.delete(1);if(f.rush||f.control)g.c.pull(1)},true)
  }
  const choices=()=>[
   ['How long do we have before they turn?',()=>say([[D,'Six seconds. Enough time to get in close and stop the song.'],[B,'And if you miss, the knight has a clear run at Mara. I’d rather he hit me.','neutral',D]],choices().slice(1),null,true)],
   [now(D)+', hold. We go when '+now(B)+' is set.',()=>vote('wait')],
   [now(I)+', silence the singer. '+now(D)+', take the other one.',()=>vote('control')],
   ['Go on, '+(s.reserve===D?'Perrin':'Ness')+'. I’m with you.',()=>vote('rush')]]
  say([[D,'There. The singer’s facing the water. I can reach her before she turns.','neutral',B],[B,lines.tank[2],'neutral',D],[D,f.backed?'Mara, you said I could take point. Are we still doing this?':now(B)+', if we wait she’ll see us coming.']],choices(),null,true)
 }
 function aftermath(){
  let f=g.s.flags,loss=f.patrolFalls||[]
  let lost=f.firstRopeLoss||loss
  let line=f.failedRope?(!lost.includes('priest')?'You stood there all alone the first time. I didn’t like seeing it from the ground. I’m glad we went back together.':lost.includes(B)?now(B)+' fell on that first run. And then you. I tried to get back past him and I couldn’t. I’m glad you brought us back.':'When you went down the first time I kept calling you. Even after we got back on our feet. Did you hear me?'):loss.includes(D)?g.s.reserve===D?'I hit the water. I couldn’t get up. Thank you for coming back for me.':'I hit the water and for half a breath I thought I’d see Lio. Then I saw you.':loss.length?g.c.get(loss[0]).name+' went down. I couldn’t get back to them. I’m sorry.':f.choice==='broke'?'I thought that knight would miss me. I should have waited for the shield.':f.choice==='rush'?'I got there first. Do you know the first thing I did? I looked round to make sure you were behind me.':f.control?'I could see her drawing breath. Then '+now(I)+' caught the spell, and I had time to get inside her guard.':'I missed the knight behind the arch. If I’d gone when I wanted to, he’d have been behind me.'
  say([first(D,4),[D,line,loss.length||f.failedRope?'sad':'neutral'],...(f.backed&&!['rush','broke'].includes(f.choice)?[[D,'When you made the call, all I could think was, she said it would be me. Then I heard the second pair of feet.','sad']]:[]),[D,'Sabine wants to hear Lio’s last call. If it’s still in that bell, will you help me bring it back?']],[
   ['If we find his bell, we’ll bring it home.',()=>{f.promise=true;trust(D,2,'Promised to look');log('I promised '+now(D)+' we’d bring Lio’s bell home.');one(D,'Thanks. The chapel’s to the right.','happy')}],
   ['Let’s find out what he wanted first.',()=>{f.promise=false;trust(D,1,'Listened after the fight');one(D,'Fair enough. We’ll listen before we decide.','sad')}]
  ],null,true)
 }
 function relic(){
  let f=g.s.flags
  if(f.side)return one(I,'The cord has stopped swinging. I think he’s gone.')
  if(g.c.party.some(a=>a.dead))return g.ui.err('Bring everyone back to hear this. Select the fallen and press R.')
  const stage=[[51.94,-76],[54.74,-74.23],[55.19,-77.34],[52.97,-73.96],[53.29,-78.17]]
  const original=g.c.party.map(a=>[a.x,a.z,a.yaw])
  g.altar={}
  g.vx=g.vz=0
  g.c.party.forEach((a,i)=>{const [x,z]=stage[i];a.x=x;a.z=z;a.yaw=Math.atan2(54.02-x,-76-z)})
  function leave(){
   g.altar=null
   g.c.party.forEach((a,i)=>{[a.x,a.z,a.yaw]=original[i];const model=g.v.actors.get(a.id);if(model)model.dir=a.yaw})
  }
  function take(kept){
   f.side=true;f.kept=kept;g.altar.start=g.time
   g.audio.play(kept?'linen':'toll',null,kept?.83:.69,kept?1:1.24)
   const token=kept?'voice':'torch'
   g.s.bag.push(token);g.ui.toast(inventory[token][0]+' · in the satchel')
   log(kept?'I wrapped Lio’s voice in wool for Sabine.':'We opened the bell and let Lio go.')
   trust(D,!kept&&f.promise?-3:2,kept?'Brought Lio home':'The last voice')
   trust(K,2,'Read the names')
   say([[D,kept?'That should keep it quiet until we’re home. I’ll carry it.':'It’s open. I’ll write down what he said. Sabine deserves to hear every word.','sad'],[K,'There’s a name on the underside too. Let me have that charcoal.'],[I,'That’s one voice out of the Sovereign’s reach. We need to free the rest.']],[],leave,true)
  }
  say([[I,'That’s Lio’s number. The red thread keeps the recording intact.'],[D,g.s.reserve===D?'Sabine said he’d laugh when he got scared. Can you hear him?':'That’s him. He always laughed when he was nervous. Listen.','sad'],[I,'“Wick landing to North Lock. I rang the warning. Who opened the gates? Tom, hold on! I’m cutting us loose!”'],[K,g.s.reserve===K?'Tom was Kit’s father. That proves they were both on duty.':'Tom was my father. They were both on duty. The flood started upstream.','sad'],[D,g.s.reserve===D?'If we break the bell, Sabine never hears him again.':'If we break the bell, my sister never hears him again.','sad'],[B,'It still answers the great bell. If we open it here, the Sovereign can’t use his voice again.','neutral',D]],[
   ['Wrap it in wool. Sabine should hear this.',()=>take(true)],
   ['Open the bell. We can tell her together.',()=>take(false)]],null,true)
 }
 function ending(){
  let f=g.s.flags
  if(g.c.party.some(a=>a.dead))return g.ui.err('Bring everyone back before leaving. Select the fallen and press R.')
  if(f.verdict)return home()
  say([[I,'It’s broken. The Sovereign can’t call anyone else into the water.','happy'],[K,'I found the lock register. Someone ordered the gates opened before the flood. The signature’s been scraped off.'],[D,g.s.reserve===D?'Should we take the register straight to Wick?':f.side?f.kept?'Lio did his job. I’m taking this straight to Sabine.':'I wish Sabine could’ve heard it. Will you help me tell her what he said?':'We left the little bells in the chapel. We could still go back.','sad']],[
    ...(!f.side?[['Let’s search the east chapel before we leave.',()=>{}]]:[]),
    ['Tell Wick what we heard.',()=>{f.verdict='wick';log('We’ll take the register to Wick in the morning.');home()}],
    ['Tonight it stays between us. Take us home.',()=>{f.verdict='us';log('We’ll tell the families first, over supper.');home()}]
   ])
 }
 return {hall,door,patrol,aftermath,relic,ending,home}
}
