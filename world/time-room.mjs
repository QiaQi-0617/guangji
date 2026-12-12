import {dialHour,moments} from "./moments.mjs?v=solstice";
import * as THREE from "./vendor/three.module.js";
import {paintedTexture} from "./materials.mjs?v=timber";

const tau=2*Math.PI;
const roman=["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"];

function ring(radius,width,material,arc=tau,rotation=0) {
  const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,width,8,112,arc),material);
  mesh.rotation.z=rotation;
  return mesh;
}

function dialMarks(ctx,w,h) {
  const center=w/2;
  ctx.translate(center,center);
  for(const [radius,opacity] of [[.455,.56],[.412,.34],[.357,.35]]){
    ctx.strokeStyle=`rgba(255,220,164,${opacity})`;
    ctx.lineWidth=2.3;
    ctx.beginPath();ctx.arc(0,0,w*radius,0,tau);ctx.stroke();
  }
  ctx.font=`${w*.053}px Georgia,serif`;
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  for(let minute=0;minute<60;minute++){
    const angle=minute*tau/60;
    const major=minute%5===0;
    const outer=w*.450;
    const inner=outer-w*(major?.030:.013);
    const dx=Math.sin(angle), dy=-Math.cos(angle);
    ctx.strokeStyle=major?"#f8d9a0":"#d8b07a9d";
    ctx.lineWidth=major?4.4:2.1;
    ctx.beginPath();ctx.moveTo(inner*dx,inner*dy);ctx.lineTo(outer*dx,outer*dy);ctx.stroke();
    if(major){
      ctx.fillStyle="#f6d9a2";
      ctx.fillText(roman[minute/5],w*.383*dx,w*.383*dy+2);
    }
  }
}

function hand(length,width,material) {
  const outline=new THREE.Shape();
  outline.moveTo(0,length);
  outline.lineTo(-width*.42,length*.66);
  outline.lineTo(-width*.27,.07);
  outline.lineTo(-width*.35,-.115);
  outline.lineTo(width*.35,-.115);
  outline.lineTo(width*.27,.07);
  outline.lineTo(width*.42,length*.66);
  outline.closePath();
  return new THREE.Mesh(new THREE.ShapeGeometry(outline),material);
}

export function buildTimeRoom(room,{east,west,sill,axis}) {
  const bronze=new THREE.MeshStandardMaterial({
    color:0x72523d,metalness:.53,roughness:.43
  });
  const gold=new THREE.MeshStandardMaterial({
    color:0xd9af74,emissive:0xb2793a,emissiveIntensity:.36,metalness:.36,roughness:.37
  });
  const light=new THREE.MeshBasicMaterial({color:0xe9c69b,toneMapped:false});
  const markMaterial=new THREE.MeshBasicMaterial({color:0xf2d9b3,transparent:true,opacity:.87,
    depthWrite:false,toneMapped:false,map:paintedTexture(1024,1024,dialMarks)});
  const face=new THREE.Group();
  face.position.set(west+.18,2.07,axis);
  face.rotation.y=Math.PI/2;
  room.add(face);
  face.add(ring(1.49,.061,bronze),ring(1.427,.018,gold),ring(1.527,.021,gold));
  const innerGlow=new THREE.MeshBasicMaterial({
    color:0xf5c793,transparent:true,opacity:.24,depthWrite:false,
    blending:THREE.AdditiveBlending,toneMapped:false
  });
  for(const [radius,width] of [[1.519,.032],[1.429,.024]])face.add(ring(radius,width,innerGlow));
  const windowLight=new THREE.PointLight(0xb6cefb,13,11,2);
  windowLight.position.set(west+1.36,2.84,axis);
  room.add(windowLight);
  const dial=new THREE.Mesh(new THREE.PlaneGeometry(3.08,3.08),markMaterial);
  dial.position.z=.061;
  face.add(dial);
  const tracery=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),gold,72);
  const stamp=new THREE.Object3D();
  for(let j=0;j<72;j++){
    const a=tau*j/72,large=j%6===0;
    stamp.position.set(1.49*Math.sin(a),1.49*Math.cos(a),.064);
    stamp.rotation.z=-a;
    stamp.scale.set(large?.023:.011,large?.068:.021,.017);
    stamp.updateMatrix();tracery.setMatrixAt(j,stamp.matrix);
  }
  face.add(tracery);
  const inlay=ring(1.088,.005,gold);
  inlay.position.z=.052;face.add(inlay);
  const pin=ring(.105,.015,bronze);
  pin.position.z=.121;face.add(pin);
  // Let a soft cone of brass light settle on the boards beneath the dial.
  const glint=new THREE.Mesh(new THREE.PlaneGeometry(2.25,3.55),new THREE.MeshBasicMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    map:paintedTexture(128,256,(ctx,w,h)=>{
      const grad=ctx.createRadialGradient(w*.5,h*.57,0,w*.5,h*.57,w*.5);
      grad.addColorStop(0,"#ffb959ae");grad.addColorStop(.4,"#f3994847");grad.addColorStop(1,"#e3814500");
      ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    })
  }));
  glint.rotation.x=-Math.PI/2;glint.position.set(west+.95,sill+.027,axis);room.add(glint);
  const hours=hand(.71,.114,gold);
  const minutes=hand(1.02,.081,light);
  hours.position.z=.085;
  minutes.position.z=.106;
  face.add(hours,minutes);
  const hub=new THREE.Mesh(new THREE.SphereGeometry(.062,20,10),gold);
  hub.position.z=.112;
  face.add(hub);
  const handPlane=new THREE.Plane(new THREE.Vector3(1,0,0),-face.position.x-.095);
  const touchPoint=new THREE.Vector3();
  const bookmarks=moments.map(moment=>{
    const angle=moment.dialHour*tau/12;
    const material=new THREE.MeshBasicMaterial({color:0xffd99a,transparent:true,opacity:0,toneMapped:false});
    const marker=new THREE.Mesh(new THREE.CircleGeometry(.046,4),material);
    marker.position.set(1.019*Math.sin(angle),1.019*Math.cos(angle),.085);
    marker.visible=false;
    face.add(marker);
    return {marker,moment};
  });
  function touchHour(ray,withinFace) {
    if(ray.direction.x>=-.02||!ray.intersectPlane(handPlane,touchPoint))return null;
    const horizontal=face.position.z-touchPoint.z;
    const vertical=touchPoint.y-face.position.y;
    const radius=Math.hypot(horizontal,vertical);
    if(radius<.13||withinFace&&radius>1.40)return null;
    return dialHour(horizontal,vertical);
  }
  let selection={};

  // A person walks through the open rim of the clock at the threshold.
  const entrance=new THREE.Group();
  entrance.position.set(east-.19,1.91,axis);
  entrance.rotation.y=Math.PI/2;
  room.add(entrance);
  const arcStart=-Math.PI*.22, arcSize=Math.PI*1.44;
  entrance.add(
    ring(1.30,.083,bronze,arcSize,arcStart),
    ring(1.243,.018,gold,arcSize,arcStart),
    ring(1.356,.021,gold,arcSize,arcStart)
  );
  const halo=new THREE.MeshBasicMaterial({color:0xffc484,transparent:true,opacity:.10,
    depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  for(const radius of [1.243,1.356]){
    entrance.add(ring(radius,.037,halo,arcSize,arcStart));
  }
  const markerGeometry=new THREE.BoxGeometry(.025,.098,.025);
  for(let i=0;i<=24;i++){
    const a=arcStart+arcSize*i/24;
    const marker=new THREE.Mesh(markerGeometry,i%4===0?light:gold);
    marker.position.set(1.30*Math.cos(a),1.30*Math.sin(a),.072);
    marker.rotation.z=a-Math.PI/2;
    if(i%4!==0)marker.scale.y=.58;
    entrance.add(marker);
  }
  for(const [x,radius] of [[-40.36,2.21],[-43.16,2.21]]){
    const rib=new THREE.Group();
    rib.position.set(x,1.82,axis);
    rib.rotation.y=Math.PI/2;
    rib.add(ring(radius,.039,bronze,Math.PI*.91,.045*Math.PI));
    rib.add(ring(radius-.057,.009,gold,Math.PI*.91,.045*Math.PI));
    room.add(rib);
  }
  const portalLight=new THREE.PointLight(0xffcb92,4.8,4.8,2);
  portalLight.position.set(east-.50,2.84,axis);
  room.add(portalLight);

  const floorMaterial=new THREE.MeshBasicMaterial({map:paintedTexture(1024,1024,(ctx,w,h)=>{
    const c=w/2;
    ctx.translate(c,c);
    for(const [r,alpha] of [[.461,.72],[.437,.28],[.374,.31],[.087,.33]]){
      ctx.strokeStyle=`rgba(219,166,111,${alpha})`;
      ctx.lineWidth=2.4;
      ctx.beginPath();ctx.arc(0,0,w*r,0,tau);ctx.stroke();
    }
    for(let i=0;i<60;i++){
      const a=i*tau/60,x=Math.cos(a),y=Math.sin(a);
      const long=i%5===0;
      const inner=w*(long?.403:.423);
      ctx.lineWidth=long?3.9:2.2;
      ctx.strokeStyle=long?"#efc08caf":"#d4aa7276";
      ctx.beginPath();ctx.moveTo(inner*x,inner*y);ctx.lineTo(w*.434*x,w*.434*y);ctx.stroke();
    }
  }),transparent:true,depthWrite:false,toneMapped:false});
  const floorDial=new THREE.Mesh(new THREE.PlaneGeometry(5.7,5.7),floorMaterial);
  floorDial.rotation.x=-Math.PI/2;
  floorDial.position.set(-41.98,sill+.012,axis);
  room.add(floorDial);
  const caustic=new THREE.ShaderMaterial({
    uniforms:{phase:{value:0},intensity:{value:.45}},
    vertexShader:`varying vec2 paper;
      void main(){ paper=2.*uv-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec2 paper; uniform float phase; uniform float intensity;
      void main(){
        vec2 p=paper; float r=length(p);
        float bearing=atan(p.y,p.x);
        float shine=pow(max(0.,cos(bearing-phase)),16.);
        float ringDistance=(r-.76)/.15;
        float band=exp(-ringDistance*ringDistance);
        float threads=.35+.65*pow(.5+.5*cos(bearing*62.+r*7.),4.);
        float alpha=intensity*shine*band*(.10+.20*threads);
        gl_FragColor=vec4(1.,.68,.39,alpha);
        #include <colorspace_fragment>
      }`,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
  });
  const reflection=new THREE.Mesh(new THREE.PlaneGeometry(5.7,5.7),caustic);
  reflection.rotation.x=-Math.PI/2;
  reflection.position.copy(floorDial.position);
  reflection.position.y+=.002;
  room.add(reflection);

  const shelfLamps=[];
  const dustGeometry=new THREE.BufferGeometry();
  const dust=[];
  for(const x of [-39.2,-41.95,-44.7]){
    const strip=new THREE.Mesh(new THREE.BoxGeometry(1.59,.016,.019),light);
    strip.position.set(x,1.235,5.99);
    room.add(strip);
    const lamp=new THREE.PointLight(0xfecf9d,2.15,2.55,2);
    lamp.position.set(x,1.62,6.01);
    room.add(lamp);
    shelfLamps.push(lamp);
  }
  for(let i=0;i<42;i++){
    dust.push(-38.4-(i*.317%7.8),.72+(i*.739%2.75),axis+(i*.551%4.6)-2.3);
  }
  const flecks=new Float32Array(dust);
  dustGeometry.setAttribute("position",new THREE.BufferAttribute(flecks,3));
  const fleckMap=paintedTexture(32,32,(ctx,w,h)=>{
    const soft=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    soft.addColorStop(0,"#fff8e0");
    soft.addColorStop(.21,"#ffe6beaa");
    soft.addColorStop(1,"#ffd5aa00");
    ctx.fillStyle=soft;ctx.fillRect(0,0,w,h);
  });
  const particulate=new THREE.Points(dustGeometry,new THREE.PointsMaterial({
    map:fleckMap,color:0xffe9ce,size:.065,opacity:.65,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
  }));
  room.add(particulate);
  function tick(time,daylight,hour,depth) {
    const faceHour=selection.hour??hour;
    hours.rotation.z=-faceHour*tau/12;
    minutes.rotation.z=-(selection.moment?0:hour%1)*tau;
    for(const {marker,moment} of bookmarks){
      marker.visible=!!selection.open;
      const focus=selection.moment===moment;
      marker.material.opacity=focus?1:.66+.14*Math.cos(time*1.6+moment.dialHour);
      marker.scale.setScalar(focus?1.48:1);
    }
    caustic.uniforms.phase.value=selection.hour==null?hour*tau/24:faceHour*tau/12;
    caustic.uniforms.intensity.value=.46+.17*(1-daylight);
    halo.opacity=.098+.050*(1-daylight);
    glint.material.opacity=.26+.26*(1-daylight)+.028*Math.cos(time*1.17);
    windowLight.intensity=10-3*daylight;
    innerGlow.opacity=.28+.09*(1-daylight);
    for(let i=0;i<shelfLamps.length;i++){
      const proximity=Math.exp(-Math.abs(depth-shelfLamps[i].position.x)*.86);
      const visited=!!selection.moment&&selection.moment===moments[i];
      shelfLamps[i].intensity=(1.05+2.85*proximity+Number(visited)*3.8)*(1-.45*daylight);
    }
    particulate.visible=depth<east+.4&&depth>west-.2;
    if(particulate.visible){
      for(let i=0;i<flecks.length;i+=3){
        flecks[i]=dust[i]+Math.cos(time*.24+i)*.095;
        flecks[i+1]=dust[i+1]+Math.sin(time*.43+i*1.5)*.085;
        flecks[i+2]=dust[i+2]+Math.sin(time*.34+i*.6)*.09;
      }
      dustGeometry.getAttribute("position").needsUpdate=true;
    }
  }
  return {tick,touchHour,setSelection(value){selection=value;}};
}
