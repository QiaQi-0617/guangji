export const seasonNames=["春","夏","秋","冬"];
export const daySeconds=12*60;
const wrap=(value,period)=>((value%period)+period)%period;
const clamp=value=>Math.max(0,Math.min(1,value));
const smooth=(start,end,value)=>{
  const t=clamp((value-start)/(end-start));
  return t*t*(3-2*t);
};

const seasonalConditions=[
  {snow:.02, foliage:.93, autumn:0, bloom:.95, wind:.48, warmth:.17},
  {snow:0, foliage:1, autumn:.04, bloom:.04, wind:.23, warmth:.27},
  {snow:0, foliage:.83, autumn:1, bloom:0, wind:.88, warmth:.17},
  {snow:1, foliage:.014, autumn:0, bloom:0, wind:.59, warmth:0}
];

export function climateAt(hour) {
  const phase=wrap((hour-6)/6,4);
  const from=Math.floor(phase);
  const season=Math.floor(phase+.50)%4;
  const progress=smooth(.10,.90,phase-from);
  const conditions={};
  for(const field of Object.keys(seasonalConditions[from])){
    const current=seasonalConditions[from][field];
    conditions[field]=current+(seasonalConditions[(from+1)%4][field]-current)*progress;
  }
  const angle=(hour-6)/24*2*Math.PI;
  const elevation=Math.sin(angle);
  const daylight=smooth(-.17,.43,elevation);
  const twilight=Math.exp(-Math.pow((elevation-.065)*4.7,2));
  return {hour,season,daylight,twilight,elevation,angle,...conditions,
    label:seasonNames[season]+" · "+["晨曦","白昼","暮色","夜色"][season]};
}

export function worldClock(storage) {
  const key="guangji-weather-v2";
  let state={time:Date.now(),day:18.18};
  try {
    const saved=JSON.parse(storage?.getItem(key));
    if(saved&&[saved.time,saved.day].every(Number.isFinite))state=saved;
  }catch { /* The cycle remains available without storage. */ }

  const sample=()=>{
    const elapsed=Math.max(0,(Date.now()-state.time)/1000);
    return wrap(state.day+elapsed/daySeconds*24,24);
  };
  function set(day){
    state={day,time:Date.now()};
    try { storage?.setItem(key,JSON.stringify(state)); }catch { /* Optional persistence. */ }
  }
  set(sample());
  return {
    read:()=>climateAt(sample()),
    time:set
  };
}
