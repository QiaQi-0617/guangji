export const seasonNames=["春","夏","秋","冬"];
export const periods=[
  {name:"晨曦",hour:6},
  {name:"白昼",hour:12},
  {name:"暮色",hour:18},
  {name:"夜色",hour:0}
];
export const daySeconds=12*60;
const hoursInDay=24;
const hoursInCycle=hoursInDay*seasonNames.length;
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

export function climateAt(cycleHour) {
  const position=wrap(cycleHour,hoursInCycle);
  const season=Math.floor(position/hoursInDay);
  const hour=position%hoursInDay;
  // The last hours of the night ease into the next season.
  const nextSeason=(season+1)%seasonNames.length;
  const transition=smooth(22.20,24,hour);
  const conditions={};
  for(const field of Object.keys(seasonalConditions[season])){
    const current=seasonalConditions[season][field];
    conditions[field]=current+(seasonalConditions[nextSeason][field]-current)*transition;
  }
  const period=Math.floor(wrap(hour-4,hoursInDay)/6);
  const angle=(hour-6)/24*2*Math.PI;
  const elevation=Math.sin(angle);
  const daylight=smooth(-.18,.43,elevation);
  const twilight=Math.exp(-Math.pow((elevation-.040)*4.8,2));
  const dawn=twilight*(.5+.5*Math.cos(angle));
  return {hour,season,period,daylight,twilight,dawn,elevation,angle,...conditions,
    label:seasonNames[season]+" · "+periods[period].name};
}

export function worldClock(storage,now=Date.now) {
  const key="guangji-weather-v3";
  let state={time:now(),cycleHour:2*hoursInDay+18.18};
  try {
    const saved=JSON.parse(storage?.getItem(key));
    if(saved&&[saved.time,saved.cycleHour].every(Number.isFinite))state=saved;
    else {
      const old=JSON.parse(storage?.getItem("guangji-weather-v2"));
      if(old&&[old.time,old.day].every(Number.isFinite)){
        const oldHour=wrap(old.day+Math.max(0,now()-old.time)/1000/daySeconds*24,24);
        const oldSeason=Math.floor(wrap((oldHour-6)/6+.50,4));
        state.cycleHour=oldSeason*hoursInDay+oldHour;
      }
    }
  }catch { /* The cycle remains available without storage. */ }

  const sample=()=>{
    const elapsed=Math.max(0,(now()-state.time)/1000);
    return wrap(state.cycleHour+elapsed/daySeconds*24,hoursInCycle);
  };
  function set(cycleHour){
    state={cycleHour,time:now()};
    try { storage?.setItem(key,JSON.stringify(state)); }catch { /* Optional persistence. */ }
  }
  set(sample());
  return {
    read:()=>climateAt(sample()),
    time(season,period){
      set(season*hoursInDay+periods[period].hour);
    }
  };
}
