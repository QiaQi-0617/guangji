import * as THREE from "./vendor/three.module.js";
import {Reflector} from "./vendor/Reflector.js";
import {waterVertex,waterFragment} from "./landscape-light.mjs?v=afterlight";
import {randomSource} from "./materials.mjs?v=timber";

// Disturb the projected reflection itself, rather than painting circles on top.
export function rippleField(material,scene){
  const pulse=material.uniforms.touchWave={value:new THREE.Vector3(0,0,-99)};
  const hasReflection=material.fragmentShader.includes("vec2 uv=projected.xy/projected.w;");
  if(!hasReflection){
    material.fragmentShader="uniform vec3 touchWave;\n"+material.fragmentShader.replace(
      "vec3 normal=normalize(vec3(-slopes.x,1.,-slopes.y));",`
      float ageOfRing=time-touchWave.z;
      if(ageOfRing>=0. && ageOfRing<2.8){
        vec2 offset=p-touchWave.xy;
        float front=length(offset)-ageOfRing*1.45;
        float ring=sin(front*29.)*exp(-abs(front+.17)*4.7)*(1.-smoothstep(.05,2.8,ageOfRing));
        slopes+=.083*ring*offset/max(length(offset),.1);
      }
      vec3 normal=normalize(vec3(-slopes.x,1.,-slopes.y));`);
  }else material.fragmentShader="uniform vec3 touchWave;\n"+material.fragmentShader.replace(
    "vec2 uv=projected.xy/projected.w;",`
      vec2 uv=projected.xy/projected.w;
      float elapsed=time-touchWave.z;
      if(elapsed>=0. && elapsed<2.8){
        vec2 shift=p-touchWave.xy;
        float r=length(shift),front=r-elapsed*1.45;
        float wave=sin(front*29.)*exp(-abs(front+.17)*4.7)*(1.-smoothstep(.05,2.8,elapsed));
        uv+=shift/max(.1,r)*.0075*wave;
      }`);
  scene.userData.touchWater=(x,z)=>pulse.value.set(x,z,material.uniforms.time.value);
}

export function lakeMirror(scene,colors){
  const mirror=new THREE.Scene();
  mirror.fog=scene.fog;
  mirror.background=new THREE.Color(0);
  const shader={
    uniforms:{tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null}},
    vertexShader:"uniform mat4 textureMatrix; varying vec4 projected;\n"+waterVertex.replace(
      "lakePoint=world.xyz;","lakePoint=world.xyz; projected=textureMatrix*vec4(position,1.);"),
    fragmentShader:"uniform sampler2D tDiffuse; varying vec4 projected;\n"+waterFragment.replace(
      "float offshore=", "if(p.x>beach+1.14) discard; float offshore=").replace(
      "gl_FragColor=vec4(water,1.);",`
      vec2 uv=projected.xy/projected.w;
      uv+=vec2(.021,.085)*slopes*(.63+.35*fresnel);
      vec2 bound=min(uv,1.-uv);
      vec3 mirror=texture2D(tDiffuse,clamp(uv,.002,.998)).rgb;
      float pass=smoothstep(.0,.038,min(bound.x,bound.y))*step(.0,projected.w);
      float present=smoothstep(.0004,.007,dot(mirror,vec3(.3,.6,.1)));
      vec3 reflectedLight=mirror/(.86+mirror);
      water=mix(water,reflectedLight*vec3(.72,.83,.92)+deep*.13,pass*present*(.41+.47*fresnel));
      gl_FragColor=vec4(water,1.);`)
  };
  const lake=new Reflector(new THREE.PlaneGeometry(370,500),{
    textureWidth:512,textureHeight:320,multisample:0,clipBias:.0013,shader
  });
  Object.assign(lake.material.uniforms,colors);
  rippleField(lake.material,scene);
  const capture=lake.onBeforeRender;
  const eye=new THREE.Vector3(),orientation=new THREE.Quaternion();
  let last=-Infinity,fov=0,lastDay=-1,lastDusk=-1,lastSeason=-1;
  const sync=[];
  // Only large silhouettes and window lights participate. The moving viewer
  // reuses the last projection between captures, even during the boat crossing.
  function prepare(){
    scene.updateMatrixWorld(true);
    for(const obj of scene.children){
      if(obj.isLight){
        const light=obj.clone(false);
        light.castShadow=false;
        mirror.add(light);
        sync.push(()=>{light.position.copy(obj.position);light.intensity=obj.intensity;light.color.copy(obj.color);});
      }
      if(!obj.isMesh||obj===lake||obj.material.transparent)continue;
      if(obj.isInstancedMesh||obj.userData.reflectExterior||obj.material.isShaderMaterial||obj.position.x<-8){
        const proxy=obj.clone(false);
        if(obj.isInstancedMesh){
          proxy.instanceMatrix=obj.instanceMatrix;proxy.instanceColor=obj.instanceColor;
          sync.push(()=>{proxy.count=obj.count;proxy.visible=obj.visible;});
        }
        proxy.castShadow=proxy.receiveShadow=false;
        mirror.add(proxy);
      }
    }
    for(const item of scene.children.filter(o=>o.userData.reflectExterior)){
      for(const mesh of item.children.flatMap(child=>child.userData.reflectExterior?child.children:[child])){
        if(!mesh.isMesh||mesh.material.transparent||mesh.material.isShaderMaterial)continue;
        const g=mesh.geometry;
        if(!g.boundingBox)g.computeBoundingBox();
        const size=g.boundingBox.getSize(new THREE.Vector3()).multiply(mesh.scale);
        if(Math.max(size.x,size.y,size.z)<2.65&&!mesh.material.isMeshBasicMaterial)continue;
        const copy=new THREE.Mesh(g,mesh.material);
        sync.push(()=>{copy.visible=mesh.visible;});
        copy.matrixAutoUpdate=false;copy.matrix.copy(mesh.matrixWorld);mirror.add(copy);
      }
    }
  }
  lake.onBeforeRender=(renderer,world,camera)=>{
    const p=camera.position;
    if(p.y<-.34||p.x>6.8)return;
    const now=performance.now();
    const moved=p.distanceToSquared(eye)>.003||orientation.angleTo(camera.quaternion)>.016;
    const relit=Math.abs(lastDay-colors.day.value)+Math.abs(lastDusk-colors.dusk.value)>.035||
      lastSeason!==colors.season.value;
    if(camera.projectionMatrix.elements[0]===fov&&(!moved&&!relit||now-last<68))return;
    if(!mirror.children.length)prepare();
    for(const copy of sync)copy();
    capture(renderer,mirror,camera);
    eye.copy(p);orientation.copy(camera.quaternion);
    last=now;lastSeason=colors.season.value;lastDay=colors.day.value;lastDusk=colors.dusk.value;fov=camera.projectionMatrix.elements[0];
  };
  return lake;
}

// Shoreline understory. Each fan has a curved spine with small serrated leaves.
// The same construction works in a shaded rock garden and on an open cliff.
export function understory(scene,spots,seed=781){
  const rng=randomSource(seed),pos=[],color=[],tri=[];
  const base=new THREE.Color(0x243d2d),mid=new THREE.Color(0x608443),sun=new THREE.Color(0xb6be65);
  const v=(x,y,z,c)=>{pos.push(x,y,z);color.push(c.r,c.g,c.b);};
  for(const [x,y,z,s] of spots){
    for(let i=0;i<12;i++){
      const a=rng()*6.28,u=Math.cos(a),w=Math.sin(a);
      const r=s*(.29+.82*rng()),rise=s*(1.16-.64*r/s+.18*rng());
      const hue=mid.clone().lerp(sun,rng()*.75);
      for(let j=0;j<=6;j++){
        const t=j/6,d=r*t;
        const centerY=y+rise*(1.62*t-.76*t*t);
        const width=r*(.012+.106*Math.sin(Math.PI*t)**.66)*(1-.57*t);
        const c=base.clone().lerp(hue,t);
        const index=pos.length/3;
        v(x+u*d-width*w,centerY,z+w*d+width*u,c);
        v(x+u*d,centerY+width*.54,z+w*d,c.clone().multiplyScalar(1.16));
        v(x+u*d+width*w,centerY,z+w*d-width*u,c.clone().multiplyScalar(.85));
        if(j)for(let k=index;k<index+2;k++)tri.push(k-3,k,k-2,k-2,k,k+1);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(color,3));
  geo.setIndex(tri);geo.computeVertexNormals();
  const plant=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  plant.receiveShadow=true;scene.add(plant);return plant;
}
