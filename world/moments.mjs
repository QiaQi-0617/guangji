// Dial positions stay fixed as new memories are added.
export const moments = [
  {id:"first",dialHour:6},
  {id:"second",dialHour:8},
  {id:"third",dialHour:9},
  {id:"fifth",dialHour:10},
  {id:"tenth",dialHour:11},
  {id:"fourth",dialHour:0},
  {id:"eleventh",dialHour:1},
  {id:"sixth",dialHour:2},
  {id:"seventh",dialHour:3},
  {id:"eighth",dialHour:4},
  {id:"ninth",dialHour:5}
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
