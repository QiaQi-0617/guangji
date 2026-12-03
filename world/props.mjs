import * as THREE from "./vendor/three.module.js";
import {GLTFLoader} from "./vendor/GLTFLoader.js";

const loader=new GLTFLoader();
export async function placeProp(container, relativeUrl, {position, height, angle=0, fitAxis="y"}) {
  const url=new URL(relativeUrl,import.meta.url);
  const {scene:model}=await loader.loadAsync(url.href);
  const bounds=new THREE.Box3().setFromObject(model);
  const extent=bounds.getSize(new THREE.Vector3())[fitAxis];
  if(!Number.isFinite(extent) || extent<=0) throw new Error("Model has no measurable size: "+relativeUrl);
  const anchor=bounds.getCenter(new THREE.Vector3());
  anchor.y=bounds.min.y;
  model.position.sub(anchor);
  const prop=new THREE.Group();
  prop.scale.setScalar(height/extent);
  prop.position.set(...position);
  prop.rotation.y=angle;
  model.traverse(item=>{
    if(item.isMesh)item.receiveShadow=true;
    if(item.material?.transmission){
      item.material.transmission=0;
      item.material.transparent=true;
      item.material.opacity=.24;
      item.material.depthWrite=false;
    }
  });
  prop.add(model);
  container.add(prop);
  return prop;
}
