import * as T from '/three/three.module.js';
import {destinations,stations} from './plot-grid.js';
import {railLoop,railPoint,railStop,railLength} from './district-transit.js';

const glass=new T.MeshStandardMaterial({
  color:'#82cace',roughness:.21,metalness:.16,transparent:true,opacity:.31,side:T.DoubleSide,depthWrite:false
});
const barrel=new T.CylinderGeometry(1,1,2,24,1,true,0,Math.PI);
barrel.rotateZ(Math.PI/2);barrel.rotateY(Math.PI/2);
const signFace=new T.PlaneGeometry(1,1);
const fastener=new T.CylinderGeometry(1,1,1,6);
fastener.rotateX(Math.PI/2);
const casing=new T.MeshStandardMaterial({color:'#d2aa66',metalness:.62,roughness:.40});
const iron=new T.MeshStandardMaterial({color:'#305b59',metalness:.48,roughness:.55});
const warmGlass=new T.MeshStandardMaterial({color:'#fff0c2',emissive:'#ffc773',emissiveIntensity:.76,roughness:.46});
const lantern=new T.LatheGeometry([[.08,-.22],[.17,-.12],[.19,.10],[.11,.22]].map(([x,y])=>new T.Vector2(x,y)),8);
const shaft=new T.LatheGeometry([[.61,.06],[.61,.42],[.53,.49],[.52,.73],[.44,.83],
  [.39,1.08],[.385,5.9],[.355,6.62],[.46,6.74],[.52,6.95],[.66,7.10],[.66,7.23]]
  .map(([x,y])=>new T.Vector2(x,y)),20);

function castBronze(){
  const canvas=document.createElement('canvas');canvas.width=96;canvas.height=256;
  const ctx=canvas.getContext('2d'),wash=ctx.createLinearGradient(0,0,0,256);
  for(const [position,color] of [[0,'#8c7753'],[.12,'#957751'],[.61,'#ad8652'],[.86,'#857151'],[1,'#54776b']])wash.addColorStop(position,color);
  ctx.fillStyle=wash;ctx.fillRect(0,0,96,256);
  let seed=51023;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<460;i++){
    const x=random()*96,y=random()*256;
    ctx.fillStyle=i%3?'rgba(51,83,71,.15)':'rgba(215,185,130,.23)';
    ctx.fillRect(x,y,.35+random()*1.3,1.3+random()*18);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=T.RepeatWrapping;map.repeat.set(2,1);
  return new T.MeshStandardMaterial({map,roughness:.52,metalness:.48});
}

function stationEnamel(name){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=110;
  const ctx=canvas.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,110);
  gradient.addColorStop(0,'#244c48');gradient.addColorStop(1,'#143731');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,768,110);
  ctx.strokeStyle='#c9aa70';ctx.lineWidth=2;ctx.strokeRect(8,8,752,94);
  ctx.fillStyle='#fae9c5';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='600 51px system-ui, sans-serif';ctx.fillText(name.toUpperCase()+' STATION',384,56,698);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,roughness:.49,metalness:.20,emissive:'#efc783',emissiveMap:map,emissiveIntensity:.18});
}

export function dressRailLoop({shape,box,cyl,stone,obstacles,pavedRectangle}){
  const bronze=castBronze();
  function bar(a,b,w,finish,d=w){
    const axis=b.clone().sub(a),center=a.clone().lerp(b,.5),length=axis.length();
    const rotation=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP,axis.normalize()));
    box(finish,center.x,center.y,center.z,w,length+.012,d,rotation.x,rotation.y,rotation.z);
  }
  function frame(x,z,yaw){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    return (u,y,v)=>new T.Vector3(x+c*u+s*v,y,z-s*u+c*v);
  }
  function pendant(x,y,z){
    cyl(iron,x,y+.32,z,.034,.28);cyl(casing,x,y+.20,z,.17,.065);
    shape(lantern,warmGlass,x,y,z,1,1,1);cyl(casing,x,y-.20,z,.09,.06);
  }
  // Riveted paired girders support a turquoise track bed. The flange at 8.16m
  // is the lowest continuous member, leaving the public streets open underneath.
  for(const [i,a] of railLoop.entries()){
    const b=railLoop[(i+1)%railLoop.length],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
    const x=(a.x+b.x)/2,z=(a.z+b.z)/2,yaw=Math.atan2(dx,dz),p=frame(x,z,yaw);
    box('#337f86',x,9.22,z,2.58,.50,length+.22,0,yaw);
    box(casing,x,8.94,z,2.71,.13,length+.20,0,yaw);
    for(const side of [-1,1]){
      const rail=p(side,9.54,0),girder=p(side*1.08,8.56,0);
      box(casing,rail.x,rail.y,rail.z,.12,.17,length+.18,0,yaw);
      box(iron,girder.x,girder.y,girder.z,.105,.77,length+.14,0,yaw);
      box(bronze,girder.x,8.17,girder.z,.27,.10,length+.16,0,yaw);
      const seam=p(side*1.16,8.57,-length*.46);
      box(bronze,seam.x,seam.y,seam.z,.10,.67,.21,0,yaw);
      // Splice-plate bolts on the exposed side of each web.
      for(const y of [8.34,8.75]){
        const bolt=p(side*1.22,y,-length*.46);
        shape(fastener,casing,bolt.x,bolt.y,bolt.z,.049,.049,.043,0,yaw+Math.PI/2);
      }
    }
    box(iron,x,8.74,z,2.17,.21,.15,0,yaw);
    if(i%6===0){
      const lamp=p(.56,8.81,0);
      box('#415456',lamp.x,lamp.y,lamp.z,.17,.12,1.04,0,yaw);
      box(warmGlass,lamp.x,8.736,lamp.z,.12,.035,.94,0,yaw);
    }
  }
  // Keep the surveyed pier spacing and the original ground collision envelope.
  for(let offset=11;offset<railLength;offset+=15){
    const {x,z,yaw}=railPoint(offset);
    if(stations.some(stop=>Math.hypot(stop.x-x,stop.z-z)<9))continue;
    const p=frame(x,z,yaw);
    cyl(stone,x,.23,z,.85,.46);cyl(casing,x,.51,z,.64,.12);
    shape(shaft,bronze,x,0,z,1,1,1,0,yaw);
    for(const y of [.79,1.06,6.62,7.17])cyl(casing,x,y,z,y>6?.54:.50,.075);
    for(const side of [-1,1]){
      bar(p(side*.28,6.70,0),p(side*1.15,7.98,0),.21,bronze,.23);
      bar(p(0,7.23,side*.20),p(0,8.20,side*.89),.16,iron);
    }
    box(bronze,x,7.97,z,2.63,.24,.52,0,yaw);
    for(const side of [-1,1]){
      const shoe=p(side*1.08,8.10,0);box('#3f4d4b',shoe.x,shoe.y,shoe.z,.45,.16,.51,0,yaw);
    }
    obstacles.push([x-.85,x+.85,z-.85,z+.85]);
  }

  function vault(offset,stop){
    const {x,z}=railPoint(offset),before=railPoint(offset-.5),after=railPoint(offset+.5);
    const yaw=Math.atan2(after.x-before.x,after.z-before.z),p=frame(x,z,yaw);
    const width=stop?2.52:1.99,half=stop?3.66:1.16,eave=11.87,rise=stop?1.65:1.36;
    shape(barrel,glass,x,eave,z,width,rise,half,0,yaw);
    for(const v of stop?[-half,-half/2,0,half/2,half]:[-half,half]){
      const onArch=i=>p(width*Math.cos(i*Math.PI/18),eave+rise*Math.sin(i*Math.PI/18),v);
      for(let i=0;i<18;i++)bar(onArch(i),onArch(i+1),.096,casing);
    }
    for(const u of [-width,width]){
      bar(p(u,eave,-half),p(u,eave,half),.13,casing);
      for(const v of [-half,half]){
        const post=p(u,0,v),bottom=stop?0:9.22;
        cyl(bronze,post.x,(eave+bottom)/2,post.z,stop?.145:.12,eave-bottom);
        if(!stop)continue;
        cyl(stone,post.x,.22,post.z,.34,.44);cyl(casing,post.x,.52,post.z,.236,.16);
        for(const h of [1.18,3.50,8.48])cyl(casing,post.x,h,post.z,.183,.084);
        const inward=-Math.sign(v);
        bar(p(u,7.08,v),p(u,8.63,v+inward*1.18),.14,bronze);
        obstacles.push([post.x-.34,post.x+.34,post.z-.34,post.z+.34]);
      }
    }
    box(casing,x,9.13,z,width*2+.22,.21,2*half+.5,0,yaw);
    box('#487f7b',x,9.28,z,width*2,.12,2*half+.42,0,yaw);
    if(!stop)return;
    const title=stationEnamel(destinations.find(venue=>venue.id===stop.id).name);
    for(const side of [-1,1]){
      const face=p(0,3.83,side*half);
      bar(p(-width,4.33,side*half),p(width,4.33,side*half),.16,bronze);
      for(const u of [-1.45,1.45])bar(p(u,4.30,side*half),p(u,4.08,side*half),.055,casing);
      box(casing,face.x,face.y,face.z,4.12,.64,.125,0,yaw);
      for(const direction of [-1,1]){
        const front=p(0,3.83,side*half+direction*.071);
        shape(signFace,title,front.x,front.y,front.z,4.01,.552,1,0,yaw+(direction<0?Math.PI:0));
      }
      for(const u of [-2.07,2.07]){
        const l=p(u,3.78,side*half);pendant(l.x,l.y,l.z);
      }
      // A second enamel nameplate sits at eye height for a passenger who has
      // just stepped off the lift, mounted against the inside of the side colonnade.
      const plaque=p(side*(width-.045),1.61,side*(half-.65)),inward=yaw-side*Math.PI/2;
      box(bronze,plaque.x,plaque.y,plaque.z,1.68,.35,.10,0,inward);
      const enamel=p(side*(width-.105),1.61,side*(half-.65));
      shape(signFace,title,enamel.x,enamel.y,enamel.z,1.59,.26,1,0,inward);
      const soffit=p(side*2.1,8.75,0);
      box(iron,soffit.x,soffit.y,soffit.z,.22,.29,2*half+.35,0,yaw);
    }
    for(let i=-3;i<=3;i++){
      const joist=p(0,8.93,i);
      box(bronze,joist.x,joist.y,joist.z,width*2+.12,.18,.13,0,yaw);
    }
    pavedRectangle(x,z,8,8,.038);
    for(const side of [-1,1]){
      const inlay=p(side*1.65,.056,0);
      box(casing,inlay.x,inlay.y,inlay.z,.036,.013,2*half+.62,0,yaw);
    }
  }
  for(const stop of stations)vault(railStop(stop.id),stop);
  for(let i=1;i<8;i+=2)vault(railLength*i/8,null);
}
