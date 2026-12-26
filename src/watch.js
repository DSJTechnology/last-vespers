import {changeTrust,remember} from './estate.js'
import {dist} from './util.js'
const stories={
 tank:{
  lines:['Give me your hand. Other one.','It’s shaking. You can’t feel it, can you? Mine used to do that when I came off the wall.','The night the flood broke, I lay there on that door and listened to you counting.','You got up to seventy-three before I took a breath. Never asked you how you kept going.'],
  choices:[
   ['I was counting your freckles. I’d run out of prayers.', 'That explains the long pause at fifty. You had to go round to the other side.','Bram knows what I was really counting.','I found another one, Mara. Under my ear. Seventy-four.'],
   ['I was afraid of having to tell your mother.', 'She sent you a jar of pickled pears. I ate them. I’m very sorry.','Bram owes me a jar of pears.','I wrote to Mum about the pears. She’s sending two jars.'],
   ['I stopped twice. Nessa made me start again.', 'I heard her. She said she’d have my room if I died. I’d just painted it.','We promised to tell Nessa she got us both through Wick.','Ness, if you still want my room, you can have it. You’ve earned the view.']
  ]
 },
 duelist:{
  lines:['When we got Bram onto the ferry, you went straight to him.','Lio was still on the landing. I wanted to shout at you to go back for him.','I know you couldn’t reach them both. How do you decide?'],
  choices:[
   ['The one I could get back on their feet.', 'I remember you asking me if Bram was breathing. I thought you were trying to keep me busy.','Nessa asked how I choose. I told her who could stand.','I’ll get up quick next time. I know you’re counting on it.'],
   ['I’d choose you. I couldn’t face your sister otherwise.', 'Please don’t promise that. She’d never ask you to.','I told her I couldn’t face losing another of Sabine’s family.','I didn’t tell her. About you choosing me.'],
   ['I’ve had to choose before. It still hurts.', 'I’m sorry, Mara. I’ve spent eleven months wishing somebody would ask how I was. I never asked you.','I told Nessa how much that decision still costs me.','I meant what I said on the bridge. How are you doing?']
  ]
 },
 ranger:{
  lines:['There’s a game my father and I played on the boat. Six strokes between the piers. You had to name six things you could hear.','Oars. Gulls. Rope. His bad knee. The kettle rolling about.','I’d always get stuck on the sixth. He’d stop rowing and wait.','Try it, will you? What can you hear?'],
  choices:[
   ['Your bowstring humming.', 'Oh. I’d forgotten I used to do that. He gave me his old bow to keep my fingers busy.','We counted six sounds. The last was a bowstring.','I’ve unstrung the bow. Find me a sixth one before you go.'],
   ['The breath between two waves.', 'There. I’m glad somebody else can hear it. It’s the sound a person makes before they tell you the truth.','We listened to the river take a breath.','All evening I’ve been listening for the space between the waves.'],
   ['Five people, all still breathing.', 'That’s a good one. I’ll remember that.','Five breaths made a sixth sound.','Six sounds, Mara. You can count the spoons this time.']
  ]
 },
 mage:{
  lines:['You know why I left the college?','The examination was to silence a room. Sixteen students, one professor, a clock, two canaries.','I stopped the clock. The others went quiet to see what was wrong.','I got full marks. I went home that night and burned my certificate.'],
  choices:[
   ['They never thought to ask how you’d done it?', 'Not one of them. You asked me the first day we met. You were holding half a man together with a tea towel.','Ione stopped a clock to pass her examination.','You’re the only one who asked. I shall have to keep you.'],
   ['I’d have hired you on the spot.', 'You did. Four silvers and the little room over the kitchen. I still have the first coin.','Ione kept the first coin I paid her.','You might put in a word about a raise. I’ve been here six years.'],
   ['What happened to the canaries?', 'I took them with me. You’ve met them. What did you think those two awful yellow things in the library were?','The canaries have better qualifications than I do.','The terrible yellow things send their regards.']
  ]
 }
}
function available(g){
 const c=g.c,p=c.p,f=g.s.flags,a=c.get(g.target)
 return !g.hall&&!c.active&&c.cleared.size&&!c.wiped&&!c.cast&&!g.talk&&!g.staged()&&!f.pending&&
  !c.party.some(b=>b.dead)&&a&&a!==p&&dist(p,a)<=15&&a
}
export function asideHint(g){
 let a=available(g)
 return a&&!g.s.flags.confided?.[a.id]?'K &nbsp; A word with '+a.name:''
}
export function startAside(g){
 let a=available(g),c=g.c,p=c.p
 if(!a||g.y>0){g.ui.err('Select a companion nearby on a quiet span after battle.');return}
 const id=a.id
 if(g.s.flags.confided?.[id]!=null){g.ui.err('You’ve spoken. Find '+a.name+' again at supper.');return}
 let phi=g.v.yaw+.52,r=id==='tank'?1.246:1.94
 let place=g.w.constrain(p.x+Math.sin(phi)*r,p.z-Math.cos(phi)*r)
 if(dist(place,p)<r-.08)place=g.w.constrain(p.x-Math.sin(phi)*r,p.z+Math.cos(phi)*r)
 g.release();g.vx=g.vz=0;p.moving=false;p.speed=0
 c.approach(id,place)
 g.privateTalk={id,until:g.time+Math.min(4,.84+dist(a,place)/2.78)}
}
export function meet(g){
 let {id,until}=g.privateTalk
 if(g.time<until&&!g.c.active)return
 g.privateTalk=null
 g.c.approach(id,null)
 if(g.c.active)return
 const event=g.c.get(id).reserve?{
  lines:['Do you remember when I started at the hall? I used to hold your horse while you went inside.','I wanted so badly to be one of you. Now I’m out here and I keep looking over my shoulder for someone to tell me what to do.'],
  choices:[['You know these streets better than any of us. Speak up.','I can do that. There’s a dry way back if the river rises.','I asked Perrin to help us find the way home.'],['Stay close. I’ll call you when I need you.','Thanks, Mara. I will.','I promised to call on Perrin.']]
 }:stories[id],f=g.s.flags
 let text=event.lines.map((t,i)=>[id,t,i===1?'happy':'neutral'])
 if(g.s.falls.includes(id))text.unshift([id,'I’m all right. Give me a little time.','sad'])
 let choices=event.choices.map(([answer,reaction,memory],i)=>[answer,()=>{
  f.confided??={}
  f.confided[id]=i+1
  remember(g,memory);changeTrust(g,id,2,'A quiet word')
  g.scene.run([[id,reaction,i===2?'neutral':'happy']],[],null,true)
  g.talk.private=id
 }])
 g.scene.run(text,choices)
 g.talk.private=id
}
export function recall(last,id){
 if(last.reserve===id)return null
 let i=last.confided?.[id]
 return i?stories[id].choices[i-1][3]:null
}

