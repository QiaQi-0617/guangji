import * as THREE from "./vendor/three.module.js";

const floor=.24, landing=2.82, left=1.0, right=4.82, back=-3.84, edge=.98;
const firstZ=4.58, stairLeft=3.39, stairRight=4.78;
const stairHeight=landing-floor;
export const stairLane=(stairLeft+stairRight)/2;
export const stairBase=[stairLane,4.81];
export const loftLanding=[stairLane,.14];

function inStairs(x,z){
  return x>stairLeft+.08&&x<stairRight-.08&&z>=edge&&z<firstZ;
}
function onDeck(x,z){
  return x>left+.18&&x<right-.18&&z>back+.18&&z<edge+.0001;
}

export function loftWalk(x,z,nextX,nextZ,above){
  const stairs=inStairs(x,z),nextStairs=inStairs(nextX,nextZ);
  if(above){
    if(nextStairs&&(stairs||x>stairLeft+.12&&x<stairRight-.12))return true;
    if(onDeck(nextX,nextZ))return true;
    return stairs&&z>firstZ-.24&&nextZ>=firstZ&&nextX>stairLeft+.08&&nextX<stairRight-.08;
  }
  if(nextStairs)return stairs||z>=firstZ-.01;
  const hitsStairs=nextX>stairLeft-.15&&nextX<stairRight+.16&&nextZ>edge-.15&&nextZ<firstZ;
  if(hitsStairs)return false;
  return !stairs||nextZ>=firstZ;
}

export function loftFloor(x,z,above) {
  if(inStairs(x,z))return floor+(firstZ-z)/(firstZ-edge)*stairHeight;
  if(above&&onDeck(x,z))return landing;
  return floor;
}

export function loftLevel(x,z,above){
  if(z>=firstZ)return false;
  return above||inStairs(x,z)&&z<edge+.42;
}

export function buildLoft(room,m,box){
  const w=right-left,d=edge-back;
  const planks=26;
  for(let i=0;i<planks;i++){
    const z=back+(i+.5)*d/planks;
    box(room,i%6===0?m.shelf:m.floor,w,.125,d/planks-.006,(left+right)/2,landing-.0625,z);
  }
  for(const x of [left+.09,right-.09])box(room,m.trim,.23,.23,d+.12,x,landing-.17,(edge+back)/2);
  for(const z of [back,edge])box(room,m.trim,w+.13,.25,.19,(right+left)/2,landing-.16,z);
  for(const [x,z] of [[left+.05,back+.07],[right-.05,back+.07],[left+.05,edge-.06]]){
    box(room,m.trim,.19,2.46,.19,x,1.47,z);
  }
  const steps=14,tread=(firstZ-edge)/steps,run=firstZ-edge;
  for(let i=0;i<steps;i++){
    const z=firstZ-(i+.5)*tread;
    const top=floor+stairHeight*(i+1)/steps;
    box(room,m.floor,stairRight-stairLeft,.092,tread+.040,stairLane,top-.046,z);
    box(room,m.shelf,stairRight-stairLeft,.123,.037,stairLane,top-.127,z-tread*.47);
  }
  const span=Math.hypot(run,stairHeight);
  const angle=Math.atan2(stairHeight,run);
  for(const x of [stairLeft,stairRight]){
    const stringer=box(room,m.trim,.112,.25,span,x,(floor+landing)/2-.13,(edge+firstZ)/2);
    stringer.rotation.x=angle;
    for(let i=0;i<=steps;i+=2){
      const z=firstZ-i*tread;
      const y=floor+i*stairHeight/steps;
      box(room,m.shelf,i%4===0?.095:.052,.87,i%4===0?.095:.052,x,y+.41,z);
    }
    const banister=box(room,m.shelf,.13,.075,span,x,(floor+landing)/2+.865,(edge+firstZ)/2);
    banister.rotation.x=angle;
  }
  function rail(x1,z1,x2,z2){
    const length=Math.hypot(x2-x1,z2-z1), posts=Math.ceil(length/.32);
    for(let i=0;i<=posts;i++){
      const x=x1+(x2-x1)*i/posts,z=z1+(z2-z1)*i/posts;
      const width=i===0||i===posts?.11:.051;
      box(room,m.shelf,width,.87,width,x,landing+.435,z);
    }
    const handrail=box(room,m.shelf,length+.1,.075,.12,(x1+x2)/2,landing+.88,(z1+z2)/2);
    handrail.rotation.y=-Math.atan2(z2-z1,x2-x1);
  }
  rail(left,edge,stairLeft,edge);
  rail(left,back,left,edge);
  rail(right,edge,right,back);
  rail(left,back,right,back);

  const rug=new THREE.Mesh(new THREE.PlaneGeometry(1.38,2.26),new THREE.MeshStandardMaterial({color:0x59615e,roughness:1}));
  rug.rotateX(-Math.PI/2);rug.position.set(2.48,landing+.008,-1.55);
  room.add(rug);
  const standX=1.29,standZ=-3.38;
  box(room,m.iron,.22,.06,.22,standX,3.65,standZ);
  box(room,m.glow,.103,.16,.103,standX,3.76,standZ);
  box(room,m.iron,.19,.047,.19,standX,3.864,standZ);
  for(const x of [-.075,.075])for(const z of [-.075,.075]){
    box(room,m.iron,.021,.21,.021,standX+x,3.754,standZ+z);
  }
  const light=new THREE.PointLight(0xffd1a0,8.6,7.0,2);
  light.position.set(standX+.08,3.91,standZ+.06);room.add(light);
}
