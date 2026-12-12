import {warmHalos} from "./air.mjs?v=afterlight";
import {displayConsole,drapery,joinMillwork,lakeTextiles,opalLantern,roofingMillwork,seat,windowJoinery} from "./lake-craft.mjs?v=joinery";
import {buildTimeRoom} from "./time-room.mjs?v=afterlight";
import * as THREE from "./vendor/three.module.js";
import {paintedTexture,randomSource} from "./materials.mjs?v=timber";
import {RoundedBoxGeometry} from "./vendor/RoundedBoxGeometry.js";

export const embark = {name:"湖心小屋",position:[-18.77,14.36],lookAt:[-39,1.63,10.44]};
export const lakeHouseFloor = .44;
export const landing = [-36.06,9.24];
export const houseView = [-37.75,9.24];
export const timeRoomView = [-39.38,9.22];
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
  const millwork = new THREE.Group();
  house.add(millwork);
  const metal = new THREE.MeshStandardMaterial({color:0xc59865,metalness:.48,roughness:.45});
  const cedar = m.floor.clone();
  cedar.color.set(0x887b71);
  const lacquer = m.wall.clone();
  lacquer.color.set(0x3f4147);
  const glass = new THREE.MeshPhysicalMaterial({
    color:0xb8e4e5,metalness:.2,roughness:.19,opacity:.105,transparent:true,depthWrite:false,
    side:THREE.DoubleSide
  });
  const plaster = new THREE.MeshStandardMaterial({color:0x505867,roughness:.86});
  const {linen,velvet}=lakeTextiles();
  const walnut=m.floor.clone();walnut.color.set(0x6d584e);walnut.roughness=.49;
  const bead=m.floor.clone();bead.color.set(0x947259);bead.roughness=.47;
  const consoleTop=m.earth.clone();consoleTop.color.set(0x637078);consoleTop.roughness=.66;
  const opal=new THREE.MeshStandardMaterial({
    color:0xf6dcbd,emissive:0xf4b971,emissiveIntensity:.69,roughness:.57,side:THREE.DoubleSide
  });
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
  cabin(glass,.028,3.15,south-north,west,1.99,(north+south)/2);
  cabin(m.shelf,.25,.12,south-north,west,1.045,(north+south)/2);

  const moonWindowZ=9.05;
  const timeRoom=buildTimeRoom(house,{east,west,sill,axis:moonWindowZ});
  drapery(millwork,linen,metal,walnut,west,7.02,-1);
  drapery(millwork,linen,metal,walnut,west,11.08,1);
  windowJoinery(millwork,walnut,bead,metal,{west,east,north,south,sill});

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
  roofingMillwork(millwork,m.slate,walnut,bead,{center,north,south,eave,ridge});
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
    displayConsole(millwork,x,north+.54,walnut,bead,metal,consoleTop);
    cabin(metal,.014,.008,1.91,x,sill+.008,7.42);
    const marker=new THREE.Mesh(new THREE.CircleGeometry(.054,20),metal);
    marker.rotation.x=-Math.PI/2;
    marker.position.set(x,sill+.01,8.43);
    house.add(marker);
  }
  cabin(metal,7.96,.008,.016,center+.17,sill+.008,8.43);
  for(const x of [-44.08,-40.62]){
    seat(millwork,{x,z:south-1.13,walnut,bead,brass:metal,velvet,linen});
  }
  const tableX=-42.37,tableZ=south-1.19;
  const top=new THREE.Mesh(new THREE.CylinderGeometry(.473,.443,.088,36),walnut);
  top.position.set(tableX,.946,tableZ);
  top.scale.z=.77;
  house.add(top);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.448,.012,8,48),metal);
  rim.rotation.x=-Math.PI/2;
  rim.scale.y=.76;
  rim.position.set(tableX,.970,tableZ);
  house.add(rim);
  for(const a of [Math.PI/2,Math.PI*1.21,Math.PI*1.79]){
    rail(house,walnut,[tableX+.20*Math.cos(a),.925,tableZ+.17*Math.sin(a)],
      [tableX+.352*Math.cos(a),.46,tableZ+.29*Math.sin(a)],.031);
  }
  const runnerTex=paintedTexture(320,184,(ctx,w,h)=>{
    const rng=randomSource(23);
    ctx.fillStyle="#40465a";ctx.fillRect(0,0,w,h);
    for(let i=0;i<9000;i++){
      ctx.fillStyle=i%2?"#9a97b54f":"#2823316b";
      ctx.fillRect(rng()*w,rng()*h,2,1);
    }
    for(const margin of [7,14,24]){
      ctx.strokeStyle="#c9a17f88";ctx.lineWidth=margin===14?2:1;
      ctx.strokeRect(margin,margin,w-margin*2,h-margin*2);
    }
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.60,1.46),
    new THREE.MeshStandardMaterial({map:runnerTex,roughness:1}));
  rug.rotation.x=-Math.PI/2;
  rug.position.set(-42.38,sill+.019,11.69);
  house.add(rug);

  const halo=paintedTexture(96,96,(ctx,w,h)=>{
    const light=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    light.addColorStop(0,"#ffe5baa0");light.addColorStop(.27,"#ffbf6437");
    light.addColorStop(1,"#ef804a00");
    ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
  });
  const lamps=[];
  function lantern(parent,x,y,z,brightness,hang=false) {
    opalLantern(parent,metal,walnut,opal,x,y,z,hang);
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,transparent:true,opacity:.8,depthWrite:false}));
    glow.position.set(x,y,z);glow.scale.set(1.65,1.65,1);
    parent.add(glow);
    const light=new THREE.PointLight(lightColor,brightness,6.4,2);
    light.position.set(x,y,z);parent.add(light);
    lamps.push({light,brightness,glow});
  }
  lantern(house,-42.08,3.44,10.75,10.5,true);
  cabin(walnut,.043,.25,.105,east+.129,2.64,10.40);
  rail(house,metal,[east+.15,2.70,10.40],[east+.31,2.70,10.40],.015);
  rail(house,metal,[east+.31,2.70,10.40],[east+.31,2.64,10.40],.014);
  lantern(house,east+.31,2.43,10.40,8);
  lantern(house,-42.37,1.18,south-1.17,2);
  for(const [x,z] of [[-36.57,10.1],[-36.57,8.38]])cabin(m.trim,.16,.71,.16,x,.42,z);

  // Slim brass edging catches the last light across the lake.
  const edgeLight=new THREE.MeshStandardMaterial({color:0xa87244,emissive:0xffad55,emissiveIntensity:.4});
  for(const side of [-1,1]){
    const z=across+side*(half-.046);
    rail(millwork,edgeLight,[east+.55,ridge-.06,across],[east+.55,eave-.06,z],.022);
    for(let j=0;j<9;j++){
      const t=(j+.5)/9;
      const px=east+.5,py=ridge-.14-rise*t,pz=across+side*half*t;
      rail(millwork,metal,[px,py,pz],[px,py-.09,pz],.009);
      placeDroplet(px,py-.112,pz,.034);
    }
    const zFrame=across+side*1.58;
    rail(millwork,walnut,[east+.11,2.95,zFrame],[east+.11,3.35,zFrame+side*.57],.054);
    rail(millwork,walnut,[east+.11,2.95,zFrame],[east+.11,3.35,zFrame-side*.35],.042);
    for(const y of [1.03,2.90,3.19])cabin(metal,.24,.044,.26,east,y,side<0?8.08:10.4);
  }
  function placeDroplet(x,y,z,r){
    const bead=new THREE.Mesh(new THREE.OctahedronGeometry(r),opal);
    bead.scale.y=1.62;bead.position.set(x,y,z);millwork.add(bead);
  }
  const glimmer=warmHalos(house,[[-36.6,2.43,10.4,1.32],[-42.03,3.44,10.73,1.73],
    [-46.52,2.02,7.35,.98],[-46.52,2.02,10.75,.98]]);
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
  joinMillwork(millwork);
  // The planks, framing and roof are rigid. Bake these small pieces by
  // finish once, while leaving the dial, glass and lights independently animated.
  const shell=new THREE.Group();
  for(const child of [...house.children]){
    if(child.isMesh&&child.geometry===cube&&!child.material.transparent){
      child.geometry=child.geometry.clone();
      shell.add(child);
    }
  }
  joinMillwork(shell);house.add(shell);shell.userData.reflectExterior=true;
  scene.add(house);
  house.userData.reflectExterior=millwork.userData.reflectExterior=true;
  function tick(time,daylight,hour,depth) {
    timeRoom.tick(time,daylight,hour,depth);
    edgeLight.emissiveIntensity=.11+.92*(1-daylight);
    glimmer.opacity=.11+.28*(1-daylight);
    for(const [i,{light,brightness,glow}] of lamps.entries()){
      const flicker=1+.038*Math.sin(time*3.8+i*.87)+.025*Math.sin(time*5.1+i);
      light.intensity=brightness*flicker*(1-daylight*.57);
      glow.material.opacity=flicker*(.90-daylight*.47);
    }
    waterGlow.material.opacity=(.67-daylight*.50)*(.94+.06*Math.sin(time*.91));
  }
  return {tick,clock:timeRoom};
}

export function buildFerry(scene,m) {
  const boat=new THREE.Group();
  const hull=m.wall.clone();
  hull.color.set(0x563735);
  hull.roughness=.67;
  hull.side=THREE.DoubleSide;
  const rim=new THREE.MeshStandardMaterial({color:0xa97755,roughness:.53});
  const sections=26;
  const profile=(t)=>.73*Math.pow(Math.sin(Math.PI*t),.66)*(.94+.13*t);
  const bottom=(t)=>.055+.19*Math.pow(Math.abs(t-.48)*2,3);
  const top=(t)=>.56+.23*(t**4)+.13*((1-t)**4);
  for(const side of [-1,1]){
    const points=[],indices=[],uvs=[],gunwale=[];
    for(let i=0;i<=sections;i++){
      const t=i/sections,z=(t-.5)*3.67;
      const w=profile(t)*side;
      points.push(w*.36,bottom(t),z,w*.83,top(t)*.72,z,w,top(t),z);
      uvs.push(t*1.22,0,t*1.22,.48,t*1.22,.92);
      gunwale.push(new THREE.Vector3(w,top(t),z));
      if(i===0)continue;
      const j=(i-1)*3;
      indices.push(j,j+1,j+3,j+1,j+4,j+3,j+1,j+2,j+4,j+2,j+5,j+4);
    }
    const geo=new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
    geo.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));
    geo.computeVertexNormals();
    boat.add(new THREE.Mesh(geo,hull));
    const rimPath=new THREE.CatmullRomCurve3(gunwale);
    boat.add(new THREE.Mesh(new THREE.TubeGeometry(rimPath,54,.036,8,false),rim));
    const oar=new THREE.Group();
    oar.position.set(side*.60,.64,-.32);
    oar.rotation.y=side*.19;
    boat.add(oar);
    rail(oar,m.trim,[0,0,-.81],[0,0,.56],.019);
    const blade=new THREE.Mesh(new RoundedBoxGeometry(.144,.031,.39,2,.013),m.shelf);
    blade.position.z=-.75;
    oar.add(blade);
    const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.029,.029,.061,10),rim);
    cuff.rotation.x=Math.PI/2;
    cuff.position.z=.15;
    oar.add(cuff);
  }
  for(let i=0;i<sections;i++){
    const t=(i+.5)/sections;
    block(boat,hull,Math.max(.09,profile(t)*1.08),.046,3.68/sections,0,bottom(t)+.027,(t-.5)*3.67);
  }
  for(let i=0;i<9;i++)block(boat,m.shelf,.92,.06,.25,0,.195,-.995+i*.245);
  for(const z of [-.72,.55]){
    const bench=new THREE.Mesh(new RoundedBoxGeometry(1.22,.079,.30,1,.029),m.floor);
    bench.position.set(0,.49,z);
    boat.add(bench);
  }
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
