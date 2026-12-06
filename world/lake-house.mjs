import * as THREE from "./vendor/three.module.js";
import {paintedTexture,randomSource} from "./materials.mjs?v=timber";
import {RoundedBoxGeometry} from "./vendor/RoundedBoxGeometry.js";

export const embark = {name:"湖心小屋",position:[-18.77,14.36],lookAt:[-39,1.63,10.44]};
export const lakeHouseFloor = .44;
export const landing = [-36.06,9.24];
export const houseView = [-37.72,9.24];
const center = -42;
const north = 5.15;
const south = 12.95;
const east = -37.05;
const west = -46.95;
const deck = {left:-47.4,right:-36.63,back:4.7,front:13.42};

export function onLakeHouse(x,z) {
  return (x>deck.left+.18&&x<deck.right-.13&&z>deck.back+.18&&z<deck.front-.18) ||
    (x>=deck.right-.14&&x<-35.85&&Math.abs(z-landing[1])<.61);
}

export function lakeHouseWalk(x,z) {
  if (!onLakeHouse(x,z)) return false;
  if (x>east-.23&&x<east+.25&&Math.abs(z-landing[1])>1.08) return false;
  if (x<west+.24&&x>west-.22&&z>north-.14&&z<south+.14) return false;
  if (x>west-.2&&x<east+.2&&(Math.abs(z-north)<.23||Math.abs(z-south)<.23)) return false;
  const display=(z>north&&z<north+.97&&x>west+.55&&x<east-1.11);
  const seating=(z>south-1.67&&z<south-.54&&x>-44.90&&x<-39.88);
  if(display||seating)return false;
  return true;
}

export function ferryPose(progress) {
  const t=THREE.MathUtils.smoothstep(progress,0,1);
  const bend=Math.sin(Math.PI*t);
  const x=THREE.MathUtils.lerp(-20.1,-34.42,t);
  const z=THREE.MathUtils.lerp(14.12,landing[1],t)+bend*2.18;
  const heading=Math.atan2(-14.32,(landing[1]-14.12)+Math.PI*2.18*Math.cos(Math.PI*t));
  return {x,z,heading};
}

const cube = new THREE.BoxGeometry(1,1,1);
function block(parent,material,w,h,d,x,y,z) {
  const part = new THREE.Mesh(cube,material);
  part.scale.set(w,h,d);
  part.position.set(x,y,z);
  part.receiveShadow = true;
  parent.add(part);
  return part;
}
function rail(parent,material,a,b,radius) {
  const from=new THREE.Vector3(...a), to=new THREE.Vector3(...b);
  const span=to.clone().sub(from);
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,span.length(),7),material);
  mesh.position.copy(from).lerp(to,.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),span.normalize());
  parent.add(mesh);
  return mesh;
}

export function buildLakeHouse(scene,m) {
  const house = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({color:0xc59865,metalness:.48,roughness:.45});
  const cedar = m.floor.clone();
  cedar.color.set(0xa47c64);
  const lacquer = m.wall.clone();
  lacquer.color.set(0x604149);
  const glass = new THREE.MeshPhysicalMaterial({
    color:0xb8e4e5,metalness:.2,roughness:.19,opacity:.105,transparent:true,depthWrite:false,
    side:THREE.DoubleSide
  });
  const plaster = new THREE.MeshStandardMaterial({color:0xa18e82,roughness:.86});
  const linen = new THREE.MeshStandardMaterial({color:0xf4d9b7,roughness:.9});
  const velvet = new THREE.MeshStandardMaterial({color:0x815360,roughness:.92});
  const lightColor = 0xffce98;
  const cabin = (mat,w,h,d,x,y,z) => block(house,mat,w,h,d,x,y,z);
  const deckW=deck.right-deck.left, deckD=deck.front-deck.back;
  for(let i=0;i<30;i++){
    cabin(i%8===0?m.shelf:cedar,deckW,.17,deckD/30-.013,
      (deck.left+deck.right)/2,lakeHouseFloor-.085,deck.back+(i+.5)*deckD/30);
  }
  for(let i=0;i<8;i++){
    cabin(m.shelf,.218,.13,1.65,-36.63+(i+.5)*.218,.375,landing[1]);
  }
  for(const x of [deck.left+.16,center,deck.right-.22]){
    for(const z of [deck.back+.15,deck.front-.15])cabin(m.trim,.27,.93,.28,x,-.05,z);
  }
  cabin(m.trim,deckW,.13,.16,center,.22,deck.back+.1);
  cabin(m.trim,deckW,.13,.16,center,.22,deck.front-.1);

  // A single high timber room, with the lake visible through the long windows.
  const sill = lakeHouseFloor;
  const eave = 3.52;
  const ridge = 4.69;
  for(const x of [west,east]){
    for(const z of [north,south])cabin(m.trim,.22,eave-sill,.22,x,(eave+sill)/2,z);
  }
  for(const z of [north,south]){
    cabin(lacquer,east-west,.51,.16,center,sill+.255,z);
    cabin(m.trim,east-west,.16,.29,center,.96,z);
    cabin(m.trim,east-west,.20,.27,center,eave-.12,z);
    cabin(plaster,east-west,.43,.19,center,eave-.425,z);
    for(let i=0;i<=6;i++){
      const x=west+i*(east-west)/6;
      cabin(m.trim,.10,2.25,.18,x,2.04,z);
    }
    for(let i=0;i<6;i++){
      const x=west+(i+.5)*(east-west)/6;
      cabin(glass,1.56,2.19,.026,x,2.02,z);
    }
    cabin(m.shelf,east-west,.071,.22,center,2.21,z);
  }
  for(const [min,max] of [[north,8.12],[10.36,south]]){
    const z=(min+max)/2;
    cabin(lacquer,.17,.52,max-min,east,.70,z);
    cabin(glass,.034,2.44,max-min,east,2.20,z);
    cabin(m.trim,.20,.14,max-min,east,1.0,z);
  }
  for(const z of [8.08,10.40])cabin(m.trim,.25,3.06,.19,east,1.98,z);
  cabin(m.trim,.23,.25,south-north,east,3.41,(north+south)/2);
  cabin(lacquer,.19,.6,south-north,west,.74,(north+south)/2);
  for(const z of [north,6.96,11.24,south])cabin(m.trim,.25,3.05,.16,west,1.98,z);
  cabin(glass,.028,2.4,south-north,west,2.24,(north+south)/2);
  cabin(m.shelf,.25,.12,south-north,west,1.045,(north+south)/2);

  // A circular oak frame at the far end holds the long view across the water.
  const moonWindowZ=9.05;
  const moonWindowY=2.12;
  for(const [radius,thickness,material] of [[1.21,.078,m.trim],[1.10,.020,metal]]){
    const frame = new THREE.Mesh(new THREE.TorusGeometry(radius,thickness,9,80),material);
    frame.rotation.y=Math.PI/2;
    frame.position.set(west+.155,moonWindowY,moonWindowZ);
    house.add(frame);
  }
  for(const z of [7.02, 11.08]){
    const n=26, h=2.42, w=.53;
    const folds=new THREE.PlaneGeometry(w,h,14,n);
    const position=folds.attributes.position;
    for(let i=0;i<position.count;i++){
      const u=position.getX(i)/w+.5, v=position.getY(i)/h+.5;
      const curve=(1-v)**2*.14;
      position.setZ(i,.068*Math.sin(u*Math.PI*7)*(v+.25));
      position.setX(i,position.getX(i)+curve*(z<moonWindowZ?-1:1));
    }
    folds.computeVertexNormals();
    const material=linen.clone();material.side=THREE.DoubleSide;material.color.set(0xc8a987);
    const cloth=new THREE.Mesh(folds,material);
    cloth.rotation.y=Math.PI/2;
    cloth.position.set(west+.27,2.06,z);
    house.add(cloth);
  }

  const across=(north+south)/2;
  const rise=ridge-eave;
  const half=(south-north)/2+.46;
  const slant=Math.hypot(half,rise);
  for(const side of [-1,1]){
    const roof=cabin(m.slate,11.10,.17,slant,center,(ridge+eave)/2,across+side*half/2);
    roof.rotation.x=side*Math.atan2(rise,half);
    const under=cabin(cedar,10.18,.09,slant-.2,center,(ridge+eave)/2-.16,across+side*half/2);
    under.rotation.x=roof.rotation.x;
    for(const x of [west+.3,center-2.6,center,center+2.6,east-.3]){
      rail(house,m.trim,[x,ridge-.21,across],[x,eave-.19,across+side*(south-north)/2],.098);
    }
  }
  cabin(m.trim,11.25,.18,.20,center,ridge,across);
  for(const x of [west,east]){
    const shape=new THREE.Shape();
    shape.moveTo(-half+.48,0);shape.lineTo(half-.48,0);shape.lineTo(0,rise);shape.closePath();
    const gable=new THREE.Mesh(new THREE.ShapeGeometry(shape),glossGable());
    gable.rotation.y=Math.PI/2;
    gable.position.set(x, eave-.025, across);
    house.add(gable);
  }
  function glossGable(){
    const mat=plaster.clone();
    mat.side=THREE.DoubleSide;
    return mat;
  }

  // Three quiet bays share one inlaid line through the room.
  for(const x of [-39.2,-41.95,-44.70]){
    cabin(cedar,1.86,.115,.68,x,1.13,north+.54);
    cabin(m.trim,1.56,.52,.42,x,.83,north+.52);
    cabin(m.shelf,1.94,.06,.74,x,1.218,north+.54);
    cabin(m.trim,.042,.53,.59,x-.50,.72,north+.5);
    cabin(m.trim,.042,.53,.59,x+.50,.72,north+.5);
    cabin(metal,.014,.008,1.91,x,sill+.008,7.42);
    const marker=new THREE.Mesh(new THREE.CircleGeometry(.054,20),metal);
    marker.rotation.x=-Math.PI/2;
    marker.position.set(x,sill+.01,8.43);
    house.add(marker);
  }
  cabin(metal,7.96,.008,.016,center+.17,sill+.008,8.43);
  for(const x of [-44.25,-43.9,-40.8,-40.45]){
    cabin(m.shelf,.22,.32,.90,x,.59,south-1.12);
  }
  for(const x of [-44.08,-40.62]){
    const seat=new THREE.Mesh(new RoundedBoxGeometry(1.19,.13,.86,2,.053),velvet);
    seat.position.set(x,.814,south-1.13);
    house.add(seat);
    const back=new THREE.Mesh(new RoundedBoxGeometry(1.2,.46,.14,2,.065),linen);
    back.position.set(x,1.07,south-.76);
    back.rotation.x=-.13;
    house.add(back);
    cabin(m.trim,1.31,.13,.89,x,.716,south-1.12);
  }
  cabin(m.shelf,1.20,.1,.72,-42.37,.94,south-1.19);
  for(const x of [-42.78,-41.96]){
    cabin(m.trim,.1,.50,.11,x,.69,south-1.26);
  }
  const runnerTex=paintedTexture(320,184,(ctx,w,h)=>{
    const rng=randomSource(23);
    ctx.fillStyle="#745256";ctx.fillRect(0,0,w,h);
    for(let i=0;i<9000;i++){
      ctx.fillStyle=i%2?"#b9817138":"#3a2a3e44";
      ctx.fillRect(rng()*w,rng()*h,2,1);
    }
    for(const margin of [7,14,24]){
      ctx.strokeStyle="#c9a17f88";ctx.lineWidth=margin===14?2:1;
      ctx.strokeRect(margin,margin,w-margin*2,h-margin*2);
    }
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.60,2.60),
    new THREE.MeshStandardMaterial({map:runnerTex,roughness:1}));
  rug.rotation.x=-Math.PI/2;
  rug.position.set(-42.38,sill+.009,10.98);
  house.add(rug);

  const halo=paintedTexture(96,96,(ctx,w,h)=>{
    const light=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    light.addColorStop(0,"#ffe5baa0");light.addColorStop(.27,"#ffbf6437");
    light.addColorStop(1,"#ef804a00");
    ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
  });
  const lamps=[];
  function lantern(parent,x,y,z,brightness,hang=false) {
    if(hang)rail(parent,metal,[x,y+.24,z],[x,4.28,z],.016);
    const shade=new THREE.CylinderGeometry(.11,.15,.32,6);
    const core=new THREE.Mesh(shade,m.glow);
    core.position.set(x,y,z);
    parent.add(core);
    for(const h of [-.18,.176])block(parent,metal,.30,.045,.30,x,y+h,z);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      rail(parent,metal,[x+.15*Math.cos(a),y-.17,z+.15*Math.sin(a)],
        [x+.12*Math.cos(a),y+.17,z+.12*Math.sin(a)],.010);
    }
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,transparent:true,opacity:.8,depthWrite:false}));
    glow.position.copy(core.position);glow.scale.set(1.65,1.65,1);
    parent.add(glow);
    const light=new THREE.PointLight(lightColor,brightness,6.4,2);
    light.position.copy(core.position);parent.add(light);
    lamps.push({light,brightness,glow});
  }
  lantern(house,-41.96,2.87,9.52,15,true);
  lantern(house,-44.65,2.68,9.16,9,true);
  lantern(house,east+.05,2.43,10.51,8);
  lantern(house,-42.37,1.15,south-1.17,2);
  for(const [x,z] of [[-36.57,10.1],[-36.57,8.38]])cabin(m.trim,.16,.71,.16,x,.42,z);

  const reflectionMap=paintedTexture(220,360,(ctx,w,h)=>{
    const rng=randomSource(74);
    for(let i=0;i<92;i++){
      const y=rng()*h;
      const strength=Math.sin(Math.PI*y/h)**2;
      const spread=(.095+rng()*.39)*w*strength;
      const x=w*.52+(rng()-.5)*w*.35;
      const shimmer=ctx.createLinearGradient(x-spread,y,x+spread,y);
      shimmer.addColorStop(0,"#f39b5b00");
      shimmer.addColorStop(.45,`rgba(255,190,113,${strength*rng()*.6})`);
      shimmer.addColorStop(1,"#f39b5b00");
      ctx.fillStyle=shimmer;ctx.fillRect(x-spread,y,spread*2,1+rng()*2);
    }
  });
  const waterGlow = new THREE.Mesh(new THREE.PlaneGeometry(9.4,12.2),new THREE.MeshBasicMaterial({
    map:reflectionMap,color:0xffb271,transparent:true,opacity:.15,depthWrite:false,blending:THREE.AdditiveBlending
  }));
  waterGlow.position.set(east+.80,-.342,12.33);
  waterGlow.rotation.x=-Math.PI/2;
  house.add(waterGlow);
  scene.add(house);
  function tick(time,daylight) {
    for(const [i,{light,brightness,glow}] of lamps.entries()){
      const flicker=1+.038*Math.sin(time*3.8+i*.87)+.025*Math.sin(time*5.1+i);
      light.intensity=brightness*flicker*(1-daylight*.57);
      glow.material.opacity=flicker*(.90-daylight*.47);
    }
    waterGlow.material.opacity=(.67-daylight*.50)*(.94+.06*Math.sin(time*.91));
  }
  return {tick};
}

export function buildFerry(scene,m) {
  const boat=new THREE.Group();
  const hull=new THREE.MeshStandardMaterial({color:0x4e3030,roughness:.6});
  const rim=new THREE.MeshStandardMaterial({color:0xa97755,roughness:.53});
  const sections=26;
  const profile=(t)=>.73*Math.pow(Math.sin(Math.PI*t),.66)*(.94+.13*t);
  const bottom=(t)=>.055+.19*Math.pow(Math.abs(t-.48)*2,3);
  const top=(t)=>.56+.23*(t**4)+.13*((1-t)**4);
  for(const side of [-1,1]){
    const points=[],indices=[];
    for(let i=0;i<=sections;i++){
      const t=i/sections,z=(t-.5)*3.67;
      const w=profile(t)*side;
      points.push(w*.36,bottom(t),z,w*.83,top(t)*.72,z,w,top(t),z);
      if(i===0)continue;
      const j=(i-1)*3;
      indices.push(j,j+1,j+3,j+1,j+4,j+3,j+1,j+2,j+4,j+2,j+5,j+4);
      const prev=(i-1)/sections;
      rail(boat,rim,[profile(prev)*side,top(prev), (prev-.5)*3.67],[w,top(t),z],.033);
    }
    const geo=new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
    geo.computeVertexNormals();
    hull.side=THREE.DoubleSide;
    boat.add(new THREE.Mesh(geo,hull));
    const oar=block(boat,m.trim,.038,.034,1.5,side*.60,.64,-.33);
    oar.rotation.y=side*.19;
  }
  for(let i=0;i<sections;i++){
    const t=(i+.5)/sections;
    block(boat,hull,Math.max(.09,profile(t)*1.08),.046,3.68/sections,0,bottom(t)+.027,(t-.5)*3.67);
  }
  for(let i=0;i<9;i++)block(boat,m.shelf,.92,.06,.25,0,.195,-.995+i*.245);
  for(const z of [-.72,.55])block(boat,m.floor,1.22,.085,.30,0,.49,z);
  block(boat,m.iron,.21,.055,.21,.0,.67,1.15);
  block(boat,m.glow,.14,.21,.14,0,.80,1.15);
  block(boat,m.iron,.20,.051,.20,.0,.933,1.15);
  const lamp=new THREE.PointLight(0xffc48a,2.6,3.1,2);
  lamp.position.set(0,.91,1.10);
  boat.add(lamp);
  scene.add(boat);
  const wake=new THREE.Group();
  const rippleMaterial=new THREE.MeshBasicMaterial({color:0x82a5b5,transparent:true,opacity:0,depthWrite:false});
  for(const sign of [-1,1])for(let i=0;i<5;i++){
    const wave=block(wake,rippleMaterial,.026,.005,.57+i*.14,sign*(.6+.14*i),0,-.85-i*.48);
    wave.rotation.y=-sign*(.54+i*.015);
  }
  wake.position.y=-.345;
  scene.add(wake);
  function place(t,time,moving,heading) {
    const pose=ferryPose(t);
    boat.position.set(pose.x,-.40+.040*Math.sin(time*1.6),pose.z);
    boat.rotation.set(Math.sin(time*1.78)*.018,heading,Math.sin(time*1.3)*.032,"YXZ");
    wake.position.x=pose.x;wake.position.z=pose.z;
    wake.rotation.y=heading;
    rippleMaterial.opacity=moving?.21+.05*Math.sin(time*4.9):0;
    return pose;
  }
  return {place};
}
