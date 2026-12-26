/** All positions in metres [x,z], hall orientations in radians, facing = [sin(yaw),cos(yaw)]. */
export const HALL = {
  start:[0,6.4], door:[0,-11.9], bed:[1.14,19.95,Math.PI/2],
  feast:{hero:[-5,-8.73,Math.PI],tank:[-3.831,-8.73,Math.PI],duelist:[-3.831,-10.51,0],ranger:[-6.169,-10.51,0],mage:[-6.169,-8.73,Math.PI]},
  home:{tank:[-3.85,-7.955,-2.63],duelist:[-2.022,-9.95,-1.45],ranger:[-7.957,-9.53,1.63],mage:[-6.28,-7.86,2.56]},
  smith:[12.6,-6.5,Math.PI/2], cook:[-12.6,6.5,-Math.PI/2],
  reader:[-13,-6.5,-Math.PI/2], tender:[-8.2,0,-Math.PI/2],
  merchant:[6.6,0,-Math.PI/2], trainee:[12.5,6.5,Math.PI/2],
  tank:[-3.3,-6.2,0.85], duelist:[3.6,4.4,2.25],
  ranger:[-5.3,2.5,-2.30], mage:[-7.5,-6.7,-1.5],
};
export const DUNGEON = {
  start:[0,-2.4], door:[0,3], exit:[0,-333],
  packs:[[0,-27],[0,-76],[47,-76],[-8,-124],[-8,-174],[-21,-224],[-21,-271],[0,-326]],
  slip:[-8,-143], shop:[1.46,-143,-Math.PI/2], ferry:[-49,-143], effects:[[-46,-151],[-52.29,-143],[-47,-135]],
  relic:[56,-76], notes:[[-3,-8],[3,-53],[-11,-148],[-18,-247]]
};
