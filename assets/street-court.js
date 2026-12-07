import {streetBuildingFootprint} from './plot-grid.js';

export function courtSite(room){
  const key=!room.square&&room.art==='district-focus'?'district-focus':room.id;
  if(!['hey-quad','yiplabs','district-focus'].includes(key))return null;
  const {x,z,depth,width}=streetBuildingFootprint(room);
  const tint=key==='hey-quad'?'#cb5469':key==='yiplabs'?'#32a89a':'#dda746';
  const front=z-depth/2;
  return {x,z,width,depth,tint,trail:[[x,front-7.5],[x,front-3.5],[x,front-.05]]};
}

