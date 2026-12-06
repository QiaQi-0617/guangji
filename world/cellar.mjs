import * as THREE from "./vendor/three.module.js";

export const stairwell = { left:-1.18, right:.54, back:-4.64, front:-.28 };
const { left, right, back, front } = stairwell;
const middle = (left + right) / 2;
const floor = .24;
const cellarRear = -10.05;
export const cellarFloor = -2.92;
export const cellarApproach = { position:[middle,.36], lookAt:[middle,-.9,-2.9] };
export const cellarThreshold = [middle,back-.4];
export const cellarLanding = [middle,-5.65];

export function inCellarStairs(x,z) {
  return x > left && x < right && z > back && z < front;
}

export function cellarWalk(x,z,px,pz,below) {
  const lane = px > left+.20 && px < right-.20;
  if (!below) {
    if (!inCellarStairs(px,pz)) return true;
    return z >= front && lane;
  }
  if (pz >= front) return lane && z > front-.42;
  if (pz >= back) return lane;
  return px > -4.38 && px < 4.38 && pz > cellarRear+.25 &&
    (z <= back || lane);
}

export function cellarElevation(z,below) {
  if (!below) return floor;
  const progress = THREE.MathUtils.clamp((front-z)/(front-back),0,1);
  return THREE.MathUtils.lerp(floor,cellarFloor,progress);
}

export function buildCellar(room,m,box) {
  const block = (mat,w,h,d,x,y,z) => box(room,mat,w,h,d,x,y,z);
  const steps = 17;
  const depth = (front-back)/steps;
  const width = right-left;
  const stone = m.stone[1];
  for (let i=0; i<steps; i++) {
    const z = front-(i+.5)*depth;
    const top = cellarElevation(front-(i+1)*depth,true);
    block(i%4 ? stone : m.stone[0],width,.21,depth+.02,middle,top-.105,z);
    block(m.trim,width-.04,.031,.064,middle,top+.004,z+depth*.45);
  }
  for (const x of [left-.10,right+.10]) {
    block(stone,.20,3.21,front-back+.12,x,-1.45,(back+front)/2);
    for (const z of [back+.16,back+1.35,front-1.28,front-.12]) {
      block(m.trim,.13,.96,.13,x,.68,z);
    }
    block(m.shelf,.18,.12,front-back+.18,x,1.14,(back+front)/2);
  }
  block(m.shelf,width+.2,.12,.17,middle,1.14,back);
  block(m.trim,width+.23,.10,.13,middle,.204,front+.025);

  // Cut stone courses leave the far wall and floor available for future use.
  const chamber = new THREE.Group();
  room.add(chamber);
  const masonry = (mat,w,h,d,x,y,z) => box(chamber,mat,w,h,d,x,y,z);
  const rear = cellarRear;
  const roomMiddle = (rear+back)/2;
  masonry(m.floor,9.31,.18,back-rear+.16,0,cellarFloor-.09,roomMiddle);
  masonry(m.ceiling,9.34,.17,back-rear,0,-.24,roomMiddle);
  masonry(m.stone[2],9.55,2.72,.12,0,-1.56,rear-.17);
  for (const x of [-4.78,4.78]) masonry(m.stone[2],.12,2.72,back-rear, x,-1.56,roomMiddle);
  for (let row=0; row<7; row++) {
    const y = cellarFloor+.196+row*.39;
    for (let i=0; i<15+(row%2); i++) {
      const leftEdge = Math.max(-4.66,-4.66+i*.625-(row%2)*.3125);
      const rightEdge = Math.min(4.66,-4.66+(i+1)*.625-(row%2)*.3125);
      masonry(m.stone[(i+row)%4],rightEdge-leftEdge-.007,.384,.26,(leftEdge+rightEdge)/2,y,rear);
    }
    for (const x of [-4.61,4.61]) {
      for (let i=0; i<8; i++) {
        masonry(m.stone[(i+row+1)%4],.25,.385,(back-rear)/8-.007,x,y,rear+(i+.5)*(back-rear)/8);
      }
    }
    for (const [from,to] of [[-4.65,left],[right,4.65]]) {
      masonry(m.stone[row%4],to-from,.385,.25,(from+to)/2,y,back);
    }
  }
  for (const z of [rear+.5,rear+2.37,rear+4.33]) {
    masonry(m.trim,9.12,.154,.17,0,-.375,z);
  }
  for (const x of [-3.25,2.85]) {
    masonry(m.trim,.16,.23,back-rear,x,-.41,roomMiddle);
    masonry(m.iron,.17,.30,.16,x,-1.30,rear+.18);
    masonry(m.glow,.10,.17,.10,x,-1.28,rear+.29);
    const light = new THREE.PointLight(0xffbf7a,12.0,6,2);
    light.position.set(x,-1.12,rear+.55);
    chamber.add(light);
  }
  const landingLamp = new THREE.PointLight(0xf7d1a5,13,5,2);
  landingLamp.position.set(middle,-.53,back+.12);
  chamber.add(landingLamp);
  chamber.visible = false;
  return chamber;
}
