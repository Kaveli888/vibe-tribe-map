import * as T from '/three/three.module.js';
import {cafeAwning} from './cafe-awning.js';
import {blockchainRotunda} from './blockchain-rotunda.js';
import {registrationCrown} from './registration-crown.js';
import {civicPortal} from './civic-portals.js';
import {civicHallHeight} from './civic-interiors.js';

export {dressAtlasGardens as dressDistrict} from './atlas-gardens.js';

// A shared brass cornice ties the public halls together. Each roof has its own
// section and footprint so its silhouette can be recognized from the city map.
const canopyGlass=new T.MeshStandardMaterial({
  color:'#188f9c',metalness:.36,roughness:.23,transparent:true,opacity:.78,depthWrite:false
});
const rimGeometry=new T.RingGeometry(.963,1,48);
const domeGeometry=new T.SphereGeometry(1,28,10,0,Math.PI*2,0,Math.PI/2);
const sunGold=new T.MeshStandardMaterial({color:'#e7ac54',metalness:.55,roughness:.31});
const portalColors={arena:'#a42556',meetings:'#665094',registration:'#117678',cafe:'#3f7056',exchange:'#225f7f',blockchain:'#197b70'};
const jewelGlass=color=>new T.MeshPhysicalMaterial({color,metalness:.34,roughness:.17,clearcoat:.85,
  transparent:true,opacity:.72,side:T.DoubleSide,depthWrite:false});
const arenaGlass=jewelGlass('#be5bae');
// The exchange roof is inhabited in three steps.
const exchangeGlass=jewelGlass('#5cacc6');

export function dressVenue({venue,width,depth,box,cyl,orb,shape,material,stone,scene,obstacles}){
  const {id,x,z}=venue;
  const rx=width*.46,rz=depth*.46,face=z+rz,floor=civicHallHeight;
  const enamel=material(portalColors[id]),bronze=material('#885c36');
  const vector=(dx,y,dz)=>new T.Vector3(x+dx,y,z+dz);
  function beam(a,b,thickness,depth=thickness,finish=sunGold){
    const axis=b.clone().sub(a);
    const mid=a.clone().lerp(b,.5);
    const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP,axis.clone().normalize()));
    box(finish,mid.x,mid.y,mid.z,thickness,axis.length()+.012,depth,e.x,e.y,e.z);
  }
  function ring(y,ax,az,thickness=.15,finish=sunGold){
    const points=36;
    for(let i=0;i<points;i++){
      const a=i*Math.PI*2/points,b=(i+1)*Math.PI*2/points;
      beam(vector(ax*Math.cos(a),y,az*Math.sin(a)),vector(ax*Math.cos(b),y,az*Math.sin(b)),thickness,thickness,finish);
    }
  }
  function lantern(dx,dz,y,ax,az,rise,glass=canopyGlass){
    shape(domeGeometry,glass,x+dx,y,z+dz,ax,rise,az);
    for(let rib=0;rib<12;rib++){
      const theta=rib*Math.PI/6;
      const at=t=>vector(dx+(ax+.035)*Math.cos(t)*Math.cos(theta),y+(rise+.035)*Math.sin(t),dz+(az+.035)*Math.cos(t)*Math.sin(theta));
      for(let j=0;j<7;j++)beam(at(j*Math.PI/14),at((j+1)*Math.PI/14),.085);
    }
    shape(rimGeometry,sunGold,x+dx,y+.035,z+dz,ax+.08,az+.08,1,-Math.PI/2);
    cyl(sunGold,x+dx,y+rise+.1,z+dz,.17,.23);
  }
  function gallery(y,ax,az,height){
    cyl(enamel,x,y+height/2,z,ax,height,az);
    cyl(sunGold,x,y+.07,z,ax+.16,.14,az+.16);
    cyl(sunGold,x,y+height-.05,z,ax+.22,.19,az+.22);
    cyl(enamel,x,y+height+.055,z,ax-.07,.045,az-.07);
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16;
      cyl(bronze,x+(ax+.025)*Math.cos(a),y+height/2,z+(az+.025)*Math.sin(a),.065,height);
    }
  }
  function roofPlants(y,ax,az){
    for(let i=0;i<18;i++){
      const a=(i+.5)*Math.PI/9;
      const px=x+ax*Math.cos(a),pz=z+az*Math.sin(a);
      cyl(stone,px,y+.12,pz,.38,.24);
      const flower=i%3===0;
      for(let leaf=0;leaf<8;leaf++){
        const a=leaf*2.4+i,h=.20+.27*((leaf*7+i)%9)/8;
        const lx=px+.20*Math.cos(a),lz=pz+.20*Math.sin(a);
        orb(leaf%2?'#43765c':'#679553',lx,y+.30+h*.44,lz,.13,h,.14);
        if(flower&&leaf%2===0)orb('#e794ae',lx,y+.30+h*1.31,lz,.105,.084,.105);
      }
    }
  }
  if(id==='blockchain'){
    blockchainRotunda({scene,venue,obstacles,floor});
    return;
  }
  if(id==='registration'){
    registrationCrown({scene,venue,obstacles,floor});
    return;
  }
  civicPortal({venue,scene,obstacles});

  if(id==='meetings'){
    for(const [scale,h,y] of [[1,1.05,floor],[.68,1.28,floor+1.06],[.36,1.60,floor+2.35]]){
      gallery(y,rx*scale,rz*scale,h);
      ring(y+h+.24,rx*scale*.95,rz*scale*.95,.085);
    }
    lantern(0,0,floor+3.97,rx*.34,rz*.36,.86);
  }else if(id==='cafe'){
    gallery(floor,rx,rz,.68);roofPlants(floor+.71,rx*.85,rz*.80);
    lantern(-width*.19,-depth*.13,floor+.76,rx*.38,rz*.46,1.03);
    cafeAwning({x,face,width,box,shape,beam});
  }else if(id==='arena'){
    gallery(floor,rx*1.05,rz*1.02,.92);
    lantern(0,0,floor+.96,rx*.82,rz*.82,1.32,arenaGlass);
  }else if(id==='exchange'){
    gallery(floor,rx,rz,.67);
    for(const [i,scale] of [1,.74,.48].entries()){
      const y=floor+.72+i*.83,dx=(i-1)*width*.13;
      const ax=rx*.57*scale,az=rz*.65*scale;
      box(exchangeGlass,x+dx,y+.36,z,2*ax,.72,2*az);
      box(sunGold,x+dx,y+.75,z,2*ax+.18,.09,2*az+.18);
      for(const end of [-1,1]){
        box(enamel,x+dx+end*ax,y+.36,z,.12,.72,2*az+.05);
        for(const t of [-.75,0,.75])box(sunGold,x+dx+ax*t,y+.36,z+end*az,.07,.73,.07);
      }
    }
    roofPlants(floor+.72,rx*.83,rz*.78);
  }
}
