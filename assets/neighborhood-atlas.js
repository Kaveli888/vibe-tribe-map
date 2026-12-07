import {waterGardens,waterBanks} from './district-landscape.js';
import {atlasOrigin,atlasScale,cityRadius,plotPoint,plotWidth,destinations,streetBuildingFootprint,worldToAtlas,streetSpawn,courtBounds,globeRadius} from './plot-grid.js';
// Coordinates are pixels in the 1536 × 1024 neighborhood illustration.
export const atlasSize={width:1536,height:1024};
export const atlasGlobe=worldToAtlas(0,0);
export const addressSpawn=worldToAtlas(streetSpawn.x,streetSpawn.z);
export const atlasSpawn={x:768,y:534};
const sites={
  'tribe-center':[[770,275],[[464,112],[650,75],[656,27],[863,25],[891,78],[1067,117],[1073,255],[943,308],[873,286],[833,263],[708,260],[615,308],[463,267]]],
  tommyyipxyz:[[509,478],[[291,214],[598,335],[609,442],[553,469],[491,464],[421,492],[331,503],[248,470],[247,380]]],
  colateral:[[1076,486],[[903,417],[924,355],[962,322],[996,294],[1046,264],[1101,233],[1190,214],[1259,235],[1261,264],[1298,296],[1316,409],[1291,449],[1207,492],[1125,480],[1000,460]]],
  'hey-quad':[[245,729],[[79,534],[120,508],[122,474],[167,447],[264,438],[275,482],[350,512],[378,566],[389,679],[352,700],[260,714],[184,732],[78,706]]],
  yiplabs:[[1312,730],[[1140,558],[1213,492],[1225,412],[1412,523],[1465,553],[1465,700],[1392,727],[1315,719],[1235,728],[1139,685]]],
  'district-focus':[[784,873],[[589,677],[631,634],[699,604],[738,604],[766,567],[811,569],[842,620],[894,637],[956,690],[955,845],[898,861],[745,859],[658,874],[584,840]]]
};
const siteKey=r=>Object.hasOwn(sites,r.id)?r.id:!r.square&&r.art==='district-focus'?'district-focus':null;
export function atlasSite(room){
  const source=sites[siteKey(room)];
  if(source){
    const [[x,y],polygon]=source;
    const left=Math.min(...polygon.map(p=>p[0])),top=Math.min(...polygon.map(p=>p[1]));
    const width=Math.max(...polygon.map(p=>p[0]))-left,height=Math.max(...polygon.map(p=>p[1]))-top;
    const clip='polygon('+polygon.map(([u,v])=>((u-left)/width*100)+'% '+((v-top)/height*100)+'%').join(',')+')';
    return {x,y,left,top,width,height,polygon,clip,illustrated:true};
  }
  const site=atlasPlot(room.slot??0);
  return {...site,x:site.left+site.width/2,y:site.top+site.height+10,illustrated:false};
}
export function atlasPlot(slot){
  const {x,z}=plotPoint(slot),size=plotWidth*atlasScale;
  return {left:atlasOrigin.x+x*atlasScale-size/2,top:atlasOrigin.y+z*atlasScale-size/2,width:size,height:size};
}
export const districtBounds={
  left:atlasOrigin.x-cityRadius*atlasScale,right:atlasOrigin.x+cityRadius*atlasScale,
  top:atlasOrigin.y-cityRadius*atlasScale,bottom:atlasOrigin.y+cityRadius*atlasScale
};
export function addressRoomSite(room){
  const {x,z,width,depth,angle,approach}=streetBuildingFootprint(room);
  const cos=Math.cos(angle),sin=Math.sin(angle);
  const polygon=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([side,end])=>{
    const dx=side*width/2,dz=end*depth/2;
    const point=worldToAtlas(x+dx*cos+dz*sin,z-dx*sin+dz*cos);
    return [point.x,point.y];
  });
  const xs=polygon.map(([px])=>px),ys=polygon.map(([,py])=>py);
  const left=Math.min(...xs),top=Math.min(...ys);
  const w=Math.max(...xs)-left,h=Math.max(...ys)-top;
  const clip='polygon('+polygon.map(([px,py])=>((px-left)/w*100)+'% '+((py-top)/h*100)+'%').join(',')+')';
  return {...worldToAtlas(approach.x,approach.z),left,top,width:w,height:h,polygon,clip,illustrated:false};
}

export function venueSite(venue){
  const {width,depth}=courtBounds(venue);
  return {x:atlasOrigin.x+venue.x*atlasScale,y:atlasOrigin.y+venue.z*atlasScale,width:width*atlasScale,height:depth*atlasScale};
}
function inside(x,y,points){
  let hit=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [a,b]=points[i],[c,d]=points[j];
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
  }
  return hit;
}
// Inner edge of the continuous planted border, with a gate at the foot of the map.
const paving=[[46,396],[138,351],[148,310],[329,236],[378,190],[451,163],[482,116],[555,84],
  [982,84],[1082,122],[1124,172],[1225,194],[1313,230],[1439,278],[1457,326],[1431,391],
  [1490,453],[1491,660],[1450,710],[1348,745],[1298,793],[1183,832],[1144,870],[1011,924],
  [953,955],[840,963],[822,991],[712,991],[697,958],[565,930],[454,889],[384,839],[294,812],
  [182,756],[131,742],[43,702],[37,505]];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const waterObstacles=waterGardens.flatMap(waterBanks).map(([l,r,b,f])=>
  [[l-.35,b-.35],[r+.35,b-.35],[r+.35,f+.35],[l-.35,f+.35]].map(([x,z])=>{
    const point=worldToAtlas(x,z);return [point.x,point.y];
  })
);
// The address map draws convex building footprints. Clip each travel segment
// against their actual edges, including the rotated studios in the north.
export function addressCollision(lots){
  const roofs=[...waterObstacles,...lots.map(lot=>lot.polygon),...destinations.map(venue=>{
    const {x,y,width,height}=venueSite(venue),w=width*.46,h=height*.46;
    return [[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]];
  })].map(polygon=>{
    const xs=polygon.map(p=>p[0]),ys=polygon.map(p=>p[1]);
    return {polygon,left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)};
  });
  const {left,right,top}=districtBounds;
  const bottom=lots.reduce((limit,site)=>Math.max(limit,site.y+30),districtBounds.bottom);
  const radius=globeRadius*atlasScale;
  function blocked(x,y){
    if(x<left||x>right||y<top||y>bottom||Math.hypot(x-atlasGlobe.x,y-atlasGlobe.y)<radius)return true;
    return roofs.some(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom&&inside(x,y,r.polygon));
  }
  function clear(a,b){
    if(blocked(b.x,b.y))return false;
    const dx=b.x-a.x,dy=b.y-a.y,length=dx*dx+dy*dy;
    if(!length)return !blocked(a.x,a.y);
    const ox=a.x-atlasGlobe.x,oy=a.y-atlasGlobe.y;
    const nearest=Math.max(0,Math.min(1,-(ox*dx+oy*dy)/length));
    if(Math.hypot(ox+nearest*dx,oy+nearest*dy)<radius)return false;
    const x1=Math.min(a.x,b.x),x2=Math.max(a.x,b.x),y1=Math.min(a.y,b.y),y2=Math.max(a.y,b.y);
    for(const r of roofs){
      if(x2<r.left-.02||x1>r.right+.02||y2<r.top-.02||y1>r.bottom+.02)continue;
      let enter=0,exit=1;
      for(let i=0;i<r.polygon.length;i++){
        const [x,y]=r.polygon[i],[nx,ny]=r.polygon[(i+1)%r.polygon.length];
        const ex=nx-x,ey=ny-y;
        // A subpixel margin keeps paths clear of edges included by point-in-polygon.
        const offset=ex*(a.y-y)-ey*(a.x-x)+.02*Math.hypot(ex,ey),rate=ex*dy-ey*dx;
        if(Math.abs(rate)<1e-10){
          if(offset<=0){exit=-1;break}
        }else if(rate>0)enter=Math.max(enter,-offset/rate);
        else exit=Math.min(exit,-offset/rate);
        if(exit<=enter)break;
      }
      if(exit>enter)return false;
    }
    return true;
  }
  return {blocked,clear};
}
export function atlasBlocked(x,y,lots,district){
  if(district)return addressCollision(lots).blocked(x,y);
  if(((x-768)/80)**2+((y-467)/48)**2<1)return true;
  for(const site of lots){
    if(site.illustrated?inside(x,y,site.polygon):
       x>site.left+14&&x<site.left+site.width-14&&y>site.top+18&&y<site.y-12)return true;
  }
  if(inside(x,y,paving))return false;
  const extra=lots.filter(site=>!site.illustrated);
  if(!extra.length)return true;
  const bottom=Math.max(...extra.map(s=>s.top+s.height))+52;
  return !(x>715&&x<814&&y>=966&&y<=1082 || x>=54&&x<=1480&&y>=1060&&y<=bottom);
}

const hub=atlasSpawn;
const west={x:645,y:522},east={x:878,y:525};
const promenade=[
  [hub,{x:678,y:514},{x:662,y:475},{x:679,y:426},{x:721,y:382},{x:737,y:345},{x:744,y:307},{x:770,y:275}],
  [hub,west,{x:590,y:508},{x:550,y:503},{x:509,y:478}],
  [hub,east,{x:973,y:528},{x:1032,y:515},{x:1076,y:486}],
  [west,{x:561,y:546},{x:509,y:577},{x:477,y:638},{x:444,y:692},{x:385,y:720},{x:306,y:738},{x:245,y:729}],
  [east,{x:968,y:549},{x:1012,y:588},{x:1054,y:657},{x:1108,y:705},{x:1209,y:744},{x:1268,y:743},{x:1312,y:730}],
  [hub,{x:741,y:558},{x:666,y:610},{x:589,y:664},{x:552,y:735},{x:545,y:801},{x:569,y:848},{x:643,y:892},{x:721,y:887},{x:784,y:873}]
];
export function promenadeRoute(start,end,blocked){
  const nodes=[...new Set(promenade.flat())];
  const anchor=p=>nodes.filter(n=>distance(p,n)<190&&visible(p,n)).sort((a,b)=>distance(a,p)-distance(b,p))[0];
  function visible(a,b){
    const count=Math.ceil(distance(a,b)/5);
    for(let i=1;i<=count;i++)if(blocked(a.x+(b.x-a.x)*i/count,a.y+(b.y-a.y)*i/count))return false;
    return true;
  }
  const from=anchor(start),to=anchor(end);
  if(!from||!to)return null;
  const queue=[from],previous=new Map([[from,null]]);
  for(const current of queue){
    if(current===to){
      const path=[end];for(let q=to;q;q=previous.get(q))path.unshift(q);
      return path;
    }
    for(const segment of promenade){
      const i=segment.indexOf(current);if(i<0)continue;
      for(const n of [segment[i-1],segment[i+1]]){
        if(!n||previous.has(n)||!visible(current,n))continue;
        previous.set(n,current);queue.push(n);
      }
    }
  }
  return null;
}
