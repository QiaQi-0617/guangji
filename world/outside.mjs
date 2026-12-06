import {stairwell} from "./cellar.mjs";
import * as THREE from "./vendor/three.module.js";
import {paintedTexture, randomSource} from "./materials.mjs?v=timber";

import {buildBankTrees} from "./trees.mjs?v=cedar";

const skyVertex = `
  varying vec3 direction;
  void main() {
    direction=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
const skyFragment = `
  uniform float day;
  uniform float dusk;
  uniform vec3 skyLight;
  varying vec3 direction;
  float hash(vec2 p){
    return fract(sin(dot(p,vec2(124.1,317.7)))*43758.54);
  }
  float softNoise(vec2 p){
    vec2 cell=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(cell),hash(cell+vec2(1.,0.)),f.x),mix(hash(cell+vec2(0.,1.)),hash(cell+vec2(1.,1.)),f.x),f.y);
  }
  void main() {
    vec3 d=normalize(direction);
    vec3 zenith=mix(vec3(.018,.034,.077),vec3(.098,.270,.54),day);
    vec3 horizon=mix(vec3(.102,.156,.252),vec3(.60,.73,.82),day);
    float highlight=max(0.,dot(d,skyLight));
    float warm=pow(highlight,9.)*exp(-abs(d.y-.025)*7.)*dusk;
    vec3 color=mix(horizon,zenith,smoothstep(-.04,.76,d.y));
    color+=warm*vec3(.42,.19,.081);
    color+=pow(highlight,60.)*mix(vec3(.042,.064,.118),vec3(.29,.19,.08),max(day,dusk));
    color+=smoothstep(.99978,.99994,highlight)*mix(vec3(.56,.72,.89),vec3(1.,.83,.55),max(day,dusk));
    float haze=exp(-abs(d.y-.037-.012*sin(d.x*8.+d.z*4.3))*48.);
    color+=haze*vec3(.038,.048,.059)*(.5+warm);
    vec2 cloudUV=vec2(atan(d.x,-d.z)*3.9,d.y*31.);
    float cloud=softNoise(cloudUV)+.40*softNoise(cloudUV*2.1)+.16*softNoise(cloudUV*5.);
    float wisps=smoothstep(.76,1.24,cloud)*smoothstep(.025,.10,d.y)*(1.-smoothstep(.22,.44,d.y));
    color+=wisps*(vec3(.020,.029,.046)+warm*vec3(.27,.098,.029)+day*.038);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }
`;

const waterVertex = `
  varying vec3 lakePoint;
  void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    lakePoint=world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;
const waterFragment = `
  uniform float time;
  uniform float day;
  uniform float dusk;
  uniform float wind;
  uniform vec3 skyLight;
  varying vec3 lakePoint;
  void main(){
    vec2 p=lakePoint.xz;
    vec3 look=normalize(lakePoint-cameraPosition);
    float distant=1.-exp(-.009*distance(lakePoint,cameraPosition));
    float beach=-10.4+sin(p.y*.055)*1.6+sin(p.y*.13)*.66+.29*sin(p.y*.41)+.13*cos(p.y*.91);
    float offshore=max(0.,beach+.30-p.x);
    float phase=time*(.68+wind*.72);
    float wave=.49*sin(.7*p.x+.19*p.y+phase*.52)+.35*sin(.22*p.x-.36*p.y-phase*.44);
    float film=.4*sin(3.6*p.x-.23*p.y+phase*.81)+.4*sin(1.23*p.x+.6*p.y-phase*.51);
    float gloss=pow(clamp(.44+wave*.34+film*.16,0.,1.),3.);
    float horizon=pow(max(0.,1.-abs(look.y)),8.);
    float beam=pow(max(0.,dot(normalize(look.xz),normalize(skyLight.xz))),24.);
    vec3 deep=mix(vec3(.016,.031,.054),vec3(.055,.165,.198),day);
    vec3 farColor=mix(vec3(.099,.149,.226),vec3(.256,.423,.499),day);
    vec3 water=mix(deep,farColor,horizon*.90);
    float shoal=exp(-max(0.,offshore)*.51)*(1.-horizon*.81);
    vec3 pebbleColor=mix(vec3(.060,.064,.066),vec3(.135,.185,.156),day);
    water=mix(water,pebbleColor,shoal*(.66+.15*wave));
    water+=gloss*mix(vec3(.033,.050,.074),vec3(.14,.23,.27),day)*(1.-distant*.71);
    water+=beam*gloss*mix(vec3(.055,.081,.126),vec3(.52,.23,.092),dusk)*(.38+.62*horizon);
    float edge=exp(-abs(offshore-.11-.14*sin(phase*1.25+p.y*.43))*9.);
    water+=edge*(.018+.024*day)*(.48+.52*sin(p.y*2.4+phase));
    gl_FragColor=vec4(water,1.);
    #include <colorspace_fragment>
  }
`;

export function buildOutside(scene, material, solid) {
  const random = randomSource(3835);
  const colors={
    day:{value:0},dusk:{value:0},wind:{value:.4},
    skyLight:{value:new THREE.Vector3(-.58,.06,-.81)}
  };
  const seasonSnow={value:1}, seasonGreen={value:0};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420,24,12),new THREE.ShaderMaterial({
    vertexShader:skyVertex,fragmentShader:skyFragment,side:THREE.BackSide,depthWrite:false,uniforms:colors
  }));
  sky.renderOrder=-2;
  scene.add(sky);
  const stars = [];
  for (let n=0;n<315;n++) {
    const a=random()*Math.PI*2;
    const y=.07+random()*.91;
    const r=Math.sqrt(1-y*y);
    stars.push(360*r*Math.cos(a),360*y,360*r*Math.sin(a));
  }
  const starGeometry=new THREE.BufferGeometry();
  starGeometry.setAttribute("position",new THREE.Float32BufferAttribute(stars,3));
  const starsMesh=new THREE.Points(starGeometry,new THREE.PointsMaterial({
    color:0xaebed6,size:1.02,sizeAttenuation:true,transparent:true,opacity:.75,depthWrite:false,fog:false
  }));
  scene.add(starsMesh);

  const lake = new THREE.Mesh(new THREE.PlaneGeometry(370,500),new THREE.ShaderMaterial({
    vertexShader:waterVertex,fragmentShader:waterFragment,uniforms:{...colors,time:{value:0}}
  }));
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
    shader.vertexShader=shader.vertexShader
      .replace("#include <common>","#include <common>\n attribute float winterCover; attribute float wetBank; varying vec2 bankCover; varying vec2 bankPosition;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\n bankCover=vec2(winterCover,wetBank); bankPosition=position.xz;");
    shader.fragmentShader=shader.fragmentShader
      .replace("#include <common>","#include <common>\n varying vec2 bankCover; varying vec2 bankPosition; uniform float seasonSnow; uniform float seasonGreen;")
      .replace("#include <color_fragment>",`#include <color_fragment>
        if(bankPosition.x > ${stairwell.left} && bankPosition.x < ${stairwell.right} &&
          bankPosition.y > ${stairwell.back} && bankPosition.y < ${stairwell.front}) discard;
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.83,.95,.52)+vec3(.035,.057,.013),seasonGreen*.72);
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
    dummy.position.set(x,landHeight(x,z)+r*.23,z);dummy.scale.set(r*(.75+random()),r*.55,r);
    dummy.rotation.set(random(),random()*5,random());dummy.updateMatrix();
    stones.setMatrixAt(n,dummy.matrix);stones.setColorAt(n,tints[n%3]);
  }
  stones.castShadow=true;stones.receiveShadow=true;
  scene.add(stones);

  const mountains=[];
  for(let layer=0;layer<3;layer++){
    const vertices=[], faces=[];
    for(let n=0;n<=52;n++){
      const angle=2.68+n/52*3.52;
      const radius=115+layer*65;
      const peak=5+layer*4+random()*2.1+9*Math.sin(n*.26+layer*.4)**2+8*Math.sin(n*.13+layer*.7)**2;
      vertices.push(radius*Math.cos(angle),-1,radius*Math.sin(angle)-44);
      const blend=THREE.MathUtils.smoothstep(Math.min(n,52-n),0,6);
      vertices.push((radius+7)*Math.cos(angle),-1+(1+peak)*blend,(radius+7)*Math.sin(angle)-44);
      if(n>0)faces.push(n*2-2,n*2,n*2-1,n*2-1,n*2,n*2+1);
    }
    const ridges=new THREE.BufferGeometry();
    ridges.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));ridges.setIndex(faces);ridges.computeVertexNormals();
    const ridge=new THREE.Mesh(ridges,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,fog:false}));
    ridge.userData.layer=layer;scene.add(ridge);mountains.push(ridge);
  }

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
  const crown=new THREE.ConeGeometry(1,1,12,3);
  const crownPoints=crown.attributes.position;
  for(let i=0;i<crownPoints.count;i++){
    const angle=Math.atan2(crownPoints.getZ(i),crownPoints.getX(i));
    const reach=.82+.15*Math.cos(angle*6);
    crownPoints.setX(i,crownPoints.getX(i)*reach);crownPoints.setZ(i,crownPoints.getZ(i)*reach);
  }
  crown.computeVertexNormals();
  forestMesh(crown,material.pine,foliage);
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
  const nightRidges=[0x182435,0x233348,0x36465b].map(n=>new THREE.Color(n));
  const dayRidges=[0x436172,0x627d91,0x8e9daf].map(n=>new THREE.Color(n));
  const reedGold=new THREE.Color(0xa48967),reedGreen=new THREE.Color(0x657f54);
  function updateClimate(climate,lightDirection){
    const {daylight,twilight,wind,snow:cover,warmth,autumn}=climate;
    colors.day.value=daylight;colors.dusk.value=twilight;colors.wind.value=wind;
    colors.skyLight.value.copy(lightDirection);
    starsMesh.material.opacity=Math.pow(1-daylight,2)*.84;
    starsMesh.visible=starsMesh.material.opacity>.025;
    seasonSnow.value=cover;seasonGreen.value=(1-cover)*(.80-autumn*.44);
    pineSnow.visible=cover>.075;pineSnow.material.opacity=.92*cover;
    snow.visible=cover>.41;snow.material.opacity=cover*.60;
    reedsMesh.material.color.copy(reedGold).lerp(reedGreen,Math.min(1,warmth*4)*(1-autumn));
    mountains.forEach(({material},index)=>material.color.copy(nightRidges[index]).lerp(dayRidges[index],daylight));
    bankTrees.update(climate);
  }
  return {water:lake.material.uniforms.time, shore, landHeight, dock, onDock, clickable:[tube], updateSnow, updateClimate};
}
