import * as THREE from "./vendor/three.module.js";
import {joinMillwork} from "./lake-craft.mjs?v=joinery";
import {randomSource} from "./materials.mjs?v=timber";
import {mist,motes,warmHalos} from "./air.mjs?v=afterlight";

export function buildLakeside(scene,m,colors,path,shore,heightAt){
  const rng=randomSource(610), mill=new THREE.Group();
  scene.add(mill);
  mill.userData.reflectExterior=true;
  const piece=(geometry,mat,x,y,z)=>{
    const mesh=new THREE.Mesh(geometry,mat);
    mesh.position.set(x,y,z);mill.add(mesh);return mesh;
  };
  const bar=(mat,w,h,d,...center)=>piece(new THREE.BoxGeometry(w,h,d),mat,...center);
  const copper=new THREE.MeshStandardMaterial({color:0x9e6b39,roughness:.53,metalness:.35});
  const trim=m.shelf;
  const lanterns=[];
  const lightGlass=new THREE.MeshBasicMaterial({color:0xffce81,toneMapped:false});
  function beacon(x,y,z){
    bar(m.iron,.28,.055,.28,x,y,z);
    bar(lightGlass,.177,.29,.177,x,y+.17,z);
    for(const a of [-.095,.095])for(const b of [-.095,.095])
      bar(m.iron,.021,.316,.021,x+a,y+.174,z+b);
    bar(copper,.306,.034,.306,x,y+.337,z);
    piece(new THREE.CylinderGeometry(.055,.224,.125,4),m.iron,x,y+.407,z).rotation.y=Math.PI/4;
    piece(new THREE.SphereGeometry(.036,8,6),copper,x,y+.49,z);
    lanterns.push([x,y+.18,z+.14,1.9]);
  }
  // Recessed porch, projecting lintels, knee braces and scalloped bargeboards.
  for(const side of [-1,1]){
    const x=side*1.69;
    bar(trim,.19,3.12,.20,x,1.56,6.56);
    bar(m.stone[0],.36,.43,.38,x,.17,6.56);
    for(const y of [.42,2.85,3.02])bar(copper,.23,.055,.24,x,y,6.56);
    bar(trim,.135,1.1,.14,x-side*.37,2.74,6.56).rotation.z=side*.73;
    bar(m.slate,2.30,.12,1.58,side*1.03,3.58,6.35).rotation.z=-side*.42;
    bar(trim,2.39,.154,.17,side*1.03,3.54,7.125).rotation.z=-side*.42;
    bar(trim,.154,1.38,.145,side*.74,4.68,5.85).rotation.z=-side*.68;
    bar(trim,7.83,.116,.15,side*3.55,4.85,6.41).rotation.z=-side*.40;
    bar(copper,7.90,.038,.068,side*3.55,4.99,6.48).rotation.z=-side*.40;
    for(let i=0;i<19;i++){
      const dx=.31+i*.36;
      const above=6.34-.423*dx;
      bar(trim,.068,.17,.095,side*dx,above-.128,6.41).rotation.z=.785;
      if(i%3===1)piece(new THREE.SphereGeometry(.036,6,4),lightGlass,side*dx,above-.225,6.45);
    }
    const mid=side<0?-3.79:3.715;
    bar(trim,2.96,.14,.58,mid,2.765,5.92).rotation.x=.25;
    for(const dx of [-1,1]){
      bar(trim,.049,1.35,.077,mid+dx*.62,1.9,5.74);
      bar(trim,.125,.62,.12,mid+dx*1.12,.80,5.86).rotation.x=.44;
      for(let j=0;j<6;j++)bar(trim,.38,.184,.073,mid+dx*1.485,1.36+j*.218,5.79).rotation.x=.21;
    }
    bar(trim,2.84,.18,.36,mid,1.06,5.94);
    bar(copper,2.88,.033,.39,mid,1.157,5.94);
  }
  bar(trim,4.06,.185,.21,0,3.09,6.56);
  bar(trim,.17,2.12,.14,0,5.15,5.84);
  bar(trim,11.81,.15,.23,0,3.77,5.84);
  for(const r of [.27,.49])piece(new THREE.TorusGeometry(r,.026,6,44),copper,0,5.12,5.99);
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    const ray=piece(new THREE.OctahedronGeometry(1),j%2?copper:lightGlass,Math.cos(a)*.245,5.12+Math.sin(a)*.245,6.02);
    ray.scale.set(j%2?.14:.32,.049,.028);ray.rotation.z=a;
  }
  const pane=new THREE.MeshBasicMaterial({color:0xffaa43,transparent:true,opacity:.3,depthWrite:false,toneMapped:false});
  for(const x of [-3.79,3.715])piece(new THREE.PlaneGeometry(2.36,1.36),pane,x,1.89,5.68);
  piece(new THREE.CircleGeometry(.395,36),pane,3.12,4.53,5.66);
  for(const x of [-19.05,-11.5])for(const z of [13.2,15.3])beacon(x,.775,z);
  const lamps=[];
  for(const [z,side] of [[9.1,-1],[13.1,1],[17.65,-1],[19.93,1]]){
    const x=path(z)+1.46*side;
    bar(trim,.158,.72,.158,x,.24,z);
    bar(m.stone[2],.34,.27,.33,x,-.014,z);
    beacon(x,.59,z);
    lamps.push([x,z]);
  }
  // Flat, bevelled flagstones. Stagger the joints along the curve to the door.
  for(let i=0;i<29;i++){
    const z=7.27+i*.644;
    const divider=(rng()-.5)*.66;
    for(const side of [-1,1]){
      const w=.86-divider*side;
      const x=path(z)+divider+side*w*.51;
      const slab=piece(new THREE.CylinderGeometry(.97,1,.105,8),m.stone[i%3],x,-.065+rng()*.009,z);
      slab.scale.set(w*.555,1,.362);slab.rotation.y=Math.PI/8+(rng()-.5)*.12;
    }
  }
  joinMillwork(mill);
  const glow=warmHalos(scene,[...lanterns,[-3.79,1.96,5.9,4.6,2.98],[3.72,1.96,5.9,4.6,2.98],[1.49,2.4,6.1,1.81],[0,5.12,6.16,1.22]]);
  // Pool the lamplight on the actual undulating bank without adding point lights.
  const previous=m.ground.onBeforeCompile;
  m.ground.onBeforeCompile=shader=>{
    previous(shader);
    const beams=lamps.map(([x,z])=>"exp(-1.18*dot(bankPosition-vec2("+x+","+z+"),bankPosition-vec2("+x+","+z+")))").join("+");
    shader.uniforms.lakeDay=colors.day;
    shader.fragmentShader="uniform float lakeDay;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.26,.096,.022)*(1.-lakeDay*.95)*("+beams+");");
  };
  // Group flowers into small uneven colonies rather than scattering them uniformly.
  const seed=randomSource(975),blossoms=new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1,0),new THREE.MeshLambertMaterial({color:0xfff4de,emissive:0x39211e}),1440);
  const dummy=new THREE.Object3D(),shade=new THREE.Color();
  const stems=new THREE.InstancedMesh(new THREE.CylinderGeometry(.004,.006,1,4),new THREE.MeshLambertMaterial({color:0x708549}),288);
  const palette=[0xffdad6,0xfff8eb,0xf5b4ac,0xe5cfff];
  let count=0;
  for(let clump=0;clump<36;clump++){
    const z=7.1+seed()*16,x=path(z)+(clump%2?1:-1)*(1.49+seed()*2.46);
    for(let flower=0;flower<8;flower++){
      const px=x+(seed()-.5)*.86,pz=z+(seed()-.5)*.9;
      const base=heightAt(px,pz)-.084,y=base+.16+seed()*.096;
      dummy.position.set(px,(base+y)/2,pz);dummy.rotation.set(0,0,0);dummy.scale.set(1,y-base,1);
      dummy.updateMatrix();stems.setMatrixAt(count/5,dummy.matrix);
      for(let j=0;j<5;j++){
        const a=j*Math.PI*.40;
        dummy.position.set(px+.024*Math.cos(a),y,pz+.024*Math.sin(a));
        dummy.scale.set(.032,.013,.017);dummy.rotation.set(0,-a,.49,"YXZ");dummy.updateMatrix();
        blossoms.setMatrixAt(count,dummy.matrix);blossoms.setColorAt(count++,shade.set(palette[clump%4]));
      }
    }
  }
  blossoms.receiveShadow=true;
  scene.add(blossoms,stems);
  const bugs={value:1},haze={value:1},gold={value:0},winter={value:0};
  mist(scene,colors.time,[[-39,.33,-14,93,5,.42,1.36],[-25,.02,18,61,3,.38,1.56],[-63,1.1,1,120,10,.48,1.75]],{gain:haze,color:0xffdac4});
  motes(scene,colors.time,[[-6,.27,17,4,2,9,56],[1,.2,11,9,2,6,46],[-9,.31,1,4,2.8,15,45]],{gain:bugs});
  // Curved grass blades, darker at the roots. One mesh for both banks of the path.
  const verts=[],shades=[],indices=[];
  for(let k=0;k<2400;k++){
    const z=7+rng()*23,side=rng()<.5?-1:1;
    const x=k<600?shore(z)+.52+rng()*2:path(z)+side*(1.10+Math.pow(rng(),1.5)*4.82);
    if(x<shore(z)+.33||Math.abs(z-14.25)<1.39&&x<-5.4)continue;
    const y=heightAt(x,z)-.063;
    const size=(.14+rng()*.38)*(.77+.29*Math.cos(x*3+z*2));
    for(let i=0;i<6;i++){
      const a=rng()*6.28,c=Math.cos(a),s=Math.sin(a),w=.009+rng()*.018;
      const l=size*(.55+.72*rng()),px=x+c*.085,pz=z+s*.085;
      const start=verts.length/3;
      for(const [t,f] of [[0,-1],[0,1],[.58,-.75],[.58,.75],[1,0]]){
        verts.push(px+c*l*t*t*.59-s*w*f,y+l*t,pz+s*l*t*t*.59+c*w*f);
        shades.push(t,rng()*.33+.64);
      }
      indices.push(start,start+1,start+2,start+1,start+3,start+2,start+2,start+3,start+4);
    }
  }
  const grass=new THREE.BufferGeometry();
  grass.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));
  grass.setAttribute("uv",new THREE.Float32BufferAttribute(shades,2));grass.setIndex(indices);
  const meadow=new THREE.Mesh(grass,new THREE.ShaderMaterial({
    uniforms:{...colors,gold,winter},side:THREE.DoubleSide,
    vertexShader:`
      uniform float time,wind,day,dusk,gold,winter;
      varying vec3 shade;
      void main(){
        vec3 p=position;
        p.y-=winter*uv.x*.24;
        p.x+=uv.x*uv.x*(.023+wind*.045)*sin(time*1.56+p.z*1.4+p.x*.7);
        float tintNoise=.5+.5*sin(.97*p.z+2.*p.x);
        vec3 leaf=mix(vec3(.045,.15,.088),vec3(.37,.23,.065),gold*.92+tintNoise*.08);
        vec3 tip=mix(vec3(.29,.46,.14),vec3(.94,.54,.135),gold);
        shade=mix(leaf,tip,pow(uv.x,4.)*.83)*uv.y*uv.x*(.092+.76*day+dusk*(.18+.2*tintNoise));
        shade=mix(shade,vec3(.56,.63,.71)*(.18+.62*day)*uv.x,winter);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 shade;
      void main(){
        gl_FragColor=vec4(shade,1.);
        #include <colorspace_fragment>
      }`
  }));
  scene.add(meadow);
  return ({daylight,twilight,autumn,snow,bloom})=>{
    const dark=1-daylight;
    bugs.value=dark*(1-snow)*(.99-.48*autumn-.32*bloom);
    haze.value=.14+.77*twilight+.29*snow;
    gold.value=autumn;winter.value=snow;
    blossoms.count=Math.round((1-snow)*(1-autumn)*(.34+.66*bloom)*288)*5;
    stems.count=blossoms.count/5;
    stems.visible=blossoms.visible=blossoms.count>0;
    glow.opacity=.065+.43*dark;
    pane.opacity=.032+.48*dark;
    lightGlass.color.setRGB(1,.55+.18*dark,.21+.09*dark);
  };
}
