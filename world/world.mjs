import * as THREE from "./vendor/three.module.js";
import {worldMaterials} from "./materials.mjs?v=timber";
import {buildOutside} from "./outside.mjs?v=timber";
import {buildCabin} from "./cabin.mjs?v=timber";
import {places} from "./places.mjs";

const page = document.getElementById("world");
const status = document.getElementById("loading");
const worldControls = document.getElementById("world-controls");
const noteDialog = document.getElementById("book");
const dialogEntries = document.getElementById("book-contents");
const guide = document.getElementById("guide");
const interaction = document.getElementById("interaction");
const interactButton = document.getElementById("use-object");
const movement = new Set();
const covered = [];
const positionKey = "guangji-lakeside-position";
const lowMotion = matchMedia("(prefers-reduced-motion: reduce)");

if (/^#(?:archive|reading|project-[\w-]+)$/.test(location.hash)) {
  location.replace("reading.html" + location.hash);
} else {
  start().catch(showFailure);
}

function showFailure(error) {
  console.info("Three-dimensional view unavailable",error);
  status.replaceChildren("暂时无法载入湖岸。 ");
  const link=document.createElement("a");
  link.href="reading.html";
  link.textContent="翻开文集";
  status.append(link);
  status.hidden=false;
  worldControls.hidden=true;
}

async function coursesForShelf() {
  const response=await fetch("scripts/core-notebooks.json");
  if(!response.ok)throw Error("Course catalog unavailable");
  const courses=await response.json();
  return courses.map(({id,title,books})=>{
    const href=`works/class-notes/core/archive/${id}/`;
    return {title,href,meta:`${books.length} 份 · ${books.reduce((sum,book)=>sum+book.pages,0)} 页`,
      books:books.map(book=>({title:book.title,href:href+book.file+".read.html"}))};
  });
}

async function start() {
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
  const gl=renderer.getContext();
  const debug=gl.getExtension("WEBGL_debug_renderer_info");
  const software=debug ? /SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : false;
  const compact=matchMedia("(pointer:coarse)").matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1,software?1:compact?1.25:1.7));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.22;
  renderer.shadowMap.enabled=!software;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  page.append(renderer.domElement);
  const canvas=renderer.domElement;
  canvas.setAttribute("aria-hidden","true");

  const scene=new THREE.Scene();
  scene.fog=new THREE.FogExp2(0x28384e,.009);
  const camera=new THREE.PerspectiveCamera(59,1,.058,660);
  camera.rotation.order="YXZ";
  scene.add(new THREE.HemisphereLight(0x99b9ee,0x574638,1.08));
  scene.add(new THREE.AmbientLight(0x677789,.18));
  const moon=new THREE.DirectionalLight(0xa8c1e9,1.02);
  moon.position.set(-19,21,15);
  moon.castShadow=!software;
  const mapSize=compact?512:1024;
  moon.shadow.mapSize.set(mapSize,mapSize);
  Object.assign(moon.shadow.camera,{left:-22,right:24,top:18,bottom:-20,near:1,far:64});
  moon.shadow.bias=-.0002;
  moon.shadow.normalBias=.028;
  moon.shadow.autoUpdate=false;
  moon.shadow.needsUpdate=true;
  scene.add(moon);
  const [materials,courses]=await Promise.all([worldMaterials(),coursesForShelf()]);
  const block=(minX,maxX,minZ,maxZ)=>covered.push([minX,maxX,minZ,maxZ]);
  const outside=buildOutside(scene,materials,block);
  const cabin=buildCabin(scene,materials,block,courses);
  const objects=[...cabin.clickable,...outside.clickable];
  const tomes=cabin.clickable.filter(object=>object.userData.tome);
  let [x,z]=places.shore.position;
  let height=1.65,yaw=0,pitch=0,doorOpen=false;
  let time=0,lastFrame=performance.now(),aim=null,hoverTarget=null,drag=null,clock=0;
  let route=[],onArrival=null,guideLabel="",doorAtRest=true;
  const ray=new THREE.Raycaster();
  const point=new THREE.Vector2();
  const view=new THREE.Vector3();
  const eye=()=>outside.onDock(x,z)?1.82:Math.abs(x)<6.44&&Math.abs(z)<5.68?1.88:1.74+outside.landHeight(x,z);
  const inside=()=>Math.abs(x)<6.36&&Math.abs(z)<5.52;
  const byShelf=()=>inside() && x>.45 && z<-.95;
  const angleDifference=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  function face(tx,ty,tz){
    yaw=Math.atan2(x-tx,z-tz);
    pitch=Math.atan2(ty-height,Math.hypot(x-tx,z-tz));
  }
  face(...places.shore.lookAt);

  try{
    const saved=JSON.parse(sessionStorage.getItem(positionKey));
    if(saved && [saved.x,saved.z,saved.yaw,saved.pitch].every(Number.isFinite)){
      ({x,z,yaw,pitch,doorOpen}=saved);
      height=eye();
      cabin.door.rotation.y=doorOpen?1.48:0;
    }
    sessionStorage.removeItem(positionKey);
  }catch { /* Storage is optional. */ }
  function savePosition() {
    try{sessionStorage.setItem(positionKey,JSON.stringify({x,z,yaw,pitch,doorOpen}));}
    catch { /* Browsing still works when storage is disabled. */ }
  }

  function bounds(){
    const width=page.clientWidth,height=page.clientHeight;
    renderer.setSize(width,height,false);
    camera.aspect=width/Math.max(1,height);
    camera.fov=width<600?68:59;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize",bounds);
  bounds();

  function clearRoute(){
    route=[];
    onArrival=null;
  }
  function clearCameraLook(){
    page.classList.remove("dragging");
    drag=null;
  }
  const free=(px,pz)=>{
    if((px<outside.shore(pz)+.55&&!outside.onDock(px,pz)) || px>82 || pz<-93 || pz>85)return false;
    if(!doorOpen && Math.abs(px)<1.03 && pz>5.29 && pz<5.98)return false;
    return !covered.some(([lx,rx,lz,rz])=>px>lx-.23&&px<rx+.23&&pz>lz-.23&&pz<rz+.23);
  };
  function walk(dx,dz){
    if(free(x+dx,z)) x+=dx;
    if(free(x,z+dz)) z+=dz;
  }
  function guideToRoom() {
    doorOpen=true;
    route=[[0,6.80],[0,4.2],places.hearth.position];
    onArrival=()=>face(...places.hearth.lookAt);
  }
  function takePath() {
    hoverTarget=null;
    if(route.length){clearRoute();return;}
    if(inside()){
      if(byShelf()){
        doorOpen=true;
        route=[[1.12,1.3],[0,3.5],[0,6.9],places.cabinExit.position];
        onArrival=()=>face(...places.cabinExit.lookAt);
      }else{
        route=[[2.65,1.35],places.shelf.position];
        onArrival=()=>face(...places.shelf.lookAt);
      }
    }else if(Math.abs(x)<1.7&&z<8.5&&z>5.46){
      guideToRoom();
    }else{
      const outer=x<0?-8.25:8.25;
      route=z<6.89?[[outer,z],[outer,8.25],places.porch.position]:[places.porch.position];
      if(outside.onDock(x,z))route.unshift([outside.dock.right,outside.dock.center]);
      onArrival=()=>face(...places.porch.lookAt);
    }
  }
  guide.addEventListener("click",takePath);

  function selectTarget(object) {
    if(object===aim)return;
    aim=object;
    interaction.hidden=!object;
    page.classList.toggle("interactive",!!hoverTarget);
    if(!object)return;
    document.getElementById("object-title").textContent=object.userData.label;
    interactButton.textContent=object.userData.kind==="door"?(doorOpen?"关门":"推门"):object.userData.outside?"观测":"取书";
  }
  function targetAt(nx,ny) {
    point.set(nx,ny);ray.setFromCamera(point,camera);
    const roomOpen=inside();
    const allowed=objects.filter(mesh=>mesh.userData.kind==="door" || (roomOpen ? !mesh.userData.outside : mesh.userData.outside));
    const hits=ray.intersectObjects(allowed,false);
    return hits.find(hit=>hit.distance<4.45)?.object??null;
  }
  function use(object) {
    if(!object || noteDialog.open)return;
    if(object.userData.kind==="door"){
      if(doorOpen && Math.abs(z-5.6)<1.15)return;
      doorOpen=!doorOpen;
      interactButton.textContent=doorOpen?"关门":"推门";
      return;
    }
    movement.clear();
    clearRoute();
    const data=object.userData;
    document.getElementById("book-title").textContent=data.label;
    document.getElementById("book-meta").textContent=data.meta;
    document.getElementById("read-book").href=data.href;
    document.getElementById("read-book").textContent=data.books.length?"课程目录":"翻开";
    const entries=data.books.map(({title,href})=>{
      const li=document.createElement("li"), link=document.createElement("a");
      link.href=href;link.textContent=title;li.append(link);return li;
    });
    dialogEntries.replaceChildren(...entries);
    noteDialog.showModal();
  }
  interactButton.addEventListener("click",()=>use(aim));
  document.getElementById("close-book").addEventListener("click",()=>noteDialog.close());
  noteDialog.addEventListener("click",event=>{
    if(event.target.closest("a")){
      savePosition();
      noteDialog.close();
    }
    if(event.target===noteDialog){
      const bounds=noteDialog.getBoundingClientRect();
      if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)noteDialog.close();
    }
  });
  noteDialog.addEventListener("close",()=>page.focus({preventScroll:true}));
  addEventListener("pageshow",event=>{
    if(event.persisted && noteDialog.open)noteDialog.close();
  });
  document.querySelector(".world-head nav").addEventListener("click",event=>{if(event.target.closest("a"))savePosition();});

  const controls={KeyW:"forward",ArrowUp:"forward",KeyS:"back",ArrowDown:"back",KeyA:"left",KeyD:"right",ArrowLeft:"lookLeft",ArrowRight:"lookRight"};
  addEventListener("keydown",event=>{
    if(noteDialog.open||event.metaKey||event.altKey||event.ctrlKey)return;
    if(controls[event.code] && !event.target.closest("button,a")){
      event.preventDefault();
      clearRoute();movement.add(controls[event.code]);
      hoverTarget=null;
      return;
    }
    if((event.code==="KeyE"||event.code==="Enter"&&event.target===page)&&!event.repeat){
      event.preventDefault();use(aim);
    }
  });
  addEventListener("keyup",event=>movement.delete(controls[event.code]));
  addEventListener("blur",()=>{movement.clear();clearCameraLook();});
  for(const button of document.querySelectorAll("[data-move]")){
    const key=button.dataset.move;
    button.addEventListener("pointerdown",event=>{
      event.preventDefault();button.setPointerCapture(event.pointerId);clearRoute();movement.add(key);
    });
    for(const name of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(name,()=>movement.delete(key));
    button.addEventListener("keydown",event=>{if(event.code==="Space"||event.code==="Enter"){event.preventDefault();clearRoute();movement.add(key);}});
    button.addEventListener("keyup",event=>{if(event.code==="Space"||event.code==="Enter")movement.delete(key);});
    button.addEventListener("blur",()=>movement.delete(key));
  }

  function pointerTarget(event){
    const rect=canvas.getBoundingClientRect();
    return targetAt((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
  }
  canvas.addEventListener("pointerdown",event=>{
    if(event.button!==0||drag)return;
    page.focus({preventScroll:true});
    canvas.setPointerCapture(event.pointerId);
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,distance:0};
  });
  canvas.addEventListener("pointermove",event=>{
    if(drag?.id===event.pointerId){
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      drag.x=event.clientX;drag.y=event.clientY;drag.distance+=Math.hypot(dx,dy);
      if(drag.distance>5){
        clearRoute();hoverTarget=null;page.classList.add("dragging");
        yaw-=dx*.0054;pitch=THREE.MathUtils.clamp(pitch-dy*.0050,-1.06,1.06);
      }
    }else if(event.pointerType==="mouse"){
      hoverTarget=pointerTarget(event);
      page.classList.toggle("interactive",!!hoverTarget);
    }
  });
  canvas.addEventListener("pointerup",event=>{
    if(drag?.id!==event.pointerId)return;
    if(drag.distance<5)use(pointerTarget(event));
    clearCameraLook();
  });
  canvas.addEventListener("pointercancel",clearCameraLook);
  canvas.addEventListener("pointerleave",()=>{hoverTarget=null;page.classList.remove("interactive");});
  canvas.addEventListener("webglcontextlost",event=>{event.preventDefault();showFailure("Graphics context lost");});
  canvas.addEventListener("webglcontextrestored",()=>{status.hidden=true;worldControls.hidden=false;});

  function drive(dt){
    if(noteDialog.open)return;
    const walkSpeed=3.45;
    if(route.length){
      const [px,pz]=route[0],dx=px-x,dz=pz-z,distance=Math.hypot(dx,dz);
      if(distance<.085){
        route.shift();
        if(!route.length){onArrival?.();onArrival=null;}
      }else{
        const nextYaw=Math.atan2(-dx,-dz);
        yaw+=angleDifference(nextYaw,yaw)*Math.min(1,dt*4);
        pitch*=Math.exp(-dt*3);
        const step=Math.min(distance,walkSpeed*dt);
        const beforeX=x,beforeZ=z;
        walk(dx/distance*step,dz/distance*step);
        if(x===beforeX&&z===beforeZ)clearRoute();
      }
    }
    const forward=Number(movement.has("forward"))-Number(movement.has("back"));
    const strafe=Number(movement.has("right"))-Number(movement.has("left"));
    yaw+=(Number(movement.has("lookLeft"))-Number(movement.has("lookRight")))*dt*1.52;
    const scale=walkSpeed*dt/Math.max(1,Math.hypot(forward,strafe));
    walk((-Math.sin(yaw)*forward+Math.cos(yaw)*strafe)*scale,(-Math.cos(yaw)*forward-Math.sin(yaw)*strafe)*scale);
    if(forward||strafe||route.length)clock+=dt*11;
  }
  function frame(now) {
    const dt=Math.min(.10,(now-lastFrame)/1000);lastFrame=now;time+=dt;
    drive(dt);
    height+=(eye()-height)*Math.min(1,dt*13);
    const walking=route.length||movement.has("forward")||movement.has("back");
    camera.position.set(x,height+(walking&&!lowMotion.matches?Math.sin(clock)*.013:0),z);
    camera.rotation.set(pitch,yaw,0,"YXZ");
    camera.updateMatrixWorld();
    const angle=doorOpen?1.48:0;
    const doorStill=Math.abs(angle-cabin.door.rotation.y)<.015;
    if(doorStill!==doorAtRest){doorAtRest=doorStill;moon.shadow.needsUpdate=true;}
    cabin.door.rotation.y+=(angle-cabin.door.rotation.y)*Math.min(1,dt*(lowMotion.matches?50:5));
    cabin.lightInterior(!software && !compact && inside());
    cabin.tick(lowMotion.matches?0:time);
    outside.water.value=lowMotion.matches?0:time;
    outside.updateSnow(lowMotion.matches?0:time);
    if(!noteDialog.open)selectTarget(hoverTarget??targetAt(0,0));
    for(const tome of tomes){
      const {tome:group,ink}=tome.userData;
      const selected=aim===tome;
      const edge=group.userData.shelfZ+(selected&&!lowMotion.matches?.092:0);
      group.position.z+=(edge-group.position.z)*Math.min(1,dt*9);
      ink.emissiveIntensity=selected?.17:.025;
    }
    const label=route.length?"停下":inside()?(byShelf()?"回到湖边":"走近书架"):
      (Math.abs(x)<1.7&&z<8.5&&z>5.46?"推门进屋":"走到门口");
    if(label!==guideLabel){guide.textContent=label;guideLabel=label;}
    renderer.render(scene,camera);
  }
  const reticle=document.getElementById("reticle");
  status.hidden=true;worldControls.hidden=false;reticle.hidden=false;
  renderer.setAnimationLoop(frame);
}
