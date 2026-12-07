import {destinations,innerRadius,outerRadius,plazaScale,venueApproach} from './plot-grid.js';
const point=(x,z)=>({x,z});
function loop(radius){
  return [point(-radius,-radius),point(radius,-radius),point(radius,radius),point(-radius,radius),point(-radius,-radius)];
}

// Keep the service rings and the numbered lots beyond the painted civic district.
const west=-47*plazaScale,north=-69*plazaScale,south=68*plazaScale;
const outerWalk=outerRadius+14;
export const corePromenade=[
  point(west,north),point(-west,north),point(-west,south),point(west,south),point(west,north)
];
export const promenades=[
  loop((innerRadius+outerRadius)/2),loop(outerWalk),
  [point(0,north),point(0,-outerWalk)],[point(0,south),point(0,outerWalk)],
  [point(-west,0),point(outerWalk,0)],[point(west,0),point(-outerWalk,0)]
];

// Front doors meet five short spokes. Registration uses the lane west of the Center.
const civicBranches={
  cafe:[[-8.6,-4.5],[-11,-7.4]],
  arena:[[8.6,-4.5],[12,-7.4]],
  exchange:[[-8.2,5.3],[-11,8.1]],
  blockchain:[[8.2,5.3],[11,8.1]],
  meetings:[[0,9.7]],
  registration:[[-7.0,-6.9],[-13.6,-10],[-14.4,-16],[-15,-32],[-13,-42],[-8,-53],[-3,-62]]
};
// Round each turn once. Both the street inlay and the atlas draw these vertices.
function roundedWalk(nodes){
  const path=[nodes[0]];
  for(let i=1;i<nodes.length-1;i++){
    const a=nodes[i-1],b=nodes[i],c=nodes[i+1];
    const incoming=Math.hypot(a.x-b.x,a.z-b.z),outgoing=Math.hypot(c.x-b.x,c.z-b.z);
    const radius=Math.min(3,incoming/3,outgoing/3);
    const start=point(b.x+(a.x-b.x)*radius/incoming,b.z+(a.z-b.z)*radius/incoming);
    const end=point(b.x+(c.x-b.x)*radius/outgoing,b.z+(c.z-b.z)*radius/outgoing);
    for(let j=0;j<=8;j++){
      const t=j/8,u=1-t;
      path.push(point(u*u*start.x+2*u*t*b.x+t*t*end.x,u*u*start.z+2*u*t*b.z+t*t*end.z));
    }
  }
  path.push(nodes.at(-1));
  return path;
}
export const civicPromenades=destinations.map(venue=>({
  id:venue.id,color:venue.color,
  path:roundedWalk([...civicBranches[venue.id].map(([x,z])=>point(x,z)),venueApproach(venue)])
}));
