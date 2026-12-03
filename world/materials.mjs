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

export function worldMaterials() {
  const grain = wood();
  const stoneMap = stone();
  const timber = (color) => new THREE.MeshStandardMaterial({map:grain,color,roughness:.93});
  const plain = (color) => new THREE.MeshStandardMaterial({color,roughness:.88});
  return {
    wall:timber("#b18562"), trim:timber("#583927"), door:timber("#936042"),
    floor:timber("#c69c75"), ceiling:timber("#927451"), shelf:timber("#77472b"),
    stone:[0xb5a294,0x978b84,0x796e68,0xc4ad94].map(color=>new THREE.MeshStandardMaterial({map:stoneMap,color,roughness:1})),
    iron:plain(0x38302b), slate:plain(0x3b4356), snow:plain(0xa1aebd), earth:plain(0x3e4547), path:plain(0x646463),
    pine:plain(0x1e3c42), glass:new THREE.MeshBasicMaterial({color:0x879baf,opacity:.13,transparent:true,depthWrite:false,side:THREE.DoubleSide}),
    glow:new THREE.MeshBasicMaterial({color:0xffb664}), paper:plain(0xdeccb3)
  };
}
