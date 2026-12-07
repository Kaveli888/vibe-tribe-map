import {railRadius,railDepth,railCenterZ,stations} from './plot-grid.js';

// The station anchors sit at the four extrema of the painted elevated loop.
export const railLoop=Array.from({length:80},(_,i)=>{
  if(i%20===0)return stations[i/20];
  const angle=i*Math.PI/40;
  return {x:railRadius*Math.sin(angle),z:railCenterZ-railDepth*Math.cos(angle)};
});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const railLength=railLoop.reduce((sum,p,i)=>sum+distance(p,railLoop[(i+1)%railLoop.length]),0);

export function railStop(id){
  let offset=0;
  for(const [i,stop] of railLoop.entries()){
    if(stop.id===id)return offset;
    offset+=distance(stop,railLoop[(i+1)%railLoop.length]);
  }
  return null;
}

export function railPoint(offset){
  let remaining=((offset%railLength)+railLength)%railLength;
  for(const [i,a] of railLoop.entries()){
    const b=railLoop[(i+1)%railLoop.length],length=distance(a,b);
    // Station coordinates are shared with the street and address map.
    if(Math.abs(remaining-length)<1e-8)return {...b,yaw:Math.atan2(a.x-b.x,a.z-b.z)};
    if(remaining<=length){
      const t=remaining/length;
      return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,yaw:Math.atan2(a.x-b.x,a.z-b.z)};
    }
    remaining-=length;
  }
  return railLoop[0];
}

export function railDistance(from,to){return (to-from+railLength)%railLength||railLength}
