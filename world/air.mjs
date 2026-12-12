import * as THREE from "./vendor/three.module.js";
import {paintedTexture,randomSource} from "./materials.mjs?v=timber";

// Dust and fireflies share one draw call. Perspective fades particles very close
// to the lens so they never obscure the view while walking through them.
export function motes(scene,time,regions,{color=0xffdc83,gain={value:1},seed=17,pace=1}={}){
  const random=randomSource(seed),coords=[],params=[];
  for(const [x,y,z,w,h,d,count] of regions){
    for(let i=0;i<count;i++){
      coords.push(x+(random()-.5)*w,y+random()*h,z+(random()-.5)*d);
      params.push(random()*6.283,random(),random());
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(coords,3));
  geo.setAttribute("pulse",new THREE.Float32BufferAttribute(params,3));
  const material=new THREE.ShaderMaterial({
    uniforms:{time,gain,tint:{value:new THREE.Color(color)},pace:{value:pace}},
    depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
    vertexShader:`
      attribute vec3 pulse;
      uniform float time,gain,pace;
      varying float strength;
      void main(){
        float t=time*pace*(.43+.31*pulse.y)+pulse.x;
        vec3 p=position+.43*vec3(sin(t),.62*cos(t*1.35+pulse.x),cos(t*.72));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float z=-mv.z;
        strength=gain*smoothstep(.8,3.,z)*(1.-smoothstep(14.,36.,z))*pow(.5+.5*sin(t*2.+pulse.x),2.);
        gl_PointSize=clamp((65.+65.*pulse.z)/max(z,1.),3.,19.);
      }`,
    fragmentShader:`
      varying float strength;
      uniform vec3 tint;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float r=dot(p,p);
        gl_FragColor=vec4(tint,strength*(exp(-r*325.)+.31*exp(-r*27.)));
        #include <colorspace_fragment>
      }`
  });
  const points=new THREE.Points(geo,material);
  scene.add(points);
  return points;
}

// Staggered, feathered banks of vapour. Alpha and the silhouette both
// change along the bank, with a slow crosswind independent of the camera.
export function mist(scene,time,strips,{color=0xffe7cb,gain={value:1}}={}){
  const texture=paintedTexture(512,128,(c,w,h)=>{
    const rand=randomSource(41);
    for(let i=0;i<270;i++){
      const x=rand()*w,y=h*(.49+.13*Math.sin(x*.043)+.24*(rand()-.5));
      const r=10+rand()*35;
      c.save();c.translate(x,y);c.scale(1,.69);
      const grad=c.createRadialGradient(0,0,0,0,0,r);
      grad.addColorStop(0,"#ffffff42");grad.addColorStop(1,"#ffffff00");
      c.fillStyle=grad;c.fillRect(-r,-r,2*r,2*r);c.restore();
    }
  });
  const vertices=[],uv=[],factors=[],faces=[];
  strips.forEach(([x,y,z,w,h,opacity,yaw=0],i)=>{
    const first=vertices.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      vertices.push(x+(u-.5)*w*Math.cos(yaw),y+(v-.5)*h,z-(u-.5)*w*Math.sin(yaw));
      uv.push(u,v);factors.push(i*1.71,opacity);
    }
    faces.push(first,first+1,first+2,first,first+2,first+3);
  });
  const geo=new THREE.BufferGeometry();
  for(const [key,arr,size] of [["position",vertices,3],["uv",uv,2],["factor",factors,2]])
    geo.setAttribute(key,new THREE.Float32BufferAttribute(arr,size));
  geo.setIndex(faces);
  const mat=new THREE.ShaderMaterial({
    uniforms:{time,gain,cloud:{value:texture},tint:{value:new THREE.Color(color)}},
    side:THREE.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      attribute vec2 factor;
      varying vec2 tex;
      varying vec2 blend;
      void main(){
        tex=uv;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        blend=vec2(factor.x,factor.y*smoothstep(.5,3.,-mv.z));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 tex,blend;
      uniform sampler2D cloud;
      uniform float time,gain;
      uniform vec3 tint;
      void main(){
        vec2 uv=tex+vec2(.09*sin(time*.079+blend.x),.045*sin(tex.x*9.+time*.21+blend.x));
        float a=texture2D(cloud,uv).a;
        vec2 feather=smoothstep(vec2(0.),vec2(.22),min(tex,1.-tex));
        gl_FragColor=vec4(tint,gain*a*feather.x*feather.y*blend.y);
        #include <colorspace_fragment>
      }`
  });
  const bank=new THREE.Mesh(geo,mat);
  scene.add(bank);
  return bank;
}

export function warmHalos(scene,lamps){
  const map=paintedTexture(128,128,c=>{
    const grad=c.createRadialGradient(64,64,0,64,64,64);
    for(const [stop,color] of [[0,"#fff9dfff"],[.11,"#ffe3acb0"],[.26,"#ffb04c5a"],[.57,"#ff883121"],[1,"#ff6b1f00"]])
      grad.addColorStop(stop,color);
    c.fillStyle=grad;c.fillRect(0,0,128,128);
  });
  const glow=new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  for(const [x,y,z,w,h=w] of lamps){
    const sprite=new THREE.Sprite(glow);
    sprite.scale.set(w,h,1);sprite.position.set(x,y,z);
    scene.add(sprite);
  }
  return glow;
}
