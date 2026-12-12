import {createOptics} from "./optics.mjs?v=afterlight";
import {createPhotoViewer} from "./memory-photos.mjs?v=landmarks";
import {createSceneTransition} from "./scene-transition.mjs?v=afterlight";
import {closestMoment,moments} from "./moments.mjs?v=solstice";
import {buildFerry,buildLakeHouse,embark,ferryPose,houseView,timeRoomView,landing,lakeHouseFloor,lakeHouseWalk,onLakeHouse} from "./lake-house.mjs?v=solstice";
import {manuscripts} from "./manuscripts.mjs";
import {cellarApproach,cellarThreshold,cellarLanding,stairwell,inCellarStairs} from "./cellar.mjs";
import * as THREE from "./vendor/three.module.js";
import {worldMaterials} from "./materials.mjs?v=timber";
import {buildOutside} from "./outside.mjs?v=afterlight";
import {buildCabin} from "./cabin.mjs?v=afterlight";
import {terrain,findWalk,isInside,jumper} from "./walk.mjs?v=quill";
import {destinations,places} from "./places.mjs?v=cedar";

import {loftLanding,loftLevel,stairBase} from "./loft.mjs?v=cedar";

import {periods,seasonNames,worldClock} from "./climate.mjs?v=fourseasons";

const page = document.getElementById("world");
const status = document.getElementById("loading");
const worldControls = document.getElementById("world-controls");
const noteDialog = document.getElementById("book");
const notebookDialog = document.getElementById("manuscript");
const continueBook = document.getElementById("continue-book");
const shelfWrite = document.getElementById("shelf-write");
const photoDialog = document.getElementById("memory-photo");
const photoWalk = document.getElementById("clock-photos");
const memoryFerryButton = document.getElementById("clock-ferry");
const clockAreas=document.getElementById("clock-areas");
const clockLinks=document.getElementById("clock-links");
const clockStart = document.getElementById("clock-start");
const clockTools = document.getElementById("clock-tools");
const clockStatus = document.getElementById("clock-status");
const boatButton = document.getElementById("lake-boat");
const cellarGuide = document.getElementById("cellar-guide");
const dialogEntries = document.getElementById("book-contents");
const bookJacket = document.getElementById("book-jacket");
const bookReading = document.getElementById("book-reading");
const bookBack = document.getElementById("book-back");
const bookStandalone = document.getElementById("book-standalone");
const bookArt = document.getElementById("book-art");
const bookTitle = document.getElementById("book-title");
const readBook = document.getElementById("read-book");
const guide = document.getElementById("guide");
const stairsGuide = document.getElementById("stairs-guide");
const interaction = document.getElementById("interaction");
const interactButton = document.getElementById("use-object");
const movement = new Set();
const covered = [];
const positionKey = "guangji-lakeside-position";
const lowMotion = matchMedia("(prefers-reduced-motion: reduce)");

const entrance=document.getElementById("entry");
const codeInput=document.getElementById("room-pin");
const doorStatus=document.getElementById("door-status");
const submit=document.getElementById("entry-submit");
const lockButton=document.getElementById("lock-room");
let unlocked=false;
let arrival="home";
let freeze=()=>{};

function requestEntry(goal="home"){
  if(entrance.open)return;
  freeze();
  arrival=goal;
  codeInput.value="";
  doorStatus.textContent="请输入四位密码";
  entrance.showModal();
  codeInput.focus();
}
document.getElementById("entry-cancel").addEventListener("click",()=>entrance.close());
entrance.addEventListener("close",()=>{codeInput.value="";page.focus({preventScroll:true});});
document.getElementById("entry-form").addEventListener("submit",async event=>{
  event.preventDefault();
  if(submit.disabled)return;
  submit.disabled=true;
  doorStatus.textContent="正在开门…";
  const code=codeInput.value;codeInput.value="";
  try{
    const result=await window.cabinAccess.open(code);
    if(result.until){
      if(!entrance.open){await window.cabinAccess.close();return;}
      try{sessionStorage.setItem("guangji-arrival",arrival);}catch{}
      location.replace(new URL("./",location.href));
      return;
    }
    doorStatus.textContent=result.error==="wrong"?"密码不对，请再试一次":"请使用支持网站数据的浏览器";
  }catch{doorStatus.textContent="暂时无法开门，请重试";}
  submit.disabled=false;
  codeInput.focus();
});
lockButton.addEventListener("click",()=>{
  if(unlocked)window.cabinAccess.close();
  else requestEntry("home");
});

async function begin(){
  unlocked=await window.cabinAccess.ready;
  lockButton.textContent=unlocked?"锁门":"开门";
  for(const link of document.querySelectorAll("[data-indoor]"))link.hidden=!unlocked;
  if(unlocked&&/^#(?:archive|reading|project-[\w-]+)$/.test(location.hash)){
    location.replace("reading.html"+location.hash);return;
  }
  if(!unlocked&&(new URLSearchParams(location.search).has("door")||location.hash))requestEntry();
  await start();
}
begin().catch(showFailure);

function showFailure(error) {
  console.info("Three-dimensional view unavailable",error);
  status.replaceChildren("暂时无法载入湖岸。 ");
  const link=document.createElement(unlocked?"a":"button");
  if(unlocked)link.href="reading.html";
  else link.addEventListener("click",()=>requestEntry());
  link.textContent=unlocked?"翻开文集":"开门";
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
      books:books.map(book=>({title:book.title,href:href+book.file+".read.html",note:id+"/"+book.file+".pdf"}))};
  });
}

async function start() {
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
  const gl=renderer.getContext();
  const debug=gl.getExtension("WEBGL_debug_renderer_info");
  const software=debug ? /SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : false;
  const compact=matchMedia("(pointer:coarse)").matches;
  const pixelRatio=Math.min(devicePixelRatio||1,software?.82:compact?1.25:1.7);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.22;
  renderer.shadowMap.enabled=!software;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  page.append(renderer.domElement);
  const voyageCurtain=document.createElement("div");
  voyageCurtain.className="harbor-fade";
  voyageCurtain.hidden=true;
  page.append(voyageCurtain);
  const canvas=renderer.domElement;
  canvas.setAttribute("aria-hidden","true");

  const scene=new THREE.Scene();
  scene.fog=new THREE.FogExp2(0x28384e,.009);
  const camera=new THREE.PerspectiveCamera(59,1,.058,660);
  camera.rotation.order="YXZ";
  const skyFill=new THREE.HemisphereLight(0x99b9ee,0x574638,1.08);
  scene.add(skyFill);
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
  const privateWorld=async()=>{
    const [{collection},{furnish},{buildDesk},courses,catalogue]=await Promise.all([
      import("./collection.mjs?v=cedar"),import("./objects.mjs?v=cedar"),import("./desk.mjs?v=cedar"),coursesForShelf(),
      import("./memory-scenes.mjs?v=glide").catch(()=>null)
    ]);
    return {courses,works:await collection(),furnish,buildDesk,memories:catalogue?.memories};
  };
  const [materials,{courses,works,furnish,buildDesk,memories}]=await Promise.all([
    worldMaterials(),unlocked?privateWorld():{courses:[]}
  ]);
  const block=(minX,maxX,minZ,maxZ)=>covered.push([minX,maxX,minZ,maxZ]);
  const outside=buildOutside(scene,materials,block);
  const cabin=buildCabin(scene,materials,block,courses,works,buildDesk);
  const things=unlocked?furnish(scene,materials,block,works):{clickable:[],tick(){}};
  if(unlocked)outside.clickable[0].userData={...works.lens,outside:true};
  const ground=terrain(outside,covered);
  const lakeHouse=unlocked?buildLakeHouse(scene,materials):null;
  const ferry=unlocked?buildFerry(scene,materials):null;
  const jump=jumper();
  const objects=[...cabin.clickable,...outside.clickable,...things.clickable];
  const tomes=cabin.clickable.filter(object=>object.userData.tome);
  let drafts=[];
  const pen=unlocked ? await manuscripts(books=>{drafts=cabin.shelveManuscripts(books);}) : null;
  let [x,z]=places.shore.position;
  let height=1.65,yaw=0,pitch=0,doorOpen=false,upstairs=false,below=false;
  let acrossLake=false, crossing=null, ferryHeight=1.64;
  let clockOpen=false,clockPointer=null,selectedMoment=null,handHour=null;
  let memoryWorld=null,clockPose=null,timeTravel=null;
  let memoryCatalogue=memories,clockChoice=0;
  const memoryScenes=new Map();
  let nextView=0;
  const photoViewer=createPhotoViewer(photoDialog);
  const draw=createOptics(renderer,software||compact);
  const dissolve=createSceneTransition(renderer,draw);
  const sourceView=new THREE.PerspectiveCamera();
  const clockView=new THREE.PerspectiveCamera();
  const destinationView=new THREE.PerspectiveCamera();
  let memoryVoyage=null,areaTravel=null,lastPassage=null,observation=null,crouch=0;
  let time=0,lastFrame=performance.now(),aim=null,hoverTarget=null,drag=null,clock=0;
  let route=[],onArrival=null,guideLabel="",doorAtRest=true;
  let pickup=null,currentBook=null,readingItem=null;
  const historyStack=[];
  let jumpHeight=0,sprintHeld=false,sprintTouch=false,turnToward=null;
  const paths=document.getElementById("paths");
  const towardCamera=new THREE.Vector3(), liftScale=new THREE.Vector3(), coverFacing=new THREE.Quaternion();
  const cameraTurn=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-.12);
  let storage;
  try { storage=localStorage; }catch { /* The clock can run in memory. */ }
  const worldTime=worldClock(storage);
  const weatherTitle=document.getElementById("weather-title");
  const climateGrid=document.getElementById("climate-options");
  const climateTable=document.createElement("table");
  climateTable.setAttribute("aria-label","四季与时辰");
  const headings=climateTable.createTHead().insertRow();
  headings.append(document.createElement("td"));
  for(const {name} of periods){
    const heading=document.createElement("th");
    heading.scope="col";
    heading.textContent=name;
    headings.append(heading);
  }
  const timeButtons=[];
  const seasons=climateTable.createTBody();
  for(const [season,name] of seasonNames.entries()){
    const row=seasons.insertRow();
    const heading=document.createElement("th");
    heading.scope="row";
    heading.textContent=name;
    row.append(heading);
    for(const [period,{name:periodName,hour}] of periods.entries()){
      const button=document.createElement("button");
      button.type="button";
      button.textContent=["晨","昼","暮","夜"][period];
      button.dataset.season=season;
      button.dataset.hour=hour;
      button.setAttribute("aria-label",name+periodName);
      row.insertCell().append(button);
      timeButtons.push({button,season,period});
    }
  }
  climateGrid.append(climateTable);
  const direction=new THREE.Vector3();
  const sunDirection=new THREE.Vector3();
  const moonDirection=new THREE.Vector3();
  const daylightColor=new THREE.Color(0xffe6c6), duskColor=new THREE.Color(0xffaf75);
  const skyDay=new THREE.Color(0xb9dafa), fogDay=new THREE.Color(0x96afc4);
  let climateUpdate=-1, shadowUpdate=-1000, conditions=null;
  for(const {button,season,period} of timeButtons)button.addEventListener("click",()=>{
    if(clockOpen)leaveClock(false);
    worldTime.time(season,period);
    updateClimate(true);
    weatherTitle.parentElement.open=false;
    page.focus({preventScroll:true});
  });
  const ray=new THREE.Raycaster();
  const point=new THREE.Vector2();
  const eye=()=>memoryWorld?memoryWorld.floor(z,x)+1.64:crossing?ferryHeight:acrossLake?lakeHouseFloor+1.64:ground.eye(x,z,upstairs,below);
  const headroom=()=>memoryWorld?Infinity:ground.headroom(x,z,upstairs,below);
  const atPier=()=>outside.onDock(x,z)&&Math.hypot(x-embark.position[0],z-embark.position[1])<1.04;
  const inside=()=>isInside(x,z);
  const byShelf=()=>inside() && x>.45 && z<-.95;
  const byDesk=()=>inside() && x<-2.27 && z> -2.75 && z<1.15;
  const angleDifference=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  function face(tx,ty,tz){
    yaw=Math.atan2(x-tx,z-tz);
    pitch=Math.atan2(ty-height,Math.hypot(x-tx,z-tz));
  }
  face(...places.shore.lookAt);

  try{
    const saved=JSON.parse(sessionStorage.getItem(positionKey));
    if(unlocked&&saved&&[saved.x,saved.z,saved.yaw,saved.pitch].every(Number.isFinite)){
      ({x,z,yaw,pitch,doorOpen}=saved);
      upstairs=saved.upstairs===true;
      below=!upstairs&&saved.below===true;
      acrossLake=saved.acrossLake===true&&onLakeHouse(x,z);
      if(saved.crossing){
        acrossLake=false;
        [x,z]=embark.position;
        face(...embark.lookAt);
      }
      height=eye();
      cabin.door.rotation.y=doorOpen?1.48:0;
    }
    sessionStorage.removeItem(positionKey);
  }catch { /* Storage is optional. */ }
  function savePosition() {
    const position=memoryWorld&&clockPose?clockPose:{x,z,yaw,pitch};
    try{sessionStorage.setItem(positionKey,JSON.stringify({...position,doorOpen,upstairs,below,acrossLake,crossing:!!crossing}));}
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
    onArrival=null;turnToward=null;
  }
  function clearCameraLook(){
    page.classList.remove("dragging");
    drag=null;
  }
  freeze=()=>{clearRoute();clearCameraLook();movement.clear();sprintHeld=false;hoverTarget=null;};
  function askAtDoor(goal){
    savePosition();
    requestEntry(goal);
  }
  function free(px,pz) {
    if(memoryWorld)return memoryWorld.free(px,pz);
    if(acrossLake)return lakeHouseWalk(px,pz);
    return (unlocked||!isInside(px,pz))&&ground.canMove(x,z,upstairs,px,pz,unlocked&&doorOpen,below);
  }
  const clockPosition=[-42.49,9.16];
  const insideLakeRoom=()=>acrossLake&&!crossing&&!memoryWorld&&x<-37.39&&x>-46.70&&z>5.37&&z<12.71;
  function canTouchClock() {
    return insideLakeRoom()&&x<-39.13&&!route.length;
  }
  function reflectSelection() {
    if(clockPointer!==null&&handHour!=null){
      clockStatus.textContent=memoryCatalogue?.[closestMoment(handHour).id]?.title??"拨动时针";
    }
    lakeHouse?.clock.setSelection({open:clockOpen,hour:handHour,moment:selectedMoment});
  }
  function openClock() {
    freeze();
    clockOpen=true;

    clockTools.hidden=false;
    clockStatus.textContent="拨动时针";
    page.classList.add("clock-ready");
    worldControls.classList.add("using-clock");
    page.focus({preventScroll:true});
    reflectSelection();
  }
  function stopClockDrag() {
    const pointer=clockPointer;
    clockPointer=null;
    if(pointer!==null&&canvas.hasPointerCapture(pointer))canvas.releasePointerCapture(pointer);
    page.classList.remove("clock-turning");
  }
  function restoreFromMemory() {
    if(!memoryWorld)return;
    memoryWorld=null;
    if(renderer.getPixelRatio()!==pixelRatio)renderer.setPixelRatio(pixelRatio);
    ({x,z,yaw,pitch,height}=clockPose);
    clockPose=null;
  }
  function setClockBusy(busy) {
    if(busy)clockTools.setAttribute("aria-busy","true");
    else clockTools.removeAttribute("aria-busy");
    for(const button of clockTools.querySelectorAll("button"))button.disabled=busy;
  }
  function cancelTimeTravel() {
    timeTravel=null;
    dissolve.clear();
    setClockBusy(false);
  }
  function closeClock(returnFocus) {
    if(memoryVoyage)finishVoyage(false);
    if(areaTravel)finishAreaTravel(false);
    cancelTimeTravel();
    stopClockDrag();
    clockOpen=false;
    clockChoice++;
    selectedMoment=handHour=null;
    restoreFromMemory();
    freeze();
    if(photoDialog.open)photoDialog.close();
    photoWalk.hidden=true;
    memoryFerryButton.hidden=true;
    clockAreas.hidden=true;
    clockAreas.replaceChildren();
    clockLinks.hidden=true;
    clockLinks.replaceChildren();
    observation=null;
    clockTools.hidden=true;
    page.classList.remove("clock-ready");
    worldControls.classList.remove("using-clock","visited-moment");
    reflectSelection();
    updateClimate(true);
    if(returnFocus){clockStart.hidden=false;clockStart.focus({preventScroll:true});}
  }
  function leaveClock(returnFocus=true) {
    if(!clockOpen)return;
    if(returnFocus&&memoryWorld&&!lowMotion.matches&&!timeTravel){
      beginTimeTravel(null,()=>closeClock(true));
    }else closeClock(returnFocus);
  }
  function enterMemory(setting) {
    if(!setting){restoreFromMemory();return;}
    if(!memoryWorld){
      clockPose={x,z,yaw,pitch,height};
      if(pixelRatio>1.42)renderer.setPixelRatio(1.42);
    }
    memoryWorld=setting;
    [x,z]=setting.spawn;
    height=eye();
    face(...setting.lookAt);
  }
  function refreshWalkButton() {
    const stop=memoryWorld?.stops?.[nextView];
    photoWalk.hidden=!stop&&!memoryWorld?.photos?.length;
    photoWalk.textContent=stop?.action||"下一个取景点";
    memoryFerryButton.hidden=!memoryWorld?.ferry;
    memoryFerryButton.textContent=memoryWorld?.ferry?.board??"乘轮渡";
  }
  function showAreas() {
    const areas=memoryWorld?.areas;
    clockAreas.hidden=!areas?.length;
    clockAreas.replaceChildren(...(areas||[]).map((area,index)=>{
      const button=document.createElement("button");
      button.type="button";
      button.textContent=area.name;
      if(index===memoryWorld.areaIndex)button.setAttribute("aria-current","true");
      button.addEventListener("click",event=>openArea(index,event.detail===0));
      return button;
    }));
    const passages=memoryWorld?.passages??[];
    clockLinks.hidden=passages.length===0;
    clockLinks.replaceChildren(...passages.map(passage=>{
      const button=document.createElement("button");
      button.type="button";
      button.textContent=passage.auto?passage.label:"走到"+passage.dockName;
      button.addEventListener("click",()=>walkToPassage(passage));
      return button;
    }));
  }
  function showAreaTitle() {
    clockStatus.textContent=memoryCatalogue[selectedMoment.id].title+" · "+memoryWorld.name;
  }
  function walkToPassage(passage,board=false) {
    if(areaTravel||timeTravel||memoryVoyage||photoDialog.open)return;
    freeze();
    observation=null;
    selectTarget(null);
    showAreaTitle();
    const [px,pz]=passage.position;
    const arrive=()=>{
      if(passage.auto||board){followPassage(passage);return;}
      face(...passage.dockView);
      selectTarget(passage.target);
    };
    if(Math.hypot(px-x,pz-z)<.18){arrive();return;}
    const path=findWalk({x,z,above:false},passage,(_,__,___,tx,tz)=>memoryWorld.free(tx,tz));
    if(!path.length)return;
    route=path;
    onArrival=arrive;
  }
  function followPassage(passage) {
    const next=memoryWorld.areas[passage.to];
    const landing=next.passages.find(candidate=>candidate.key===passage.key&&candidate.to===memoryWorld.areaIndex);
    if(landing)openArea(passage.to,false,{passage,landing});
  }
  function openArea(index,restoreFocus,connection=null) {
    if(!memoryWorld?.areas||index===memoryWorld.areaIndex||areaTravel||timeTravel||memoryVoyage||photoDialog.open)return;
    freeze();
    stopClockDrag();
    selectTarget(null);
    observation=null;
    const next=memoryWorld.areas[index];
    next.prepare?.();
    const end=connection?{...connection.landing.arrival,floor:next.floor}:next;
    areaTravel={
      index,restoreFocus,elapsed:0,next,connection,
      sourcePose:{x,z,yaw,pitch,height:camera.position.y},destinationPose:memoryView(end)
    };
    if(connection)lastPassage=connection.passage;
    if(lowMotion.matches){finishAreaTravel(true);return;}
    if(connection)clockStatus.textContent=connection.passage.auto?"穿过山口":connection.passage.label;
    setClockBusy(true);
  }
  function finishAreaTravel(visit) {
    const travel=areaTravel;
    areaTravel=null;
    dissolve.clear();
    setClockBusy(false);
    travel.connection?.passage.reset?.();
    travel.connection?.landing.reset?.();
    if(visit){
      memoryWorld.activate(travel.index);
      memoryWorld.start?.(time);
      ({x,z,yaw,pitch,height}=travel.destinationPose);
      crouch=0;
      nextView=0;
      showAreas();
      refreshWalkButton();
      lastPassage=travel.connection?.landing??null;
    }
    showAreaTitle();
    if(travel.restoreFocus)clockAreas.children[travel.index]?.focus({preventScroll:true});
  }
  function drawAreaTravel(dt) {
    const travel=areaTravel;
    travel.elapsed+=dt;
    const length=travel.connection?(travel.connection.passage.auto?1.84:7.8):1.42;
    if(travel.elapsed>=length){finishAreaTravel(true);return;}
    const {sourcePose,destinationPose,next}=travel;
    if(travel.connection){
      const {passage,landing}=travel.connection,progress=travel.elapsed/length;
      const before=passage.view(Math.min(1,progress/.65),false,time);
      const after=landing.view(Math.max(0,(progress-.35)/.65),true,time);
      const embark=THREE.MathUtils.smoothstep(progress,0,.115);
      const disembark=THREE.MathUtils.smoothstep(progress,.88,1);
      setView(sourceView,blendPose(sourcePose,before,embark));
      setView(destinationView,blendPose(after,destinationPose,disembark));
      memoryWorld.tick(time,before.z,before.x);
      next.tick(time,after.z,after.x);
      if(progress<.35)draw(memoryWorld.scene,sourceView);
      else if(progress>.65)draw(next.scene,destinationView);
      else dissolve.render("memory-passage",memoryWorld.scene,sourceView,next.scene,destinationView,(progress-.35)/.30);
      return;
    }
    setView(sourceView,sourcePose);
    setView(destinationView,destinationPose);
    next.tick(time,destinationPose.z,destinationPose.x);
    dissolve.render("coastal-area",memoryWorld.scene,sourceView,next.scene,destinationView,travel.elapsed/length);
  }
  function blendPose(a,b,amount) {
    return {
      x:THREE.MathUtils.lerp(a.x,b.x,amount),z:THREE.MathUtils.lerp(a.z,b.z,amount),
      height:THREE.MathUtils.lerp(a.height,b.height,amount),pitch:THREE.MathUtils.lerp(a.pitch,b.pitch,amount),
      yaw:a.yaw+angleDifference(b.yaw,a.yaw)*amount
    };
  }
  function finishMoment(moment,entry,setting) {
    if(setting!==memoryWorld){enterMemory(setting);nextView=0;}
    refreshWalkButton();
    showAreas();
    selectedMoment=moment;
    observation=null;
    handHour=moment.dialHour;
    reflectSelection();
    worldControls.classList.toggle("visited-moment",!!setting);
    clockStatus.textContent=setting?.areas?entry.title+" · "+setting.name:entry?.title||"这一刻留白";
  }
  function memoryView(setting) {
    const [x,z]=setting.spawn;
    const [tx,ty,tz]=setting.lookAt;
    const height=setting.floor(z,x)+1.64;
    return {x,z,height,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(ty-height,Math.hypot(x-tx,z-tz))};
  }
  function beginTimeTravel(next,finish,moment=null) {
    const sourcePose={x,z,yaw,pitch,height:camera.position.y};
    const clock=clockPose||sourcePose;
    const fromHour=handHour??(worldTime.read().hour%12);
    const toHour=moment?.dialHour??(worldTime.read().hour%12);
    const span=((toHour-fromHour+18)%12)-6;
    stopClockDrag();
    freeze();
    handHour=fromHour;
    timeTravel={
      source:memoryWorld,next,clock,sourcePose,
      destinationPose:next?memoryView(next):clock,
      fromHour,span,elapsed:0,finish
    };
    clockStatus.textContent="时针流转";
    setClockBusy(true);
  }
  function setView(view,pose) {
    view.copy(camera,false);
    view.position.set(pose.x,pose.height,pose.z);
    view.rotation.set(pose.pitch,pose.yaw,0,"YXZ");
    view.updateMatrixWorld();
  }
  function drawTimeTravel(dt) {
    const travel=timeTravel;
    const opening=travel.source?1.06:0;
    const winding=1.03;
    const crossing=travel.next?1.85:0;
    const turnEnd=opening+winding;
    travel.elapsed+=dt;
    const turning=THREE.MathUtils.smoothstep(travel.elapsed,opening,turnEnd);
    const settle=Math.sin(turning*Math.PI)*.17;
    handHour=travel.fromHour+travel.span*turning+settle;
    reflectSelection();
    lakeHouse.tick(lowMotion.matches?0:time,conditions.daylight,conditions.hour,travel.clock.x);
    setView(clockView,travel.clock);
    if(lowMotion.matches||travel.elapsed>=turnEnd+crossing){
      cancelTimeTravel();
      travel.finish();
      setView(destinationView,travel.destinationPose);
      draw(memoryWorld?.scene||scene,destinationView);
    }else if(travel.elapsed<opening){
      setView(sourceView,travel.sourcePose);
      dissolve.render("to-clock",travel.source.scene,sourceView,scene,clockView,travel.elapsed/opening);
    }else if(travel.elapsed>=turnEnd){
      setView(destinationView,travel.destinationPose);
      travel.next.tick(time,travel.destinationPose.z,travel.destinationPose.x);
      dissolve.render("from-clock",scene,clockView,travel.next.scene,destinationView,(travel.elapsed-turnEnd)/crossing);
    }else{
      dissolve.clear();
      draw(scene,clockView);
    }
  }
  async function chooseMoment(moment) {
    if(timeTravel||areaTravel)return;
    const request=++clockChoice;
    if(!memoryCatalogue){
      clockStatus.textContent="正在翻开…";
      try {memoryCatalogue=(await import("./memory-scenes.mjs?v=glide-ready")).memories;}
      catch {
        if(clockOpen&&request===clockChoice)clockStatus.textContent="回忆暂时无法载入";
        return;
      }
      if(!clockOpen||request!==clockChoice)return;
    }
    const entry=memoryCatalogue[moment.id];
    let setting=null;
    if(entry?.build){
      setting=memoryScenes.get(moment.id);
      if(!setting){
        try{
          clockStatus.textContent="正在翻开这一刻";
          setClockBusy(true);
          setting=await entry.build({compact,software});
          if(!clockOpen||request!==clockChoice)return;
          setClockBusy(false);
          memoryScenes.set(moment.id,setting);
        }catch(error){
          setClockBusy(false);
          console.info("Unable to open the memory",error);
          clockStatus.textContent="这一刻暂时无法打开";
          return;
        }
      }
    }
    if(setting?.ready){
      clockStatus.textContent="正在翻开照片";
      setClockBusy(true);
      await setting.ready;
      if(!clockOpen||request!==clockChoice)return;
      setClockBusy(false);
    }
    if(setting?.areas&&setting!==memoryWorld)setting.activate(0);
    const finish=()=>finishMoment(moment,entry,setting);
    if(lowMotion.matches||selectedMoment===moment){freeze();finish();return;}
    beginTimeTravel(setting,finish,moment);
  }
  function stepMoment(offset) {
    if(!clockOpen||clockPointer!==null||clockTools.hasAttribute("aria-busy"))return;
    const index=selectedMoment?moments.indexOf(selectedMoment):offset>0?-1:0;
    chooseMoment(moments[(index+offset+moments.length)%moments.length]);
  }
  clockStart.addEventListener("click",()=>{
    if(!insideLakeRoom()||clockOpen||route.length)return;
    freeze();
    const planned=findWalk({x,z,above:false},{position:clockPosition},(_,__,___,px,pz)=>lakeHouseWalk(px,pz));
    if(!planned.length)return;
    route=planned;
    onArrival=()=>{
      face(-46.76,2.07,9.05);
      openClock();
    };
  });
  document.getElementById("clock-now").addEventListener("click",()=>leaveClock());
  document.getElementById("clock-earlier").addEventListener("click",()=>stepMoment(-1));
  document.getElementById("clock-later").addEventListener("click",()=>stepMoment(1));
  memoryFerryButton.addEventListener("click",()=>{
    if(memoryVoyage){finishVoyage(false);return;}
    if(!memoryWorld?.ferry||timeTravel||photoDialog.open)return;
    freeze();
    selectTarget(null);
    memoryVoyage={elapsed:0,caption:clockStatus.textContent,pan:0,tilt:0};
    if(memoryWorld.ferry.pilot){
      memoryVoyage.pilot=memoryWorld.ferry.pilot();
      memoryVoyage.wasRunning=sprintTouch;
      sprintTouch=false;
      runButton.setAttribute("aria-pressed","false");
      runButton.textContent="快";
      jumpButton.textContent="刹";
      jumpButton.setAttribute("aria-label","按住刹车");
      clockTools.classList.add("steering");
      page.focus({preventScroll:true});
    }
    if(memoryWorld.ferry.lookAround)clockTools.classList.add("on-board");
    if(lowMotion.matches&&!memoryWorld.ferry.lookAround){finishVoyage(true);return;}
    setClockBusy(true);
    memoryFerryButton.disabled=false;
    memoryFerryButton.textContent=memoryWorld.ferry.exit??"离开轮渡";
    clockStatus.textContent=memoryWorld.ferry.caption??"东渡 → 三丘田";
  });
  function finishVoyage(arrived) {
    const destination=arrived ? memoryWorld.ferry.arrivalArea : null;
    if(arrived){
      memoryWorld.ferry.sail(1,lowMotion.matches?0:time);
      [x,z]=memoryWorld.ferry.landing;
      height=eye();
      face(...(memoryWorld.ferry.facing??[-.84,2.17,-2.22]));
    }
    if(memoryVoyage.pilot){
      freeze();
      sprintTouch=memoryVoyage.wasRunning;
      runButton.setAttribute("aria-pressed",String(sprintTouch));
      runButton.textContent="跑";
      jumpButton.textContent="跳";
      jumpButton.setAttribute("aria-label","跳跃");
      clockTools.classList.remove("steering");
      replay.hidden=true;
      meter.hidden=true;
      meter.textContent="";
      bounds();
    }
    clockStatus.textContent=memoryVoyage.caption;
    clockTools.classList.remove("on-board");
    memoryVoyage=null;
    voyageCurtain.hidden=true;
    setClockBusy(false);
    memoryWorld.ferry.reset?.();
    if(Number.isInteger(destination)&&memoryWorld.areas?.[destination]?.scene===memoryWorld.scene){
      memoryWorld.activate(destination);
      nextView=0;
      showAreas();
      showAreaTitle();
    }
    refreshWalkButton();
  }
  const replay=document.createElement("button");
  replay.type="button";
  replay.hidden=true;
  replay.textContent="再来一次";
  replay.addEventListener("click",()=>{
    if(memoryVoyage?.completed){finishVoyage(false);memoryFerryButton.click();}
  });
  memoryFerryButton.before(replay);
  const meter=document.createElement("div");
  meter.className="ride-meter";
  meter.hidden=true;
  clockTools.append(meter);
  function drawVoyage(dt) {
    const ferry=memoryWorld.ferry;
    const ride=memoryVoyage;
    if(ride.pilot){
      if(!ride.pilot.carve)ride.pan+=(Number(movement.has("lookLeft"))-Number(movement.has("lookRight")))*dt*1.83;
      const view=ride.pilot.step(Math.min(dt,.1),ride.pan,ride.tilt,movement,sprintHeld||sprintTouch,lowMotion.matches);
      camera.position.copy(view.position);
      camera.rotation.set(view.pitch,view.yaw,view.roll,"YXZ");
      const fov=(innerWidth<600?68:59)+(view.zoomOut||0);
      if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix();}
      camera.updateMatrixWorld();
      if(view.meter&&meter.textContent!==view.meter){
        meter.hidden=false;meter.textContent=view.meter;
      }
      if(view.done&&!ride.completed){
        ride.completed=true;
        clockStatus.textContent=view.done;
        replay.hidden=false;replay.disabled=false;
        clockTools.classList.remove("steering");
        freeze();
      }
      memoryWorld.tick(lowMotion.matches?0:time,camera.position.z,camera.position.x,true);
      draw(memoryWorld.scene,camera);
      return;
    }
    const elapsed=memoryVoyage.elapsed+=dt;
    const fade=.27;
    const progress=Math.max(0,(elapsed-fade)/ferry.duration);
    if(progress>=1){finishVoyage(true);return;}
    voyageCurtain.hidden=elapsed>=fade*2;
    if(!voyageCurtain.hidden)voyageCurtain.style.opacity=String(1-Math.abs(elapsed/fade-1));
    if(elapsed>=fade){
      const view=ferry.sail(progress,time);
      camera.position.copy(view.position);
      camera.lookAt(view.lookAt);
      if(ferry.lookAround){
        camera.rotation.y+=memoryVoyage.pan;
        camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x+memoryVoyage.tilt,-1.34,1.12);
      }
      camera.updateMatrixWorld();
    }
    memoryWorld.tick(lowMotion.matches?0:time,camera.position.z,camera.position.x,true);
    draw(memoryWorld.scene,camera);
  }


  function showPhoto(photo) {
    const photos=memoryWorld?.photos;
    const index=photos?.indexOf(photo)??-1;
    if(index<0||timeTravel||memoryVoyage)return;
    freeze();
    selectTarget(null);
    photoViewer.open(photos,index);
  }
  function nearbyPhoto() {
    return memoryWorld?.photos?.find(({userData:{standing:[px,pz]}})=>Math.hypot(x-px,z-pz)<.67)??null;
  }
  function nearbyMemoryTarget() {
    let best=null,nearest=Infinity;
    for(const object of memoryWorld?.targets??[]){
      const p=object.getWorldPosition(center);
      const distance=Math.hypot(x-p.x,z-p.z);
      if(distance<object.userData.near&&distance<nearest){best=object;nearest=distance;}
    }
    return best??nearbyPhoto();
  }
  photoWalk.addEventListener("click",()=>{
    const views=memoryWorld?.stops||memoryWorld?.photos;
    if(!views?.length||areaTravel||timeTravel||photoDialog.open||route.length)return;
    const {position,standing=position,lookAt}=views[nextView].userData||views[nextView];
    freeze();
    const arrive=()=>{
      const [tx,ty,tz]=lookAt;
      turnToward={yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(ty-eye(),Math.hypot(x-tx,z-tz))};
      nextView=(nextView+1)%views.length;
      refreshWalkButton();
    };
    if(Math.hypot(standing[0]-x,standing[1]-z)<.22){arrive();return;}
    const routeFree=memoryWorld.routeFree??memoryWorld.free;
    const path=findWalk({x,z,above:false},{position:standing},(_,__,___,px,pz)=>routeFree(px,pz));
    if(!path.length)return;
    route=path;
    onArrival=arrive;
  });

  function clockHourAt(event,withinFace) {
    const rect=canvas.getBoundingClientRect();
    point.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(point,camera);
    return lakeHouse.clock.touchHour(ray.ray,withinFace);
  }
  function startCrossing(after) {
    if(!unlocked||crossing||entrance.open||noteDialog.open||notebookDialog.open)return;
    if(!acrossLake&&!atPier())return;
    if(clockOpen)leaveClock(false);
    freeze();
    paths.open=false;
    const from=acrossLake?1:0;
    crossing={from,elapsed:0,initial:[x,z,height],initialYaw:yaw,after};
    selectTarget(null);
    page.focus({preventScroll:true});
  }
  function returnToShore(after) {
    if(crossing)return;
    if(!acrossLake){visit(embark);return;}
    if(clockOpen)leaveClock(false);
    clearRoute();
    movement.clear();
    paths.open=false;
    route=findWalk({x,z,above:false},{position:landing},(_,__,___,px,pz)=>lakeHouseWalk(px,pz));
    if(!route.length)return;
    onArrival=()=>startCrossing(after);
    page.focus({preventScroll:true});
  }
  boatButton.addEventListener("click",()=>acrossLake?returnToShore():startCrossing());

  function advanceFerry(dt) {
    const trip=crossing;
    trip.elapsed+=dt;
    const travel=lowMotion.matches?5.0:9.4;
    const board=THREE.MathUtils.smoothstep(trip.elapsed,0,.85);
    const exit=THREE.MathUtils.smoothstep(trip.elapsed,.85+travel,.85+travel+1.1);
    const t=THREE.MathUtils.clamp((trip.elapsed-.85)/travel,0,1);
    const to=1-trip.from;
    const progress=THREE.MathUtils.lerp(trip.from,to,t);
    const {heading}=ferryPose(progress);
    const bow=heading+(trip.from?Math.PI:0);
    const pose=ferry.place(progress,lowMotion.matches?0:time,t>0&&t<1,bow);
    const [tx,tz]=to?landing:embark.position;
    x=THREE.MathUtils.lerp(THREE.MathUtils.lerp(trip.initial[0],pose.x,board),tx,exit);
    z=THREE.MathUtils.lerp(THREE.MathUtils.lerp(trip.initial[1],pose.z,board),tz,exit);
    const swell=lowMotion.matches?0:.038*Math.sin(time*1.65);
    ferryHeight=THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(trip.initial[2],1.32+swell,board),to?lakeHouseFloor+1.64:1.82,exit);
    const landYaw=to?Math.atan2(tx-houseView[0],tz-houseView[1]):Math.atan2(tx+11,tz-14.25);
    const sailingYaw=trip.initialYaw+angleDifference(bow+Math.PI,trip.initialYaw)*board;
    yaw=sailingYaw+angleDifference(landYaw,sailingYaw)*exit;
    pitch+=(-.03-pitch)*Math.min(1,dt*2.8);
    if(exit<1)return;
    crossing=null;
    acrossLake=!!to;
    if(acrossLake){
      route=[houseView,timeRoomView];
      onArrival=()=>face(-46.75,1.94,9.05);
    }else trip.after?.();
  }
  function visit(destination){
    if(pickup||noteDialog.open||notebookDialog.open||entrance.open||crossing)return;
    if(acrossLake){
      if(destination!==embark)returnToShore(()=>visit(destination));
      else returnToShore();
      return;
    }
    if(!unlocked&&(destination.cellar||isInside(...destination.position))){askAtDoor("inside");return;}
    clearRoute();
    hoverTarget=null;
    movement.clear();
    paths.open=false;
    page.focus({preventScroll:true});
    if(below){leaveCellar(()=>visit(destination));return;}
    const stop=destination.cellar?cellarApproach:destination;
    const planned=findWalk({x,z,above:upstairs},stop,(xx,zz,above,px,pz,open)=>
      (above||!inCellarStairs(px,pz))&&ground.canMove(xx,zz,above,px,pz,open));
    if(!planned.length){
      status.textContent="这里过不去，往旁边走一步再试";
      status.hidden=false;
      setTimeout(()=>{status.hidden=true;},2400);
      return;
    }
    if(inside()!==isInside(...stop.position))doorOpen=true;
    route=planned;
    if(destination.cellar)route.push(cellarThreshold,cellarLanding);
    onArrival=()=>{
      const [tx,ty,tz]=destination.lookAt;
      turnToward={yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(ty-eye(),Math.hypot(x-tx,z-tz))};
    };
  }
  const stops=document.getElementById("destinations");
  const cellarStop={name:"地下室",position:cellarLanding,lookAt:[1.25,-1.85,-9.65],cellar:true};
  for(const destination of [...destinations,cellarStop,...(unlocked?[embark]:[])]){
    const button=document.createElement("button");
    button.type="button";button.textContent=destination.name;
    button.addEventListener("click",()=>visit(destination));
    stops.append(button);
  }
  paths.hidden=!unlocked;
  document.addEventListener("pointerdown",event=>{
    if(!paths.contains(event.target))paths.open=false;
    if(!weatherTitle.parentElement.contains(event.target))weatherTitle.parentElement.open=false;
  });
  function leap(){
    if(memoryVoyage||noteDialog.open||notebookDialog.open||pickup||crossing||jump.airborne)return;
    clearRoute();hoverTarget=null;
    jump.leap(eye());
  }
  const runButton=document.getElementById("sprint");
  runButton.addEventListener("click",()=>{
    sprintTouch=!sprintTouch;
    runButton.setAttribute("aria-pressed",String(sprintTouch));
  });
  const jumpButton=document.getElementById("jump");
  jumpButton.addEventListener("pointerdown",event=>{
    event.preventDefault();
    if(!memoryVoyage?.pilot){leap();return;}
    jumpButton.setPointerCapture(event.pointerId);
    movement.add("brake");
  });
  for(const name of ["pointerup","pointercancel","lostpointercapture"])jumpButton.addEventListener(name,()=>movement.delete("brake"));
  document.getElementById("jump").addEventListener("click",event=>{if(event.detail===0)leap();});
  function walk(dx,dz){
    if(free(x+dx,z)) x+=dx;
    if(free(x,z+dz)) z+=dz;
    if(acrossLake)return;
    if(below)below=z<stairwell.front;
    else if(!upstairs&&inCellarStairs(x,z))below=true;
    upstairs=!below&&loftLevel(x,z,upstairs);
  }
  function guideToRoom() {
    if(!unlocked){askAtDoor("inside");return;}
    doorOpen=true;
    route=[[0,6.80],[0,4.2],places.hearth.position];
    onArrival=()=>face(...places.hearth.lookAt);
  }
  function takePath() {
    page.focus({preventScroll:true});
    turnToward=null;hoverTarget=null;
    if(crossing)return;
    if(route.length){clearRoute();return;}
    if(acrossLake){returnToShore();return;}
    if(below){leaveCellar();return;}
    if(upstairs){takeStairs();return;}
    if(inside()){
      visit(byDesk()?places.cabinExit:byShelf()?places.desk:places.shelf);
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
  function leaveCellar(next) {
    clearRoute();
    movement.clear();
    if(z<stairwell.back)route.push([cellarThreshold[0],z]);
    route.push(cellarApproach.position);
    onArrival=next||(()=>face(...places.shelf.lookAt));
  }
  cellarGuide.addEventListener("click",()=>visit(cellarStop));
  shelfWrite.addEventListener("click",()=>{
    if(!pen)return;
    freeze();
    pen.shelf();
  });
  function takeStairs(){
    if(!inside()||below||pickup)return;
    page.focus({preventScroll:true});
    turnToward=null;hoverTarget=null;
    movement.clear();
    if(route.length){clearRoute();return;}
    if(upstairs){
      route=[loftLanding,stairBase,[2.14,4.38]];
      onArrival=()=>face(-1.45,1.91,-2.76);
    }else{
      const stop=[2.44,3.36];
      const balcony=[2.25,-.62];
      route=z>4.68?[stairBase,loftLanding,balcony]:[stop,[2.55,4.80],stairBase,loftLanding,balcony];
      onArrival=()=>face(-4.43,1.97,-2.30);
      if(z>1.05&&x>3.48&&x<4.67)route=[loftLanding,balcony];
    }
  }
  stairsGuide.addEventListener("click",takeStairs);

  const previousItem=document.getElementById("previous-item");
  const nextItem=document.getElementById("next-item");
  const center=new THREE.Vector3();
  function neighbours(object){
    if(!object||!things.clickable.includes(object))return [];
    return things.clickable.filter(item=>item.parent.parent===object.parent.parent&&
      item.userData.zone===object.userData.zone&&item.getWorldPosition(center).distanceTo(camera.position)<4.43);
  }
  function turnItem(offset){
    const items=neighbours(aim);
    if(!items.length)return;
    const item=items[(items.indexOf(aim)+offset+items.length)%items.length];
    hoverTarget=null;
    clearRoute();
    item.getWorldPosition(center);
    turnToward={yaw:Math.atan2(x-center.x,z-center.z),pitch:Math.atan2(center.y-eye(),Math.hypot(x-center.x,z-center.z))};
    page.focus({preventScroll:true});
  }
  previousItem.addEventListener("click",()=>turnItem(-1));
  nextItem.addEventListener("click",()=>turnItem(1));
  function selectTarget(object) {
    if(object===aim)return;
    aim=object;
    interaction.hidden=!object;
    page.classList.toggle("interactive",!!hoverTarget);
    if(!object)return;
    previousItem.hidden=nextItem.hidden=neighbours(object).length<2;
    document.getElementById("object-title").textContent=object.userData.label;
    interactButton.textContent=object.userData.action||(object.userData.kind==="door"?(doorOpen?"关门":"推门"):object.userData.outside?"观测":object.userData.kind==="research"?"查看":"取书");
  }
  function targetAt(nx,ny) {
    if(below||crossing||memoryVoyage||areaTravel||timeTravel||acrossLake&&!memoryWorld)return null;
    point.set(nx,ny);ray.setFromCamera(point,camera);
    if(memoryWorld){
      const hits=ray.intersectObjects([...(memoryWorld.photos??[]),...(memoryWorld.targets??[])],false);
      return hits.find(({object,distance})=>distance<(object.userData.reach??4.8))?.object??null;
    }
    const roomOpen=inside();
    const allowed=[...objects,...drafts].filter(({userData:data})=>{
      if(upstairs)return data.zone==="loft";
      if(data.zone==="loft")return false;
      return data.kind==="door"||(roomOpen?!data.outside:data.outside);
    });
    const hits=ray.intersectObjects(allowed,false);
    return hits.find(hit=>hit.distance<4.45)?.object??null;
  }
  function use(object) {
    if(!object||areaTravel||memoryVoyage||timeTravel||photoDialog.open||noteDialog.open||notebookDialog.open||pickup||entrance.open)return;
    if(!unlocked){askAtDoor(object.userData.kind==="door"?"door":"scope");return;}
    if(object.userData.kind==="door"){
      if(doorOpen && Math.abs(z-5.6)<1.15)return;
      doorOpen=!doorOpen;
      interactButton.textContent=doorOpen?"关门":"推门";
      return;
    }
    movement.clear();
    clearRoute();
    clearCameraLook();
    const data=object.userData;
    if(data.kind==="memory-passage"){
      if(memoryWorld?.targets?.includes(object)&&object.getWorldPosition(center).distanceTo(camera.position)<data.reach)walkToPassage(data.passage,true);
      return;
    }
    if(data.kind==="memory-wildlife"){
      if(!memoryWorld?.targets?.includes(object)||object.getWorldPosition(center).distanceTo(camera.position)>data.reach)return;
      const response=data.react(time,x,z,lowMotion.matches);
      if(!response)return;
      observation={until:time+4.05};
      turnToward={yaw:Math.atan2(x-center.x,z-center.z),pitch:Math.atan2(center.y-eye()+.34,Math.hypot(x-center.x,z-center.z))};
      clockStatus.textContent=response;
      return;
    }
    if(data.kind==="memory-photo"){showPhoto(object);return;}
    if(data.kind==="manuscript-index"){pen.shelf();return;}
    if(data.kind==="manuscript"){pen.edit(data.manuscriptId,data.label);return;}
    if(data.tome&&!lowMotion.matches){
      const group=data.tome;
      group.updateWorldMatrix(true,false);
      const lifted=new THREE.Group();
      for(const part of group.children){
        const copy=new THREE.Mesh(part.geometry,part.material);
        copy.position.copy(part.position);copy.quaternion.copy(part.quaternion);copy.scale.copy(part.scale);
        lifted.add(copy);
      }
      group.getWorldPosition(lifted.position);
      group.getWorldQuaternion(lifted.quaternion);
      group.getWorldScale(lifted.scale);
      scene.add(lifted);
      group.visible=false;
      pickup={group,lifted,position:lifted.position.clone(),rotation:lifted.quaternion.clone(),
        scale:lifted.scale.clone(),start:time,data};
      selectTarget(null);
      return;
    }
    historyStack.length=0;
    showBook(data);
  }
  function showBook(data) {
    currentBook=data;
    readingItem=null;
    continueBook.hidden=!data.tome||!data.href;
    bookJacket.hidden=false;
    bookReading.hidden=bookStandalone.hidden=true;
    bookBack.hidden=!historyStack.length;
    bookBack.textContent="返回";
    noteDialog.classList.remove("is-reading");
    noteDialog.classList.toggle("has-art",!!data.image);
    noteDialog.classList.toggle("has-contents",!!data.books.length);
    bookTitle.textContent=data.label;
    noteDialog.setAttribute("aria-label",data.label);
    document.getElementById("book-meta").textContent=data.meta;
    readBook.hidden=!data.href;
    if(data.href)readBook.href=data.href;
    readBook.textContent=data.id?"详情":data.books.length?"课程目录":"翻开";
    bookArt.hidden=!data.image;
    if(data.image)bookArt.src=data.image;
    else bookArt.removeAttribute("src");
    const entries=data.books.map(item=>{
      const li=document.createElement("li"), link=document.createElement("a");
      link.href=item.href;link.textContent=item.title;
      if(item.download)link.download="";
      li.append(link);
      return li;
    });
    dialogEntries.replaceChildren(...entries);
    if(!noteDialog.open)noteDialog.showModal();
    else document.getElementById("close-book").focus();
  }
  continueBook.addEventListener("click",async ()=>{
    const source=readingItem||currentBook;
    const href=source?.href;
    if(!href||!pen)return;
    const identity=new URL(href,location.href);
    const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(identity.pathname+identity.hash));
    const id=Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,"0")).join("");
    if(noteDialog.open)pen.edit("appendix:"+id,source.title||source.label);
  });
  function readNote(item,link){
    readingItem=item;
    continueBook.hidden=false;
    historyStack.push({data:currentBook,title:item.title});
    noteDialog.setAttribute("aria-label",item.title);
    const frame=document.createElement("iframe");
    const params=new URLSearchParams({title:item.title});
    if(item.note)params.set("note",item.note);
    if(item.pdf)params.set("work",item.pdf);
    frame.title=item.title;
    frame.src=item.inline?item.href:"world/read.html?v=cedar&"+params;
    bookBack.textContent="返回";
    frame.addEventListener("load",()=>{
      const doc=frame.contentDocument;
      if(!doc)return;
      doc.addEventListener("keydown",event=>{if(event.key==="Escape")noteDialog.close();});
      if(item.inline)doc.addEventListener("click",event=>{
        const target=event.target.closest("a");
        if(!target||target.hasAttribute("download")||event.metaKey||event.ctrlKey)return;
        const url=new URL(target.href);
        if(url.pathname===location.pathname){
          event.preventDefault();noteDialog.close();
        }else if(url.pathname!==doc.location.pathname){
          event.preventDefault();savePosition();location.assign(url.href);
        }
      });
    });
    bookStandalone.href=link.href;
    bookReading.replaceChildren(frame);
    bookJacket.hidden=false;
    bookReading.hidden=bookBack.hidden=bookStandalone.hidden=false;
    noteDialog.classList.add("is-reading");
    bookBack.focus();
  }
  interactButton.addEventListener("click",()=>use(aim));
  document.getElementById("close-book").addEventListener("click",()=>noteDialog.close());
  bookBack.addEventListener("click",()=>{
    if(!historyStack.length)return;
    const {data,title}=historyStack.pop();
    bookReading.replaceChildren();
    showBook(data);
    [...dialogEntries.querySelectorAll("a")].find(link=>link.textContent===title)?.focus();
  });
  noteDialog.addEventListener("click",event=>{
    const anchor=event.target.closest("a");
    if(anchor&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){
      const entry=[...dialogEntries.querySelectorAll("a")].indexOf(anchor);
      const item=currentBook?.books[entry];
      if(item?.note||item?.pdf||item?.inline){
        event.preventDefault();
        readNote(item,anchor);
      }else if(item?.image){
        event.preventDefault();
        historyStack.push({data:currentBook,title:item.title});
        showBook(item);
      }else if(!anchor.hasAttribute("download")){
        savePosition();
        noteDialog.close();
      }
    }
    if(event.target===noteDialog){
      const bounds=noteDialog.getBoundingClientRect();
      if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)noteDialog.close();
    }
  });
  noteDialog.addEventListener("close",()=>{
    historyStack.length=0;
    bookReading.replaceChildren();
    page.focus({preventScroll:true});
  });
  addEventListener("pageshow",event=>{
    if(event.persisted && noteDialog.open)noteDialog.close();
  });
  document.querySelector(".world-head nav").addEventListener("click",event=>{if(event.target.closest("a"))savePosition();});

  const controls={KeyW:"forward",ArrowUp:"forward",KeyS:"back",ArrowDown:"back",KeyA:"left",KeyD:"right",ArrowLeft:"lookLeft",ArrowRight:"lookRight"};
  addEventListener("keydown",event=>{
    if(areaTravel){
      if(event.code==="Escape"){event.preventDefault();finishAreaTravel(false);}
      return;
    }
    if(memoryVoyage){
      if(event.code==="Escape"){event.preventDefault();finishVoyage(false);return;}
      if(memoryVoyage.pilot&&!event.metaKey&&!event.ctrlKey&&!event.altKey){
        const action=event.code==="Space"?"brake":controls[event.code];
        if(action){event.preventDefault();movement.add(action);}
        if(event.code.startsWith("Shift"))sprintHeld=true;
      }
      return;
    }
    if(photoDialog.open||timeTravel&&event.code!=="Escape")return;
    if(clockOpen&&!event.metaKey&&!event.altKey&&!event.ctrlKey){
      if(event.code==="Escape"){
        event.preventDefault();leaveClock();return;
      }
      if(event.code==="ArrowLeft"||event.code==="ArrowRight"){
        event.preventDefault();stepMoment(event.code==="ArrowLeft"?-1:1);return;
      }
      if(!memoryWorld||clockPointer!==null)return;
    }
    if(entrance.open||noteDialog.open||notebookDialog.open||pickup||crossing||event.metaKey||event.altKey||event.ctrlKey)return;
    if(event.code==="ShiftLeft"||event.code==="ShiftRight"){sprintHeld=true;return;}
    if(event.code==="Space"&&!event.target.closest("button,a,summary,input")){
      event.preventDefault();if(!event.repeat)leap();return;
    }
    if(controls[event.code] && (!event.target.closest("button,a,summary")||event.code.startsWith("Key"))){
      page.focus({preventScroll:true});
      event.preventDefault();
      clearRoute();movement.add(controls[event.code]);
      hoverTarget=null;
      return;
    }
    if((event.code==="KeyE"||event.code==="Enter"&&event.target===page)&&!event.repeat){
      event.preventDefault();use(aim??nearbyMemoryTarget());
    }
  });
  addEventListener("keyup",event=>{
    movement.delete(controls[event.code]);
    if(event.code==="Space")movement.delete("brake");
    if(event.code==="ShiftLeft"||event.code==="ShiftRight")sprintHeld=event.shiftKey;
  });
  addEventListener("blur",()=>{
    movement.clear();sprintHeld=false;clearCameraLook();
    if(clockPointer!==null){
      stopClockDrag();
      clockStatus.textContent=memoryCatalogue?.[selectedMoment?.id]?.title??"拨动时针";
      handHour=selectedMoment?.dialHour??null;
      reflectSelection();
    }
  });
  for(const button of document.querySelectorAll("[data-move]")){
    const key=button.dataset.move;
    button.addEventListener("pointerdown",event=>{
      event.preventDefault();if(crossing||timeTravel||areaTravel)return;
      button.setPointerCapture(event.pointerId);clearRoute();movement.add(key);
    });
    for(const name of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(name,()=>movement.delete(key));
    button.addEventListener("keydown",event=>{if(event.code==="Space"||event.code==="Enter"){event.preventDefault();if(!crossing&&!timeTravel&&!areaTravel){clearRoute();movement.add(key);}}});
    button.addEventListener("keyup",event=>{if(event.code==="Space"||event.code==="Enter")movement.delete(key);});
    button.addEventListener("blur",()=>movement.delete(key));
  }

  function pointerTarget(event){
    const rect=canvas.getBoundingClientRect();
    return targetAt((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
  }
  canvas.addEventListener("pointerdown",event=>{
    if(memoryVoyage&&memoryWorld.ferry.lookAround&&event.button===0){
      canvas.setPointerCapture(event.pointerId);
      memoryVoyage.touch={id:event.pointerId,x:event.clientX,y:event.clientY};
      return;
    }
    if(event.button!==0||drag||pickup||clockPointer!==null||clockTools.hasAttribute("aria-busy"))return;
    if(canTouchClock()){
      const hour=clockHourAt(event,true);
      if(hour!==null){
        event.preventDefault();
        if(!clockOpen)openClock();
        else page.focus({preventScroll:true});
        canvas.setPointerCapture(event.pointerId);
        clockPointer=event.pointerId;
        handHour=hour;
        page.classList.add("clock-turning");
        reflectSelection();
        return;
      }
    }
    if(clockOpen&&!memoryWorld)return;
    page.focus({preventScroll:true});
    canvas.setPointerCapture(event.pointerId);
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,distance:0};
  });
  canvas.addEventListener("pointermove",event=>{
    if(memoryVoyage||timeTravel){
      const touch=memoryVoyage?.touch;
      if(touch?.id===event.pointerId&&canvas.hasPointerCapture(touch.id)){
        memoryVoyage.pan-=(event.clientX-touch.x)*.006;
        memoryVoyage.tilt=THREE.MathUtils.clamp(memoryVoyage.tilt-(event.clientY-touch.y)*.006,-.95,.95);
        touch.x=event.clientX;touch.y=event.clientY;
      }
      return;
    }
    if(clockPointer===event.pointerId){
      const hour=clockHourAt(event,false);
      if(hour!==null){handHour=hour;reflectSelection();}
      return;
    }
    if(clockOpen&&!memoryWorld)return;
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
    if(clockPointer===event.pointerId){
      const hour=clockHourAt(event,false)??handHour;
      stopClockDrag();
      if(hour!==null)chooseMoment(closestMoment(hour));
      return;
    }
    if(drag?.id!==event.pointerId)return;
    if(drag.distance<5){
      const hit=pointerTarget(event);
      if(hit)use(hit);
      else if(!lowMotion.matches&&!timeTravel&&!memoryVoyage&&!areaTravel&&!crossing&&
          (memoryWorld||!clockOpen&&!below&&!inside())){
        const active=(memoryWorld?.scene||scene).userData;
        if(active.touchWater&&active.waterSurfaces){
          const bounds=canvas.getBoundingClientRect();
          point.set((event.clientX-bounds.left)*2/bounds.width-1,1-(event.clientY-bounds.top)*2/bounds.height);
          ray.setFromCamera(point,camera);
          const splash=ray.intersectObjects(active.waterSurfaces,false)[0];
          if(splash&&splash.distance<40)active.touchWater(splash.point.x,splash.point.z);
        }
      }
    }
    clearCameraLook();
  });
  function cancelPointer(event){
    if(clockPointer===event.pointerId){
      stopClockDrag();
      clockStatus.textContent=memoryCatalogue?.[selectedMoment?.id]?.title??"拨动时针";
      handHour=selectedMoment?.dialHour??null;
      reflectSelection();
    }
    clearCameraLook();
  }
  canvas.addEventListener("pointercancel",cancelPointer);
  canvas.addEventListener("lostpointercapture",event=>{if(clockPointer===event.pointerId)cancelPointer(event);});
  canvas.addEventListener("pointerleave",()=>{hoverTarget=null;page.classList.remove("interactive");});
  canvas.addEventListener("webglcontextlost",event=>{event.preventDefault();showFailure("Graphics context lost");});
  canvas.addEventListener("webglcontextrestored",()=>{status.hidden=true;worldControls.hidden=false;});

  function drive(dt){
    if(crossing){advanceFerry(dt);return;}
    if(photoDialog.open||timeTravel||clockOpen&&(!memoryWorld||clockPointer!==null)||entrance.open||noteDialog.open||notebookDialog.open||pickup)return;
    const walkSpeed=sprintHeld||sprintTouch?6.45:3.45;
    if(turnToward){
      const step=lowMotion.matches?1:1-Math.exp(-dt*8.5);
      yaw+=angleDifference(turnToward.yaw,yaw)*step;
      pitch+=(turnToward.pitch-pitch)*step;
      if(Math.abs(angleDifference(turnToward.yaw,yaw))+Math.abs(turnToward.pitch-pitch)<.001)turnToward=null;
    }
    if(route.length){
      const [px,pz]=route[0],dx=px-x,dz=pz-z,distance=Math.hypot(dx,dz);
      if(distance<.015){
        route.shift();
        if(!route.length){const arrival=onArrival;onArrival=null;arrival?.();}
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
    if(forward||strafe||route.length)clock+=dt*(walkSpeed>4?15:11);
    jumpHeight=jump.update(dt,eye(),headroom());
  }
  function updateClimate(immediate=false){
    const next=worldTime.read();
    if(!conditions)conditions={...next};
    const blend=immediate||lowMotion.matches?1:.25;
    for(const key of ["daylight","twilight","dawn","wind","snow","warmth","bloom","foliage","autumn","elevation"]){
      conditions[key]+=(next[key]-conditions[key])*blend;
    }
    conditions.season=next.season;conditions.hour=next.hour;
    conditions.angle+=angleDifference(next.angle,conditions.angle)*blend;
    const {daylight,twilight,angle,elevation}=conditions;
    sunDirection.set(.92*Math.cos(angle),elevation,-.38).normalize();
    moonDirection.set(-.99,.148+Math.max(0,-elevation)*.017,-.102+Math.cos(angle)*.22).normalize();
    const lightWeight=THREE.MathUtils.smoothstep(daylight,.03,.42);
    direction.copy(moonDirection).lerp(sunDirection,lightWeight).normalize();
    moon.position.copy(direction).multiplyScalar(27);
    moon.color.set(0x9fbbf5).lerp(daylightColor,daylight).lerp(duskColor,twilight*.50);
    moon.intensity=.52+daylight*2.35+twilight*.32;
    skyFill.color.set(0x92ade4).lerp(skyDay,daylight);
    skyFill.groundColor.set(0x584a47).lerp(duskColor,daylight*.28+twilight*.10);
    skyFill.intensity=.94+daylight*.81;
    scene.fog.color.set(0x26364e).lerp(fogDay,daylight);
    outside.updateClimate(conditions,sunDirection,moonDirection);
    cabin.updateClimate(conditions);
    if(immediate || time-shadowUpdate>5){
      shadowUpdate=time;moon.shadow.needsUpdate=true;
    }
    if(weatherTitle.textContent!==next.label)weatherTitle.textContent=next.label;
    for(const {button,season,period} of timeButtons){
      const pressed=String(season===next.season&&period===next.period);
      if(button.getAttribute("aria-pressed")!==pressed)button.setAttribute("aria-pressed",pressed);
    }
  }
  function animatePickup(){
    const {group,lifted,position,rotation,scale,start,data}=pickup;
    const progress=Math.min(1,(time-start)/.68);
    const ease=progress*progress*(3-2*progress);
    towardCamera.set(.11,-.13,-.83).applyQuaternion(camera.quaternion).add(camera.position);
    liftScale.copy(scale).multiplyScalar(.63);
    coverFacing.copy(camera.quaternion).multiply(cameraTurn);
    lifted.position.copy(position).lerp(towardCamera,ease);
    lifted.position.y+=Math.sin(progress*Math.PI)*.14;
    lifted.quaternion.copy(rotation).slerp(coverFacing,ease);
    lifted.scale.copy(scale).lerp(liftScale,ease);
    if(progress>=1){
      lifted.removeFromParent();group.visible=true;pickup=null;
      historyStack.length=0;showBook(data);
    }
  }

  function frame(now) {
    const dt=Math.min(.28,(now-lastFrame)/1000);lastFrame=now;time+=dt;
    if(memoryVoyage){drawVoyage(dt);return;}
    if(areaTravel){drawAreaTravel(dt);return;}
    const steps=Math.max(1,Math.ceil(dt/.022));
    for(let step=0;step<steps&&!areaTravel;step++)drive(dt/steps);
    if(areaTravel)return;
    if(memoryWorld?.passages){
      const gate=memoryWorld.passages.find(({auto,position:[px,pz]})=>auto&&Math.hypot(x-px,z-pz)<.40);
      if(!gate)lastPassage=null;
      else if(gate!==lastPassage&&!timeTravel&&!jump.airborne){
        followPassage(gate);
        return;
      }
    }
    if(observation&&(time>=observation.until||movement.size||route.length)){
      observation=null;
      if(memoryWorld?.areas)showAreaTitle();
    }
    crouch+=((observation ? .34 : 0)-crouch)*Math.min(1,dt*(lowMotion.matches?40:4.7));
    height+=(eye()-height)*Math.min(1,dt*13);
    const walking=route.length||movement.has("forward")||movement.has("back");
    const bob=walking&&!lowMotion.matches&&!jump.airborne?Math.sin(clock)*.013:0;
    const cameraHeight=!crossing&&jump.airborne?eye()+jumpHeight:height+bob-crouch;
    camera.position.set(x,Math.min(cameraHeight,Math.max(eye(),headroom())),z);
    camera.rotation.set(pitch,yaw,0,"YXZ");
    camera.updateMatrixWorld();
    if(memoryWorld&&!timeTravel){
      memoryWorld.tick(lowMotion.matches?0:time,z,x,false,time);
      for(const object of memoryWorld.targets??[])object.updateWorldMatrix(true,false);
      if(!photoDialog.open)selectTarget(hoverTarget??targetAt(0,0)??nearbyMemoryTarget());
      draw(memoryWorld.scene,camera);
      return;
    }
    if(time>=climateUpdate){updateClimate();climateUpdate=time+.12;}
    if(pickup)animatePickup();
    const angle=doorOpen?1.48:0;
    const doorStill=Math.abs(angle-cabin.door.rotation.y)<.015;
    if(doorStill!==doorAtRest){doorAtRest=doorStill;moon.shadow.needsUpdate=true;}
    cabin.door.rotation.y+=(angle-cabin.door.rotation.y)*Math.min(1,dt*(lowMotion.matches?50:5));
    cabin.cellar.visible=below||(inside()&&z<2.7&&Math.abs(x+.32)<3.4);
    cabin.lightInterior(!software && !compact && inside());
    cabin.tick(lowMotion.matches?0:time);
    things.tick(lowMotion.matches?0:time,conditions.hour);
    lakeHouse?.tick(lowMotion.matches?0:time,conditions.daylight,conditions.hour,x);
    if(ferry&&!crossing){
      const docked=acrossLake?1:0;
      ferry.place(docked,lowMotion.matches?0:time,false,ferryPose(docked).heading);
    }
    outside.water.value=lowMotion.matches?0:time;
    outside.updateSnow(lowMotion.matches?0:time);
    if(!photoDialog.open&&!entrance.open&&!noteDialog.open&&!notebookDialog.open&&!pickup)selectTarget(hoverTarget??targetAt(0,0)??nearbyPhoto());
    for(const tome of [...tomes,...drafts]){
      const {tome:group,ink}=tome.userData;
      const selected=aim===tome;
      const edge=group.userData.shelfZ+(selected&&!lowMotion.matches?.092:0);
      group.position.z+=(edge-group.position.z)*Math.min(1,dt*9);
      ink.emissiveIntensity=selected?.17:.025;
    }
    const label=route.length?"停下":below?"回到楼上":upstairs?"回到楼下":inside()?(byDesk()?"回到湖边":byShelf()?"走到工作台":"走近书架"):
      (Math.abs(x)<1.7&&z<8.5&&z>5.46?"推门进屋":"走到门口");
    if(label!==guideLabel){guide.textContent=label;guideLabel=label;}
    clockStart.hidden=!insideLakeRoom()||!!route.length||clockOpen;
    guide.hidden=!!crossing||acrossLake;
    worldControls.classList.toggle("crossing",!!crossing);
    boatButton.hidden=!unlocked||!!crossing||!!route.length||(!acrossLake&&!atPier());
    boatButton.textContent=acrossLake?"乘船回岸":"登船";
    const showStairs=inside()&&!upstairs&&!below&&!route.length;
    cellarGuide.hidden=!showStairs;
    shelfWrite.hidden=!(unlocked&&showStairs&&byShelf());
    if(stairsGuide.hidden===showStairs)stairsGuide.hidden=!showStairs;
    if(timeTravel)drawTimeTravel(dt);
    else draw(scene,camera);
  }
  const reticle=document.getElementById("reticle");
  status.hidden=true;worldControls.hidden=false;reticle.hidden=false;
  renderer.setAnimationLoop(frame);
  if(unlocked){
    let goal;
    try{goal=sessionStorage.getItem("guangji-arrival");sessionStorage.removeItem("guangji-arrival");}catch{}
    if(goal==="inside")guideToRoom();
    if(goal==="door")doorOpen=true;
    if(goal==="scope")use(outside.clickable[0]);
  }
}
