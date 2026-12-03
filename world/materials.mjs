import * as THREE from "./vendor/three.module.js";

export function randomSource(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function paintedTexture(width, height, paint) {
  const source = document.createElement("canvas");
  source.width = width;
  source.height = height;
  paint(source.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(source);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function wood() {
  const random = randomSource(27);
  return paintedTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = "#a28060";
    ctx.fillRect(0, 0, w, h);
    for(let y = 0; y < h; y++) {
      const tone = Math.round(134 + 27 * random() + 12 * Math.sin(y / 14));
      ctx.fillStyle = `rgb(${tone+18},${tone-12},${tone-36})`;
      ctx.fillRect(0, y, w, 1);
    }
    for (let index = 0; index < 190; index++) {
      const x = random()*w, y = random()*h;
      ctx.strokeStyle = random()>.28 ? "#4935224d" : "#eedcc25c";
      ctx.lineWidth = .45 + random()*1.6;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.bezierCurveTo(x+38,y-3,x+91,y+3,x+150+random()*180,y);
      ctx.stroke();
    }
    for (const [x,y,width] of [[103,69,18],[382,169,24],[217,226,10]]) {
      for (let radius=1;radius<6;radius++) {
        ctx.strokeStyle = "#40241746";
        ctx.beginPath();
        ctx.ellipse(x,y,width*radius/6,radius*.54,.02,0,2*Math.PI);
        ctx.stroke();
      }
    }
  });
}

function stone() {
  const random = randomSource(921);
  return paintedTexture(192, 192, (ctx,w,h) => {
    ctx.fillStyle = "#998e81";
    ctx.fillRect(0,0,w,h);
    for(let n=0;n<4300;n++){
      ctx.fillStyle=random()>.45 ? "#b5ad9f42" : "#544c4563";
      ctx.fillRect(random()*w,random()*h,1+random()*6,1+random()*4);
    }
  });
}

const surfaceLoader=new THREE.TextureLoader();

async function surface(name,fallback,tileMeters,params={}) {
  const {normalScale=.8,...rest}=params;
  const material=new THREE.MeshStandardMaterial({map:fallback,roughness:.9,...rest});
  material.userData.tileMeters=tileMeters;
  try{
    const load=(kind)=>surfaceLoader.loadAsync(new URL(`textures/${name}-${kind}.webp`,import.meta.url).href);
    const [color,normal]=await Promise.all([load("diff"),load("nor_gl")]);
    color.colorSpace=THREE.SRGBColorSpace;
    for(const texture of [color,normal]){
      texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
      texture.anisotropy=4;
    }
    material.map=color;
    material.normalMap=normal;
    material.normalScale.setScalar(normalScale);
    material.needsUpdate=true;
  }catch(error){console.info("Using local material for "+name,error);}
  return material;
}

export async function worldMaterials() {
  const grain = wood();
  const stoneMap = stone();
  const [boards,floor,rock,slates,ground]=await Promise.all([
    surface("boards",grain,2.2,{color:0xe4c5a4,normalScale:.72}),
    surface("floor",grain,2.5,{color:0xcba786,roughness:.81,normalScale:.64}),
    surface("rock",stoneMap,1.1,{color:0xc4b3a8,normalScale:.91}),
    surface("slates",stoneMap,2.4,{color:0x97a2b6,roughness:.88,normalScale:.67}),
    surface("ground",stoneMap,2.3,{color:0xb1bac5,normalScale:.48,vertexColors:true})
  ]);
  const deepStone=[0xb1a49b,0xa09c9e,0x898486,0xc5b7ad].map(color=>{
    const stone=rock.clone();stone.color.set(color);stone.userData.bevel=.047;return stone;
  });
  const timberTrim=floor.clone();timberTrim.color.set(0x896650);timberTrim.userData.tileMeters=1.9;
  const woodShelf=floor.clone();woodShelf.color.set(0x9c765f);woodShelf.userData.tileMeters=1.65;
  const timber = (color) => new THREE.MeshStandardMaterial({map:grain,color,roughness:.93});
  const plain = (color) => new THREE.MeshStandardMaterial({color,roughness:.88});
  return {
    wall:boards, trim:timberTrim, door:timber("#99775d"),
    floor, ceiling:floor, shelf:woodShelf, ground,
    stone:deepStone, iron:plain(0x38302b), slate:slates, snow:plain(0xb0bdcd), earth:rock,
    pine:plain(0x1e3c42), glass:new THREE.MeshBasicMaterial({color:0x879baf,opacity:.13,transparent:true,depthWrite:false,side:THREE.DoubleSide}),
    glow:new THREE.MeshBasicMaterial({color:0xffb664}), paper:plain(0xdeccb3)
  };
}
