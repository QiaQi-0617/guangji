import * as THREE from "./vendor/three.module.js";
import {paintedTexture,randomSource} from "./materials.mjs?v=timber";

export function buildBankTrees(scene, heightAt, solid) {
  const random=randomSource(29017);
  const bark=paintedTexture(160,256,(ctx,w,h)=>{
    ctx.fillStyle="#796e61";ctx.fillRect(0,0,w,h);
    for(let i=0;i<210;i++){
      const x=random()*w,y=random()*h;
      ctx.strokeStyle=i%3===0?"#36292791":"#b9a58a63";
      ctx.lineWidth=.5+random()*2.2;ctx.beginPath();ctx.moveTo(x,y);
      ctx.bezierCurveTo(x-3,y+11,x+5,y+18,x-1,y+32+random()*54);ctx.stroke();
    }
    for(let i=0;i<60;i++){
      ctx.fillStyle="#3e3635a7";ctx.fillRect(random()*w,random()*h,4+random()*24,1+random()*3);
    }
  });
  const leaf=paintedTexture(128,128,(ctx,w)=>{
    for(let i=0;i<70;i++){
      const x=(random()-.5)*98,y=(random()-.5)*110;
      if((x/47)**2+(y/57)**2>1)continue;
      ctx.save();ctx.translate(w/2+x,w/2+y);ctx.rotate((random()-.5)*3);
      ctx.fillStyle=i%4===0?"#dfc49b":i%3===0?"#92ad90":"#b5bb9b";
      ctx.beginPath();ctx.ellipse(0,0,2.2+random()*3.6,4.0+random()*5.0,0,0,Math.PI*2);ctx.fill();
      ctx.restore();
    }
  });
  const wood=new THREE.MeshStandardMaterial({map:bark,bumpMap:bark,bumpScale:.062,roughness:.99});
  const crownMaterial=new THREE.MeshStandardMaterial({map:leaf,alphaTest:.36,side:THREE.DoubleSide,roughness:.89,
    emissive:0x904e23,emissiveIntensity:.17});
  const blossomMaterial=new THREE.MeshStandardMaterial({color:0xf4c5c8,roughness:.77,emissive:0x723f32,emissiveIntensity:.18});
  const joints=[], crowns=[], flowers=[], groundLeaves=[];
  function twig(from,to,radius){
    const axis=to.clone().sub(from);
    joints.push({position:from.clone().lerp(to,.5),rotation:new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.clone().normalize()),
      scale:new THREE.Vector3(radius,axis.length(),radius)});
  }
  const trunkPos=[],trunkUV=[],trunkFaces=[];
  function growTrunk(at,h){
    const rings=22,sides=13;
    for(let j=0;j<=rings;j++){
      const f=j/rings;
      const center=at(f),r=h*(.047*(1-f)+.004+.027*Math.exp(-21*f));
      const start=trunkPos.length/3;
      for(let k=0;k<=sides;k++){
        const a=k*Math.PI*2/sides;
        const extend=r*(1+.079*Math.cos(a*5+f*7)+.16*Math.exp(-f*5)*Math.sin(a*4));
        trunkPos.push(center.x+extend*Math.cos(a),center.y-.085*(1-f),center.z+extend*Math.sin(a));
        trunkUV.push(k/sides,f*h*.54);
        if(k&&j){
          const q=start+k;
          trunkFaces.push(q-sides-2,q-1,q,q-sides-2,q,q-sides-1);
        }
      }
    }
  }
  bark.wrapT=THREE.RepeatWrapping;
  const trees=[
    [-7.78,15.25,4.9],[-8.25,27.0,4.3],[-5.8,33.3,4.1],
    [5.2,12.4,5.6],[8.1,15.3,6.0],[-9.72,-1.9,4.8],
    [-9.62,-5.2,4.3],[8.6,-9.7,5.15],[10.5,-12.9,6.2]
  ];
  trees.forEach(([x,z,h],index)=>{
    const base=new THREE.Vector3(x,heightAt(x,z),z);
    const byWindow=x<0&&z>-6.3&&z<6.3;
    const drift=new THREE.Vector3((random()-.5)*1.1,0,(random()-.5)*.8);
    const at=(f)=>base.clone().addScaledVector(drift,f*f).add(new THREE.Vector3(
      (byWindow?-.12:.23)*Math.sin(f*6.4)+.13*f,h*f,.18*Math.sin(f*5.2)));
    growTrunk(at,h);
    for(let i=0;i<43;i++){
      const angle=random()*Math.PI*2, spread=.28+Math.sqrt(random())*h*.39;
      const sx=x+Math.cos(angle)*spread,sz=z+Math.sin(angle)*spread;
      const height=heightAt(sx,sz);
      if(height>-.26)groundLeaves.push({x:sx,y:height+.016,z:sz,angle,size:.04+random()*.085});
    }
    for(let r=0;r<5;r++){
      const angle=r*1.25+index;
      const root=base.clone().add(new THREE.Vector3(Math.sin(angle)*h*.086,.04,Math.cos(angle)*h*.086));
      twig(root,at(.10),h*.022);
    }
    for(let b=0;b<11;b++){
      const f=.38+b*.049,angle=b*2.4+index*.94;
      const reach=h*(1-f)*(.52+random()*.30);
      const start=at(f);
      const elbow=start.clone().add(new THREE.Vector3(Math.cos(angle)*reach*.63,reach*.27,Math.sin(angle)*reach*.63));
      const tip=elbow.clone().add(new THREE.Vector3(Math.cos(angle+.2)*reach*.47,reach*.39,Math.sin(angle+.2)*reach*.47));
      if(byWindow&&tip.x> -7.05)continue;
      const bend=start.clone().lerp(elbow,.50).add(new THREE.Vector3(0,-reach*.07,0));
      twig(start,bend,h*(1-f)*.040);
      twig(bend,elbow,h*(1-f)*.031);
      twig(elbow,tip,h*(1-f)*.019);
      for(let s=0;s<5;s++){
        const side=s%2===0?1:-1;
        const fork=elbow.clone().lerp(tip,.07+s*.19);
        const direction=angle+side*(.6+random()*.8);
        const length=reach*(.32+random()*.36);
        const end=fork.clone().add(new THREE.Vector3(Math.cos(direction)*length,length*(.28+random()*.5),Math.sin(direction)*length));
        if(byWindow&&end.x> -7.05)continue;
        twig(fork,end,h*(1-f)*.009);
        for(let fan=0;fan<3;fan++){
          const place=end.clone().lerp(fork,fan*.16);
          crowns.push({
            position:place,
            heading:direction+fan*1.87,
            pitch:(random()-.5)*2.8,
            size:Math.max(.23,reach*(.42+random()*.21)),
            rank:random()
          });
        }
        if((index+b+s)%2===0){
          for(let p=0;p<4;p++){
            const place=end.clone().add(new THREE.Vector3((random()-.5)*.21,(random()-.5)*.18,(random()-.5)*.21));
            flowers.push({position:place,rank:random(),size:.045+random()*.038});
          }
        }
      }
    }
    solid(x-.22,x+.22,z-.22,z+.22);
  });

  const bole=new THREE.BufferGeometry();
  bole.setAttribute("position",new THREE.Float32BufferAttribute(trunkPos,3));
  bole.setAttribute("uv",new THREE.Float32BufferAttribute(trunkUV,2));
  bole.setIndex(trunkFaces);bole.computeVertexNormals();
  const stems=new THREE.Mesh(bole,wood);
  stems.receiveShadow=stems.castShadow=stems.userData.reflectExterior=true;
  scene.add(stems);
  const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.66,1,1,8),wood,joints.length);
  const dummy=new THREE.Object3D();
  const tint=new THREE.Color();
  joints.forEach(({position,rotation,scale},i)=>{
    dummy.position.copy(position);dummy.quaternion.copy(rotation);dummy.scale.copy(scale);dummy.updateMatrix();
    trunk.setMatrixAt(i,dummy.matrix);
  });
  trunk.castShadow=true;trunk.receiveShadow=true;scene.add(trunk);
  const leaves=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),crownMaterial,crowns.length);
  const blossom=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),blossomMaterial,flowers.length);
  const litterMaterial=new THREE.MeshStandardMaterial({color:0x97704b,side:THREE.DoubleSide,roughness:1});
  const litter=new THREE.InstancedMesh(new THREE.CircleGeometry(1,5),litterMaterial,groundLeaves.length);
  groundLeaves.forEach(({x,y,z,angle,size},index)=>{
    dummy.position.set(x,y,z);dummy.rotation.set(-Math.PI/2,0,angle);
    dummy.scale.set(size,size*.42,1);dummy.updateMatrix();
    litter.setMatrixAt(index,dummy.matrix);
  });
  litter.receiveShadow=true;scene.add(litter);
  leaves.frustumCulled=blossom.frustumCulled=false;leaves.receiveShadow=true;
  scene.add(leaves,blossom);
  const spring=new THREE.Color(0xc8d8a8),summer=new THREE.Color(0x648e63),fall=new THREE.Color(0xff9947);
  let previous="";
  function update({foliage,bloom,autumn,season}) {
    const key=[foliage,bloom,autumn,season].map(v=>Math.round(v*35)).join(",");
    if(key===previous)return;
    previous=key;
    litter.count=Math.round(groundLeaves.length*autumn*(1-bloom));
    crownMaterial.color.copy(summer).lerp(spring,Math.max(bloom,.08)*.88).lerp(fall,autumn);
    crownMaterial.emissive.set(0x394924).lerp(fall,autumn*.31);
    dummy.rotation.order="YXZ";
    let visible=0;
    for(const {position,heading,pitch,size,rank} of crowns){
      if(rank>foliage*(1-bloom*.25))continue;
      dummy.position.copy(position);dummy.rotation.set(pitch,heading,.12);
      const rim=THREE.MathUtils.smoothstep(position.y,2.54,5.3);
      tint.setRGB(.61+rim*.89,.51+rim*.92,.44+rim*.66).multiplyScalar(.67+rank*.77);
      leaves.setColorAt(visible,tint);
      dummy.scale.set(size*1.45,size*1.21,1);dummy.updateMatrix();leaves.setMatrixAt(visible++,dummy.matrix);
    }
    if(leaves.instanceColor)leaves.instanceColor.needsUpdate=true;
    leaves.count=visible;leaves.instanceMatrix.needsUpdate=true;
    visible=0;
    for(const {position,rank,size} of flowers){
      if(rank>=bloom)continue;
      dummy.position.copy(position);dummy.scale.setScalar(size*Math.min(1,bloom*3));
      dummy.updateMatrix();blossom.setMatrixAt(visible++,dummy.matrix);
    }
    blossom.count=visible;blossom.instanceMatrix.needsUpdate=true;
  }
  return {update};
}
