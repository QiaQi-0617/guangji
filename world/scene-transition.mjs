import * as THREE from "./vendor/three.module.js";

const fragmentShader=`
  uniform sampler2D outgoing;
  uniform sampler2D incoming;
  uniform float progress;
  uniform float aspect;
  varying vec2 screenUv;

  void main(){
    vec2 p=screenUv-vec2(.5,.525);
    p.x*=aspect;
    float radius=length(p)/length(vec2(.54*aspect,.55));
    float ripples=.045*sin(screenUv.y*20.+screenUv.x*11.)+
                  .028*sin(screenUv.y*37.-screenUv.x*24.);
    float field=1.-clamp(radius+ripples,0.,1.);
    float threshold=mix(-.29,1.29,progress);
    float visible=smoothstep(field-.27,field+.27,threshold);
    vec4 before=texture2D(outgoing,screenUv);
    vec4 after=texture2D(incoming,screenUv);
    gl_FragColor=vec4(mix(before.rgb,after.rgb,visible),1.);
  }
`;

export function createSceneTransition(renderer) {
  const size=new THREE.Vector2();
  const origin=new THREE.Vector2();
  const overlay=new THREE.Scene();
  const lens=new THREE.Camera();
  const dissolve=new THREE.ShaderMaterial({
    uniforms:{outgoing:{value:null},incoming:{value:null},progress:{value:0},aspect:{value:1}},
    vertexShader:`
      varying vec2 screenUv;
      void main(){screenUv=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader,
    depthTest:false,
    depthWrite:false,
    toneMapped:false
  });
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),dissolve);
  screen.frustumCulled=false;
  overlay.add(screen);
  let capture=null;

  function clear() {
    if(!capture)return;
    capture.before.dispose();
    capture.after.dispose();
    capture=null;
    dissolve.uniforms.outgoing.value=null;
    dissolve.uniforms.incoming.value=null;
  }

  function render(key,from,fromView,to,toView,progress) {
    renderer.getDrawingBufferSize(size);
    if(!capture||capture.key!==key||capture.width!==size.x||capture.height!==size.y){
      clear();
      const before=new THREE.FramebufferTexture(size.x,size.y);
      const after=new THREE.FramebufferTexture(size.x,size.y);
      renderer.render(from,fromView);
      renderer.copyFramebufferToTexture(origin,before);
      renderer.render(to,toView);
      renderer.copyFramebufferToTexture(origin,after);
      capture={key,width:size.x,height:size.y,before,after};
      dissolve.uniforms.outgoing.value=before;
      dissolve.uniforms.incoming.value=after;
      dissolve.uniforms.aspect.value=size.x/Math.max(1,size.y);
    }
    dissolve.uniforms.progress.value=progress;
    renderer.render(overlay,lens);
  }
  return {render,clear};
}
