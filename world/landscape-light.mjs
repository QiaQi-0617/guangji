import * as THREE from "./vendor/three.module.js";

const daylightPalette = `
  vec3 airColor(float y,float day,float dusk,float dawn,float autumn){
    vec3 zenith=mix(vec3(.003,.007,.034),vec3(.038,.164,.427),day);
    vec3 horizon=mix(vec3(.036,.081,.149),vec3(.57,.76,.87),day);
    vec3 blush=mix(vec3(.25,.105,.052),vec3(.22,.139,.143),dawn);
    horizon+=dusk*blush*(.86+.27*autumn);
    horizon=mix(horizon,vec3(.89,.374,.174)+dawn*vec3(.04,.087,.137),.69*dusk);
    vec3 sky=mix(horizon,zenith,smoothstep(-.058,.60,y));
    return mix(sky,vec3(.192,.102,.244),dusk*.57*exp(-pow(abs(y-.27)*7.2,2.)));
  }
  float hash(vec2 p){
    return fract(sin(dot(p,vec2(124.1,317.7)))*43758.54);
  }
  float softNoise(vec2 p){
    vec2 cell=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(cell),hash(cell+vec2(1.,0.)),f.x),
      mix(hash(cell+vec2(0.,1.)),hash(cell+vec2(1.,1.)),f.x),f.y);
  }
`;

export const skyVertex = `
  varying vec3 direction;
  void main(){
    direction=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;

export const skyFragment = `
  uniform float day;
  uniform float dusk;
  uniform float dawn;
  uniform float autumn;
  uniform float time;
  uniform vec3 skyLight;
  uniform vec3 moonLight;
  varying vec3 direction;
  ${daylightPalette}

  void main(){
    vec3 d=normalize(direction);
    vec3 color=airColor(d.y,day,dusk,dawn,autumn);
    float solar=max(0.,dot(d,skyLight));
    float sunAbove=smoothstep(-.14,.08,skyLight.y);
    float warm=pow(solar,8.)*exp(-abs(d.y-.033)*7.3)*dusk*sunAbove;
    color+=warm*vec3(.41,.156,.066);
    float belt=(d.y-.135)*5.1;
    float bearing=max(0.,dot(normalize(d.xz+vec2(.00003)),normalize(skyLight.xz)));
    float afterglow=dusk*bearing*bearing*bearing*exp(-belt*belt);
    color+=afterglow*mix(vec3(.136,.062,.072),vec3(.119,.080,.119),dawn);
    color+=pow(solar,85.)*vec3(.25,.146,.065)*sunAbove;
    color+=smoothstep(.99988,.99996,solar)*vec3(1.,.79,.49)*sunAbove;

    float night=(1.-smoothstep(.16,.76,day))*(1.-.68*dusk);
    float lunar=max(0.,dot(d,moonLight));
    color+=pow(lunar,140.)*vec3(.065,.109,.180)*night;
    color+=pow(lunar,1800.)*vec3(.17,.21,.28)*night;
    vec3 moonRight=normalize(cross(vec3(0.,1.,0.),moonLight));
    vec3 moonUp=cross(moonLight,moonRight);
    vec2 p=vec2(dot(d,moonRight),dot(d,moonUp))/.0107;
    float disk=(1.-smoothstep(.92,1.015,length(p)))*step(.99,lunar);
    float maria=softNoise(p*3.4+vec2(21.7,4.3))*.61+softNoise(p*8.5)*.25+softNoise(p*27.)*.14;
    float rim=sqrt(max(0.,1.-dot(p,p)));
    vec3 moonColor=mix(vec3(.90,.94,1.),vec3(.49,.56,.66),smoothstep(.40,.72,maria)*.61);
    color=mix(color,moonColor*(.74+.26*rim),disk*night);

    vec2 cloudUV=vec2(atan(d.x,-d.z)*5.8+time*.010,d.y*38.);
    float cloud=softNoise(cloudUV)+.38*softNoise(cloudUV*2.4)+.135*softNoise(cloudUV*5.3);
    float wisps=smoothstep(.78,1.25,cloud)*smoothstep(.007,.061,d.y)*(1.-smoothstep(.19,.44,d.y));
    float veil=wisps*(.26+day*.35+.22*dusk);
    vec3 silk=airColor(d.y*.63,day,dusk,dawn,autumn)*1.16;
    silk+=vec3(.06,.088,.128)*pow(lunar,38.)*night +
      warm*vec3(.33,.145,.06)+afterglow*vec3(.26,.114,.083);
    color=mix(color,silk,veil);
    // Perspective cloud deck. Light catches the ragged lower edge at sunset.
    vec2 uvSky=d.xz/(.16+max(d.y,0.))*vec2(1.4,2.2)+time*vec2(.004,.009);
    float curls=softNoise(uvSky*1.9)+.46*softNoise(uvSky*4.2)+.21*softNoise(uvSky*9.4)+.09*softNoise(uvSky*24.);
    float cloudMass=smoothstep(.84,1.24,curls)*smoothstep(.01,.13,d.y);
    float edgeLight=exp(-abs(curls-.94)*8.);
    vec3 cloudTone=mix(vec3(.041,.068,.142),vec3(.87,.89,.87),day);
    cloudTone=mix(cloudTone,vec3(.24,.13,.237)+vec3(.91,.47,.233)*edgeLight,dusk*.86);
    color=mix(color,cloudTone,cloudMass*(.23+.37*day+.49*dusk));
    color+=dusk*vec3(.35,.113,.054)*exp(-abs(d.y-.146)*9.)*(.38+.62*bearing);
    if(night>.02){
      float plane=dot(d,normalize(vec3(.66,.63,.41)));
      float nebula=softNoise(d.xy*8.+d.z*3.)+.5*softNoise(d.yz*16.)+.2*softNoise(d.xz*54.);
      float dust=exp(-abs(plane+.14*(nebula-.8))*8.)*smoothstep(.14,.48,d.y);
      color+=night*dust*vec3(.055,.054,.14)*smoothstep(.37,1.4,nebula);
    }
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }
`;

export const waterVertex = `
  varying vec3 lakePoint;
  void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    lakePoint=world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;

export const waterFragment = `
  uniform float time;
  uniform float day;
  uniform float dusk;
  uniform float dawn;
  uniform float autumn;
  uniform float wind;
  uniform vec3 skyLight;
  uniform vec3 moonLight;
  varying vec3 lakePoint;
  ${daylightPalette}

  void main(){
    vec2 p=lakePoint.xz;
    vec3 view=normalize(cameraPosition-lakePoint);
    float distanceToEye=distance(lakePoint,cameraPosition);
    float far=smoothstep(10.,105.,distanceToEye);
    float phase=time*(.58+wind*.58);
    float waveA=.69*p.x+.23*p.y+phase*.51;
    float waveB=.28*p.x-.58*p.y-phase*.61;
    float rippleA=3.20*p.x-1.45*p.y+phase*.93;
    float rippleB=2.15*p.x+2.67*p.y-phase*1.25;
    vec2 broad=vec2(.031*cos(waveA)+.017*cos(waveB),.027*cos(waveA)-.032*cos(waveB));
    vec2 fine=vec2(.021*cos(rippleA)+.012*cos(rippleB),-.024*cos(rippleA)+.017*cos(rippleB));
    vec2 slopes=(broad+fine*(1.-far*.72))*(.71+wind*.53);
    vec3 normal=normalize(vec3(-slopes.x,1.,-slopes.y));
    vec3 reflected=reflect(-view,normal);
    float fresnel=.27+.73*pow(1.-clamp(dot(view,normal),0.,1.),3.1);
    float beach=-10.4+sin(p.y*.055)*1.6+sin(p.y*.13)*.66+.29*sin(p.y*.41)+.13*cos(p.y*.91);
    float offshore=max(0.,beach+.30-p.x);
    vec3 deep=mix(vec3(.009,.026,.039),vec3(.035,.143,.154),day);
    vec3 sky=airColor(max(.008,reflected.y),day,dusk,dawn,autumn);
    vec3 water=mix(deep,sky*.80,fresnel*.91);

    vec2 azimuth=normalize(reflected.xz+vec2(.00003));
    float hillShade=1.-smoothstep(.035,.143,reflected.y+.020*sin(atan(azimuth.x,azimuth.y)*13.));
    hillShade*=smoothstep(.12,.88,-azimuth.x);
    water=mix(water,deep*.82,hillShade*fresnel*.23);

    float sunSpec=max(0.,dot(reflected,skyLight));
    float moonSpec=max(0.,dot(reflected,moonLight));
    float night=(1.-smoothstep(.16,.76,day))*(1.-.68*dusk);
    float glitter=.44+.56*softNoise(vec2(p.x*.61,p.y*1.7+phase*.51));
    float silver=(pow(moonSpec,410.)*.32+pow(moonSpec,1900.)*.65)*glitter;
    silver+=pow(moonSpec,80.)*.084;
    float sunAbove=smoothstep(-.12,.10,skyLight.y);
    float gold=(pow(sunSpec,245.)*.22+pow(sunSpec,1070.)*.56)*glitter*sunAbove;
    water+=silver*vec3(.67,.83,1.0)*night;
    water+=gold*mix(vec3(.61,.79,.91),vec3(1.,.62,.32),dusk);
    vec2 streak=p*vec2(2.6,9.4)+vec2(sin(phase*.47+p.y),phase*.79);
    float shards=smoothstep(.57,.97,softNoise(streak));
    float track=pow(max(0.,dot(azimuth,normalize(skyLight.xz))),72.);
    float shimmer=track*exp(-abs(skyLight.y-reflected.y)*4.1)*shards;
    water+=vec3(1.,.65,.29)*shimmer*(.17*day+1.19*dusk);
    water+=vec3(.45,.67,1.)*night*shards*pow(moonSpec,86.)*.63;
    float seams=pow(.5+.5*sin(waveB*2.+.65*sin(waveA)+.16*sin(rippleA)),14.);
    water+=vec3(.017,.036,.052)*seams*(1.-far)*(.57+day*.44);

    float shoal=exp(-offshore*.65)*(1.-fresnel*.71);
    vec3 pebble=mix(vec3(.031,.051,.055),vec3(.112,.157,.128),day);
    water=mix(water,pebble,shoal*(.67+.13*sin(waveA)));
    float edge=exp(-abs(offshore-.10-.11*sin(phase*1.25+p.y*.43))*10.);
    water+=edge*(.016+.021*day)*(.48+.52*sin(p.y*2.4+phase));
    gl_FragColor=vec4(water,1.);
    #include <colorspace_fragment>
  }
`;

const ridgeVertex=`
  attribute vec2 terrain;
  varying vec2 land;
  void main(){
    land=terrain;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;

const ridgeFragment=`
  uniform float day;
  uniform float dusk;
  uniform float autumn;
  uniform float snow;
  uniform float rangeIndex;
  varying vec2 land;
  ${daylightPalette}
  void main(){
    float depth=rangeIndex/3.;
    float shoulders=softNoise(vec2(land.x*8.3,land.y*1.5));
    float cracks=softNoise(vec2(land.x*24.5+land.y*.71,land.y*4.8));
    float brush=softNoise(vec2(land.x*74.0,land.y*13.3));
    float gullies=softNoise(vec2(land.x*39.+.55*sin(land.y*4.3),land.y*2.6));
    float lit=clamp(.19+shoulders*.48+cracks*.21+brush*.09+gullies*.31,0.,1.);
    vec3 pine=mix(vec3(.022,.052,.087),vec3(.080,.168,.177),day);
    vec3 amber=mix(vec3(.084,.062,.086),vec3(.298,.212,.151),day);
    vec3 rock=mix(pine,amber,autumn*(.15+.50*shoulders)*(1.-depth*.64));
    rock*=.47+lit*.88;
    float frost=smoothstep(.75,.96,land.y+.14*cracks)*snow*(.45+day*.55);
    rock=mix(rock,mix(vec3(.19,.25,.36),vec3(.55,.63,.70),day),frost*.6);
    float fog=(.14+depth*.57)+(.26+.09*depth)*exp(-land.y*5.8);
    vec3 haze=airColor(.023,day,dusk,0.,autumn)*(.48+depth*.26);
    vec3 color=mix(rock,haze,fog);
    color+=dusk*vec3(.033,.017,.021)*lit*(.32+depth*.53);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }
`;

export function buildRidges(scene,colors,snow) {
  const start=2.22,span=4.14,columns=161,rows=10;
  for(let layer=0;layer<4;layer++){
    const vertices=[], terrain=[], faces=[];
    const radius=106+layer*43;
    for(let i=0;i<=columns;i++){
      const t=i/columns;
      const a=start+t*span;
      const amplitude=.52+layer*.34;
      const shoulders=amplitude*(5.9*Math.sin(8.2*t+layer*.90)**2+5.5*Math.sin(18.7*t+layer*1.54)**2);
      const crags=2.26*Math.sin(46.0*t+layer*1.16)+.87*Math.sin(132.0*t+layer*4.50)+.48*Math.sin(220.*t);
      const edge=THREE.MathUtils.smoothstep(Math.min(t,1-t),0,.095);
      const peak=(3.35+layer*4.7+shoulders+crags*.69)*edge;
      for(let j=0;j<=rows;j++){
        const up=j/rows;
        const r=radius+up*8.9+Math.sin(a*8.6+layer)*5.6;
        vertices.push(r*Math.cos(a),-1.78+up*peak,r*Math.sin(a)-27);
        terrain.push(t,up);
        if(i>0&&j>0){
          const k=i*(rows+1)+j, back=k-rows-1;
          faces.push(back-1,k-1,back,k-1,k,back);
        }
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
    geometry.setAttribute("terrain",new THREE.Float32BufferAttribute(terrain,2));
    geometry.setIndex(faces);
    const ridge=new THREE.Mesh(geometry,new THREE.ShaderMaterial({
      side:THREE.DoubleSide,vertexShader:ridgeVertex,fragmentShader:ridgeFragment,
      uniforms:{day:colors.day,dusk:colors.dusk,autumn:colors.autumn,snow,rangeIndex:{value:layer}}
    }));
    scene.add(ridge);
  }
}
