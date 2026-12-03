import * as THREE from "./vendor/three.module.js";
import {paintedTexture} from "./materials.mjs?v=timber";

const research = [
  {label:"引力透镜", href:"projects/lens/", image:"assets/einstein-ring.webp",
   meta:"星系与爱因斯坦环", books:[{title:"操作模拟器",href:"works/lens/index.html"}]},
  {label:"Si–LN 时空光子计算", href:"projects/siln/", image:"assets/previews/siln.webp",
   meta:"硅的空间连接 · 铌酸锂的时域控制", books:[{title:"极点模型与验证脚本",href:"works/siln/pole-jacobian.zip",download:true}]},
  {label:"金刚石–GaN 异质集成", href:"projects/diamond-gan/", image:"works/diamond-gan/model.webp",
   meta:"图形化 · 播种 · 生长", books:[{title:"剪滞模型与扫描数据",href:"works/diamond-gan/shear-lag.zip",download:true}]},
  {label:"纯薄膜铌酸锂光学神经网络", href:"projects/tfln/", image:"assets/previews/tfln.webp",
   meta:"从单耦合到级联二阶非线性", books:[{title:"单耦合等效性检验源码",href:"works/tfln/coupling-audit.zip",download:true}]}
];

function drawing(index) {
  return paintedTexture(448,352,(ctx,w,h)=>{
    ctx.fillStyle=["#263644","#b9a985","#363c3e","#b5a88e"][index];
    ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=index%2?"#5d555055":"#d3c5a932";
    for(let x=24;x<w;x+=20){ctx.beginPath();ctx.moveTo(x,20);ctx.lineTo(x,h-20);ctx.stroke();}
    for(let y=24;y<h;y+=20){ctx.beginPath();ctx.moveTo(20,y);ctx.lineTo(w-20,y);ctx.stroke();}
    ctx.strokeStyle=index%2?"#593d33":"#e8ba83";
    ctx.lineWidth=2;
    ctx.strokeRect(14,14,w-28,h-28);
    if(index===0){
      for(let i=0;i<5;i++){
        ctx.beginPath();ctx.ellipse(w*.5,h*.5,67+i*8,55+i*7,-.32,i*.42,i*.42+4.6);ctx.stroke();
      }
      for(const [x,y] of [[43,75],[65,144],[132,89],[324,148],[342,265],[118,238],[286,55],[390,83],[120,306],[238,277]]){
        ctx.fillStyle="#f6daa5";ctx.fillRect(x,y,3,3);
      }
    }else if(index===2){
      for(let y=0;y<7;y++)for(let x=0;x<11;x++){
        ctx.beginPath();ctx.arc(48+x*35,65+y*36+(x%2)*8,6+x%3,0,Math.PI*2);ctx.stroke();
      }
    }else{
      for(let i=0;i<6;i++){
        ctx.beginPath();ctx.moveTo(47,68+i*39);ctx.bezierCurveTo(119,75+i*28,163,236-i*28,211,233-i*30);
        ctx.bezierCurveTo(281,232-i*30,310,64+i*36,394,68+i*39);ctx.stroke();
      }
      for(const x of [153,273]){ctx.beginPath();ctx.ellipse(x,176,37,48,-.25,0,Math.PI*2);ctx.stroke();}
    }
  });
}

export function buildDesk(room, material, box, solid) {
  const desk=new THREE.Group();
  desk.position.set(-5.51,.24,-.85);
  room.add(desk);
  const add=(mat,w,h,d,x,y,z)=>box(desk,mat,w,h,d,x,y,z);
  const brass=new THREE.MeshStandardMaterial({color:0x9a7650,metalness:.66,roughness:.34});
  const glass=new THREE.MeshStandardMaterial({color:0x7fa9b5,metalness:.47,roughness:.18,emissive:0x2e5c69,emissiveIntensity:.18});
  const linen=new THREE.MeshStandardMaterial({color:0x353e3b,roughness:.96});
  const top=add(material.shelf,1.37,.10,3.55,0,.84,0);
  const targets=[top];
  top.userData={kind:"research",label:"科研工作台",meta:"窗边的手稿与仪器",books:research.map(item=>({...item,title:item.label}))};
  add(material.trim,1.22,.042,3.43,0,.766,0);
  add(linen,1.03,.014,2.63,.06,.898,-.16);
  for(const x of [-.53,.53])for(const z of [-1.58,1.58]){
    add(material.trim,.19,.67,.18,x,.38,z);
    add(material.shelf,.23,.07,.23,x,.09,z);
    add(brass,.20,.024,.19,x,.16,z);
  }
  for(const z of [-1.25,1.25]){
    add(material.door,1.18,.21,.64,0,.62,z);
    add(material.trim,.035,.21,.60,.61,.63,z);
    add(brass,.08,.053,.21,.649,.651,z);
  }
  add(material.trim,.095,.11,3.12,-.50,.27,0);
  solid(-6.20,-4.77,-2.64,.94);

  function rod(mat,a,b,r0,r1=r0){
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b);
    const axis=to.clone().sub(from);
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,axis.length(),16),mat);
    mesh.position.copy(from).lerp(to,.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
    desk.add(mesh);mesh.castShadow=true;
    return mesh;
  }

  rod(brass,[-.42,.90,1.33],[-.42,.963,1.33],.20,.17);
  rod(brass,[-.42,.96,1.33],[-.45,1.58,1.27],.035);
  rod(brass,[-.45,1.58,1.27],[-.16,1.70,1.15],.032);
  const lampColors=new THREE.MeshStandardMaterial({color:0x4d6b5b,roughness:.38,metalness:.35});
  const shade=rod(lampColors,[-.16,1.43,1.15],[-.16,1.70,1.15],.246,.072);
  shade.material.side=THREE.DoubleSide;
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.067,14,10),new THREE.MeshBasicMaterial({color:0xffd39b}));
  bulb.position.set(-.16,1.438,1.15);desk.add(bulb);
  const lamp=new THREE.PointLight(0xffc78a,7,4.25,2);
  lamp.position.set(-.12,1.395,1.14);desk.add(lamp);

  research.forEach((item,index)=>{
    const z=[-1.02,-.335,.32,.92][index];
    const x=[0,.21,-.19,.22][index];
    const cover=new THREE.MeshStandardMaterial({map:drawing(index),roughness:.89});
    const support=add(index%2?material.door:material.trim,.54,.028,.51,x,.917,z);
    support.rotation.y=.16*(index-1.6);
    const folio=new THREE.Mesh(new THREE.PlaneGeometry(.46,.44),cover);
    folio.position.set(x,.934,z);folio.rotation.set(-Math.PI/2,0,Math.PI/2+support.rotation.y);
    folio.receiveShadow=true;desk.add(folio);
    folio.userData=support.userData={kind:"research",...item};
    targets.push(folio,support);
  });
  const instrument=rod(brass,[-.26,.94,-1.27],[-.26,1.23,-1.27],.13,.085);
  rod(brass,[-.27,1.20,-1.28],[.13,1.43,-1.42],.086,.101);
  const optic=rod(glass,[.127,1.43,-1.42],[.157,1.447,-1.43],.079);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.106,.014,9,32),brass);
  ring.position.set(.151,1.44,-1.425);
  ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(.40,.23,-.14).normalize());
  desk.add(ring);
  optic.userData=instrument.userData={kind:"research",...research[0]};targets.push(instrument,optic);
  const sample=add(glass,.18,.058,.17,-.40,.975,.37);
  sample.rotation.y=.19;sample.userData={kind:"research",...research[2]};targets.push(sample);
  return targets;
}
