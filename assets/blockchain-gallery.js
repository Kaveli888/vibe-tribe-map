import * as T from '/three/three.module.js';

const bronze=new T.MeshStandardMaterial({color:'#d4a368',metalness:.67,roughness:.27});
const pewter=new T.MeshStandardMaterial({color:'#52646a',metalness:.65,roughness:.31});
const midnight=new T.MeshPhysicalMaterial({color:'#193841',metalness:.27,roughness:.36,clearcoat:.41});
const goldLamp=new T.MeshStandardMaterial({color:'#fff1ce',emissive:'#f6c783',emissiveIntensity:.91});
const blueLamp=new T.MeshStandardMaterial({color:'#a9e8da',emissive:'#6ebdb0',emissiveIntensity:.65});
const glass=tint=>new T.MeshPhysicalMaterial({color:tint,roughness:.12,metalness:.10,clearcoat:1,
  clearcoatRoughness:.055,envMapIntensity:1.42,transparent:true,opacity:.48,depthWrite:false,
  side:T.DoubleSide,forceSinglePass:true});
const seaGlass=glass('#47b6b7'),honeyGlass=glass('#f0ac51'),blueGlass=glass('#599fc8');
const link=new T.TorusGeometry(1,.155,10,36),plane=new T.PlaneGeometry(1,1);
let title;

function outline(path,w,h,r){
  const x=w/2,y=h/2;
  path.moveTo(-x+r,-y);path.lineTo(x-r,-y);path.quadraticCurveTo(x,-y,x,-y+r);
  path.lineTo(x,y-r);path.quadraticCurveTo(x,y,x-r,y);path.lineTo(-x+r,y);
  path.quadraticCurveTo(-x,y,-x,y-r);path.lineTo(-x,-y+r);
  path.quadraticCurveTo(-x,-y,-x+r,-y);path.closePath();return path;
}
function solid(w,h,r,depth,bevel=.027){
  return new T.ExtrudeGeometry(outline(new T.Shape(),w,h,r),{
    depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:12
  });
}
function surround(w,h,r,thickness,depth){
  const p=outline(new T.Shape(),w,h,r);
  p.holes.push(outline(new T.Path(),w-2*thickness,h-2*thickness,r-thickness));
  return new T.ExtrudeGeometry(p,{depth,bevelEnabled:true,bevelSize:.022,bevelThickness:.022,bevelSegments:3,curveSegments:14});
}
const crystal=solid(1.01,1.01,.055,.91,.051).translate(0,0,-.455);
const page=solid(.72,.64,.035,.035,.012).rotateX(-Math.PI/2);
const foot=solid(1.18,1.09,.16,.077,.018).rotateX(-Math.PI/2);
function caption(){
  if(title)return title;
  const canvas=document.createElement('canvas');canvas.width=960;canvas.height=184;
  const c=canvas.getContext('2d');c.font='600 129px system-ui';c.textAlign='center';
  c.textBaseline='middle';c.fillStyle='#fff0cd';c.fillText('Linked blocks',480,86,914);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  title=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});
  return title;
}

export function buildBlockchainGallery({x,rear,halfWidth,shape,box,cyl,stone,material,collide}){
  const boxAt=(mat,dx,y,dz,w,h,d,...rot)=>box(mat,x+dx,y,rear+dz,w,h,d,...rot);
  const shapeAt=(geo,mat,dx,y,dz,w=1,h=1,d=1,...rot)=>shape(geo,mat,x+dx,y,rear+dz,w,h,d,...rot);
  const width=Math.min(9.05,halfWidth*1.13),height=4.58,cy=2.82;
  const limestone=stone.clone();limestone.map=null;limestone.color.set('#dfd4bf');limestone.roughness=.50;
  const slate=material('#294851'),resin=material('#376c73'),amber=material('#93633e');
  // The rear plate sits half a metre behind the portal edge. The same opening
  // stays visible from the aisle and at oblique angles through the street windows.
  shapeAt(solid(width-.17,height-.11,.58,.095),midnight,0,cy,.17);
  shapeAt(surround(width,height,.66,.24,.55),limestone,0,cy,.24);
  shapeAt(surround(width-.47,height-.47,.43,.069,.19),bronze,0,cy,.53);
  shapeAt(surround(width-.64,height-.64,.35,.036,.10),blueLamp,0,cy,.54);
  shapeAt(plane,caption(),0,4.23,.32,3.15,.61,1);
  boxAt(bronze,0,3.84,.34,1.29,.032,.035);

  // Rounded stone rim projects slightly beyond the dark fluted bench body.
  const benchWidth=width-.37,benchZ=1.25,benchDepth=1.67;
  const body=solid(benchWidth-.27,benchDepth-.14,.26,.91,.036).rotateX(-Math.PI/2);
  shapeAt(body,slate,0,.13,benchZ);
  shapeAt(solid(benchWidth-.16,benchDepth-.06,.28,.052,.014).rotateX(-Math.PI/2),bronze,0,1.045,benchZ);
  shapeAt(solid(benchWidth,benchDepth,.29,.18,.041).rotateX(-Math.PI/2),limestone,0,1.104,benchZ);
  for(let j=-17;j<=17;j++){
    boxAt(midnight,j*benchWidth/39,.62,benchZ+benchDepth*.46,.061,.71,.066);
  }
  collide(x,rear+benchZ,benchWidth-.52,benchDepth);
  for(const side of [-1,1])collide(x+side*(benchWidth/2-.18),rear+benchZ,.30,benchDepth-.36);

  const spacing=benchWidth*.247;
  const blocks=[
    {cx:-spacing,y:2.16,z:1.28,yaw:-.27,glass:seaGlass,core:resin,edge:blueLamp},
    {cx:0,y:2.45,z:1.39,yaw:.22,glass:honeyGlass,core:amber,edge:goldLamp},
    {cx:spacing,y:2.21,z:1.23,yaw:-.31,glass:blueGlass,core:slate,edge:blueLamp}
  ];
  for(const block of blocks){
    const {cx,y,z,yaw,glass:finish,core,edge}=block,co=Math.cos(yaw),si=Math.sin(yaw);
    const at=(dx,dz)=>[cx+dx*co+dz*si,z-dx*si+dz*co];
    shapeAt(foot,pewter,cx,1.315,z,1,1,1,0,yaw);
    const stemBottom=1.416,stemTop=y-.52;
    cyl(bronze,x+cx,(stemBottom+stemTop)/2,rear+z,.178,stemTop-stemBottom);
    const saddle=y-.552;
    boxAt(pewter,cx,saddle,z,.77,.083,.67,0,yaw);
    shapeAt(crystal,finish,cx,y,z,1,1,1,0,yaw);
    // Each object encases discrete record layers. Open air between those layers
    // is visible through the polished faces and the chamfered glass corners.
    for(let j=-1;j<=1;j++){
      const py=y+j*.214;
      shapeAt(page,core,cx,py,z,1,1,1,0,yaw);
      const [px,pz]=at(0,.305);
      boxAt(j===0?edge:bronze,px,py+.016,pz,.56,.025,.028,0,yaw);
    }
    for(const side of [-1,1]){
      const [px,pz]=at(side*.48,.43);
      boxAt(pewter,px,y,pz,.028,.87,.029,0,yaw);
    }
  }
  // End fittings are fixed to the glass blocks. Three alternating elliptical
  // metal links span each physical gap, sharing the direction of its two pins.
  const attach=(b,side)=>new T.Vector3(b.cx+side*.505*Math.cos(b.yaw),b.y,b.z-side*.505*Math.sin(b.yaw));
  const xAxis=new T.Vector3(1,0,0);
  for(let i=0;i<blocks.length-1;i++){
    const a=attach(blocks[i],1),b=attach(blocks[i+1],-1),axis=b.clone().sub(a);
    const length=axis.length(),along=new T.Quaternion().setFromUnitVectors(xAxis,axis.normalize());
    for(const [j,t] of [.17,.50,.83].entries()){
      const point=a.clone().lerp(b,t);
      const roll=new T.Quaternion().setFromAxisAngle(xAxis,j===1?-.64:.65);
      const e=new T.Euler().setFromQuaternion(along.clone().multiply(roll));
      shapeAt(link,j===1?pewter:bronze,point.x,point.y,point.z,length*.262,.175,.175,e.x,e.y,e.z);
    }
    for(const end of [a,b])boxAt(bronze,end.x,end.y,end.z,.106,.23,.15);
  }
}
