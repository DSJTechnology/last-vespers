import * as T from 'three'
import {createWorld} from '../../src/world.js'
import {HALL,DUNGEON} from '../../src/layout.js'
import {navigation} from '../../src/world/nav.js'
for (const zone of ['hall','dungeon']){
  let scene=new T.Scene(),begin=performance.now(),world=createWorld(scene,zone),load=performance.now()-begin,nav=world
  console.log(zone,'build',load.toFixed(1),'ms')
  let mistakes=0
  world.root.updateMatrixWorld(true)
  world.root.traverse(mesh=>{
    const pts=mesh.geometry?.attributes?.position
    if(!pts || mesh.name==='Cinders'||mesh.name.startsWith('The road home')||!mesh.name.includes(' / '))return
    const pos=new T.Vector3()
    const bins={}
    for(let i=0;i<pts.count;i++){
      const {x,y,z}=pos.fromBufferAttribute(pts,i).applyMatrix4(mesh.matrixWorld)
      if(y<.23||y>1.84)continue
      if(nav.walkable(x,z)){
        const key=[Math.round(x),Math.round(z)]
        bins[key]=(bins[key]||0)+1
      }
    }
    if(Object.keys(bins).length){console.log(mesh.name,'intrusions:',Object.keys(bins).slice(0,18).join('  '));mistakes+=Object.keys(bins).length}
  })
  let positions=zone==='hall'?[...Object.values(HALL).filter(Array.isArray),...Object.values(HALL.home),[-4,17],[4.31,18],[0,12.3],[0,14.4],[1.14,19.95]]:[DUNGEON.start,DUNGEON.door,...DUNGEON.packs,DUNGEON.exit,...DUNGEON.notes.map(([x,z])=>[x,z+.87]),[54.745,-76],DUNGEON.slip,DUNGEON.shop,[-2,-141],[-2,-145],DUNGEON.ferry,[-47.16,-151],[-50.92,-143],[-48,-135],[-45,-141.27],[-49,-153]]
  let tests=0,total=0
  for(let [a,b] of positions){
    if(!nav.walkable(a,b))console.log('anchor obstructed',a,b)
    for(let [c,d] of positions) {
      let x=a,z=b;tests++
      for(let i=0;i<1300;i++){
        ++total
        const {x:X,z:Z}=nav.steer(x,z,c,d)
        let k=Math.min(1,.38/Math.hypot(X-x,Z-z));x+=(X-x)*k;z+=(Z-z)*k
        if(!nav.walkable(x,z)||i===1299){console.log('failed',zone,a,b,c,d,x,z,X,Z);mistakes++;break}
        if(x===c&&z===d)break
      }
    }
  }
  console.log('tested',tests,'pairs,',total,'steering calls,',mistakes,'issues')
  world.dispose()
}
