import {globeRadius} from './plot-grid.js';

const margin=.35,cellSize=5,step=.8;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// The same padded collision volumes drive manual walking, route planning and the chase camera.
export function indexStreetObstacles(obstacles){
  const cells=new Map();
  for(const [left,right,back,front] of obstacles){
    const bounds=[left-margin,right+margin,back-margin,front+margin];
    for(let x=Math.floor(bounds[0]/cellSize);x<=Math.floor(bounds[1]/cellSize);x++){
      for(let z=Math.floor(bounds[2]/cellSize);z<=Math.floor(bounds[3]/cellSize);z++){
        const key=x+','+z;
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(bounds);
      }
    }
  }
  const blocked=(x,z)=>{
    if(x*x+z*z<globeRadius*globeRadius)return true;
    const nearby=cells.get(Math.floor(x/cellSize)+','+Math.floor(z/cellSize));
    return !!nearby?.some(([left,right,back,front])=>x>left&&x<right&&z>back&&z<front);
  };
  blocked.clear=(a,b)=>{
    const dx=b.x-a.x,dz=b.z-a.z,lengthSquared=dx*dx+dz*dz;
    if(!lengthSquared)return !blocked(a.x,a.z);
    const u=Math.max(0,Math.min(1,-(a.x*dx+a.z*dz)/lengthSquared));
    if((a.x+u*dx)**2+(a.z+u*dz)**2<globeRadius**2)return false;
    const left=Math.floor(Math.min(a.x,b.x)/cellSize),right=Math.floor(Math.max(a.x,b.x)/cellSize);
    const back=Math.floor(Math.min(a.z,b.z)/cellSize),front=Math.floor(Math.max(a.z,b.z)/cellSize);
    for(let x=left;x<=right;x++)for(let z=back;z<=front;z++){
      const nearby=cells.get(x+','+z);
      if(!nearby)continue;
      for(const [l,r,n,f] of nearby){
        if(!dx&&(a.x<=l||a.x>=r)||!dz&&(a.z<=n||a.z>=f))continue;
        const t1=dx?(l-a.x)/dx:-Infinity,t2=dx?(r-a.x)/dx:Infinity;
        const t3=dz?(n-a.z)/dz:-Infinity,t4=dz?(f-a.z)/dz:Infinity;
        const enter=Math.max(0,Math.min(t1,t2),Math.min(t3,t4));
        const exit=Math.min(1,Math.max(t1,t2),Math.max(t3,t4));
        if(enter<exit)return false;
      }
    }
    return true;
  };
  return blocked;
}

const directions=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function enqueue(heap,node){
  let i=heap.length;
  while(i){
    const parent=(i-1)>>1;
    if(heap[parent].rank<=node.rank)break;
    heap[i]=heap[parent];i=parent;
  }
  heap[i]=node;
}
function dequeue(heap){
  const first=heap[0],last=heap.pop();
  if(!heap.length)return first;
  let i=0;
  while(2*i+1<heap.length){
    let child=2*i+1;
    if(child+1<heap.length&&heap[child+1].rank<heap[child].rank)child++;
    if(heap[child].rank>=last.rank)break;
    heap[i]=heap[child];i=child;
  }
  heap[i]=last;
  return first;
}

export function streetRoute(start,goal,bounds,blocked){
  const available=(x,z)=>x>=bounds.left&&x<=bounds.right&&z>=bounds.back&&z<=bounds.front&&!blocked(x,z);
  const clear=(a,b)=>b.x>=bounds.left&&b.x<=bounds.right&&b.z>=bounds.back&&b.z<=bounds.front&&blocked.clear(a,b);
  if(!available(goal.x,goal.z))return [];
  if(clear(start,goal))return [goal];
  const originX=Math.floor(bounds.left/step)-1,originZ=Math.floor(bounds.back/step)-1;
  const columns=Math.ceil(bounds.right/step)-originX+2;
  const key=(x,z)=>(z-originZ)*columns+x-originX;
  const first={x:Math.round(start.x/step),z:Math.round(start.z/step),point:start,cost:0,rank:0,parent:null};
  const pending=[first],costs=new Map([[key(first.x,first.z),0]]);
  // A small heuristic bias keeps cross-city routes responsive on dense blocks.
  while(pending.length){
    const node=dequeue(pending);
    if(node.cost!==costs.get(key(node.x,node.z)))continue;
    if(distance(node.point,goal)<=step*1.65&&clear(node.point,goal)){
      const points=[goal];
      for(let n=node;n.parent;n=n.parent)points.push(n.point);
      points.reverse();
      const route=[];
      let previous=start;
      for(let i=0;i<points.length;i++){
        while(i+1<points.length&&clear(previous,points[i+1]))i++;
        route.push(points[i]);previous=points[i];
      }
      return route;
    }
    for(const [dx,dz] of directions){
      const x=node.x+dx,z=node.z+dz,point={x:x*step,z:z*step};
      const id=key(x,z),cost=node.cost+distance(node.point,point);
      if(cost>=(costs.get(id)??Infinity)||!clear(node.point,point))continue;
      costs.set(id,cost);
      enqueue(pending,{x,z,point,parent:node,cost,rank:cost+1.18*distance(point,goal)});
    }
  }
  return [];
}
