import {plantedCorners,walkPerimeter} from './overview-walk.js';

// Ground coordinates in the 1000 × 667 neighborhood illustration. The
// avatar's position is its feet, so these shapes follow the visible bases of
// the buildings rather than their much larger transparent image rectangles.
export const overviewEntrances={
  'tribe-center':{x:500,y:250},
  tommyyipxyz:{x:280,y:475},
  colateral:{x:730,y:475}
};

export function overviewEntrance(room){
  return overviewEntrances[room.id]||{x:room.x+room.size*.5,y:room.y+room.size*.95};
}

const buildings=[
  {id:'tribe-center',polygon:[[210,95],[330,70],[400,40],[600,40],[670,70],[790,95],[790,260],[680,280],[610,260],[570,230],[430,230],[390,260],[320,280],[210,260]]},
  {id:'tommyyipxyz',polygon:[[0,300],[48,160],[375,275],[375,430],[135,500],[0,455]]},
  {id:'colateral',polygon:[[610,300],[700,250],[820,210],[940,170],[1000,215],[1000,460],[900,493],[610,420]]}
];

const obstacles=[
  {id:'globe',x:500,y:330,rx:48,ry:30},
  {id:'planter',x:500,y:592,rx:88,ry:42},
  {id:'west-planter',x:377,y:405,rx:24,ry:19},
  {id:'east-planter',x:623,y:405,rx:24,ry:19}
];

function insidePolygon(x,y,polygon){
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [ax,ay]=polygon[i],[bx,by]=polygon[j];
    if((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside;
}

function distanceToSegment(x,y,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(x-(ax+t*dx),y-(ay+t*dy));
}

// Published rooms have their own illustrated plots and the map draws a road
// from each plot to its parent. Preserve those routes when limiting the plaza.
function onPublishedGround(x,y,rooms){
  for(const room of rooms){
    if(!room.art||room.featuredPlot!=null||room.art==='district-focus')continue;
    const cx=room.x+room.size/2,cy=room.y+room.size/2;
    if(Math.hypot(x-cx,y-cy)<room.size*.6)return true;
    const parentX=cx-Math.sign(room.plotX||0)*550;
    const parentY=cy-Math.sign(room.plotZ||0)*485;
    if(distanceToSegment(x,y,cx,cy,parentX,parentY)<24)return true;
  }
  return false;
}

/** Return the obstruction at a foot position, or null for walkable ground.
 * `rooms` may be `rooms.values()` or any iterable of room records.
 */
export function overviewCollision(x,y,rooms=[]){
  const roomList=Array.from(rooms);
  for(const building of buildings){
    if(insidePolygon(x,y,building.polygon))return {type:'building',id:building.id};
  }
  for(const obstacle of obstacles){
    if(((x-obstacle.x)/obstacle.rx)**2+((y-obstacle.y)/obstacle.ry)**2<1)return {type:'obstacle',id:obstacle.id};
  }
  for(const room of roomList){
    if(!room.art)continue;
    const dx=(x-room.x-room.size*.5)/(room.size*.45),dy=(y-room.y-room.size*.70)/(room.size*.21);
    if(Math.abs(dx)+Math.abs(dy)<1)return {type:'building',id:room.id};
  }
  for(const tree of plantedCorners){
    if(((x-tree.x)/(tree.height*.16))**2+((y-tree.y)/(tree.height*.07))**2<1)return {type:'obstacle',id:'tree-pot'};
  }
  if(!insidePolygon(x,y,walkPerimeter)&&!onPublishedGround(x,y,roomList))return {type:'edge'};
  return null;
}
