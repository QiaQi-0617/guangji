import {buildCellar,stairwell} from "./cellar.mjs";
import {buildLoft} from "./loft.mjs?v=cedar";
import * as THREE from "./vendor/three.module.js";
import {paintedTexture, randomSource} from "./materials.mjs?v=timber";
import {RoundedBoxGeometry} from "./vendor/RoundedBoxGeometry.js";
import {makeTome} from "./books.mjs?v=timber";
import {placeProp} from "./props.mjs";

const brick = new THREE.BoxGeometry(1, 1, 1);
function boxGeometry(material,w,h,d,x,y,z) {
  const {tileMeters,bevel}=material.userData;
  if(!tileMeters)return brick;
  const geometry=bevel ? new RoundedBoxGeometry(w,h,d,1,Math.min(bevel,h*.31,d*.26))
    : new THREE.BoxGeometry(w,h,d);
  const uv=geometry.getAttribute("uv"), normal=geometry.getAttribute("normal");
  for(let i=0;i<uv.count;i++){
    const horizontal=Math.abs(normal.getX(i))>.51;
    const top=Math.abs(normal.getY(i))>.51;
    uv.setXY(i, ((uv.getX(i)-.5)*(horizontal?d:w)+(horizontal?z:x))/tileMeters,
      ((uv.getY(i)-.5)*(top?d:h)+(top?z:y))/tileMeters);
  }
  return geometry;
}
const fireVertex = `
  varying vec2 tex;
  void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const fireFragment = `
  uniform float time;
  uniform float seed;
  varying vec2 tex;
  void main() {
    vec2 p=tex; float y=p.y;
    float bend=(sin(y*9.-time*4.+seed)*.075+sin(y*19.+time*6.)*.035)*y;
    float wide=.27*pow(1.-y,.66)+.026;
    float edge=1.-smoothstep(wide*.65,wide,abs(p.x-.5+bend));
    float detail=.64+.36*sin(y*25.+p.x*14.-time*8.+seed)*sin(p.x*11.+time*3.);
    float tips=1.-smoothstep(.62,.98,y+sin((p.x-.5)*28.-time*6.+seed)*.13);
    float alpha=edge*tips*(.6+detail*.34)*smoothstep(0.,.08,y);
    vec3 color=mix(vec3(1.,.065,.007),vec3(1.,.49,.057),max(0.,1.-y*1.4));
    color=mix(color,vec3(1.,.88,.53),(1.-smoothstep(.03,.19,y))*edge*.75);
    gl_FragColor=vec4(color,alpha*.70);
    #include <colorspace_fragment>
  }
`;

export function buildCabin(scene,m,solid,courses,works,buildDesk) {
  const room = new THREE.Group();
  scene.add(room);
  room.userData.reflectExterior=true;
  const random=randomSource(248);
  const clickable = [];
  function box(parent, mat, w,h,d,x,y,z) {
    const geometry=boxGeometry(mat,w,h,d,x,y,z);
    const mesh=new THREE.Mesh(geometry,mat);
    if(geometry===brick)mesh.scale.set(w,h,d);
    mesh.position.set(x,y,z);
    mesh.receiveShadow=true;
    mesh.castShadow=!mat.transparent&&w>.10&&h>.08;
    parent.add(mesh);
    return mesh;
  }
  const block=(mat,w,h,d,x,y,z)=>box(room,mat,w,h,d,x,y,z);
  const h=3.72, halfW=6.45, halfD=5.6, floor=.24;
  function xWall(x,zMin,zMax,bottom,top) {
    block(m.wall,.24,top-bottom,zMax-zMin,x,(bottom+top)/2,(zMin+zMax)/2);
  }
  function zWall(z,xMin,xMax,bottom,top) {
    block(m.wall,xMax-xMin,top-bottom,.24,(xMin+xMax)/2,(bottom+top)/2,z);
  }
  for(const [left,right,a,b] of [[-halfW,-.94,-5.05,-2.53],[.94,halfW,2.48,4.95]]) {
    zWall(halfD,left,a,floor,h);
    zWall(halfD,b,right,floor,h);
    zWall(halfD,a,b,floor,1.16);
    zWall(halfD,a,b,2.61,h);
    const middle=(a+b)/2;
    for(const x of [a,b,middle])block(m.trim,.11,1.56,.36,x,1.88,halfD);
    for(const y of [1.17,1.91,2.62])block(m.trim,b-a+.17,.11,.39,middle,y,halfD);
    block(m.glass,b-a-.08,1.38,.02,middle,1.88,halfD+.015);
    block(m.shelf,b-a+.21,.09,.54,middle,1.14,halfD);
  }
  zWall(halfD,-.94,.94,2.66,h);
  zWall(-halfD,-halfW,halfW,floor,h);
  xWall(halfW,-halfD,halfD,floor,h);
  xWall(-halfW,-halfD,-2.8,floor,h);
  xWall(-halfW,2.55,halfD,floor,h);
  xWall(-halfW,-2.8,2.55,floor,.96);
  xWall(-halfW,-2.8,2.55,2.85,h);

  for (const x of [-halfW,halfW]){
    for(const z of [-halfD,halfD]) block(m.trim,.31,h,.34,x,h/2,z);
  }
  function floorPanels(mat,w,h,d,y) {
    const {left,right,front,back}=stairwell;
    for(const [x1,x2,z1,z2] of [
      [-w/2,left,-d/2,d/2],[right,w/2,-d/2,d/2],
      [left,right,-d/2,back],[left,right,front,d/2]
    ])block(mat,x2-x1,h,z2-z1,(x1+x2)/2,y,(z1+z2)/2);
  }
  floorPanels(m.trim,13.28,.27,11.5,.03);
  floorPanels(m.floor,12.74,.18,11.02,.15);
  const cellar=buildCellar(room,m,box);
  for(const [w,h2,d,y,z] of [[2.75,.16,1.05,.12,6],[2.88,.13,.44,-.004,6.69]]) block(m.trim,w,h2,d,0,y,z);

  const roofSnow=[],snowSheets=[];
  const roofAngle=.40, roofSpan=7.84;
  for(const side of [-1,1]){
    const roof=block(m.slate,roofSpan,.19,12.75,side*3.55,5.00,0);
    roof.rotation.z=side*-roofAngle;
    const drift=block(m.snow,roofSpan+.046,.125,12.84,side*3.55,5.10,0);
    drift.rotation.z=roof.rotation.z;
    snowSheets.push(drift);
    for(const z of [-6.31,6.31]){
      const fascia=block(m.trim,roofSpan+.12,.24,.14,side*3.55,4.97,z);
      fascia.rotation.z=roof.rotation.z;
    }
    for(let i=0;i<9;i++){
      const z=-5.83+i*1.46;
      const beam=block(m.trim,.76,.19,.15,side*6.89,3.52,z);
      beam.rotation.z=roof.rotation.z;
    }
    for(const [z,width] of [[-4.26,2.7],[.10,4.3],[4.77,1.9]]) {
      const snow=block(m.snow,.80+random()*.32,.035,width,side*6.48,3.88,z);
      snow.rotation.z=roof.rotation.z;
      roofSnow.push(snow);
    }
    const lining=block(m.ceiling,roofSpan,.13,11.3,side*3.6,4.88,0);
    lining.rotation.z=roof.rotation.z;
  }
  const gable=new THREE.Shape();
  gable.moveTo(-6.49,3.69); gable.lineTo(6.49,3.69); gable.lineTo(0,6.46); gable.closePath();
  const gableMat=m.wall.clone();gableMat.side=THREE.DoubleSide;
  for(const z of [-halfD-.01,halfD+.01]){
    const front=z>0;
    if(front){
      const opening=new THREE.Path();
      opening.absarc(3.12,4.53,.414,0,Math.PI*2,true);
      gable.holes.push(opening);
    }
    const geometry=new THREE.ShapeGeometry(gable,24);
    const uv=geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2.2,uv.getY(i)/2.2);
    const mesh=new THREE.Mesh(geometry,gableMat);
    mesh.position.z=z;mesh.receiveShadow=true;mesh.castShadow=true;room.add(mesh);
  }
  const bullseye=new THREE.Mesh(new THREE.TorusGeometry(.422,.061,12,52),m.trim);
  bullseye.position.set(3.12,4.53,halfD+.045);room.add(bullseye);
  const pane=new THREE.Mesh(new THREE.CircleGeometry(.404,40),m.glass);
  pane.position.copy(bullseye.position);room.add(pane);
  block(m.trim,.76,.038,.11,3.12,4.53,halfD+.042);
  block(m.trim,.037,.76,.11,3.12,4.53,halfD+.042);
  for(const x of [-.99,.99])block(m.trim,.15,2.51,.32,x,1.42,5.60);
  block(m.trim,2.14,.19,.34,0,2.69,5.61);

  const door=new THREE.Group();
  door.position.set(-.88,.26,5.63);
  room.add(door);
  const doorMesh=box(door,m.door,1.77,2.31,.115,.88,1.16,0);
  for(let i=0;i<6;i++) box(door,m.trim,.014,2.23,.014,.16+i*.245,1.16,.060);
  box(door,m.trim,1.71,.12,.075,.88,.54,.076);
  box(door,m.trim,1.71,.12,.075,.88,1.92,.076);
  box(door,m.iron,.13,.11,.09,1.52,1.10,.093);
  doorMesh.userData={kind:"door",label:"木门"};
  clickable.push(doorMesh);

  // Window, including the actual outside view through the glass.
  for(const z of [-2.8,2.55,0]) block(m.trim,.25,1.95,.11,-6.44,1.89,z);
  for(const y of [1,1.93,2.84]) block(m.trim,.29,.11,5.30,-6.43,y,-.125);
  block(m.glass,.01,1.78,5.13,-6.44,1.93,-.12);
  block(m.shelf,.60,.075,5.55,-6.33,.96,-.125);
  const outerLampGlow=block(m.glow,.19,.36,.22,1.49,2.40,5.90);
  const lampBase=[2.61,2.18].map(y=>block(m.iron,.30,.072,.32,1.49,y,5.90));
  placeProp(room,"models/lantern/lantern.gltf",{position:[1.49,2.18,5.9],height:.44,angle:Math.PI/2})
    .then(()=>{outerLampGlow.visible=false;lampBase.forEach(part=>{part.visible=false;});})
    .catch(error=>console.info("Optional porch lantern unavailable",error));
  const lamp=new THREE.PointLight(0xffb973,24,14,2); lamp.position.copy(outerLampGlow.position);lamp.position.z+=.37;room.add(lamp);
  const doorWash=new THREE.PointLight(0xffa960,22,12,2);doorWash.position.set(-.25,2.58,4.78);room.add(doorWash);

  solid(-6.66,-6.21,-5.75,5.77);solid(6.20,6.66,-5.75,5.77);
  solid(-6.62,6.62,-5.75,-5.40);
  solid(-6.62,-.94,5.39,5.80);solid(.94,6.62,5.39,5.80);

  // Pegged rafters give the firelight a succession of reveals across the ceiling.
  const pegs=new THREE.InstancedMesh(new THREE.SphereGeometry(.037,7,5),m.iron,20);
  const pivot=new THREE.Object3D();
  let peg=0;
  for(const z of [-4.17,-2.04,.10,2.24,4.38]){
    for(const side of [-1,1]){
      block(m.trim,6.87,.21,.18,side*3.1,5.01,z).rotation.z=-side*roofAngle;
      block(m.trim,.18,1.04,.17,side*6.28,3.12,z);
      block(m.shelf,.15,1.62,.14,side*5.82,3.37,z).rotation.z=side*.76;
      for(const y of [3.04,3.51]){
        pivot.position.set(side*6.18,y,z+.096);pivot.updateMatrix();pegs.setMatrixAt(peg++,pivot.matrix);
      }
    }
  }
  room.add(pegs);
  // Stone chimney breast, with an open hearth and timber mantel.
  block(m.iron,2.94,2.88,.10,-3.48,1.74,-5.43);
  for(let row=0;row<10;row++){
    const offset=row%2===0?.15:0;
    for(let col=0;col<8;col++){
      const x=-5.18+.47*col+offset;
      const y=.41+.282*row;
      if(x > -4.75 && x < -2.05 && y<1.90)continue;
      const stone=block(m.stone[(row+col)%4],.435+random()*.022,.248+random()*.02,.38+random()*.15,x,y,-4.76-random()*.08);
      stone.rotation.z=(random()-.5)*.07;
    }
  }
  for(let row=0;row<10;row++){
    for(let col=0;col<5;col++)block(m.stone[(row+col)%4],.46,.269,.37,-4.49+col*.46,3.21+row*.28,-5.05);
  }
  for(let step=0;step<11;step++){
    const a=Math.PI*(.08+.84*step/10);
    const arch=block(m.stone[step%4],.19,.25,.46,-3.47+Math.cos(a)*1.30,1.42+Math.sin(a)*.61,-4.45);
    arch.rotation.z=(a-Math.PI/2)*.53;
  }
  block(m.shelf,4.15,.18,.70,-3.48,2.28,-4.60);
  // Blackened firebrick seals the spaces behind the individual arch stones.
  const inner=new THREE.MeshStandardMaterial({color:0x211a19,roughness:1});
  block(inner,2.84,1.95,.063,-3.47,1.31,-5.09);
  for(const side of [-1,1]){
    block(inner,.086,1.51,.82,-3.47+side*1.23,1.23,-4.73);
    block(m.iron,.071,.098,1.17,-3.47+side*.71,.56,-4.43);
    block(m.iron,.092,.42,.096,-3.47+side*.71,.74,-3.92);
  }
  block(m.iron,1.53,.059,.067,-3.47,.78,-3.92);
  block(m.stone[1],3.9,.21,1.38,-3.45,.30,-4.43);
  block(m.stone[2],3.64,.09,1.27,-3.45,.44,-4.44);
  solid(-5.40,-1.46,-5.45,-3.72);

  // The stone flue continues through the roof to an open, capped chimney.
  const chimneyX=-3.48, chimneyZ=-4.90;
  const chimneyStone=m.stone[2];
  block(chimneyStone,1.10,3.51,.90,chimneyX,6.535,chimneyZ);
  for(let row=0;row<13;row++){
    const y=5.04+row*.254;
    for(const side of [-1,1]){
      for(let column=0;column<3;column++){
        const stagger=row%2===0?0:(column===1?.075:-.037);
        const x=chimneyX+(column-1)*.344+stagger;
        block(m.stone[(row+column+1)%4],.328,.232,.188,x,y,chimneyZ+side*.44);
      }
      for(let column=0;column<2;column++){
        const z=chimneyZ+(column-.5)*.373+.018*(row%2);
        block(m.stone[(row+column+2)%4],.18,.234,.36,chimneyX+side*.52,y,z);
      }
    }
  }
  block(m.iron,1.30,.13,1.12,chimneyX,8.36,chimneyZ);
  for(const x of [chimneyX-.46,chimneyX+.46])
    block(m.stone[1],.20,.27,1.04,x,8.54,chimneyZ);
  for(const z of [chimneyZ-.40,chimneyZ+.40])
    block(m.stone[1],.79,.27,.21,chimneyX,8.54,z);
  const cap=block(m.snow,1.38,.034,1.16,chimneyX,8.44,chimneyZ);
  roofSnow.push(cap);
  buildLoft(room,m,box);

  const logGeo=new THREE.CylinderGeometry(.12,.16,1.40,9);
  for(let i=0;i<7;i++) {
    const log=new THREE.Mesh(logGeo,i%2===0?m.trim:m.iron);
    log.rotation.set(Math.PI/2+.23*(i%2),0,(i%3-1)*.53);
    log.position.set(-3.86+random()*.83,.49+random()*.24,-4.61+random()*.40);
    room.add(log);
  }
  const flameUniforms=[];
  for(let i=0;i<10;i++){
    const flameMat=new THREE.ShaderMaterial({
      vertexShader:fireVertex,fragmentShader:fireFragment,transparent:true,depthWrite:false,side:THREE.DoubleSide,
      uniforms:{time:{value:0},seed:{value:i*1.13}},blending:THREE.AdditiveBlending
    });
    const flame=new THREE.Mesh(new THREE.PlaneGeometry(.83+random()*.36,.72+random()*.67),flameMat);
    flame.position.set(-4.27+i*.157,.86+random()*.17,-4.59+random()*.17);
    flame.rotation.y=(i%3-1)*.47;
    room.add(flame);
    flameUniforms.push(flameMat.uniforms.time);
  }
  const emberPositions=new Float32Array(45*3);
  const emberOffsets=Array.from({length:45},()=>[random(),random(),random()]);
  const emberGeo=new THREE.BufferGeometry();
  emberGeo.setAttribute("position",new THREE.BufferAttribute(emberPositions,3));
  const embers=new THREE.Points(emberGeo,new THREE.PointsMaterial({color:0xff8b38,size:.038,transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending}));
  embers.frustumCulled=false;
  room.add(embers);
  const fireLight=new THREE.PointLight(0xffa65f,58,18,2);
  fireLight.position.set(-3.42,1.20,-3.62);room.add(fireLight);
  fireLight.shadow.mapSize.set(256,256);
  fireLight.shadow.camera.near=.12;fireLight.shadow.camera.far=14;
  fireLight.shadow.normalBias=.018;fireLight.shadow.bias=-.001;
  fireLight.shadow.autoUpdate=false;
  const shelfLight=new THREE.PointLight(0xffd4a0,15,9,2);
  shelfLight.position.set(3.34,2.42,-3.45);room.add(shelfLight);
  const windowLight=new THREE.PointLight(0x8eafd8,31,12,2);
  windowLight.position.set(-5.85,2.2,.02);room.add(windowLight);

  // Thin puffs above the chimney catch the colder air outdoors.
  const smokeMap=paintedTexture(96,96,(ctx,w,h)=>{
    const gradient=ctx.createRadialGradient(w*.52,h*.53,0,w*.52,h*.53,w*.46);
    gradient.addColorStop(0,"#b2b7c5b6");gradient.addColorStop(.56,"#959fb151");gradient.addColorStop(1,"#959fb100");
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  });
  const chimneySmoke=Array.from({length:9},()=>{
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeMap,transparent:true,depthWrite:false,opacity:.10}));
    room.add(sprite);return sprite;
  });

  // Books have volume, readable spine textures and their own destinations.
  block(m.trim,5.13,3.09,.14,3.39,1.85,-5.25);
  for (const x of [.82,5.95])block(m.shelf,.18,3.14,.82,x,1.80,-4.94);
  for(const y of [.42,1.13,1.97,2.84,3.39])block(m.shelf,5.26,.12,.85,3.39,y,-4.94);
  const levels=[2.03,1.19,.48];
  function shelve(course,index,kind="book",id) {
    const row=Math.floor(index/7);
    const col=index%7;
    const {group,spine,height}=makeTome(course,index);
    const scale=row===2?.84:1;
    group.scale.setScalar(scale);
    group.position.set(1.28+col*.69,levels[row]+height*scale/2,-4.67);
    group.rotation.y=(random()-.5)*.12;
    group.userData.shelfZ=group.position.z;
    Object.assign(spine.userData,{kind,manuscriptId:id});
    room.add(group);
    return spine;
  }
  const visibleCourses=courses.length<=14?courses:[...courses.slice(0,13),{
    title:"更多课堂笔记",href:"works/class-notes/core/",meta:`${courses.length} 门课`,books:[]
  }];
  visibleCourses.forEach((course,index)=>clickable.push(shelve(course,index)));
  let written=[];
  if (works) {
    const journal=shelve({title:"手稿",books:[]},14,"manuscript-index");
    journal.userData.action="翻开";
    clickable.push(journal);
  }
  function shelveManuscripts(books) {
    const old=new Map(written.map(spine=>[spine.userData.manuscriptId,spine]));
    written=books.slice(0,6).map(({id,title},index)=>{
      const label=title||"无题";
      const previous=old.get(id);
      if(previous?.userData.label===label){
        old.delete(id);
        previous.userData.tome.position.x=1.28+(index+1)*.69;
        return previous;
      }
      const spine=shelve({title:label,books:[]},15+index,"manuscript",id);
      spine.userData.action="续写";
      return spine;
    });
    for(const spine of old.values()){
      spine.userData.tome.removeFromParent();
      const treated=new Set();
      for(const part of spine.userData.tome.children){
        if(part.geometry.attributes.position.count>24)part.geometry.dispose();
        const material=part.material;
        if(treated.has(material)||!material.bumpMap)continue;
        material.map.dispose();
        material.dispose();
        treated.add(material);
      }
    }
    return written;
  }
  solid(.68,6.16,-5.45,-4.28);

  const woven=paintedTexture(256,360,(ctx,w,ht)=>{
    ctx.fillStyle="#8b5950";ctx.fillRect(0,0,w,ht);
    const rng=randomSource(125);
    for(let i=0;i<ht;i++){
      ctx.strokeStyle=rng()>.43?"#c5a1803b":"#2b29314f";
      ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(w,i);ctx.stroke();
    }
    for(const offset of [8,13,22]){
      ctx.strokeStyle=offset===13?"#dfc5a38c":"#51383f";
      ctx.lineWidth=2;ctx.strokeRect(offset,offset,w-offset*2,ht-offset*2);
    }
    ctx.strokeStyle="#ddbea686";ctx.lineWidth=2;
    for(let y=55;y<ht-30;y+=46)for(let x=43;x<w-23;x+=34){
      ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x+7,y);ctx.lineTo(x,y+8);ctx.lineTo(x-7,y);ctx.closePath();ctx.stroke();
    }
  });
  const rug=new THREE.Mesh(new THREE.PlaneGeometry(3.12,4.75),new THREE.MeshStandardMaterial({map:woven,roughness:1}));
  rug.rotateX(-Math.PI/2);rug.position.set(-2.85,.246,-.15);room.add(rug);

  // Window bench and a small volume leading back to the complete anthology.
  block(m.shelf,1.03,.14,2.89,-5.47,.94,2.55);
  for(const x of [-5.85,-5.13]) for(const z of [1.40,3.71]) block(m.trim,.13,.68,.13,x,.53,z);
  if(buildDesk)clickable.push(...buildDesk(room,m,box,solid,works));
  solid(-5.99,-4.93,1.10,4.03);

  function tick(time) {
    flameUniforms.forEach(uniform=>{uniform.value=time;});
    chimneySmoke.forEach((puff,i)=>{
      const age=(time*.19+i/9)%1;
      puff.position.set(chimneyX-age*3.9,8.70+age*3.4,chimneyZ+age*.65);
      puff.scale.setScalar(.41+age*2.4);
      puff.material.opacity=Math.sin(Math.PI*age)*.23;
      puff.material.rotation=age*.4;
    });
    fireLight.intensity=55+7*Math.sin(time*13)+5*Math.sin(time*23.4)+6*Math.sin(time*4.3);
    doorWash.intensity=20+1.9*Math.sin(time*6.3);
    emberOffsets.forEach(([a,b,c],index)=>{
      const ride=(time*(.21+b*.32)+c)%1;
      emberPositions[index*3]=-4.18+a*1.55+ride*.26*Math.sin(time*2.4+index);
      emberPositions[index*3+1]=.55+ride*1.78;
      emberPositions[index*3+2]=-4.52+b*.54+ride*.24;
    });
    emberGeo.attributes.position.needsUpdate=true;
  }
  function lightInterior(enabled){
    if(fireLight.castShadow===enabled)return;
    fireLight.castShadow=enabled;
    if(enabled)fireLight.shadow.needsUpdate=true;
  }
  function updateClimate({snow,daylight,twilight}){
    for(const sheet of snowSheets){
      sheet.visible=snow>.28;
      sheet.scale.y=.125*snow;
      sheet.position.y=5.054+.066*snow;
    }
    for(const patch of roofSnow){patch.visible=snow>.08;patch.scale.x=.45+.55*snow;}
    windowLight.intensity=15+daylight*34;
    windowLight.color.set(0x849dce).lerp(warmWindow,daylight*.75+twilight*.14);
    lamp.intensity=19-daylight*12;
  }
  const warmWindow=new THREE.Color(0xffd6ac);
  return {shelveManuscripts,cellar,door,clickable,tick,lightInterior,updateClimate};
}
