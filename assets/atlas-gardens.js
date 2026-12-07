import * as T from '/three/three.module.js';
import {buildChair} from './civic-interiors.js';
import {cornerTowers} from './city-skyline.js';
import {courtPoint,destinations,globeRadius,plazaScale,paintedGround,plotCount,plotPoint,plotWidth,showcaseSites,stations,streetBuildingFootprint,venueApproach} from './plot-grid.js';
import {corePromenade,civicPromenades,promenades} from './district-paths.js';
import {gardens,gardenTrees,waterGardens,waterBanks} from './district-landscape.js';

const tau=Math.PI*2;
function seeded(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
}

// Branches, leaves and flower cups share one indexed mesh per plant species. The
// folds catch the sky from above and leave gaps through to the shopfront behind.
function plantModel(flower,understory=false,variant=0){
  const rand=seeded((flower?8932:15773)+1907*variant),positions=[],colors=[],indices=[];
  const bark=new T.Color('#74513c'),green=new T.Color(),tint=new T.Color();
  const leaves=flower?['#874b63','#ad6b79','#7d785d']:['#315c43','#4d794a','#69924f','#92a761'];
  const petals=['#ce6d91','#e998ae','#f5bdc5','#e7a7be'];
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  function vertex(p,color,light=1){
    positions.push(p.x,p.y,p.z);colors.push(color.r*light,color.g*light,color.b*light);
    return positions.length/3-1;
  }
  function branch(a,b,r,tip){
    const along=b.clone().sub(a).normalize();
    const across=along.clone().cross(v(0,0,1)).normalize(),side=along.clone().cross(across);
    const start=positions.length/3,sides=r>.075?8:5;
    for(const [point,radius] of [[a,r],[b,tip]])for(let i=0;i<sides;i++){
      const angle=tau*i/sides,p=point.clone().addScaledVector(across,radius*Math.cos(angle)).addScaledVector(side,radius*Math.sin(angle));
      vertex(p,bark,.80+.18*Math.cos(angle));
    }
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides,k=start+i,n=start+j;
      indices.push(k,n,k+sides,n,n+sides,k+sides);
    }
  }
  function blade(base,angle,length,width,rise,fold,color,broad){
    const dx=Math.cos(angle),dz=Math.sin(angle);
    function point(t,w,h){
      return v(base.x+dx*t-dz*w,base.y+h,base.z+dz*t+dx*w);
    }
    const i=vertex(base,color,.72);
    if(broad){
      // Broader outer leaves taper from rounded shoulders into a short drip tip.
      vertex(point(length*.29,-width*.76,rise*.40),color,.86);
      vertex(point(length*.67,-width,rise*.77),color,.94);
      vertex(point(length*.55,0,rise*.7+fold),color,1.09);
      vertex(point(length*.65,width*.86,rise*.73),color,.97);
      vertex(point(length*.29,width*.71,rise*.38),color,.88);
      vertex(point(length,0,rise-.015),color,1.04);
      indices.push(i,i+3,i+1,i+1,i+3,i+2,i+2,i+3,i+6,i+3,i+4,i+6,i+3,i+5,i+4,i,i+5,i+3);
    }else{
      vertex(point(length*.51,-width,rise*.65),color,.88);
      vertex(point(length*.54,0,rise*.65+fold),color,1.10);
      vertex(point(length*.51,width,rise*.60),color,.95);
      vertex(point(length,0,rise),color,1.02);
      indices.push(i,i+2,i+1,i,i+3,i+2,i+1,i+2,i+4,i+2,i+3,i+4);
    }
  }
  function bloom(base,radius,heading){
    tint.set(petals[Math.floor(rand()*petals.length)]);
    // A notched corolla opens obliquely so petals read from the street and above.
    const throat=vertex(base,tint,.59),tiltX=.42*Math.cos(heading),tiltZ=.42*Math.sin(heading);
    for(let j=0;j<15;j++){
      const a=heading+j*tau/15,r=j%3===0?radius*.39:radius;
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      const lip=v(base.x+x,base.y+x*tiltX+z*tiltZ+r*.43,base.z+z);
      vertex(lip,tint,j%3===0 ? .79 : 1.11);
      indices.push(throat,throat+1+(j+1)%15,throat+1+j);
    }
  }
  function sprig(start,end,count,blooming,scale){
    const heading=Math.atan2(end.z-start.z,end.x-start.x);
    branch(start,end,.027*scale,.009*scale);
    for(let j=0;j<count;j++){
      const base=start.clone().lerp(end,(j+.25)/count);
      for(const sign of [-1,1]){
        const a=heading+sign*(.64+rand()*.62),length=(.26+.19*rand())*scale*(blooming ? .66 : 1);
        green.set(leaves[Math.floor(rand()*leaves.length)]);
        const broad=!flower&&(j+sign+variant)%3!==0;
        const width=length*((broad ? .32 : .16)+rand()*.13);
        blade(base,a,length,width,(-.12+.35*rand())*scale,.060*scale,green,broad);
      }
      if(blooming&&j>=count-3){
        const side=j%2===0?1:-1;
        const blossom=v(base.x-side*.09*Math.sin(heading),base.y+.095*scale,base.z+side*.09*Math.cos(heading));
        bloom(blossom,(.16+.065*rand())*scale,rand()*tau);
      }
    }
  }
  if(understory){
    for(let i=0;i<9;i++){
      const a=i*2.39996,r=.13+.13*rand(),end=v(Math.cos(a)*r,.19+.19*rand(),Math.sin(a)*r);
      sprig(v(0,0,0),end,3,flower&&i%3===0,.49);
    }
  }else{
    const crotch=v(-.07,1.35,.06);
    branch(v(0,-.02,0),crotch,.157,.103);
    branch(crotch,v(-.03,2.16,.02),.103,.047);
    for(let i=0;i<10;i++){
      const a=i*2.39996+rand()*.34,upper=i>=7;
      const spread=upper ? .31+.27*rand() : .70+.28*rand();
      const elbow=v(Math.cos(a)*spread,1.87+.41*rand()+(upper ? .55 : 0),Math.sin(a)*spread);
      const tip=v(elbow.x*1.32,elbow.y+.62+.24*rand(),elbow.z*1.32);
      const junction=crotch.clone().lerp(v(-.03,2.16,.02),i/11);
      branch(junction,elbow,upper ? .058 : .084,.046);branch(elbow,tip,.048,.022);
      for(let j=0;j<8;j++){
        const heading=j*2.39996+a+rand()*.33;
        const start=elbow.clone().lerp(tip,.25+.74*(j/7)),r=.31+.33*rand();
        const end=v(start.x+Math.cos(heading)*r,start.y+.26+.45*rand(),start.z+Math.sin(heading)*r);
        sprig(start,end,5,flower&&j!==0,.91+rand()*.22);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);
  geo.computeVertexNormals();geo.computeBoundingSphere();geo.userData.planting=true;return geo;
}

export const borderPlants=[plantModel(false,true),plantModel(true,true)];
export const foliage=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83});

function distanceToSegment(x,z,a,b){
  const dx=b.x-a.x,dz=b.z-a.z;
  const t=Math.min(1,Math.max(0,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
}

function waterFinish(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const context=canvas.getContext('2d'),random=seeded(77865);
  const wash=context.createRadialGradient(105,136,11,128,128,171);
  wash.addColorStop(0,'#41b6bf');wash.addColorStop(.62,'#19929c');wash.addColorStop(1,'#397d84');
  context.fillStyle=wash;context.fillRect(0,0,256,256);
  for(let i=0;i<410;i++){
    const x=random()*256,y=random()*256,w=3+random()*12;
    context.strokeStyle=i%4?'rgba(204,248,233,.26)':'rgba(232,255,252,.64)';
    context.lineWidth=.5+random()*.5;context.beginPath();context.moveTo(x,y);
    context.quadraticCurveTo(x+w*.45,y-1-random()*2,x+w,y+random()*2);context.stroke();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,color:'#d9fcff',roughness:.26,metalness:.22});
}

function parasolCanopy(){
  const positions=[],colors=[],panels=8;
  function triangle(a,b,c,color){
    positions.push(...a,...b,...c);for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b);
  }
  for(let i=0;i<panels;i++){
    const a=i*tau/panels,b=(i+1)*tau/panels,m=(a+b)/2;
    const rim=(angle,r,y)=>[r*Math.cos(angle),y,r*Math.sin(angle)];
    const apex=[0,2.91,0],inner=rim(m,.7,2.76);
    const left=rim(a,1.35,2.51),middle=rim(m,1.29,2.45),right=rim(b,1.35,2.51);
    const fabric=new T.Color(i%2?'#fff0cc':'#e7cca3'),hem=new T.Color('#ddc097');
    for(const [u,v,w] of [[apex,inner,left],[inner,middle,left],[inner,right,middle],[apex,right,inner]]){
      triangle(u,v,w,fabric);triangle(w,v,u,hem);
    }
    for(const [u,v] of [[left,middle],[middle,right]]){
      const lowerU=[u[0],u[1]-.095,u[2]],lowerV=[v[0],v[1]-.095,v[2]];
      triangle(u,v,lowerU,hem);triangle(lowerU,v,lowerV,hem);
    }
  }
  const geo=new T.BufferGeometry();geo.name='Linen terrace parasol';
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  return geo;
}

export function dressAtlasGardens({box,cyl,orb,shape,stone,teak,material,pavedRectangle,obstacles}){
  const crown=[false,true].map(flower=>[plantModel(flower),plantModel(flower,false,1)]);
  const leaves=new T.MeshStandardMaterial({vertexColors:true,roughness:.93});
  const brass=material('#bc9657'),stoneCap=material('#e2c398'),soil=material('#706544');
  const lamp=material('#fbe7be').clone();lamp.emissive.set('#ffe1a4');lamp.emissiveIntensity=.56;
  const water=waterFinish(),rand=seeded(33721);
  const bldgs=[...destinations.map(v=>({...v,approach:venueApproach(v)})),
    ...Object.keys(showcaseSites).map(id=>streetBuildingFootprint({id}))];
  const paths=[corePromenade,...promenades,...civicPromenades.map(w=>w.path)];
  const lots=Array.from({length:plotCount+1},(_,slot)=>plotPoint(slot));
  for(const {x,z,width,depth} of cornerTowers){
    obstacles.push([x-width/2-.13,x+width/2+.13,z-depth/2-.13,z+depth/2+.13]);
  }
  const planted=[];
  function clear(x,z,r){
    if(Math.hypot(x,z)<22*plazaScale+r)return false;
    for(const s of bldgs){
      const c=Math.cos(s.angle),t=Math.sin(s.angle),dx=x-s.x,dz=z-s.z;
      if(Math.abs(dx*c-dz*t)<s.width/2+r+.65&&Math.abs(dx*t+dz*c)<s.depth/2+r+.65)return false;
      if(Math.hypot(x-s.approach.x,z-s.approach.z)<r+2.2)return false;
    }
    if(cornerTowers.some(t=>Math.abs(x-t.x)<r+t.width/2+.23&&Math.abs(z-t.z)<r+t.depth/2+.23))return false;
    if(stations.some(s=>Math.hypot(x-s.x,z-s.z)<6+r))return false;
    if(lots.some(p=>Math.abs(x-p.x)<plotWidth/2+r+.7&&Math.abs(z-p.z)<plotWidth/2+r+1.5))return false;
    if(paths.some(path=>path.some((b,i)=>i&&distanceToSegment(x,z,path[i-1],b)<r+2.1)))return false;
    return !planted.some(p=>Math.hypot(x-p.x,z-p.z)<r+p.r+.7);
  }
  const frontage=[...Object.keys(showcaseSites).map(id=>streetBuildingFootprint({id})),
    ...destinations.map(v=>({width:v.width,angle:v.angle,door:courtPoint(v,0,v.depth/2)}))]
    .map(site=>({...site,sin:Math.sin(site.angle),cos:Math.cos(site.angle)}));
  function studioSightline(x,z,crownRadius){
    // Keep the central glazing visible along each building's actual door orientation.
    return frontage.find(s=>{
      const dx=x-s.door.x,dz=z-s.door.z;
      const ahead=dx*s.sin+dz*s.cos,across=dx*s.cos-dz*s.sin;
      return ahead+crownRadius>=0&&ahead-crownRadius<=20&&Math.abs(across)<s.width*.28+crownRadius;
    });
  }
  function plantingSite(x,z,scale){
    const bedRadius=1.82*scale,crownRadius=2.1*scale;
    const studio=studioSightline(x,z,crownRadius);
    if(!studio)return {x,z};
    const across=(x-studio.door.x)*studio.cos-(z-studio.door.z)*studio.sin;
    const nearSide=Math.sign(across)||1;
    for(const side of [nearSide,-nearSide]){
      for(const offset of [0,2.4,4.8]){
        const slide=side*(studio.width*.28+crownRadius+.45+offset)-across;
        const px=x+slide*studio.cos,pz=z-slide*studio.sin;
        if(clear(px,pz,bedRadius)&&!studioSightline(px,pz,crownRadius))return {x:px,z:pz};
      }
    }
    return null;
  }
  function tree(x,z,flower=false,scale=1,baseY=0){
    const angle=(Math.sin(x*31.9+z*17.8)+1)*Math.PI;
    const variant=Math.cos(x*7.7-z*3.2)>0?1:0;
    shape(crown[Number(flower)][variant],foliage,x,baseY,z,scale,scale*(.94+Math.sin(x+z)*.075),scale,0,angle);
  }
  function light(x,z){
    cyl(stoneCap,x,.16,z,.36,.32);cyl(brass,x,.66,z,.14,1);
    cyl('#36565a',x,2.07,z,.076,2.9);cyl(brass,x,3.47,z,.21,.10);
    orb(lamp,x,3.74,z,.21,.28,.21);cyl(brass,x,4,z,.24,.10);cyl(brass,x,4.13,z,.04,.23);
  }
  function bench(x,z,angle){
    const t=Math.sin(angle),c=Math.cos(angle);
    for(const side of [-1,1])box('#475d5a',x+c*side*.66,.26,z-t*side*.66,.16,.52,.49,0,angle);
    for(const d of [-.19,0,.19])box(teak,x+t*d,.55,z+c*d,1.9,.1,.15,0,angle);
    box(teak,x-t*.26,.85,z-c*.26,1.86,.24,.10,0,angle);
    const w=Math.abs(c)*.95+Math.abs(t)*.31,d=Math.abs(t)*.95+Math.abs(c)*.31;
    obstacles.push([x-w,x+w,z-d,z+d]);
  }
  function herbBorder(x,z,rx,rz,count){
    for(let i=0;i<count;i++){
      const a=i*tau/count,scale=1.02+rand()*.42,height=scale*(.95+rand()*.18);
      shape(borderPlants[Number(i%4===0||i%4===1)],foliage,x+rx*Math.cos(a),.45,z+rz*Math.sin(a),
        scale,height,scale,0,a+i*.61);
    }
  }
  function island(x,z,scale,flower){
    const r=1.7*scale;
    cyl(stone,x,.18,z,r,.34,r*.82);cyl(stoneCap,x,.34,z,r+.06,.12,r*.82+.06);
    cyl(soil,x,.4,z,r-.13,.07,r*.82-.13);cyl('#639159',x,.445,z,r-.23,.05,r*.82-.23);
    herbBorder(x,z,r*.8,r*.62,13);
    tree(x,z,flower,scale,.43);
    obstacles.push([x-r*.83,x+r*.83,z-r*.69,z+r*.69]);
    planted.push({x,z,r});
  }

  // A continuous limestone terrace under the painted district ties the gardens, storefronts
  // and raised track together. Existing walk inlays and floors sit above this surface.
  pavedRectangle(0,-1.5*plazaScale,96*plazaScale,145*plazaScale,.006);
  const canopy=parasolCanopy(),chairFrame=material('#385752'),porcelain=material('#ede1cb');
  function terraceTable(x,z,heading){
    shape(canopy,leaves,x,0,z,1,1,1,0,heading);
    cyl(brass,x,1.47,z,.036,2.87);orb(brass,x,2.94,z,.062,.068,.062);
    cyl('#43625b',x,.12,z,.34,.14);cyl('#43625b',x,.44,z,.094,.58);
    cyl(brass,x,.77,z,.65,.055);cyl(teak,x,.812,z,.62,.051);
    for(const side of [-1,1]){
      cyl(porcelain,x+side*.31,.854,z+side*.14,.083,.02);
      cyl(porcelain,x+side*.31,.897,z+side*.14,.059,.079);
      cyl('#6b4935',x+side*.31,.938,z+side*.14,.048,.006);
    }
    obstacles.push([x-.66,x+.66,z-.66,z+.66]);
    for(let i=0;i<3;i++){
      const a=heading+i*tau/3,cx=x+.99*Math.sin(a),cz=z+.99*Math.cos(a);
      buildChair(box,'#9f7956',chairFrame,cx,cz,a+Math.PI);
      obstacles.push([cx-.29,cx+.29,cz-.29,cz+.29]);
    }
    planted.push({x,z,r:1.54});
  }
  // Paired flowering troughs sit below the Arena windows as in the painted
  // entrance. Their low inner ends leave a clear view up the central aisle.
  const arena=destinations.find(venue=>venue.id==='arena');
  const pot=new T.LatheGeometry([[.73,.04],[.85,.04],[.89,.09],[.92,.16],[.98,.49],
    [1,.53],[1,.57],[.95,.60],[.90,.58],[.87,.50]].map(([r,y])=>new T.Vector2(r,y)),48);
  const potBand=new T.TorusGeometry(.921,.016,8,48);potBand.rotateX(Math.PI/2);
  for(const side of [-1,1]){
    const across=side*5.42,forward=arena.depth*.46+1.62;
    const {x,z}=courtPoint(arena,across,forward);
    shape(pot,stone,x,0,z,1.62,1,.78,0,arena.angle);
    shape(potBand,brass,x,.173,z,1.62,1,.78,0,arena.angle);
    cyl(soil,x,.498,z,.69,.095,1.45);
    for(const [j,offset] of [-.68,.06,.73].entries()){
      const pos=courtPoint(arena,across+side*offset,forward+.07*Math.cos(j*3));
      const size=.42+.08*j;
      shape(crown[1][j%2],foliage,pos.x,-.08,pos.z,size,size*.87,size*.83,0,j*1.74);
    }
    for(let i=0;i<16;i++){
      const a=i*tau/16,pos=courtPoint(arena,across+1.28*Math.cos(a),forward+.48*Math.sin(a));
      shape(borderPlants[Number(i%3===0)],foliage,pos.x,.53,pos.z,.95,1.1,.93,0,a);
    }
    obstacles.push([x-.78,x+.78,z-1.62,z+1.62]);
    planted.push({x,z,r:1.65});
  }
  // The café faces east. Place the painted parasols in front of its side windows
  // in the café's own coordinates. The gold path reaches the open space between them.
  const cafe=destinations.find(venue=>venue.id==='cafe');
  for(const side of [-1,1]){
    const {x,z}=courtPoint(cafe,side*6,cafe.depth*.46+2.35);
    terraceTable(x,z,cafe.angle+side*.28);
  }
  for(const [id,leftZ,rightZ] of [['exchange',1,5],['district-focus',1.5,1.5]]){
    const place=id==='district-focus'?streetBuildingFootprint({id}).approach:venueApproach(destinations.find(v=>v.id===id));
    for(const side of [-1,1])for(const farther of [0,1,2,3]){
      const x=place.x+side*(4+farther),z=place.z+(side<0?leftZ:rightZ);
      if(!clear(x,z,1.4)||obstacles.some(([l,r,b,f])=>x>l-1.3&&x<r+1.3&&z>b-1.3&&z<f+1.3))continue;
      terraceTable(x,z,side*.28);break;
    }
  }
  // Three staggered planted terraces front each skyline block. Their canopies
  // overlap from the atlas camera while their trunks sit outside the public paths.
  for(const side of [-1,1])for(const [offset,z,w] of [[23,-47.9,7.6],[36,-47.5,9.2],[30,-58.4,9.2]]){
    const x=side*offset,d=2.4;
    if(![-.48,0,.48].every(t=>clear(x+t*w,z,1.05)))continue;
    box(stone,x,.25,z,w,.50,d);box(stoneCap,x,.54,z,w+.13,.11,d+.13);
    box('#657c52',x,.66,z,w-.18,.15,d-.17);
    for(const [i,f] of [-.34,0,.34].entries()){
      tree(x+f*w,z+(i===1?-.40:.18),i!==1,1.12+i*.10,.73);
    }
    for(let i=0;i<14;i++){
      const f=(i/13-.5)*(w-.2);
      shape(borderPlants[Number(i%4===0)],foliage,x+f,.74,z+d*.4,.95,1+(i%3)*.12,.82,0,i*2.4);
    }
    obstacles.push([x-w/2,x+w/2,z-d/2,z+d/2]);planted.push({x,z,r:w*.54});
  }
  for(const garden of gardens){
    const {x,z,width:w,depth:d}=garden;
    // Keep the original atlas bed silhouettes on the surrounding municipal avenues.
    // At a moved landmark, replace the old rectangular garden with smaller clear pockets below.
    const samples=[[0,0],[-.41,-.41],[.41,-.41],[-.41,.41],[.41,.41]];
    if(!samples.every(([u,v])=>clear(x+u*w,z+v*d,.55)))continue;
    box(stone,x,.12,z,w+.36,.24,d+.36);box(stoneCap,x,.27,z,w+.19,.10,d+.19);
    box('#708e59',x,.35,z,w,.1,d);
    const rowsAlongX=w>=d;
    const length=rowsAlongX?w:d,cross=rowsAlongX?d:w,clumps=Math.floor(length/.82);
    for(const side of [-1,1])for(let i=0;i<clumps;i++){
      const along=(i+.5)*length/clumps-length/2,wave=.15*Math.sin(i*1.3);
      const across=side*(cross/2-.37)+wave;
      const px=x+(rowsAlongX?along:across),pz=z+(rowsAlongX?across:along);
      shape(borderPlants[Number(i%6<2)],foliage,px,.405,pz,1.15,1+rand()*.46,1,0,i*2.4);
    }
    for(const p of gardenTrees(garden)){
      if(studioSightline(p.x,p.z,2.1))continue;
      tree(p.x,p.z,p.flower,1,.4);obstacles.push([p.x-.28,p.x+.28,p.z-.28,p.z+.28]);
      planted.push({x:p.x,z:p.z,r:1.65});
    }
    const horizontal=w>d;
    const bx=x+(horizontal?0:w/2+.83),bz=z+(horizontal?d/2+.83:0);
    if(clear(bx,bz,.45))bench(bx,bz,horizontal?0:Math.PI/2);
  }
  function pool(site){
    const {x,z,rx,rz,bridgeWidth:width}=site;
    cyl(stoneCap,x,.073,z,rx+.32,.13,rz+.32);
    cyl(brass,x,.134,z,rx+.09,.045,rz+.09);
    cyl(water,x,.154,z,rx,.038,rz);
    // The footway is flush with the promenade. Four low arches are expressed in the
    // bridge rail. Its deck and both ramp ends stay traversable at ground level.
    const span=rz+.64,steps=16;
    for(let i=0;i<steps;i++){
      const along=-span+(i+.5)*span*2/steps;
      box(teak,x,.155,z+along,width,.12,span*2/steps-.018);
    }
    for(const side of [-1,1]){
      const bx=x+side*(width/2+.09);
      for(let i=0;i<=steps;i++){
        const along=-span+span*2*i/steps,y=.76+.45*Math.sin(i*Math.PI/steps);
        cyl(brass,bx,y*.52,z+along,.046,y-.15);
        if(i===steps)continue;
        const next=.76+.45*Math.sin((i+1)*Math.PI/steps),dz=span*2/steps;
        box(stoneCap,bx,(next+y)/2,z+along+dz/2,.14,.12,Math.hypot(dz,next-y)+.03,-Math.atan2(next-y,dz));
      }
    }
    obstacles.push(...waterBanks(site));
    for(let bed=0;bed<5;bed++){
      // Low flowering shelves flank the water, between the walking deck and the bank.
      for(const side of [-1,1]){
        const a=(bed-2)*.40,bx=x+side*(rx+.42)*Math.cos(a),bz=z+(rz+.45)*Math.sin(a);
        cyl(stone,bx,.19,bz,1.15,.36,.94);cyl('#719262',bx,.39,bz,1.05,.09,.85);
        for(let i=0;i<6;i++){
          const phase=i*tau/6;
          shape(borderPlants[Number(i%3===0)],foliage,bx+.59*Math.cos(phase),.435,bz+.43*Math.sin(phase),.81,1,.81,0,phase);
        }
      }
    }
    for(const sign of [-1,1]){light(x+sign*1.72,z+span+.38);light(x+sign*1.72,z-span-.38)}
    planted.push({x,z,r:rx});
  }
  waterGardens.forEach(pool);

  // Smaller sculpted beds follow the open spaces between the painted landmarks.
  // Test against the live city plan so an entry or painted walking route stays open.
  for(let row=0;row<23;row++)for(let col=0;col<13;col++){
    const u=-.035+(col+(row%2)*.45+rand()*.23)*.084;
    const v=.016+(row+rand()*.3)*.046;
    const {x,z}=paintedGround(u,v),scale=.79+rand()*.42;
    if(!clear(x,z,1.82*scale))continue;
    const site=plantingSite(x,z,scale);
    if(!site)continue;
    island(site.x,site.z,scale,rand()>.40);
    if((col+row)%4===0&&clear(site.x+2.55,site.z+1.26,.52))light(site.x+2.55,site.z+1.26);
  }
  // Behind the station platforms, orchards soften the transition from the public
  // terraces to the skyline. Branch trunks are outside the drive/walk corridors.
  for(const side of [-1,1])for(let i=0;i<22;i++){
    const along=-130+12.2*i;
    for(const p of [{x:along,z:side*(132+rand()*4)},{x:side*(132+rand()*4),z:along}]){
      if(clear(p.x,p.z,2.4))island(p.x,p.z,1.15+rand()*.38,i%3===0);
    }
  }
  return {tree,light};
}
