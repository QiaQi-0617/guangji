import * as THREE from "./vendor/three.module.js";

// Work on the already tone-mapped colour buffer. This keeps custom water,
// stained glass, alpha-cutout leaves and the clock transitions in agreement.
export function createOptics(renderer,lightweight){
  const dimensions=new THREE.Vector2(),origin=new THREE.Vector2();
  const scene=new THREE.Scene(),lens=new THREE.Camera();
  const shader=new THREE.ShaderMaterial({
    uniforms:{plate:{value:null},pixel:{value:new THREE.Vector2()}},
    vertexShader:`
      varying vec2 tex;
      void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 tex;
      uniform sampler2D plate;
      uniform vec2 pixel;
      vec3 radiance(vec2 d){
        vec3 c=texture2D(plate,tex+d*pixel).rgb;
        float y=dot(c,vec3(.29,.60,.11));
        return c*c*smoothstep(.53,.95,y);
      }
      void main(){
        vec3 c=texture2D(plate,tex).rgb;
        vec3 bloom=vec3(0.);
        // Rotated samples smooth isolated specular highlights without
        // smearing the lettering or the edges of roof tiles.
        for(int i=0;i<12;i++){
          float r=float(i)+.5;
          vec2 dir=vec2(cos(2.39996*r),sin(2.39996*r));
          bloom+=radiance(dir*(1.35+.112*r*r));
        }
        bloom*=.022;
        float luminance=dot(c,vec3(.27,.64,.09));
        vec3 shade=vec3(.017,.026,.043)*(1.-smoothstep(.0,.48,luminance));
        vec3 film=c+shade+(1.-c)*bloom;
        vec2 p=tex-.5;
        film*=1.-.115*dot(p,p);
        gl_FragColor=vec4(film,1.);
      }
    `,
    depthTest:false,depthWrite:false,toneMapped:false
  });
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(2,2),shader);
  panel.frustumCulled=false;
  scene.add(panel);
  return (world,camera)=>{
    renderer.render(world,camera);
    if(lightweight)return;
    renderer.getDrawingBufferSize(dimensions);
    const {x:w,y:h}=dimensions;
    if(!w||!h||w*h>4600000)return;
    const plate=shader.uniforms.plate;
    if(!plate.value||plate.value.image.width!==w||plate.value.image.height!==h){
      plate.value?.dispose();
      plate.value=new THREE.FramebufferTexture(w,h);
      plate.value.magFilter=plate.value.minFilter=THREE.LinearFilter;
      shader.uniforms.pixel.value.set(1/w,1/h).multiplyScalar(Math.max(1,h/860));
    }
    renderer.copyFramebufferToTexture(origin,plate.value);
    renderer.render(scene,lens);
  };
}
