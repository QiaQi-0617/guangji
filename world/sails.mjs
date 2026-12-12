import * as THREE from "./vendor/three.module.js";
import {joinMillwork} from "./lake-craft.mjs?v=joinery";

// Two triangular panels cut on a curved foot with a little belly in the sail.
export function sailboats(scene,surface,entries){
  const fleet=entries.map(([x,z,size,heading,cloth],i)=>{
    const boat=new THREE.Group();
    scene.add(boat);
    const light=new THREE.MeshStandardMaterial({color:0xfff3ce,emissive:0xffebc5,emissiveIntensity:.24,side:THREE.DoubleSide});
    const canvas=light.clone();canvas.color.set(cloth);canvas.emissive.set(cloth);
    const wood=new THREE.MeshStandardMaterial({color:0x4c3730,side:THREE.DoubleSide});
    const part=(geo,mat,x=0,y=0,z=0)=>{
      const mesh=new THREE.Mesh(geo,mat);
      mesh.position.set(x,y,z);boat.add(mesh);return mesh;
    };
    const hull=new THREE.SphereGeometry(1,22,8,0,Math.PI*2,Math.PI/2,Math.PI/2);
    hull.scale(2.2,.55,.58);
    part(hull,wood,0,.32);
    part(new THREE.BoxGeometry(3.88,.088,.91),light,0,.33);
    part(new THREE.CylinderGeometry(.022,.046,5.37,6),wood,.13,2.93);
    for(const side of [-1,1]){
      const pos=[],indices=[],uv=[];
      for(let j=0;j<=9;j++)for(let k=0;k<=7;k++){
        const t=j/9,u=k/7;
        pos.push(.13+side*(.071+(1-t)*u*1.73),.64+t*(side===1?4.16:4.8)+.21*u*(1-t),
          (.42*Math.sin(u*Math.PI)+.21*u)*(1-t));
        uv.push(u,t);
        if(j&&k){
          const n=j*8+k;
          indices.push(n-9,n-1,n,n-9,n,n-8);
        }
      }
      const panel=new THREE.BufferGeometry();
      panel.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
      panel.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
      panel.setIndex(indices);panel.computeVertexNormals();
      part(panel,side===1?light:canvas);
    }
    joinMillwork(boat);
    const shade=new THREE.Mesh(new THREE.CircleGeometry(1,18),new THREE.MeshBasicMaterial({
      color:0x153841,transparent:true,opacity:.4,depthWrite:false
    }));
    shade.scale.set(2.53,.86,1);shade.rotation.x=-Math.PI/2;
    boat.add(shade);
    boat.scale.setScalar(size);
    return time=>{
      const t=time*.046+i*2.42,drift=Math.sin(t)*4.6;
      boat.position.set(x+drift*Math.cos(heading),surface+.026,z-drift*Math.sin(heading));
      boat.rotation.set(.037*Math.sin(t*19),heading,.026*Math.cos(t*14),"YXZ");
      shade.rotation.y=-boat.rotation.z;shade.position.y=.008;
    };
  });
  return time=>{for(const float of fleet)float(time);};
}
