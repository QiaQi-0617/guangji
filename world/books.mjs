import * as THREE from "./vendor/three.module.js";
import {RoundedBoxGeometry} from "./vendor/RoundedBoxGeometry.js";
import {paintedTexture, randomSource} from "./materials.mjs?v=timber";

const palettes=["#583446","#273d53","#575036","#605039","#344f46","#534459","#754638"];
const sharedBox=new THREE.BoxGeometry(1,1,1);

function grain(ctx,width,height,base,seed){
  const random=randomSource(seed);
  ctx.fillStyle=base;ctx.fillRect(0,0,width,height);
  for(let n=0;n<width*height*.12;n++){
    const a=random()*.16;
    ctx.fillStyle=n%2===0?`rgba(12,7,8,${a})`:`rgba(240,189,126,${a})`;
    ctx.fillRect(random()*width,random()*height,1+random()*2,1+random()*3);
  }
  const shade=ctx.createLinearGradient(0,0,width,1);
  shade.addColorStop(0,"#0a080dc0");
  shade.addColorStop(.20,"#180f102b");
  shade.addColorStop(.46,"#d9a37238");
  shade.addColorStop(.73,"#18121717");
  shade.addColorStop(1,"#100b14bc");
  ctx.fillStyle=shade;ctx.fillRect(0,0,width,height);
}

function emblem(ctx,x,y,r,id){
  const gold="#d8b477";
  ctx.save();ctx.translate(x,y);ctx.strokeStyle=gold;ctx.fillStyle=gold;
  ctx.lineWidth=1.25;
  const circle=(cx,cy,radius)=>{
    ctx.beginPath();ctx.arc(cx,cy,radius,0,2*Math.PI);ctx.stroke();
  };
  circle(0,0,r);circle(0,0,r*.72);
  const n=5+(id%4), theta=id*.18;
  for(let i=0;i<n;i++){
    const angle=theta+i*2*Math.PI/n;
    const next=angle+4*Math.PI/n;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle)*r*.72,Math.sin(angle)*r*.72);
    ctx.lineTo(Math.cos(next)*r*.72,Math.sin(next)*r*.72);
    ctx.stroke();
    circle(Math.cos(angle)*r*.86,Math.sin(angle)*r*.86,r*.034);
  }
  ctx.beginPath();ctx.ellipse(0,0,r*.23,r*.07,theta,0,Math.PI*2);ctx.fill();
  ctx.restore();
}

const pageEdge=paintedTexture(256,256,(ctx,w,h)=>{
  const random=randomSource(63);ctx.fillStyle="#caab82";ctx.fillRect(0,0,w,h);
  for(let y=1;y<h;y++){
    ctx.fillStyle=random()>.68?"#422f22a0":random()>.38?"#9f7d5a4c":"#fbefdb86";
    ctx.fillRect(0,y,w,.65+random()*.55);
  }
  const wear=ctx.createLinearGradient(0,0,w,0);
  wear.addColorStop(0,"#60472e7d");wear.addColorStop(.45,"#e7d0b638");wear.addColorStop(1,"#4a2c1873");
  ctx.fillStyle=wear;ctx.fillRect(0,0,w,h);
});
const paper=new THREE.MeshStandardMaterial({map:pageEdge,roughness:.85});
const metal=new THREE.MeshStandardMaterial({color:0xad8651,metalness:.41,roughness:.47});

export function makeTome(course,index) {
  const group=new THREE.Group();
  const color=palettes[index%palettes.length];
  const w=.38+(index%3)*.026, h=.655+(index%4)*.025, depth=.54+(index%3)*.025;
  const spineMap=paintedTexture(216,560,(ctx,width,height)=>{
    grain(ctx,width,height,color,index+14);
    ctx.strokeStyle="#dcb77a98";
    ctx.lineWidth=2;ctx.strokeRect(18,16,width-36,height-32);
    ctx.lineWidth=1;ctx.strokeRect(25,23,width-50,height-46);
    for(const place of [42,123,427,510]){
      ctx.strokeStyle="#c4a47e9e";ctx.strokeRect(27,place,width-54,4);
      ctx.strokeStyle="#1a1118a5";ctx.strokeRect(27,place+6,width-54,3);
    }
    emblem(ctx,width/2,83,25,index);
    emblem(ctx,width/2,470,19,index+1);
    const letters=[...course.title.replace(/（(上|下)）/g,"$1").replace(/\s/g,"")];
    const size=Math.min(42,Math.floor(275/letters.length));
    ctx.fillStyle="#ffe4a9";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.shadowColor="#140815";ctx.shadowOffsetY=2;ctx.shadowBlur=2;
    ctx.font=`500 ${size}px "Folio Serif","Songti SC","PingFang SC",serif`;
    letters.forEach((letter,i)=>ctx.fillText(letter,width/2,278+(i-(letters.length-1)/2)*size*.96));
  });
  const coverMap=paintedTexture(280,360,(ctx,width,height)=>{
    grain(ctx,width,height,color,74+index);
    ctx.strokeStyle="#c7a878ba";ctx.lineWidth=2;
    ctx.strokeRect(15,15,width-30,height-30);ctx.strokeRect(23,23,width-46,height-46);
    emblem(ctx,width/2,height/2,67,index);
  });
  const binding=new THREE.MeshStandardMaterial({map:coverMap,color:0xcbb79e,roughness:.73,bumpMap:coverMap,bumpScale:.008});
  const spineMaterial=new THREE.MeshStandardMaterial({map:spineMap,roughness:.58,bumpMap:spineMap,bumpScale:.012,emissive:0x81564c,emissiveIntensity:.025});
  function centered(material,geo,x=0,y=0,z=0){
    const part=new THREE.Mesh(geo,material);part.position.set(x,y,z);
    group.add(part);return part;
  }
  centered(paper,new RoundedBoxGeometry(w*.84,h*.94,depth*.97,1,.022),0,0,-.017);
  for(const side of [-1,1]){
    const cover=centered(binding,new RoundedBoxGeometry(depth+.025,h+.018,.030,1,.012),side*w*.48,0,-.007);
    cover.rotation.y=side*Math.PI/2;
    for (const y of [-h*.46,h*.46]){
      const clasp=centered(metal,sharedBox,side*w*.48,y,-depth*.44);
      clasp.scale.set(.037,.055,.082);
    }
  }
  // Separate rounded spine component doubles as the precise picking surface.
  const spine=centered(spineMaterial,new RoundedBoxGeometry(w+.023,h+.025,.081,2,.032),0,0,depth*.48);
  for(const y of [h*.37,-h*.37]){
    const band=centered(binding,new RoundedBoxGeometry(w+.031,.023,.085,1,.008),0,y,depth*.48+.004);
    band.receiveShadow=true;
  }
  spine.userData={kind:"book",label:course.title,href:course.href,meta:course.meta,books:course.books,tome:group,ink:spineMaterial};
  return {group,spine,height:h};
}
