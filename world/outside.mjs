import {buildLakeside} from "./lakeside.mjs?v=afterlight";
import {lakeMirror,understory} from "./shallows.mjs?v=afterlight";
import {buildRidges,skyVertex,skyFragment} from "./landscape-light.mjs?v=afterlight";
import {stairwell} from "./cellar.mjs";
import * as THREE from "./vendor/three.module.js";
import {paintedTexture, randomSource} from "./materials.mjs?v=timber";

import {buildBankTrees} from "./trees.mjs?v=afterlight";

export function buildOutside(scene, material, solid) {
  const random = randomSource(3835);
  const colors={
    season:{value:0},day:{value:0},dusk:{value:0},dawn:{value:0},autumn:{value:0},wind:{value:.4},time:{value:0},
    skyLight:{value:new THREE.Vector3(-.58,.06,-.81)},
    moonLight:{value:new THREE.Vector3(-.98,.18,.04)}
  };
  const seasonSnow={value:1}, seasonGreen={value:0};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420,24,12),new THREE.ShaderMaterial({
    vertexShader:skyVertex,fragmentShader:skyFragment,side:THREE.BackSide,depthWrite:false,uniforms:colors
  }));
  sky.renderOrder=-2;
  scene.add(sky);
  const stars = [],starRandom=randomSource(927);
  for (let n=0;n<1500;n++) {
    const seed=n<315?random:starRandom;
    const a=seed()*Math.PI*2;
    const y=.07+seed()*.91;
    const r=Math.sqrt(1-y*y);
    stars.push(360*r*Math.cos(a),360*y,360*r*Math.sin(a));
  }
  const starGeometry=new THREE.BufferGeometry();
  starGeometry.setAttribute("position",new THREE.Float32BufferAttribute(stars,3));
  const starsMesh=new THREE.Points(starGeometry,new THREE.PointsMaterial({
    color:0xaebed6,size:.81,sizeAttenuation:true,transparent:true,opacity:.75,depthWrite:false,fog:false
  }));
  scene.add(starsMesh);

  const lake=lakeMirror(scene,colors);
  scene.userData.waterSurfaces=[lake];
  lake.rotation.x=-Math.PI/2;
  lake.position.set(-177,-.36,-36);
  scene.add(lake);

  const geometry = new THREE.PlaneGeometry(228,285,100,180);
  geometry.rotateX(-Math.PI/2);
  geometry.translate(100,0,-43);
  const attr=geometry.attributes.position;
  const palette=[];
  const snowPack=[], dampness=[];
  const uvs=geometry.attributes.uv;
  const path = z=> z>6 ? -4.15*Math.sin(Math.min(z-6,36)*.073) : 0;
  const shore = z=> -10.4+Math.sin(z*.055)*1.6+Math.sin(z*.13)*.66+.29*Math.sin(z*.41)+.13*Math.cos(z*.91);
  const smooth=THREE.MathUtils.smoothstep;
  const landHeight=(x,z)=>{
    const closeCabin=Math.abs(x)<8&&Math.abs(z)<9;
    const nearPath=Math.abs(x-path(z))<2.45;
    const hills=Math.min(1,Math.max(0,(x-17)/48));
    const rise=hills*(1.18+Math.sin(x*.079+z*.034)*.74+Math.cos(z*.053)*.52);
    const inland=closeCabin||nearPath?-.08:-.09+.139*Math.sin(x*.34)*Math.cos(z*.26)+rise;
    const edge=x-shore(z);
    const slope=smooth(edge,-.82,1.36);
    return THREE.MathUtils.lerp(-.56,inland,slope);
  };
  const dark=new THREE.Color(0x8394a9), frost=new THREE.Color(0xd3dfea), earth=new THREE.Color(0xa3988e);
  const color=new THREE.Color();
  for(let i=0;i<attr.count;i++){
    const progress=(i%101)/100;
    // Allocate extra columns around the waterline so the bank can actually slope beneath it.
    const x=progress<.33?-14+progress/.33*9:-5+(progress-.33)/.67*219;
    const z=attr.getZ(i);
    attr.setX(i,x);
    const nearPath=Math.abs(x-path(z))<2.45;
    const closeCabin=Math.abs(x)<8&&Math.abs(z)<9;
    const height=landHeight(x,z);
    attr.setY(i,height);
    uvs.setXY(i,x/2.3,z/2.3);
    color.copy(dark).lerp(nearPath||closeCabin?earth:frost,nearPath?.66:(.31+random()*.43));
    palette.push(color.r,color.g,color.b);
    const edge=Math.abs(x-path(z))-1.65;
    const damp=1-smooth(x-shore(z),.21,2.0);
    dampness.push(damp);
    snowPack.push(closeCabin?.05:Math.max(0,Math.min(1,edge*.25+(Math.sin(x*.93+z*.47)+1)*.15)));
  }
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(palette,3));
  geometry.computeVertexNormals();
  geometry.setAttribute("winterCover",new THREE.Float32BufferAttribute(snowPack,1));
  geometry.setAttribute("wetBank",new THREE.Float32BufferAttribute(dampness,1));
  material.ground.onBeforeCompile=shader=>{
    shader.uniforms.seasonSnow=seasonSnow;
    shader.uniforms.seasonGreen=seasonGreen;
    shader.uniforms.seasonAutumn=colors.autumn;
    shader.vertexShader=shader.vertexShader
      .replace("#include <common>","#include <common>\n attribute float winterCover; attribute float wetBank; varying vec2 bankCover; varying vec2 bankPosition;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\n bankCover=vec2(winterCover,wetBank); bankPosition=position.xz;");
    shader.fragmentShader=shader.fragmentShader
      .replace("#include <common>","#include <common>\n varying vec2 bankCover; varying vec2 bankPosition; uniform float seasonSnow; uniform float seasonGreen; uniform float seasonAutumn;")
      .replace("#include <color_fragment>",`#include <color_fragment>
        if(bankPosition.x > ${stairwell.left} && bankPosition.x < ${stairwell.right} &&
          bankPosition.y > ${stairwell.back} && bankPosition.y < ${stairwell.front}) discard;
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.83,.95,.52)+vec3(.035,.057,.013),seasonGreen*.72);
        float dryLeaves=smoothstep(.48,.82,bankCover.x)*(1.-bankCover.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.23,.83,.58)+vec3(.032,.014,.005),dryLeaves*seasonAutumn*.52);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.53,.55,.53),bankCover.y*.81);
        float snow=smoothstep(.16,.91,bankCover.x)*seasonSnow*(1.-bankCover.y*.96);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.29+vec3(.48,.53,.60),snow*.81);
      `);
  };
  const bank = new THREE.Mesh(geometry,material.ground);
  bank.receiveShadow=true;
  scene.add(bank);

  const dock={left:-19.2,right:-8.3,center:14.25,halfWidth:1.17,top:.19};
  const plank=new THREE.BoxGeometry(1,1,1);
  function wharfBox(mat,w,h,d,x,y,z){
    const beam=new THREE.Mesh(plank,mat);
    beam.scale.set(w,h,d);beam.position.set(x,y,z);scene.add(beam);
    return beam;
  }
  for(let i=0;i<38;i++){
    const x=dock.left+.145+i*.284;
    wharfBox(i%5===0?material.floor:material.wall,.273,.115,2.4,x,dock.top-.057,dock.center);
  }
  for(const side of [-1,1]){
    const z=dock.center+1.05*side;
    wharfBox(material.trim,10.90,.16,.15,(dock.right+dock.left)/2,dock.top-.19,z);
    for(const x of [-19.05,-15.3,-11.5,-8.5])wharfBox(material.trim,.22,1.38,.23,x,.05,z);
  }
  const onDock=(x,z)=>x>dock.left+.14&&x<dock.right+.24&&Math.abs(z-dock.center)<dock.halfWidth-.12;
  const telescope=new THREE.Group();
  telescope.position.set(-17,dock.top,dock.center);
  telescope.rotation.y=Math.PI;
  scene.add(telescope);
  const brass = new THREE.MeshStandardMaterial({color:0x97744c,metalness:.61,roughness:.34});
  const sleeve = new THREE.MeshStandardMaterial({color:0x3b505d,metalness:.42,roughness:.54});
  const instrument = new THREE.Group();
  instrument.position.y=1.29;
  instrument.rotation.z=.33;
  telescope.add(instrument);
  function cylinder(parent,mat,r0,r1,len){
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,len,14),mat);
    parent.add(mesh);return mesh;
  }
  const tube=cylinder(instrument,sleeve,.14,.14,1.0);
  tube.rotation.z=Math.PI/2;
  for (const x of [-.49,.20,.51]) {
    const ring=cylinder(instrument,brass,.152,.152,x===.51?.14:.075);
    ring.rotation.z=Math.PI/2;ring.position.x=x;
  }
  const ocular=cylinder(instrument,brass,.077,.087,.23);
  ocular.rotation.z=Math.PI/2;ocular.position.x=-.60;
  const glass=new THREE.MeshBasicMaterial({color:0x546e8d});
  const lens=cylinder(instrument,glass,.129,.129,.012);
  lens.rotation.z=Math.PI/2;lens.position.x=.581;
  for(let i=0;i<3;i++){
    const angle=i*2*Math.PI/3;
    const foot=new THREE.Vector3(.49*Math.cos(angle),.04,.49*Math.sin(angle));
    const head=new THREE.Vector3(0,1.19,0);
    const axis=head.clone().sub(foot);
    const leg=cylinder(telescope,material.trim,.045,.028,axis.length());
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
    leg.position.copy(foot).lerp(head,.5);
  }
  tube.userData={kind:"scope",label:"湖上的望远镜",action:"观测",outside:true};

  // Pebbles and frost soften the line between the path and the water.
  const dummy=new THREE.Object3D();
  const tints=[new THREE.Color(0x514c51),new THREE.Color(0x7c7c81),new THREE.Color(0x4b535b)];
  const stones=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),material.earth,560);
  for(let n=0;n<560;n++){
    const z=-57+random()*130;
    const x=n<290?shore(z)+random()*3.1:-9+random()*44;
    const r=.04+random()**2*(Math.abs(x-path(z))<2.45?.12:.51);
    dummy.position.set(x,landHeight(x,z)-r*.054,z);dummy.scale.set(r*(.75+random()),r*.55,r);
    dummy.rotation.set(random(),random()*5,random());dummy.updateMatrix();
    stones.setMatrixAt(n,dummy.matrix);stones.setColorAt(n,tints[n%3]);
  }
  stones.castShadow=true;stones.receiveShadow=true;
  scene.add(stones);

  buildRidges(scene,colors,seasonSnow);
  const ferns=[],sprout=randomSource(541);
  for(let i=0;i<126;i++){
    const z=sprout()*38-9,x=shore(z)+.45+sprout()*1.22;
    if(Math.abs(z-dock.center)>1.46)ferns.push([x,landHeight(x,z)-.036,z,.22+sprout()*.66]);
  }
  const bankFerns=understory(scene,ferns);

  const bankTrees=buildBankTrees(scene,landHeight,solid);
  const trunks=[], foliage=[], snowCaps=[], branchRows=[];
  for(let n=0;n<202;n++){
    const x=-9.5+random()*102,z=-94+random()*160;
    const nearCabin=Math.abs(x)<10&&Math.abs(z)<13;
    const pathX=path(z);
    if(nearCabin || x<shore(z)+1 || (z>5&&Math.abs(x-pathX)<3.3) || (z>15&&z<43&&x<5)) continue;
    const height =2.8+random()**.7*6.5, width=height*(.15+random()*.062);
    const base=landHeight(x,z);
    trunks.push([x,base+height*.31,z,.09+height*.023,height*.65,.09+height*.023]);
    const near = x<25&&z>-25&&z<50;
    if(near){
      for(let layer=0;layer<6;layer++){
        const taper=width*(.76-layer*.105);
        foliage.push([x,base+height*(.35+layer*.107),z,taper,height*.31,taper]);
      }
      for(let tier=0;tier<8;tier++){
        const heightRatio=.28+tier*.082;
        for(let branch=0;branch<8;branch++){
          const a=branch*Math.PI/4+random()*.42+(tier%2)*.42;
          const length=width*(1.24-heightRatio)*(1.04+random()*.40);
          if((n+tier+branch)%13===0)snowCaps.push([x+Math.cos(a)*length*.46,base+height*heightRatio+.10,z-Math.sin(a)*length*.46,length*.37,.16,length*.34]);
          branchRows.push([x+Math.cos(a)*length*.45,base+height*heightRatio,z-Math.sin(a)*length*.45,
            length,length*(.43+random()*.20),a,-.32+(random()-.5)*.57]);
        }
      }
    }else{
      for(let tier=0;tier<4;tier++){
        const w=width*(1-.145*tier), y=base+height*(.34+.147*tier);
        foliage.push([x,y,z,w,height*.42,w]);
        if(n%3===0)snowCaps.push([x,y+height*.068,z,w*.70,height*.32,w*.70]);
      }
    }
    if(x<57&&z>-72) solid(x-.21,x+.21,z-.21,z+.21);
  }
  function forestMesh(source,meshMaterial,rows) {
    const mesh=new THREE.InstancedMesh(source,meshMaterial,rows.length);
    rows.forEach(([x,y,z,w,h,d],index)=>{
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,index*2.4,0);
      dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
    });
    mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
  }
  forestMesh(new THREE.CylinderGeometry(1,1,1,6),material.trim,trunks);
  const crown=new THREE.ConeGeometry(1,1,24,6);
  const crownPoints=crown.attributes.position;
  for(let i=0;i<crownPoints.count;i++){
    const angle=Math.atan2(crownPoints.getZ(i),crownPoints.getX(i));
    const y=crownPoints.getY(i);
    const reach=.83+.13*Math.cos(angle*6+y*19)+.092*Math.sin(angle*11+y*9);
    crownPoints.setY(i,y+.081*Math.sin(9*angle+7*y)*(.5-y));
    crownPoints.setX(i,crownPoints.getX(i)*reach);crownPoints.setZ(i,crownPoints.getZ(i)*reach);
  }
  crown.computeVertexNormals();
  const needles=paintedTexture(256,256,(ctx,w,h)=>{
    const rng=randomSource(717);
    ctx.fillStyle="#dbe2d5";ctx.fillRect(0,0,w,h*.52);
    for(let j=0;j<370;j++){
      const x=rng()*w,y=h*(.49+.14*rng());
      const endY=h*(.74+.15*rng()+.065*Math.cos(x*.19));
      ctx.strokeStyle=["#a4b5a3","#8da19a","#cddfce","#ebeee2"][j%4];
      ctx.lineWidth=1.1;
      ctx.beginPath();ctx.moveTo(x,y-45);ctx.lineTo(x-4,endY);
      for(let k=0;k<22;k++){
        const yy=y+(endY-y)*k/22;
        ctx.moveTo(x-4*k/22,yy);ctx.lineTo(x+(k%2?-1:1)*(3+rng()*7),yy+6);
      }
      ctx.stroke();
    }
  });
  needles.wrapS=THREE.RepeatWrapping;needles.repeat.x=4;
  const conifer=material.pine.clone();
  conifer.map=needles;conifer.alphaTest=.41;conifer.side=THREE.DoubleSide;
  forestMesh(crown,conifer,foliage);
  const pineSnow=forestMesh(new THREE.ConeGeometry(1,1,9),new THREE.MeshStandardMaterial({
    color:0x9aa9b4,roughness:1,transparent:true,depthWrite:false
  }),snowCaps);
  pineSnow.castShadow=false;
  const sprig=paintedTexture(256,160,(ctx,w,h)=>{
    const rng=randomSource(390);
    const stroke=(x0,y0,x1,y1,width,color)=>{
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
    };
    stroke(5,h*.5,w-3,h*.44,2.6,"#595039");
    for(let i=0;i<41;i++){
      const along=.10+i*.0205;
      for(const side of [-1,1]){
        const x=along*w, y=h*(.50-.06*along);
        const reach=(1-along)*(.54+rng()*.47);
        const tipX=x+(.12+reach*.16)*w, tipY=y+side*h*reach*.41;
        stroke(x,y,tipX,tipY,.9,"#29483e");
        for(let leaf=0;leaf<10;leaf++){
          const t=(leaf+.4)/10;
          const px=x+(tipX-x)*t, py=y+(tipY-y)*t;
          const length=(1-t*.56)*(.018+rng()*.019)*w;
          const shades=["#365851","#4d695b","#2b473d","#75897c"];
          const rgb=shades[Math.floor(rng()*shades.length)];
          stroke(px,py,px+length*.8,py+side*length,.7+rng()*.72,rgb);
          stroke(px,py,px+length*.83,py-side*length*.6,.60+rng()*.55,rgb);

        }
      }
    }
  });
  const branches=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),
    new THREE.MeshStandardMaterial({map:sprig,alphaTest:.32,side:THREE.DoubleSide,roughness:.94}),branchRows.length);
  branchRows.forEach(([x,y,z,length,width,yaw,tilt],i)=>{
    dummy.position.set(x,y,z);dummy.rotation.set(-Math.PI/2+tilt,yaw,0,"YXZ");dummy.scale.set(length,width,1);
    dummy.updateMatrix();branches.setMatrixAt(i,dummy.matrix);
  });
  branches.receiveShadow=true;scene.add(branches);
  const reeds=[];
  for(let i=0;i<53;i++) {
    const z=-12+random()*67,x=shore(z)+1.1+random()*1.65;
    if(Math.abs(z-dock.center)<2.1 || (z<7 && x>-8.1))continue;
    for(let stem=0;stem<5;stem++)reeds.push([x+(random()-.5)*.32,z+(random()-.5)*.29,.14+random()*.44,random()*Math.PI*2]);
  }
  const reedGeometry=new THREE.BufferGeometry();
  reedGeometry.setAttribute("position",new THREE.Float32BufferAttribute([-.014,0,0,.016,0,0,.025,.51,0,.016,0,0,.038,1,0,.025,.51,0],3));
  reedGeometry.computeVertexNormals();
  const reedsMesh=new THREE.InstancedMesh(reedGeometry,new THREE.MeshStandardMaterial({
    color:0x867c6f,side:THREE.DoubleSide,roughness:1
  }),reeds.length);
  reeds.forEach(([x,z,h,angle],index)=>{
    dummy.position.set(x,landHeight(x,z),z);dummy.scale.set(Math.max(.64,h*1.9),h,1);
    dummy.rotation.set((index%3-1)*.24,angle,0);dummy.updateMatrix();reedsMesh.setMatrixAt(index,dummy.matrix);
  });
  scene.add(reedsMesh);
  const snowPositions = new Float32Array(84*3);
  const starts=Array.from({length:84},()=>[random()*70-30,random()*9,random()*75-36,random()]);
  const snowGeometry=new THREE.BufferGeometry();
  snowGeometry.setAttribute("position",new THREE.BufferAttribute(snowPositions,3));
  const snow=new THREE.Points(snowGeometry,new THREE.PointsMaterial({
    color:0xc4d1df,size:.025,transparent:true,opacity:.52,depthWrite:false
  }));
  snow.frustumCulled=false;
  scene.add(snow);
  function updateSnow(time){
    if(!snow.visible)return;
    starts.forEach(([x,y,z,phase],i)=>{
      snowPositions[i*3]=x+Math.sin(time*.48+phase*17)*.6;
      snowPositions[i*3+1]=(y+1800-time*(.37+phase*.36))%9;
      snowPositions[i*3+2]=z+Math.sin(time*.08+y)*.7;
    });
    snowGeometry.attributes.position.needsUpdate=true;
  }
  const lakeside=buildLakeside(scene,material,colors,path,shore,landHeight);
  const reedGold=new THREE.Color(0xa48967),reedGreen=new THREE.Color(0x657f54);
  function updateClimate(climate,sunDirection,moonDirection){
    const {daylight,twilight,dawn,wind,snow:cover,warmth,autumn}=climate;
    colors.season.value=climate.season;
    colors.day.value=daylight;colors.dusk.value=twilight;colors.wind.value=wind;
    colors.dawn.value=dawn;colors.autumn.value=autumn;
    colors.skyLight.value.copy(sunDirection);
    colors.moonLight.value.copy(moonDirection);
    starsMesh.material.opacity=Math.pow(1-daylight,2)*.84;
    starsMesh.visible=starsMesh.material.opacity>.025;
    seasonSnow.value=cover;seasonGreen.value=(1-cover)*(.80-autumn*.44);
    pineSnow.visible=cover>.075;pineSnow.material.opacity=.92*cover;
    snow.visible=cover>.41;snow.material.opacity=cover*.60;
    reedsMesh.material.color.copy(reedGold).lerp(reedGreen,Math.min(1,warmth*4)*(1-autumn));
    bankTrees.update(climate);
    lakeside(climate);
    bankFerns.visible=cover<.62;
  }
  return {water:lake.material.uniforms.time, shore, landHeight, dock, onDock, clickable:[tube], updateSnow, updateClimate};
}
