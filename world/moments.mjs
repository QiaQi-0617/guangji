// Dial positions stay fixed as new memories are added.
export const moments = [
  {id:"first",dialHour:2},
  {id:"second",dialHour:6},
  {id:"third",dialHour:10},
  {id:"fourth",dialHour:0}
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
