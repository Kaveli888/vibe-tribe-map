export const plotCount=40;
export const plotWidth=16;
// Spread ground addresses while preserving building dimensions and the atlas projection.
export const plazaScale=1.32;
export const innerRadius=98;
export const outerRadius=128;
export const railRadius=36.2*plazaScale;
export const railDepth=35.1*plazaScale;
// The track stays 9.4 m above ground, so its projected centre needs a depth correction.
const atlasTilt=35*Math.PI/180;
export const railCenterZ=6.7*plazaScale+(1-plazaScale)*9.4/Math.tan(atlasTilt);
export const cityRadius=outerRadius+28;
export const atlasOrigin={x:768,y:474};
export const atlasScale=15;

export const streetSpawn={x:0,z:-10.5};
export const globeRadius=8.65;
export const worldToAtlas=(x,z)=>({x:atlasOrigin.x+x*atlasScale,y:atlasOrigin.y+z*atlasScale});
export const atlasToWorld=(x,y)=>({x:(x-atlasOrigin.x)/atlasScale,z:(y-atlasOrigin.y)/atlasScale});

const edge=Array.from({length:6},(_,i)=>i/2.5-1);
const perimeter=[
  ...edge.map(x=>[x,-1]),
  ...edge.slice(1,-1).map(z=>[1,z]),
  ...edge.toReversed().map(x=>[x,1]),
  ...edge.slice(1,-1).toReversed().map(z=>[-1,z])
];

export function plotPoint(slot){
  if(slot===0)return {x:-28,z:outerRadius+18};
  if(slot>plotCount)return {x:Math.min(4,(slot-41)%5)*24-48,z:outerRadius+33+Math.floor((slot-41)/5)*24};
  const [x,z]=perimeter[(slot-1)%20];
  const radius=slot<=20?innerRadius:outerRadius;
  return {x:x*radius,z:z*radius};
}

// Each city address owns one square on the neighborhood map. The inner ring is the
// 6 × 6 ring of squares around the 2 × 2 plaza and the outer ring sits one ring further
// out, in the same perimeter order as the city, so a plot faces the same way in both views.
export function plotTile(slot){
  if(!Number.isInteger(slot)||slot<1||slot>plotCount)return null;
  const [u,v]=perimeter[(slot-1)%20],half=slot<=20?2.5:3.5;
  return {x:Math.round(u*half-.5)+1,y:Math.round(v*half-.5)+1};
}

export function plotLabel(slot){return slot===0?'Legacy plot':(slot<=20?'I':'O')+String(slot<=20?slot:slot-20).padStart(2,'0')}

// The painting is a square oblique projection. These observations describe the
// doors on the ground in the original artwork, independent of UI hitboxes.
export const paintedProjection={span:86*plazaScale,tilt:atlasTilt,originU:.497,originV:.505};
export function paintedGround(u,v){
  const {span,tilt,originU,originV}=paintedProjection;
  return {x:(u-originU)*span,z:(v-originV)*span/Math.sin(tilt)};
}
export function worldToPainting(x,z,height=0){
  const {span,tilt,originU,originV}=paintedProjection;
  return {u:originU+x/span,v:originV+(z*Math.sin(tilt)-height*Math.cos(tilt))/span};
}
function centeredBehindDoor(u,v,width,depth){
  const {x,z}=paintedGround(u,v);
  return {x,z:z-depth/2,width,depth};
}
export const showcaseSites={
  'tribe-center':{...paintedGround(.499,.399),width:24.9,depth:8,frontAngle:0},
  tommyyipxyz:{...paintedGround(.148,.296),width:19.8,depth:10.3,frontAngle:Math.atan(64/289*23/11.2)},
  colateral:{...paintedGround(.861,.299),width:22,depth:10,frontAngle:-Math.atan(58/261*23/11.2)},
  'hey-quad':centeredBehindDoor(.123,.807,17.3,10),
  yiplabs:centeredBehindDoor(.885,.809,17.8,10),
  'district-focus':centeredBehindDoor(.495,.914,20.9,11)
};

// Core landmarks are anchored at their front door. Other buildings are anchored
// at the middle of their plot. Both renderers consume the same ground plan.
export function streetBuildingFootprint(room){
  const key=!room.square&&room.art==='district-focus'?'district-focus':room.id;
  const site=Object.hasOwn(showcaseSites,key)?showcaseSites[key]:null;
  const width=site?.width??(room.square?13.5:10),depth=site?.depth??(room.square?12:7);
  const anchor=site??plotPoint(room.slot??0);
  const angle=site?.frontAngle??(site?Math.PI:0),sin=Math.sin(angle),cos=Math.cos(angle);
  const atDoor=site?.frontAngle!==undefined;
  const x=anchor.x-(atDoor?sin*depth/2:0),z=anchor.z-(atDoor?cos*depth/2:0);
  const door={x:x+sin*depth/2,z:z+cos*depth/2};
  const outside=room.id==='tribe-center'?.85:atDoor?2.4:1;
  return {x,z,width,depth,angle,door,approach:{x:door.x+sin*outside,z:door.z+cos*outside}};
}

// Cardinal frontages give each side of the court an open aisle facing the fountain.
export function courtPoint(site,across,forward){
  const sin=Math.round(Math.sin(site.angle)),cos=Math.round(Math.cos(site.angle));
  return {x:site.x+across*cos+forward*sin,z:site.z-across*sin+forward*cos};
}
export function courtBounds(site){
  return Math.abs(Math.sin(site.angle))>.5?{width:site.depth,depth:site.width}:{width:site.width,depth:site.depth};
}
export const venueApproach=venue=>courtPoint(venue,0,venue.depth/2+1.4);

export const destinations=[
  {id:'registration',angle:0,name:'Registration Hall',color:'#31c7b6',...centeredBehindDoor(.500,.150,29.4,12.4),href:'/registration',description:'Sign in, reserve a plot, and submit your building.'},
  {id:'arena',angle:-Math.PI/2,name:'App Arena',color:'#e65488',...centeredBehindDoor(.746,.460,17.9,8.3),href:'/feed?venue=arena',description:'Share a demo and discover projects from other builders.'},
  {id:'meetings',angle:Math.PI,name:'Meeting Tower',color:'#c392f1',...centeredBehindDoor(.501,.666,16.4,11),href:'/meetings',description:'Find or host a meeting in the tower.'},
  {id:'cafe',angle:Math.PI/2,name:'Builder Café',color:'#efb437',...centeredBehindDoor(.263,.453,16.8,7.7),href:'/feed',description:'Meet builders and join the conversation.'},
  {id:'blockchain',angle:-Math.PI/2,name:'Blockchain Hall',color:'#74df9a',...centeredBehindDoor(.738,.608,17.9,9.8),href:'/blockchain',description:'Connect an Ethereum-compatible wallet.'},
  {id:'exchange',angle:Math.PI/2,name:'Business Exchange',color:'#4bc7ec',...centeredBehindDoor(.267,.603,17.1,9.8),href:'/exchange',description:'Explore business updates shared by members.'}
];

export const stations=[
  {id:'registration',x:0,z:railCenterZ-railDepth},
  {id:'arena',x:railRadius,z:railCenterZ},
  {id:'meetings',x:0,z:railCenterZ+railDepth},
  {id:'cafe',x:-railRadius,z:railCenterZ}
];
