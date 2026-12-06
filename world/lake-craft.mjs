import * as THREE from "./vendor/three.module.js";
import {mergeGeometries} from "./vendor/BufferGeometryUtils.js";
import {RoundedBoxGeometry} from "./vendor/RoundedBoxGeometry.js";
import {paintedTexture,randomSource} from "./materials.mjs?v=timber";

const tau=2*Math.PI;

function place(group,geometry,material,x,y,z) {
  const piece=new THREE.Mesh(geometry,material);
  piece.position.set(x,y,z);
  group.add(piece);
  return piece;
}

export function joinMillwork(group) {
  const batches=new Map();
  for(const mesh of [...group.children]){
    if(!mesh.isMesh||mesh.material.transparent)continue;
    const pieces=batches.get(mesh.material)||[];
    mesh.updateMatrix();
    const source=mesh.geometry;
    const geometry=(source.index ? source.toNonIndexed() : source.clone()).applyMatrix4(mesh.matrix);
    pieces.push(geometry);
    batches.set(mesh.material,pieces);
    mesh.removeFromParent();
    source.dispose();
  }
  for(const [material,pieces] of batches){
    const mesh=new THREE.Mesh(mergeGeometries(pieces),material);
    mesh.receiveShadow=true;
    group.add(mesh);
    for(const piece of pieces)piece.dispose();
  }
}

function shaped(group,mat,w,h,d,x,y,z,r=.024) {
  return place(group,new RoundedBoxGeometry(w,h,d,1,r),mat,x,y,z);
}

function curved(group,mat,points,r,segments=16) {
  const path=new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)));
  return place(group,new THREE.TubeGeometry(path,segments,r,6,false),mat,0,0,0);
}

function clothMaterial(base,highlight,shadow) {
  const weave=paintedTexture(160,160,(ctx,w,h)=>{
    const random=randomSource(95);
    ctx.fillStyle=base;
    ctx.fillRect(0,0,w,h);
    for(let x=1;x<w;x+=3){
      ctx.fillStyle=x%4 ? shadow : highlight;
      ctx.fillRect(x,0,1,h);
    }
    for(let y=0;y<h;y+=2){
      ctx.fillStyle=y%3 ? highlight : shadow;
      ctx.fillRect(0,y,w,1);
      for(let x=1+(y%3);x<w;x+=7){
        ctx.fillStyle=random()>.58?shadow:highlight;
        ctx.fillRect(x,y,1,2);
      }
    }
  });
  return new THREE.MeshStandardMaterial({map:weave,roughness:.94,side:THREE.DoubleSide});
}

export function lakeTextiles() {
  return {
    linen:clothMaterial("#c8b5a3","#eddbbd57","#564e5361"),
    velvet:clothMaterial("#51687c","#aab8c24d","#27334780")
  };
}

export function drapery(group,linen,brass,timber,wallX,z,side) {
  const width=.87,height=2.76;
  const cloth=new THREE.PlaneGeometry(width,height,42,34);
  const surface=cloth.attributes.position;
  function point(u,v){
    const fold=Math.sin((u*7+.10*Math.sin(v*8))*tau);
    const gather=Math.exp(-((v-.40)**2)/.027);
    const spread=1-gather*.57;
    return [
      wallX+.125+.045*(1-v)+(.041+.057*gather)*fold,
      .57+v*height+.030*Math.cos(u*tau*5)*(1-v),
      z+side*(v*.092+gather*.22)+(u-.5)*width*spread
    ];
  }
  for(let i=0;i<surface.count;i++){
    const u=surface.getX(i)/width+.5,v=surface.getY(i)/height+.5;
    surface.setXYZ(i,...point(u,v));
  }
  cloth.computeVertexNormals();
  place(group,cloth,linen,0,0,0);
  for(const u of [.015,.985]){
    const seam=Array.from({length:12},(_,i)=>point(u,i/11));
    curved(group,linen,seam,.008);
  }
  const hem=Array.from({length:25},(_,i)=>point(i/24,.018));
  curved(group,linen,hem,.011,26);
  const tie=Array.from({length:9},(_,i)=>{
    const p=point(i/8,.40);
    p[0]=wallX+.29+.02*Math.sin(i*Math.PI/8);
    return p;
  });
  curved(group,brass,tie,.013);
  const tail=tie[side===1?8:0];
  const fall=[tail,[tail[0]-.016,tail[1]-.11,tail[2]+side*.028],[tail[0]-.025,tail[1]-.24,tail[2]+side*.034]];
  curved(group,brass,fall,.009);
  place(group,new THREE.CylinderGeometry(.012,.024,.075,9),brass,...fall.at(-1));
  const rod=place(group,new THREE.CylinderGeometry(.023,.023,1.04,12),timber,wallX+.13,3.39,z+side*.08);
  rod.rotation.x=Math.PI/2;
  for(const end of [-.54,.54]){
    place(group,new THREE.SphereGeometry(.039,12,8),brass,wallX+.13,3.39,z+side*.08+end);
  }
  for(let n=0;n<8;n++){
    const loop=place(group,new THREE.TorusGeometry(.032,.006,5,12),brass,wallX+.126,3.358,z+side*.08+(n-3.5)*.110);
    loop.rotation.x=Math.PI/2;
  }
}

export function windowJoinery(group,timber,bead,bronze,{west,east,north,south,sill}) {
  const width=(east-west)/6;
  for(const direction of [-1,1]){
    const wall=direction<0?north:south;
    const inside=wall-direction*.145;
    for(let n=0;n<6;n++){
      const x=west+(n+.5)*width;
      // A slim sash sits inside the larger structural opening.
      for(const y of [1.03,2.20,3.00]){
        shaped(group,timber,width-.14,.056,.047,x,y,inside,.009);
        shaped(group,bead,width-.19,.012,.023,x,y+.028,inside+.023*-direction,.004);
      }
      for(const side of [-1,1]){
        shaped(group,timber,.052,1.99,.05,x+side*(width/2-.066),2.015,inside,.009);
        shaped(group,bead,.012,1.91,.019,x+side*(width/2-.096),2.015,inside+.023*-direction,.004);
      }
      shaped(group,timber,width-.17,.224,.075,x,sill+.213,inside,.024);
      shaped(group,bead,width-.31,.147,.035,x,sill+.221,inside+.047*-direction,.017);
      shaped(group,bronze,.076,.021,.025,x,1.065,inside+.030*-direction,.008);
    }
  }
}

export function roofingMillwork(group,slate,walnut,bead,{center,north,south,eave,ridge}) {
  const span=(south-north)/2+.46;
  const angle=Math.atan2(ridge-eave,span);
  const length=Math.hypot(span,ridge-eave);
  const axis=(north+south)/2;
  // Courses overlap from the eaves to the ridge.
  for(const side of [-1,1]){
    for(let row=0;row<10;row++){
      const t=(row+.5)/10;
      const y=THREE.MathUtils.lerp(ridge,eave,t)+.135;
      const z=axis+side*span*t;
      for(let tile=0;tile<12;tile++){
        const offset=row%2 ? .445 : 0;
        const min=Math.max(-5.49,-5.49+tile*.951-offset);
        const max=Math.min(5.49,-5.49+(tile+1)*.951-offset);
        const part=shaped(group,slate,max-min-.016,.062,length/10+.07,
          center+(min+max)/2,y,z,.016);
        part.rotation.x=side*angle;
      }
    }
    shaped(group,walnut,11.24,.19,.16,center,eave-.057,axis+side*(span+.04),.031);
    shaped(group,bead,11.17,.036,.085,center,eave-.15,axis+side*(span-.045),.012);
    for(let i=0;i<13;i++){
      const x=center-4.71+i*.784;
      curved(group,walnut,[[x,ridge-.23,axis],[x,eave+.44,axis+side*2.15],
        [x,eave-.19,axis+side*(span-.43)]],.030,6);
    }
    for(const x of [center-4.94,center+4.94]){
      const trim=shaped(group,walnut,.201,.134,length+.20,x,(eave+ridge)/2-.013,axis+side*span/2,.023);
      trim.rotation.x=side*angle;
    }
  }
  shaped(group,slate,11.19,.176,.28,center,ridge+.147,axis,.078);
}

export function seat(group,{x,z,walnut,bead,brass,velvet,linen}) {
  shaped(group,walnut,1.32,.135,.91,x,.724,z,.043);
  shaped(group,velvet,1.18,.192,.842,x,.872,z,.082);
  shaped(group,bead,1.19,.021,.852,x,.829,z,.010);
  for(const a of [-1,1]){
    for(const b of [-1,1]){
      const leg=place(group,new THREE.CylinderGeometry(.043,.031,.274,9),walnut,x+a*.547,.583,z+b*.347);
      leg.rotation.z=a*.095;
      place(group,new THREE.CylinderGeometry(.037,.029,.027,12),brass,x+a*.557,.464,z+b*.347);
    }
    const edge=x+a*.59;
    curved(group,walnut,[[edge,.74,z+.36],[edge,.94,z+.39],[edge,1.083,z+.34],
      [edge,1.174,z+.22],[edge,1.213,z-.27],[edge,1.169,z-.369]],.047);
    curved(group,bead,[[edge,1.12,z+.28],[edge,1.199,z+.14],[edge,1.246,z-.24]],.015);
    curved(group,walnut,[[edge,.73,z+.36],[edge,.56,z+.34],[edge,.518,z-.28]],.026,10);
  }
  const backFrame=shaped(group,walnut,1.18,.59,.19,x,1.11,z+.377,.071);
  backFrame.rotation.x=-.17;
  const cushion=shaped(group,linen,1.106,.558,.178,x,1.125,z+.314,.081);
  cushion.rotation.x=-.17;
  const pillow=shaped(group,velvet,.41,.325,.11,x-.33,1.045,z+.184,.049);
  pillow.rotation.z=-.17;
  pillow.rotation.x=-.19;
}

export function displayConsole(group,x,z,walnut,bead,brass,stone) {
  shaped(group,walnut,1.87,.134,.67,x,1.142,z,.054);
  shaped(group,bead,1.913,.032,.707,x,1.215,z,.016);
  shaped(group,stone,1.80,.021,.61,x,1.238,z,.010);
  shaped(group,walnut,1.615,.243,.52,x,.974,z,.032);
  shaped(group,bead,1.48,.142,.025,x,.979,z+.268,.012);
  shaped(group,brass,1.42,.010,.013,x,1.009,z+.282,.004);
  for(const offset of [-.714,.714]){
    for(const depth of [-.215,.215]){
      place(group,new THREE.CylinderGeometry(.054,.029,.433,10),walnut,x+offset,.668,z+depth);
      place(group,new THREE.CylinderGeometry(.035,.028,.046,10),brass,x+offset,.471,z+depth);
    }
  }
}

export function opalLantern(group,brass,stem,pane,x,y,z,hang) {
  const shell=new THREE.Group();
  shell.position.set(x,y,z);
  group.add(shell);
  const sides=8;
  for(const [height,radius,thickness] of [[-.185,.154,.026],[.182,.140,.037],[.216,.106,.022]]){
    place(shell,new THREE.CylinderGeometry(radius,radius+.009,thickness,sides),brass,0,height,0);
  }
  place(shell,new THREE.CylinderGeometry(.116,.136,.342,sides,1,true),pane,0,0,0);
  for(let i=0;i<sides;i++){
    const a=i*tau/sides;
    curved(shell,brass,[[.15*Math.cos(a),-.185,.15*Math.sin(a)],
      [.152*Math.cos(a),-.048,.152*Math.sin(a)],[.126*Math.cos(a),.179,.126*Math.sin(a)]],.008,6);
  }
  if(hang){
    const top=4.28-y;
    place(shell,new THREE.CylinderGeometry(.013,.013,top-.24,12),stem,0,(top+.24)/2,0);
    place(shell,new THREE.CylinderGeometry(.085,.067,.031,12),brass,0,top,0);
  }
}
