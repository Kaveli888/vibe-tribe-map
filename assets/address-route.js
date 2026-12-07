import {atlasToWorld,worldToAtlas} from './plot-grid.js';
import {streetRoute} from './street-navigation.js';

export function addressRoute(start,end,bounds,collision){
  const from=atlasToWorld(start.x,start.y),to=atlasToWorld(end.x,end.y);
  const min=atlasToWorld(bounds.left,bounds.top),max=atlasToWorld(bounds.right,bounds.bottom);
  const limits={left:min.x,back:min.z,right:max.x,front:max.z};
  const occupied=(x,z)=>{
    const point=worldToAtlas(x,z);
    return collision.blocked(point.x,point.y);
  };
  occupied.clear=(a,b)=>collision.clear(worldToAtlas(a.x,a.z),worldToAtlas(b.x,b.z));
  const route=streetRoute(from,to,limits,occupied);
  return route.map(point=>worldToAtlas(point.x,point.z));
}
