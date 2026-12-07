// These points follow the painted inlays in the illustrated walk. The west
// junction is shared by the recording studio, Hey Quad, and the clock studio.
export const walkPerimeter=[
  [215,-135],[785,-135],[1428,148],[1428,615],[1080,800],[646,1042],
  [354,1042],[-80,800],[-428,615],[-428,148]
];
export const plantedCorners=[
  {x:85,y:92,height:123},{x:154,y:55,height:92},
  {x:855,y:50,height:95},{x:925,y:94,height:128},
  {x:-269,y:275,height:100},{x:1260,y:277,height:96},
  {x:55,y:770,height:82},{x:933,y:801,height:91}
];
const p=(x,y)=>({x,y});
const globe=p(500,379),west=p(306,477),east=p(694,477),fork=p(223,546);
const walks=[
  [globe,p(443,372),p(433,309),p(458,267),p(500,250)],
  [globe,p(466,390),p(465,418),p(441,444),p(395,462),west,p(280,475)],
  [globe,p(534,390),p(535,418),p(566,445),p(615,463),east,p(730,475)],
  [west,p(265,504),fork,p(157,611),p(71,665),p(-17,699),p(-88,700),p(-139,690),p(-155,676)],
  [east,p(737,505),p(777,546),p(843,611),p(929,665),p(1017,699),p(1088,700),p(1139,690),p(1155,676)],
  [fork,p(260,607),p(287,679),p(300,752),p(296,830),p(305,890),p(346,947),p(409,983),p(500,986)]
];
const nodes=[...new Set(walks.flat())];
const links=new Map(nodes.map(n=>[n,[]]));
for(const walk of walks)for(let i=1;i<walk.length;i++){
  links.get(walk[i-1]).push(walk[i]);links.get(walk[i]).push(walk[i-1]);
}
const gap=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);

export function clearWalk(a,b,blocked){
  const count=Math.max(1,Math.ceil(gap(a,b)/5));
  for(let i=1;i<=count;i++){
    const t=i/count;
    if(blocked(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false;
  }
  return true;
}

function alongInlays(start,end,blocked){
  const anchor=point=>nodes.filter(n=>gap(n,point)<260&&clearWalk(point,n,blocked)).sort((a,b)=>gap(point,a)-gap(point,b))[0];
  const from=anchor(start),to=anchor(end);
  if(!from||!to)return null;
  const pending=[from],parent=new Map([[from,null]]);
  for(let i=0;i<pending.length;i++){
    const current=pending[i];
    if(current===to){
      const path=[end];
      for(let n=to;n;n=parent.get(n))path.unshift(n);
      return path;
    }
    for(const n of links.get(current)){
      if(parent.has(n)||!clearWalk(current,n,blocked))continue;
      parent.set(n,current);pending.push(n);
    }
  }
  return null;
}

// Use the actual collision geometry for off-trail destinations and newly
// published plots. Straighten only segments with a clear line of travel.
export function walkingRoute(start,end,blocked,preferInlays=false){
  if(blocked(end.x,end.y))return [];
  if(preferInlays && gap(start,end)>80){
    const route=alongInlays(start,end,blocked);
    if(route)return route;
  }
  if(clearWalk(start,end,blocked))return [end];
  const step=20,dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
  const queue=[{...start,cost:0,score:gap(start,end),prev:null}];
  const costs=new Map([[start.x+','+start.y,0]]);
  for(let i=0;queue.length&&i<12000;i++){
    let best=0;
    for(let j=1;j<queue.length;j++)if(queue[j].score<queue[best].score)best=j;
    const cur=queue.splice(best,1)[0];
    if(cur.cost>(costs.get(cur.x+','+cur.y)??0))continue;
    if(gap(cur,end)<step*2 && clearWalk(cur,end,blocked)){
      const path=[end];
      for(let n=cur;n.prev;n=n.prev)path.unshift(n);
      const result=[];
      let last=start;
      for(let j=0;j<path.length;j++){
        if(j+1<path.length&&clearWalk(last,path[j+1],blocked))continue;
        last=path[j];result.push({x:last.x,y:last.y});
      }
      return result;
    }
    for(const [dx,dy] of dirs){
      const n={x:cur.x+dx*step,y:cur.y+dy*step};
      const cost=cur.cost+step*Math.hypot(dx,dy),key=n.x+','+n.y;
      if(cost>=(costs.get(key)??Infinity)||!clearWalk(cur,n,blocked))continue;
      costs.set(key,cost);queue.push({...n,cost,score:cost+gap(n,end),prev:cur});
    }
  }
  return [];
}
