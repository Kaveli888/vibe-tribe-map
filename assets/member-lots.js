import {plotPoint,plotWidth} from './plot-grid.js';

const point=(x,z)=>({x,z});

export function memberLot(room){
  if(!Number.isInteger(room.slot)||room.slot<0)return null;
  const center=plotPoint(room.slot);
  return {center,entrance:point(center.x,center.z+plotWidth/2+1)};
}
