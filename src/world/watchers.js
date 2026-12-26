import * as T from 'three'
import {PI,TAU,sin,cos,lerp,tint,BRASS,GILT,DARK,IRON,Mason} from './stone.js'
import {archZ} from './arcade.js'
import {candles,fire} from './flame.js'

// The paired watchers are lofted between the front and side drawings. Positive
// depth points toward the offering. Their stone shoulders hide both ledges.
const grey=0x696579,shade=0x4e5063,lead=0x48455a,edge=0x90818d,chalk=0x8a868f,deep=0x272436
const u=.01441
function watcher(m,s){
  const P=(x,y,z)=>[x*u,(530-y)*u,z*u]
  function loft(color,profiles,n=12,squared=.77){
    const power=x=>Math.sign(x)*Math.pow(Math.abs(x),squared)
    const rings=profiles.map(([x,y,z,rx,rz,,tilt=0])=>Array.from({length:n},(_,j)=>{
      const a=j*TAU/n
      return P(x+rx*power(sin(a)),y+tilt*cos(a),z+rz*power(cos(a)))
    }))
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
      const a=rings[i],b=rings[i+1],k=(j+1)%n,stone=profiles[i][5]||color
      const c=tint(stone,.728+m.rng()*.403)
      m.face('cloth',c,a[j],a[k],b[k],b[j])
    }
  }
  const gilt=(a,b,r=3)=>m.tube('brass',BRASS,P(...a),P(...b),u*r,5)
  function fin(origin,tip,w,r,side,col,glint=false) {
    const p=(t,x,y,z)=>P(lerp(origin[0],tip[0],t)+x*side,lerp(origin[1],tip[1],t)+y,lerp(origin[2],tip[2],t)+z)
    const A=p(0,0,0,0),B=p(.25,w*.57,-w*.481,0),C=p(.34,-w*.6,w*.482,r*.75),D=p(.39,w*.53,-w*.114,r),E=p(1,0,0,0)
    m.face('cloth',col,A,B,D)
    m.face('cloth',tint(col,.866),B,E,D)
    m.face('cloth',tint(col,1.14),A,D,C)
    m.face('cloth',tint(col,.794),C,D,E)
    m.face('cloth',tint(col,.541),A,C,E,B)
    if(glint)m.tube('brass',tint(BRASS,.733),D,E,.021,4,.002)
  }
  // Folded feet, skirt and ribs.
  loft(lead,[[0,536,0,184,208],[0,505,1,172,189],[0,460,16,135,152],[0,416,-4,101,99],[0,347,4,66,84],[0,320,0,67,73]])
  loft(shade,[[0,426,11,105,88],[0,341,4,65,73],[0,315,1,67,69],[0,254,6,87,74],[0,209,5,107,78],[0,180,3,70,65],[0,136,5,51,39]])
  loft(BRASS,[[0,334,4,68,74],[0,329,4,69,75,0x9e794f],[0,319,4,69,74,BRASS],[0,315,4,67,73]])
  for(let j of [-1,1]){
    loft(grey,[[j*53,532,119,44,116],[j*54,510,117,49,123],[j*54,474,103,47,140],[j*46,437,72,47,121,null,11],[j*42,399,29,42,87,null,18],[j*39,370,7,32,54]])
    for(let i=0;i<4;i++){
      const a=i*.251
      fin([j*(49+i*8),351+i*7,-26-i*21],[j*(207-i*17),525,-214+97*i],62+i*3,35,j,shade)
    }
    fin([j*47,412,-71],[j*93,526,-250],74,51,j,grey)
    fin([j*101,429,-100],[j*176,528,168],63,47,j,lead)
    // Layers of overlapping ashlar feathers.
    for(let i=0;i<4;i++){
      const length=191-i*31
      fin([j*(51+i*8),210,-53],[j*length,364+i*27,-219+41*i],61,41,j,i%2===0?lead:shade,i===2)
      if(i<3)fin([j*(45+i*8),187,-16],[j*(195-i*9),251+i*47,-211+32*i],69,47,j,i===2?shade:grey,i===0)
    }
    fin([j*49,192,46],[j*152,292,-51],54,43,j,grey,true)
    fin([j*37,182,36],[j*135,215,-71],63,46,j,chalk)
    // Wide hanging sleeves gather from the elbow into stiff folds.
    loft(grey,[[j*89,421,79,18,22],[j*86,372,91,31,29],[j*83,312,93,34,48],[j*76,264,93,35,54],[j*71,234,49,33,43],[j*62,211,39,14,35]])
    for(let i=0;i<3;i++)fin([j*(59+13*i),253,143],[j*(68+16*i),401-i*13,86],27,21,j,i===2?grey:shade)
    const rim=[[j*51,253,148],[j*63,322,127],[j*87,391,109],[j*123,477,121],[j*137,526,162]]
    for(let i=0;i<rim.length-1;i++){
      const p=rim[i],q=rim[i+1]
      m.beam('cloth',lead,P(...p),P(...q),.151,.177)
      gilt([p[0],p[1],p[2]+5],[q[0],q[1],q[2]+5],4)
    }
    // An open palm and four fingers run under the bowl. The thumb presses
    // on the outside of its foot, clear of the pierced brass band.
    m.tube('cloth',chalk,P(j*77,271,117),P(j*51,267,194),.398,7,.227)
    m.tube('cloth',grey,P(j*54,267,183),P(j*42,274,243),.274,7,.337)
    m.tube('cloth',chalk,P(j*57,267,201),P(j*58,249,241),.119,6,.087)
    for(let i=0;i<4;i++){
      const A=P(j*(25+i*10),278-i*3,228),B=P(j*(23+i*9),279-i*4,255+i*3),C=P(j*(13+i*9),257-i*2,275+i*2)
      m.tube('cloth',grey,A,B,.094,6,.09)
      m.tube('cloth',chalk,B,C,.094,6,.064)
      m.ball('cloth',chalk,...C,.069,.071,6)
    }
    for(let k of [0,1]){
      const y=418-k*22
      gilt([0,y,142-k*12],[j*24,y-19,127-k*13],3)
      gilt([j*24,y-19,127-k*13],[j*37,y-24,115-k*17],3)
    }
    gilt([0,383,109],[j*29,352,83],2.26)
  }
  for(let i=0;i<3;i++){
    const a=[[0,333,81],[0,384,112],[0,413,147],[0,454,179]]
    gilt(a[i],a[i+1],4)
    if(i)m.ring('brass',GILT,...P(...a[i]),.126,.036,'z',10,5)
  }
  // Hollow hood. The star burns in the aperture, protected from the wind.
  const A=[[0,88,76],[23,107,74],[55,169,51],[21,193,65],[0,213,79]]
  const B=[[0,65,56],[26,83,47],[78,176,21],[27,197,52],[0,222,68]]
  const C=[[0,57,10],[28,73,6],[86,178,-26],[43,213,0],[0,219,20]]
  const D=[[0,76,-53],[26,86,-55],[72,177,-105],[23,202,-55],[0,216,-45]]
  for(let j of [-1,1]){
    const q=([x,y,z])=>P(x*j,y,z)
    for(let i=0;i<4;i++){
      m.face('cloth',deep,q(A[i]),q(A[i+1]),P(0,137,27))
      m.face('cloth',grey,q(A[i]),q(A[i+1]),q(B[i+1]),q(B[i]))
      m.face('cloth',shade,q(B[i]),q(B[i+1]),q(C[i+1]),q(C[i]))
      m.face('cloth',grey,q(C[i]),q(C[i+1]),q(D[i+1]),q(D[i]))
      m.face('cloth',lead,q(D[i]),q(D[i+1]),P(0,151,-87))
      m.tube('brass',BRASS,q(A[i]),q(A[i+1]),u*4.44,6)
    }
  }
  for(let R of [81,104])m.ring('brass',BRASS,...P(0,114,-81),R*u,.063,'z',38,6)
  for(let i=0;i<10;i++){
    const pt=k=>P((k%2?9:22)*sin(k*TAU/10),129-(k%2?9:22)*cos(k*TAU/10),67)
    m.face('shine',tint(i%2===0?0xffb355:0xffda77,2.472),pt(i),pt(i+1),P(0,129,80))
  }
  m.sprite(...P(0,129,71),1.829,0,0xffb551,.619)
  m.light(...P(0,141,97),24.7,0xffbb48,5.45)
  // A votive in a bowl with a repoussé collar.
  const [x,y,z]=P(0,277,239)
  m.turn('brass',0x755440,x,y,z,[[0,.429],[.126,.794,BRASS],[.195,.913,IRON],[.616,1.211,BRASS],[.663,1.232,0x8a693f],[.895,1.417,GILT],[.948,1.443,BRASS],[1.021,1.393],[.981,1.298],[.713,1.152],[.641,0]],22)
  for(let i=0;i<18;i++){
    const a=i*TAU/18
    const p=(r,h)=>[r*sin(a),y+h,z+r*cos(a)]
    m.tube('brass',BRASS,p(.914,.193),p(1.256,.659),.031,5)
    m.tube('brass',BRASS,p(1.256,.659),p(1.426,.917),.027,5)
  }
  fire(m,0,y+.943,z,.713,13)
  m.light(0,y+1.722,z,138,0xff9a39,11.52)
  for(let j of [-1,1]){
    m.at(2.119*j,.037,3.187,0,()=>candles(m,0,0,0,8,1.25))
  }
}

export function sentinels(m){
  for(let j of [-1,1]){
    m.at(12.291*j,-.111,-350.01,-j*.991,()=>{
      m.turn('stone',lead,0,0,0,[[-1.69,4.582],[-.14,4.521,BRASS],[-.083,4.486,shade],[.364,4.378,grey],[.473,4.309,BRASS],[.527,4.201,shade],[.696,4.059],[.698,0]],20)
      for(let i=0;i<18;i++){
        const a=i*TAU/18
        m.at(4.29*sin(a),-.114,4.29*cos(a),a,()=>archZ(m,'brass',BRASS,0,0,.223,.657,.463,.051,.166,6))
      }
      m.at(0,.667,0,0,()=>watcher(m,j))
    })
  }
  m.finish('The two witnesses')
}

