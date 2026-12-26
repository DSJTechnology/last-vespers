// Combat definitions. Seconds, metres, 60 Hz. No view dependencies.
export const STEP = 1 / 60
export const EPS = 0.00001
export const distance = (a,b) => Math.hypot(a.x-b.x, a.z-b.z)
export const face = (a,b) => Math.atan2(b.x-a.x,b.z-a.z)
export const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x))
export const fx = (a,key) => a?.buffs.find(v => v.key === key)
export const inRange = (a,b,r) => !!(a && b && distance(a,b) <= r + EPS)
export const living = (a) => a && !a.dead
export const point = ({x,z}) => ({x,z})
export const getDeficit = a => a.maxHp - a.hp

export const SPELLS = [
  ['quick','Mercy','Restore 48 health in a hurry. Twice the mana of Stillwater.',28,1.5,24,0,'ally'],
  ['slow','Stillwater','Restore 68 health. Efficient if you have time to stand still.',14,2.4,24,0,'ally'],
  ['hot','Ivy','Restore 12 health every 2 s for 10 s. Offsets Bleeding. Refreshing restarts the ticks.',13,0,24,2,'ally'],
  ['ward','Pall','Absorb 52 damage for 9 s. A ward stops fractures. Existing wards do not stack.',20,0,24,8,'ally'],
  ['choir','Choir','Restore 38 health to each living friend in reach, yourself included.',42,2.7,22,0,'party'],
  ['cleanse','Absolve','Remove the drowned curse before it bursts. Bleeding needs healing, fractures need a ward.',8,0,24,2,'ally'],
  ['bless','Quickening','Grant 35% more damage for 16 s.',14,0,24,16,'ally'],
  ['bolt','Daystar','Deal 50 light damage. Cast to help finish a wounded foe.',15,1.8,24,0,'enemy'],
  ['bell','Hush','Interrupt a breakable cast. Bosses keep their footing.',12,0,24,18,'enemy'],
  ['rez','Recall','Once safe, call one fallen friend back with half health.',24,3,24,0,'dead'],
  ['chains','Moor','Bind a lesser foe for 8 s. The company avoids bound foes. A hit breaks the chains.',18,1.25,24,24,'enemy'],
  ['flower','Evergreen','Restore 24 health now and 12 every 2 s for 8 s to the three most wounded in reach.',29,1.65,22,22,'party'],
].map(([key,name,desc,cost,cast,range,cd,target],icon)=>({key,name,desc,cost,cast,range,cd,target,icon}))

const ITEMS = [
  ['potion','River water',60],['tonic','Red tonic',60],['drink','Drink',0],['bread','Share bread',0],
].map(([key,name,cd])=>({key,name,cd,range:0,cast:key==='drink'?8:key==='bread'?3:0,cost:0,item:true,target:'self'}))

export const SPELL = Object.fromEntries([...SPELLS,...ITEMS].map(s=>[s.key,s]))
// Key, readable status, icon index, negative, description
export const STATUS = Object.fromEntries([
  ['hot','Ivy',2,false,'Restores health every 2 seconds.'],
  ['ward','Pall',3,false,'Absorbs hits and prevents fractures.'],
  ['bless','Quickening',6,false,'Deals 35% more damage.'],
  ['flower','Evergreen',11,false,'Restores health every 2 seconds.'],
  ['curse','Drowned curse',12,true,'Bursts when the timer ends. Remove with Absolve.'],
  ['bleed','Bleeding',13,true,'Loses health every 2 seconds. Use Ivy.'],
  ['sunder','Fracture',14,true,'Takes 40% more damage. Remove with Pall.'],
  ['chains','Bound',10,true,'Cannot move or act. Breaks on damage.'],
  ['drawn','Drawn away',3,true,'Ordinary attacks follow the companion who drew its attention.'],
  ['guard','Brace',3,false,'The shield catches half the next blow.'],
  ['marked','Marked',8,true,'The company favours this target.'],
  ['stun','Silenced',15,true,'Cannot act briefly.'],
].map(([key,name,icon,bad,desc])=>[key,{key,name,icon,bad,desc}]))

// Actor role, name, base health, lateral and forward position when travelling,
// run speed, weapon reach, attack key, anticipation, recovery, beat, damage.
export const FRIENDS = [
  ['priest','Mara',155,0,0,0,0,'bolt',1.8,.54,2,50],
  ['tank','Bram',220,-1.25,2.48,4.35,1.55,'chop',.56,.54,2.20,10],
  ['duelist','Nessa',142,1.63,3.47,5.4,1.56,'slash',.34,.34,1.58,11],
  ['ranger','Kit',138,2.8,1.05,4.75,17,'shot',.75,.43,2.38,14],
  ['mage','Ione',128,-2.85,1.42,4.52,16,'frost',1.1,.45,2.86,18],
].map(([role,name,hp,dx,dz,pace,reach,key,windup,tail,beat,damage])=>({role,name,hp,dx,dz,pace,reach,key,windup,tail,beat,damage}))

export const FOES = Object.fromEntries([
  ['knight','Bell Knight',2.31,1.81,'strike',.72,.6,2.52,18],
  ['shade','Flood Shade',3.43,1.52,'slash',.51,.52,2.47,10],
  ['brute','Kiln Breaker',2.2,1.84,'crush',1.2,.9,3.62,24],
  ['cantor','Salt Cantor',1.94,16,'curse',1.1,.5,3.85,12],
  ['warden','The Bell Warden',2.32,2.15,'crush',1.2,.9,3.12,27],
  ['sovereign','The Drowned Sovereign',2.37,2.36,'strike',.95,.83,2.92,25],
].map(([role,name,pace,reach,key,windup,tail,beat,damage])=>[role,{role,name,pace,reach,key,windup,tail,beat,damage}]))

// Separate enemies let CC, flank and focus decisions matter.
export const PACKS = [
  [['knight',1050,0,0]],
  [['knight',790,-1,0],['cantor',610,2.6,-1.9]],
  [['shade',450,-1,-1],['brute',650,1.6,1]],
  [['cantor',650,-2,-1.7],['shade',455,1,.2],['knight',650,3,1]],
  [['warden',2910,0,0]],
  [['brute',830,-2,0],['brute',790,1.8,-1.6]],
  [['cantor',690,3,-2],['knight',775,0,.15],['shade',545,-3,.7]],
  [['sovereign',3330,0,0]],
]
export function actor(config,id,loc,pack=-1) {
  const friendly=pack===-1
  return {
    ...point(loc), yaw:friendly?Math.PI:0, speed:0, moving:false,
    id, role:config.role, name:config.name, pack, active:false, friendly,
    boss:config.role==='warden'||config.role==='sovereign', phase:1, base:config,
    hp:config.hp, maxHp:config.hp, mana:0,maxMana:0,power:1,armor:0,regen:0,
    buffs:[], action:null, order:null, hit:0, block:0, dead:false, shield:0, incoming:0, marked:0,
    nextHit:0, nextAbility:0, control:0, idle:0, goal:null, target:null, swings:0,
  }
}
