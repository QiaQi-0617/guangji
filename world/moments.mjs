// These positions reserve the three display bays. Dates and memories can be added later.
export const moments = [
  {id:"first",dialHour:2},
  {id:"second",dialHour:6},
  {id:"third",dialHour:10}
];

export function dialHour(dx,dy) {
  return (Math.atan2(dx,dy)*6/Math.PI+12)%12;
}

export function closestMoment(hour) {
  function distance(moment) {
    return Math.abs(((hour-moment.dialHour+18)%12)-6);
  }
  return moments.reduce((best,moment)=>distance(moment)<distance(best)?moment:best);
}
