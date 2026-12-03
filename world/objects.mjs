import * as THREE from "./vendor/three.module.js";
import {RoundedBoxGeometry} from "./vendor/RoundedBoxGeometry.js";
import {mergeGeometries} from "./vendor/BufferGeometryUtils.js";
import {paintedTexture} from "./materials.mjs?v=timber";

const pi=Math.PI;
const enamel=(color,metalness=.08,roughness=.56)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
const brass=enamel(0xc19150,.62,.30), copper=enamel(0xad653e,.56,.34);
const dark=enamel(0x243337,.38,.37), green=enamel(0x245047), cream=enamel(0xe3ceac);
const leather=enamel(0x714236), blue=enamel(0x294755), porcelain=enamel(0xc5c8b7,.08,.28);
const light=new THREE.MeshBasicMaterial({color:0xffdda0});
const jewel=new THREE.MeshStandardMaterial({color:0x46c5cb,emissive:0x126b76,emissiveIntensity:.5,roughness:.18,metalness:.46});
const glass=new THREE.MeshPhysicalMaterial({color:0x87d1de,transparent:true,opacity:.38,roughness:.18,depthWrite:false});
const invisible=new THREE.MeshBasicMaterial({visible:false});
const up=new THREE.Vector3(0,1,0);

function mesh(group,geo,mat,x,y,z){
  const part=new THREE.Mesh(geo,mat);
  part.position.set(x,y,z);group.add(part);
  return part;
}
function block(g,mat,w,h,d,x,y,z,round=.009){
  return mesh(g,new RoundedBoxGeometry(w,h,d,1,Math.min(round,w*.28,h*.28,d*.28)),mat,x,y,z);
}
function rod(g,mat,a,b,r,end=r){
  const from=new THREE.Vector3(...a), to=new THREE.Vector3(...b);
  const v=to.clone().sub(from),p=from.lerp(to,.5);
  const part=mesh(g,new THREE.CylinderGeometry(end,r,v.length(),18),mat,p.x,p.y,p.z);
  part.quaternion.setFromUnitVectors(up,v.normalize());return part;
}
function ring(g,mat,r,t,x,y,z){
  return mesh(g,new THREE.TorusGeometry(r,t,7,40),mat,x,y,z);
}
function bead(g,mat,r,x,y,z){
  return mesh(g,new THREE.SphereGeometry(r,18,12),mat,x,y,z);
}
function turned(g,mat,profile,x=0,z=0){
  const points=profile.map(([r,y])=>new THREE.Vector2(r,y));
  return mesh(g,new THREE.LatheGeometry(points,32),mat,x,0,z);
}
function print(g,w,h,x,y,z,paint){
  const map=paintedTexture(512,384,paint);
  const mat=new THREE.MeshStandardMaterial({map,roughness:.88,side:THREE.DoubleSide});
  return mesh(g,new THREE.PlaneGeometry(w,h),mat,x,y,z);
}
function curve(g,mat,points,r){
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return mesh(g,new THREE.TubeGeometry(path,24,r,7,false),mat,0,0,0);
}
function platform(g,w=.52,d=.31){
  block(g,dark,w,.058,d,0,.033,0,.022);
  block(g,brass,w*.96,.012,d*.96,0,.067,0);
}
function page(ctx,w,h){
  ctx.fillStyle="#ebe0bf";ctx.fillRect(0,0,w,h);
  ctx.strokeStyle="#a18a66";ctx.strokeRect(16,16,w-32,h-32);
  ctx.fillStyle="#4c4840";
  for(let i=0;i<12;i++)ctx.fillRect(52,55+i*24,266+Math.sin(i*55)*90,3);
}
function tea(g){
  turned(g,green,[[0,.03],[.11,.03],[.19,.11],[.21,.20],[.172,.27],[.125,.29],[.11,.30],[0,.30]]);
  turned(g,brass,[[0,.30],[.13,.302],[.105,.325],[.06,.335],[0,.335]]);
  bead(g,dark,.034,0,.36,0);
  curve(g,green,[[-.13,.12,0],[-.23,.15,0],[-.31,.26,0],[-.38,.275,0]],.042);
  curve(g,brass,[[.13,.08,0],[.292,.145,0],[.29,.25,0],[.13,.265,0]],.022);
  ring(g,brass,.176,.006,0,.266,0).rotation.x=pi/2;
  turned(g,porcelain,[[0,0],[.055,0],[.082,.097],[.067,.098],[.056,.025],[0,.025]],.26,.19);
  rod(g,leather,[.26,.079,.19],[.26,.083,.19],.070);
}
function calendar(g){
  block(g,leather,.51,.035,.275,0,.022,0);
  block(g,cream,.465,.372,.044,0,.226,-.02).rotation.x=-.19;
  const sheet=print(g,.438,.348,0,.226,.008,(ctx,w,h)=>{
    ctx.fillStyle="#e4d7b6";ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#994d3b";ctx.fillRect(0,0,w,73);
    ctx.fillStyle="#fff3d4";ctx.font="41px serif";ctx.fillText("青 历",193,54);
    ctx.font="29px serif";ctx.textAlign="center";
    for(let n=1;n<=31;n++){
      const col=(n-1)%7;
      ctx.fillStyle=col>4?"#9d4936":"#464037";ctx.fillText(n,54+col*67,133+Math.floor((n-1)/7)*51);
    }
  });
  sheet.rotation.x=-.19;
  for(let i=0;i<6;i++)ring(g,brass,.038,.007,-.17+i*.068,.405,-.052).rotation.y=pi/2;
}
function clock(g,animate){
  block(g,leather,.47,.073,.242,0,.044,0,.023);
  rod(g,dark,[0,.266,-.1],[0,.266,.056],.197);
  ring(g,brass,.18,.022,0,.266,.068);
  rod(g,cream,[0,.266,.055],[0,.266,.072],.169);
  for(let i=0;i<12;i++){
    const a=i*pi/6;
    block(g,leather,.011,.027,.008,.145*Math.sin(a),.266+.145*Math.cos(a),.075).rotation.z=-a;
  }
  for(const side of [-1,1])bead(g,brass,.080,side*.128,.437,0).scale.y=.63;
  const hands=[.109,.137].map((length,i)=>{
    const center=new THREE.Group();center.position.set(0,.266,.083+i*.007);g.add(center);
    block(center,i?leather:dark,.012,length,.01,0,length*.5,0);
    return center;
  });
  bead(g,brass,.017,0,.266,.10);
  animate((time,hour)=>{
    hands[0].rotation.z=-hour*pi/6;
    hands[1].rotation.z=-hour*2*pi;
  });
}
function pot(g,animate){
  turned(g,copper,[[0,0],[.163,0],[.211,.069],[.23,.237],[.212,.255],[.199,.231],[.181,.062],[0,.057]]);
  ring(g,brass,.225,.016,0,.242,0).rotation.x=pi/2;
  for(const side of [-1,1])ring(g,dark,.062,.015,side*.24,.184,0).scale.y=.68;
  rod(g,leather,[0,.207,0],[0,.212,0],.196);
  const vapour=Array.from({length:5},(_,i)=>{
    const steam=new THREE.MeshBasicMaterial({color:0xffe9d0,transparent:true,opacity:.09,depthWrite:false});
    return bead(g,steam,.044,Math.sin(i)*.08,.26,Math.cos(i)*.06);
  });
  animate(time=>vapour.forEach((p,i)=>{
    const age=(time*.43+i/5)%1;
    p.position.y=.24+age*.39;p.position.x=.069*Math.sin(age*4+i);
    p.scale.setScalar(.48+1.29*age);p.material.opacity=.09*Math.sin(age*pi);
  }));
}
function armillary(g,animate){
  turned(g,dark,[[0,0],[.26,0],[.26,.08],[.18,.135],[.096,.16],[.064,.68],[.134,.75],[.134,.81],[0,.81]]);
  for(const y of [.088,.2,.67,.755])ring(g,brass,y<.12?.239:.110,.016,0,y,0).rotation.x=pi/2;
  const center=new THREE.Group();center.position.y=1.23;g.add(center);
  const sphere=bead(center,jewel,.12,0,0,0);
  sphere.userData.moving=true;
  const outer=ring(center,brass,.442,.019,0,0,0);
  outer.rotation.y=.35;
  ring(center,brass,.426,.014,0,0,0).rotation.x=pi/2;
  const hoops=[];
  for(let i=0;i<3;i++){
    const hoop=ring(center,i===1?copper:brass,.26+i*.05,.009,0,0,0);
    hoop.rotation.x=.74+i*.59;
    bead(hoop,i===1?jewel:light,.032,.26+i*.05,0,0);
    hoops.push(hoop);
  }
  animate(time=>{
    hoops.forEach((hoop,i)=>{hoop.rotation.y=time*(.24+i*.08)+i;hoop.rotation.z=time*.39;});
    sphere.scale.setScalar(1+.05*Math.sin(time*1.8));
  });
}
function typewriter(g){
  platform(g,.57,.415);
  block(g,green,.525,.154,.235,0,.143,-.067,.034);
  rod(g,dark,[-.25,.26,-.113],[.25,.26,-.113],.062);
  for(const x of [-.27,.27])rod(g,brass,[x,.26,-.113],[x*1.09,.26,-.113],.037);
  print(g,.348,.245,0,.343,-.108,page).rotation.x=-.15;
  for(let r=0;r<4;r++)for(let k=0;k<9;k++){
    const x=(k-4)*.049+(r%2)*.014,y=.10+r*.031,z=.175-r*.057;
    rod(g,brass,[x,y-.031,z],[x,y,z],.008);
    rod(g,cream,[x,y,z],[x,y+.011,z],.019);
  }
  block(g,brass,.26,.017,.033,0,.093,.216);
}
function manuscript(g){
  for(let i=0;i<3;i++)block(g,i===2?cream:leather,.47,.044,.39,0,.028+i*.049,0).rotation.y=i*.075-.1;
  print(g,.425,.33,0,.15,0,page).rotation.x=-pi/2;
  rod(g,dark,[-.207,.158,.113],[.095,.168,-.162],.019);
  rod(g,brass,[.094,.168,-.16],[.135,.169,-.198],.019,.001);
  turned(g,blue,[[0,0],[.068,0],[.083,.09],[.048,.125],[.046,.17],[0,.17]],.17,.141);
  rod(g,brass,[.17,.16,.141],[.17,.192,.141],.048);
}
function scroll(g){
  print(g,.47,.39,0,.080,0,page).rotation.x=-pi/2;
  for(const side of [-1,1]){
    const x=side*.218;
    rod(g,cream,[x,.08,-.208],[x,.08,.208],.052);
    rod(g,brass,[x,.08,.206],[x,.08,.242],.038);
    ring(g,copper,.046,.007,x,.08,.217);
  }
  ring(g,leather,.048,.015,.069,.093,.05).rotation.x=pi/2;
}
function papers(g){
  for(const side of [-1,1]){
    const x=side*.128;
    const cover=block(g,blue,.259,.042,.36,x,.124,0);
    cover.rotation.z=side*.26;
    const sheet=print(g,.244,.331,x,.154,.003,page);
    sheet.rotation.set(-pi/2,-side*.26,0);
  }
  rod(g,brass,[-.105,.235,-.13],[.105,.235,-.13],.013);
  block(g,leather,.53,.081,.353,0,.048,-.006);
}
function magnifier(g){
  block(g,blue,.43,.083,.31,0,.048,0);
  block(g,cream,.408,.055,.288,0,.065,0);
  ring(g,brass,.148,.017,-.058,.273,.023);
  rod(g,glass,[-.058,.273,.018],[-.058,.273,.025],.137);
  rod(g,leather,[.033,.172,.023],[.205,.037,.104],.027,.039);
  rod(g,brass,[.034,.175,.023],[.084,.134,.045],.032);
}
function microscope(g){
  platform(g);
  curve(g,brass,[[-.128,.077,0],[-.175,.274,0],[-.15,.441,0],[-.045,.479,0]],.045);
  block(g,dark,.313,.038,.245,.02,.186,0);
  rod(g,cream,[.112,.292,0],[-.065,.574,0],.052,.067);
  rod(g,dark,[-.065,.574,0],[-.122,.672,0],.046);
  rod(g,brass,[.11,.291,0],[.143,.229,0],.032,.019);
  rod(g,brass,[-.144,.395,.025],[-.144,.395,.107],.047);
  bead(g,jewel,.031,.10,.218,0);
}
function coils(g){
  platform(g,.55);
  for(const side of [-1,1]){
    const x=side*.124;
    rod(g,brass,[x,.071,0],[x,.259,0],.018);
    for(let n=0;n<7;n++)ring(g,copper,.161,.012,x+n*.0125-.038,.269,0).rotation.y=pi*.36;
  }
  bead(g,glass,.088,0,.263,0);bead(g,light,.048,0,.263,0);
  rod(g,brass,[0,.10,0],[0,.188,0],.018);
}
function optical(g){
  platform(g,.61);
  for(const x of [-.238,.229]){
    rod(g,brass,[x,.07,0],[x,.252,0],.021);
    rod(g,dark,[x-.037,.245,0],[x+.037,.245,0],.075);
  }
  block(g,jewel,.13,.235,.145,0,.187,0).rotation.y=.52;
  rod(g,new THREE.MeshBasicMaterial({color:0xff6652}),[-.205,.245,0],[.195,.245,0],.009);
}
function scope(g,animate){
  block(g,green,.56,.37,.29,0,.217,0,.034);
  block(g,brass,.39,.286,.025,-.046,.223,.152);
  const display=print(g,.372,.266,-.046,.223,.167,(ctx,w,h)=>{
    ctx.fillStyle="#0c292a";ctx.fillRect(0,0,w,h);
    ctx.strokeStyle="#306260";ctx.lineWidth=1.4;
    for(let x=0;x<w;x+=48)for(let y=0;y<h;y+=48)ctx.strokeRect(x,y,48,48);
    ctx.beginPath();ctx.strokeStyle="#a6eed3";ctx.lineWidth=6;
    for(let i=0;i<w;i++)ctx.lineTo(i,h-27-i*5.4*Math.exp(-i/110)-105*Math.exp(-((i-295)**2)/2200)+Math.sin(i*.53)*3);
    ctx.stroke();
  });
  display.material.emissiveMap=display.material.map;display.material.emissive.set(0xffffff);
  animate(time=>{display.material.emissiveIntensity=.74+.12*Math.sin(time*3.1);});
  for(const y of [.146,.278])rod(g,brass,[.21,y,.142],[.21,y,.18],.045);
}
function slate(g){
  block(g,leather,.63,.44,.051,0,.276,0);
  block(g,brass,.62,.036,.139,0,.055,0);
  print(g,.568,.385,0,.277,.031,(ctx,w,h)=>{
    ctx.fillStyle="#214640";ctx.fillRect(0,0,w,h);
    ctx.strokeStyle="#9bbeb1";ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(54,224);ctx.lineTo(458,224);ctx.moveTo(235,21);ctx.lineTo(235,337);ctx.stroke();
    ctx.beginPath();ctx.strokeStyle="#f4e7c9";ctx.lineWidth=4;
    for(let i=-161;i<171;i++)ctx.lineTo(235+i,244+i*.98-i*i/97);
    ctx.stroke();ctx.fillStyle="#f7e8c8";ctx.font="italic 30px serif";ctx.fillText("f (x)",48,67);
  });
}
function projector(g,animate){
  platform(g,.49,.32);
  block(g,blue,.43,.24,.285,0,.207,0,.024);
  rod(g,brass,[.066,.217,.13],[.066,.217,.284],.086,.103);
  rod(g,jewel,[.066,.217,.283],[.066,.217,.292],.087);
  const reels=[];
  for(const x of [-.112,.129]){
    const wheel=ring(g,brass,.114,.013,x,.441,0);
    bead(wheel,dark,.035,0,0,0);
    for(let n=0;n<3;n++)block(wheel,brass,.207,.014,.018,0,0,0).rotation.z=n*pi/3;
    reels.push(wheel);
  }
  animate(time=>reels.forEach(wheel=>{wheel.rotation.z=time*.73;}));
}
function wafer(g){
  platform(g,.46,.27);
  rod(g,brass,[0,.069,0],[0,.234,0],.022);
  ring(g,brass,.202,.012,0,.28,0);
  const texture=paintedTexture(384,384,(ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,h,w,0);
    ["#203f5d","#58b1a6","#e0c48a","#98668e","#365c7e"].forEach((color,i)=>grad.addColorStop(i/4,color));
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle="#203445a8";ctx.lineWidth=1.6;
    for(let x=0;x<w;x+=23)for(let y=0;y<h;y+=21)ctx.strokeRect(x,y,23,21);
  });
  mesh(g,new THREE.CircleGeometry(.194,44),new THREE.MeshStandardMaterial({map:texture,roughness:.29,metalness:.26}),0,.28,.002);
}

function atlas(g){
  for(const side of [-1,1]){
    const center=side*.193;
    block(g,leather,.389,.043,.564,center,.033,0,.014);
    block(g,brass,.373,.009,.545,center,.057,0);
    for(let i=0;i<4;i++){
      const page=block(g,i%2?cream:porcelain,.352,.014,.513,center,.066+i*.011,.002);
      page.rotation.z=side*.045;
    }
    const map=paintedTexture(400,576,(ctx,w,h)=>{
      ctx.fillStyle="#e9d4a4";ctx.fillRect(0,0,w,h);
      for(const inset of [18,24]){
        ctx.strokeStyle="#9a692f";ctx.lineWidth=2;ctx.strokeRect(inset,inset,w-2*inset,h-2*inset);
      }
      ctx.translate(w/2,h/2);
      if(side<0){
        ctx.textAlign="center";ctx.fillStyle="#5e3528";
        ctx.font='62px "Folio Serif", serif';ctx.fillText("光 迹",0,-62);
        for(let i=0;i<9;i++){
          const span=79+Math.sin(i*3)*17;
          ctx.fillRect(-span,36+i*14,2*span,1.5);
        }
      }else{
        ctx.strokeStyle="#81572f";ctx.lineWidth=2;
        for(let i=0;i<6;i++){
          ctx.beginPath();ctx.ellipse(0,0,136-i*8,125-i*15,i*.56,0,pi*2);ctx.stroke();
        }
        for(let i=0;i<32;i++){
          const t=i*2.4,r=26+Math.sqrt(i/32)*124;
          ctx.fillStyle=i%3?"#733928":"#aa783d";
          ctx.beginPath();ctx.arc(r*Math.sin(t),r*Math.cos(t),2+i%4,0,pi*2);ctx.fill();
        }
        ctx.fillStyle="#7b5032";ctx.beginPath();ctx.arc(0,0,16,0,pi*2);ctx.fill();
      }
    });
    const sheet=new THREE.PlaneGeometry(.362,.515,14,1);
    const pos=sheet.attributes.position;
    for(let i=0;i<pos.count;i++){
      const amount=pos.getX(i)/.362*side+.5;
      pos.setZ(i,.012+.028*Math.sin(amount*pi)+.014*amount);
    }
    sheet.computeVertexNormals();
    const leaf=mesh(g,sheet,new THREE.MeshStandardMaterial({map,roughness:.92}),center,.112,0);
    leaf.rotation.x=-pi/2;
    for(const z of [-.256,.256])block(g,brass,.058,.019,.031,side*.349,.065,z);
  }
  rod(g,leather,[0,.059,-.279],[0,.059,.279],.038);
  block(g,leather,.027,.008,.339,.018,.131,.161);
}
function moorings(scene){
  const posts=new THREE.Group();
  const rope=enamel(0x8e7254);
  for(const z of [13.2,15.3]){
    const xs=[-19.05,-15.3,-11.5,-8.5];
    xs.forEach((x,i)=>{
      for(const y of [.50,.54,.58])ring(posts,rope,.154,.018,x,y,z).rotation.x=pi/2;
      if(i>0){
        const start=xs[i-1];
        curve(posts,rope,[[start,.555,z],[(start+x)*.5,.344,z],[x,.555,z]],.018);
      }
    });
  }
  for(const [x,z] of [[-8.50,13.2],[-15.30,15.3],[-19.05,13.2]]){
    const y=.74;
    block(posts,dark,.252,.067,.253,x,y,z);
    rod(posts,brass,[x,y+.028,z],[x,y+.096,z],.09,.076);
    rod(posts,light,[x,y+.088,z],[x,y+.276,z],.063,.073);
    for(let k=0;k<4;k++){
      const a=k*pi/2;
      rod(posts,dark,[x+.098*Math.cos(a),y+.071,z+.098*Math.sin(a)],
        [x+.095*Math.cos(a),y+.30,z+.095*Math.sin(a)],.012);
    }
    rod(posts,dark,[x,y+.285,z],[x,y+.355,z],.139,.061);
    ring(posts,brass,.049,.008,x,y+.39,z);
  }
  combine(posts);scene.add(posts);
  const dockLight=new THREE.PointLight(0xffba75,6.5,5.8,2);
  dockLight.position.set(-15.24,1.12,15.18);scene.add(dockLight);
}

// Batch the stationary brass, wood and keys. Moving parts keep their own transforms.
function combine(group){
  const batches=new Map();
  for(const child of group.children){
    if(!child.isMesh||child.children.length||child.material.transparent||child.userData.moving)continue;
    const list=batches.get(child.material)||[];
    list.push(child);batches.set(child.material,list);
  }
  for(const [material,parts] of batches){
    if(parts.length<2)continue;
    const pieces=parts.map(part=>{
      part.updateMatrix();
      const geometry=part.geometry.index?part.geometry.toNonIndexed():part.geometry;
      geometry.applyMatrix4(part.matrix);
      return geometry;
    });
    const combined=mergeGeometries(pieces);
    if(!combined)continue;
    for(const part of parts)part.removeFromParent();
    mesh(group,combined,material,0,0,0);
  }
}
export function furnish(scene,m,solid,works){
  const clickable=[],effects=[];
  moorings(scene);
  const addEffect=fn=>effects.push(fn);
  function place(parent,id,position,size,build,zone="room",turn=0){
    const model=new THREE.Group();parent.add(model);model.position.set(...position);model.rotation.y=turn;
    build(model,addEffect);
    combine(model);
    model.traverse(part=>{if(part.isMesh){part.receiveShadow=true;part.castShadow=!part.material.transparent;}});
    const [w,h,d]=size;
    const target=mesh(model,new THREE.BoxGeometry(w,h,d),invisible,0,h*.5,0);
    target.userData={...works[id],zone,outside:zone==="outside"};
    clickable.push(target);
  }
  function table(x,y,z,width,depth,turn,zone){
    const group=new THREE.Group();group.position.set(x,y,z);group.rotation.y=turn;scene.add(group);
    const legHeight=y-(zone==="loft"?2.82:.24)-.10;
    block(group,m.shelf,width,.095,depth,0,-.048,0,.024);
    block(group,m.trim,width-.1,.107,depth-.07,0,-.146,0);
    block(group,brass,width-.052,.011,depth-.035,0,-.091,0);
    for(const side of [-1,1])for(const end of [-1,1]){
      const px=side*(width/2-.11),pz=end*(depth/2-.096);
      rod(group,m.trim,[px,-.1-legHeight,pz],[px,-.1,pz],.053,.073);
      rod(group,brass,[px,-legHeight-.05,pz],[px,-legHeight-.014,pz],.065);
    }
    combine(group);
    group.children.forEach(part=>{part.receiveShadow=true;part.castShadow=true;});
    if(zone!=="loft"){
      const alongX=Math.abs(Math.cos(turn))>.5;
      const a=(alongX?width:depth)*.5,b=(alongX?depth:width)*.5;
      solid(x-a,x+a,z-b,z+b);
    }
    return group;
  }
  const teaTable=table(-3.22,1.035,4.86,2.92,.75,pi,"room");
  place(teaTable,"qingli",[-.93,0,0],[.56,.46,.31],calendar);
  place(teaTable,"home-menu",[0,0,-.015],[.76,.41,.49],tea);
  place(teaTable,"attention",[.94,0,0],[.49,.52,.28],clock);
  place(scene,"convection",[-2.47,2.375,-4.53],[.63,.36,.47],pot);
  const writing=table(5.70,1.085,-1.70,3.79,.88,-pi/2,"room");
  place(writing,"papers",[-1.49,0,0],[.62,.27,.46],papers);
  place(writing,"literature-search",[-.76,0,.02],[.57,.46,.38],magnifier);
  place(writing,"vscode",[0,0,-.045],[.66,.49,.50],typewriter);
  place(writing,"latex-preview",[.77,0,.018],[.60,.18,.51],scroll);
  place(writing,"pku-report",[1.49,0,.02],[.61,.23,.50],manuscript);
  const instruments=table(2.91,3.588,-3.29,3.31,.66,0,"loft");
  place(instruments,"tem",[-1.14,0,0],[.55,.68,.38],microscope,"loft");
  place(instruments,"optical-pumping",[-.39,0,0],[.58,.47,.38],coils,"loft");
  place(instruments,"electro-optic",[.37,0,0],[.65,.37,.35],optical,"loft");
  place(instruments,"beta",[1.14,0,0],[.61,.46,.42],scope,"loft");
  const teaching=table(4.39,3.48,-1.45,2.40,.55,-pi/2,"loft");
  place(teaching,"functions",[-.79,0,0],[.67,.51,.20],slate,"loft");
  place(teaching,"slides",[0,0,0],[.56,.58,.53],projector,"loft");
  place(teaching,"lithography",[.78,0,0],[.55,.49,.31],wafer,"loft");
  place(scene,"quantum",[-12.56,.19,15.04],[.89,1.70,.80],armillary,"outside",pi);
  const bench=new THREE.Group();scene.add(bench);
  place(bench,"journal",[-5.40,1.013,3.42],[.50,.21,.48],manuscript,"room",pi/2);
  const volume=new THREE.Group();volume.position.set(-5.34,1.011,2.40);volume.rotation.y=pi/2-.09;bench.add(volume);
  atlas(volume);combine(volume);
  const anthology=mesh(volume,new THREE.BoxGeometry(.81,.18,.57),invisible,0,.094,0);
  anthology.userData={kind:"book",label:"光迹 · 文集",href:"reading.html",meta:"实验、研究与手记",books:[]};
  clickable.push(anthology);
  place(bench,"class-notes",[-5.45,1.013,1.54],[.53,.27,.41],papers,"room",pi/2);
  return {clickable,tick(time,hour){for(const run of effects)run(time,hour);}};
}
