import * as T from '/three/three.module.js';
import {paintedProjection,plazaScale} from './plot-grid.js';

// Two real blocks frame the hall. Specify each roof's vertical position in the
// painted square and solve for its physical height at its street address.
const cornerSites=[
  [19.7,-63.0,3.0,3.2,.016],[25.0,-61.8,3.4,3.8,-.013],
  [30.4,-63.7,2.9,3.0,.024],[35.4,-62.4,4.0,3.7,-.011],[41.0,-63.5,3.0,3.4,.018],
  [22.5,-54.8,3.5,3.8,.047],[28.5,-53.7,3.2,3.7,.013],
  [33.7,-55.5,3.0,3.3,.059],[39.8,-53.2,3.8,4.0,.024]
];
export const cornerTowers=[-1,1].flatMap(side=>cornerSites.map(([offset,z,w,d,roofV],index)=>{
  const x=side*offset*plazaScale,front=(z+(side===1?.85:0))*plazaScale,v=roofV+(side===1?.009*Math.cos(index*1.9):0);
  const {span,tilt,originV}=paintedProjection;
  const h=(front*Math.sin(tilt)-(v-originV)*span)/Math.cos(tilt);
  return {x,z:front,width:w,depth:d,height:h,style:(index+(side===1?2:0))%4};
}));

const glassTints=['#357397','#46859a','#6c719d','#417f98'];
const crownTints=['#91bfc7','#d6b780','#baa2c8','#77c5c2'];

function roundedTower(radius){
  const shape=new T.Shape(),left=-.5,right=.5,bottom=-.5,top=.5;
  shape.moveTo(left+radius,bottom);
  shape.lineTo(right-radius,bottom);shape.quadraticCurveTo(right,bottom,right,bottom+radius);
  shape.lineTo(right,top-radius);shape.quadraticCurveTo(right,top,right-radius,top);
  shape.lineTo(left+radius,top);shape.quadraticCurveTo(left,top,left,top-radius);
  shape.lineTo(left,bottom+radius);shape.quadraticCurveTo(left,bottom,left+radius,bottom);
  const geometry=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,curveSegments:5});
  geometry.translate(0,0,-.5);
  geometry.rotateX(-Math.PI/2);
  const coords=geometry.attributes.position,normals=geometry.attributes.normal,uv=geometry.attributes.uv;
  for(let index=0;index<coords.count;index++){
    const edge=Math.abs(normals.getX(index))>Math.abs(normals.getZ(index));
    const across=edge?coords.getZ(index):coords.getX(index);
    uv.setXY(index,across+.5,coords.getY(index)+.5);
  }
  return geometry;
}

export function buildSkyline({canvasMap,shape,box,cyl,material}){
  let seed=1274;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const rounded=roundedTower(.19),slab=roundedTower(.04);
  const pencil=new T.CylinderGeometry(.37,.50,1,8),spire=new T.ConeGeometry(.5,1,8);
  const glass=glassTints.map((color,index)=>{
    const texture=canvasMap(192,512,ctx=>{
      const wash=ctx.createLinearGradient(0,0,115,512);
      wash.addColorStop(0,'#add2dd');wash.addColorStop(.26,color);wash.addColorStop(.80,color);wash.addColorStop(1,'#677e94');
      ctx.fillStyle=wash;ctx.fillRect(0,0,192,512);
      // Narrow floor bands and continuous mullions keep the scale of inhabited
      // windows even when a tower is seen from a far corner of the district.
      for(let row=0;row<44;row++)for(let col=0;col<12;col++){
        const x=col*16,y=row*512/44,r=random();
        ctx.fillStyle=r>.91?'#f1cf93':r>.74?'#a3c5cd60':'#2a4d664a';
        ctx.fillRect(x+1,y+1,13,8.5);
      }
      for(let col=0;col<=12;col++){
        ctx.fillStyle=col%3?'#b4d8e14d':'#d8e1cc90';ctx.fillRect(col*16,0,col%3?.7:1.7,512);
      }
      for(let row=0;row<44;row++){
        ctx.fillStyle=row%5?'#d9e4d42e':'#d4d5c25a';ctx.fillRect(0,row*512/44+10,192,row%5?.6:1.3);
      }
      const reflection=ctx.createLinearGradient(0,0,192,0);
      reflection.addColorStop(0,'#ffffff00');reflection.addColorStop(.29,'#baf0ff45');
      reflection.addColorStop(.48,'#c3f4ff04');reflection.addColorStop(.67,'#afbbe52c');reflection.addColorStop(1,'#ffffff00');
      ctx.fillStyle=reflection;ctx.fillRect(0,0,192,512);
    });
    return new T.MeshStandardMaterial({map:texture,color:'#e6f1f5',metalness:.3,roughness:.29,envMapIntensity:.85});
  });
  const silver=material('#aebfc3'),metal=material('#486879'),band=material('#bfb8a1');
  const lights=crownTints.map(color=>new T.MeshBasicMaterial({color}));
  for(const tower of cornerTowers){
    const {x,z,width:w,depth:d,height:h,style}=tower;
    const skin=glass[style],bright=lights[style],base=style===2?rounded:slab;
    const shoulder=h*(style===1?.61:.76),roof=style===0?h*.87:h*.94;
    shape(base,band,x,.19,z,w+.26,.38,d+.26);
    shape(base,skin,x,shoulder/2+.15,z,w,shoulder-.3,d);
    shape(base,silver,x,shoulder,z,w+.12,.11,d+.12);
    shape(base,skin,x,(roof+shoulder)/2,z,w*.78,roof-shoulder,d*.79);
    shape(base,bright,x,roof,z,w*.805,.13,d*.81);
    for(const sign of [-1,1]){
      box(silver,x+sign*w*.39,shoulder*.52,z+d*.5,.068,shoulder*.92,.09);
      box(metal,x+sign*w*.34,shoulder*.12,z+d*.51,.19,shoulder*.23,.11);
    }
    const rise=h-roof;
    if(style===0||style===3){
      shape(spire,style===0?silver:bright,x,roof+rise*.5,z,w*.66,rise,d*.64);
    }else{
      shape(base,metal,x,roof+rise*.24,z,w*.44,rise*.47,d*.52);
      cyl(silver,x,roof+rise*.72,z,.052,rise*.58);
    }
  }
  for(let side=0;side<4;side++)for(let i=0;i<20;i++){
    const sign=side%2?1:-1,along=(i-9.5)*15+random()*6;
    const depth=156+(i%3)*19+random()*7;
    const x=side<2?sign*depth:along,z=side<2?along:sign*depth;
    const tint=(i+side)%4,style=(i*3+side)%5;
    const angle=side<2?Math.PI*.5:0,twist=angle+(.5-random())*.24;
    const w=5.7+random()*5.4,d=5.9+random()*6.1;
    // On the southern camera side, a lower street wall leaves the painted district
    // visible from the north-facing aerial view. The tall skyline rises behind it.
    const h=side===3?15+random()*22:26+random()*51+(i%7===0?17:0);
    const geo=style===0?pencil:style===1?rounded:slab;
    const podiumH=3.4+random()*5.4;
    shape(slab,glass[(tint+1)%4],x,podiumH/2,z,w+6,podiumH,d+3,0,twist);
    shape(slab,band,x,podiumH,z,w+6.4,.21,d+3.5,0,twist);
    if(style===1){
      const sep=w*.27;
      for(const k of [-1,1]){
        const th=h*(k===1?1:.76),tx=x+Math.cos(twist)*k*sep,tz=z-Math.sin(twist)*k*sep;
        shape(rounded,glass[tint],tx,th*.5,tz,w*.48,th,d,0,twist);
        shape(rounded,lights[tint],tx,th,tz,w*.49,.26,d+.15,0,twist);
      }
      shape(slab,metal,x,h*.67,z,w,.45,d*.7,0,twist);
    }else{
      const lower=style===3?.61:.78;
      shape(geo,glass[tint],x,lower*h*.5,z,w,lower*h,d,0,twist);
      shape(geo,band,x,lower*h,z,w+.16,.2,d+.17,0,twist);
      const offset=style===3?w*.14:0,tx=x+Math.cos(twist)*offset,tz=z-Math.sin(twist)*offset;
      shape(geo,glass[tint],tx,(1+lower)*h/2,tz,w*.78,h*(1-lower),d*.82,0,twist);
      shape(geo,lights[tint],tx,h,tz,w*.79,.19,d*.83,0,twist);
      if(style===0||style===2){
        const rise=h*(style===0?.15:.08);
        shape(spire,silver,tx,h+rise/2,tz,w*.69,rise,d*.72,0,twist);
        cyl(silver,tx,h+rise+1.8,tz,.09,3.6);cyl(lights[tint],tx,h+rise+3.6,tz,.15,.25);
      }else if(style===4){
        const rib=w*.33;
        for(const k of [-1,1]){
          shape(slab,silver,x+k*Math.cos(twist)*rib,h*.54,z-k*Math.sin(twist)*rib,.16,h*.97,d*.84,0,twist);
        }
      }
    }
    // A stepped, inhabited frontage connects the individual towers along the horizon.
    const near=145+random()*3,px=side<2?sign*near:along,pz=side<2?along:sign*near;
    const height=3.3+random()*4.6;
    shape(slab,glass[(tint+2)%4],px,height/2,pz,15+.6*random(),height,7,0,angle);
    shape(slab,silver,px,height,pz,15.7,.2,7.28,0,angle);
  }
}
