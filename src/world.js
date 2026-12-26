import * as T from 'three'
import {sceneProbes} from './world/boom.js'
import {sundial} from './world/sundial.js'
import {navigation} from './world/nav.js'
import {Mason} from './world/stone.js'
import {atelier} from './world/light.js'
import {lanterns} from './world/flame.js'
import {warnings} from './world/omens.js'
import {quay,breastworks} from './world/quay.js'
import {quarters} from './world/quarters.js'
import {hall} from './world/hall.js'
import {wares} from './world/wares.js'
import {supper} from './world/supper.js'
import {dungeon} from './world/dungeon.js'
import {hullAndSlip,keepsakes} from './world/ferry.js'
import {memories,threshold} from './world/mementos.js'

export function createWorld(scene,zone){
  const root=new T.Group(),isHall=zone==='hall',nav=navigation(zone)
  root.name=isHall?'The Fifth Table':'Drowned Foundry'
  scene.add(root)
  const light=atelier(scene,root,isHall)
  const m=new Mason(root,light.mats,light.sparks,light.lights)
  if(isHall){hall(m);supper(m);wares(m);quarters(m)}else {dungeon(m);hullAndSlip(m);quay(m);breastworks(m)}
  m.finish('Vespers')
  const batches=isHall?[]:root.children.filter(child=>child.geometry?.boundingSphere&&child.name.includes(' / '))
  const history=memories(root,light,isHall),gate=threshold(root,light,isHall)
  for(let i=0;i<(isHall?102:1100);i++){
    let x=(m.rng()-.5)*(isHall?30:64),z=(isHall?.5:0)*(isHall?25:0)-m.rng()*(isHall?25:345)
    m.sprite(x,.51+m.rng()*7,z,.012+m.rng()*.034,4,isHall?0xffc67e:0xa1eaec,.63)
  }
  lanterns(root,light.sparks,light.time)
  const effects=isHall?null:keepsakes(root,light)
  const climax=isHall?null:sundial(root,light)
  const danger=isHall?null:warnings(root,light.lights)
  const peals=m.pivots
  let strike=-100
  return {...nav,root,...sceneProbes(root),
    surface:(x,z)=>isHall||(x> -3.034&&z> -147.5&&z< -138.5)|| (x< -12.942 && z< -129.65 && z> -156.66)?'wood':'stone',
    peal(t=light.time.value){if(t>strike+.4)strike=t},
    update(t,camera,player,dt,flags={}){
      for(const child of batches){
        const bounds=child.geometry.boundingSphere
        child.visible=(bounds.center.x-player.x)**2+(bounds.center.z-player.z)**2<(119+bounds.radius)**2
      }
      for(const peal of peals)peal(t,player,strike,flags)
      effects?.(t,player,flags)
      const sky=climax?.(t,player,flags,strike,dt)
      danger?.(t,camera,flags)
      light.update(t,camera,player,sky)
      history(t,player,flags);gate(t,player,dt)
    },
    dispose(){
      root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
      root.removeFromParent();light.dispose()
    }
  }
}
