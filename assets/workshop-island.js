import * as T from '/three/three.module.js';

export const workshopIsland={x:-1.46,z:-3.02,width:4.15,depth:1.72};
const charcoal=new T.MeshStandardMaterial({color:'#303e43',roughness:.37,metalness:.45});
const basalt=new T.MeshStandardMaterial({color:'#182c31',roughness:.61});
const brass=new T.MeshStandardMaterial({color:'#ad8258',metalness:.66,roughness:.32});
const aluminum=new T.MeshPhysicalMaterial({color:'#a1acb3',metalness:.70,roughness:.30,clearcoat:.22});
const keycap=new T.MeshStandardMaterial({color:'#303940',roughness:.68});
const ceramic=new T.MeshPhysicalMaterial({color:'#dc9a77',roughness:.34,clearcoat:.40});
const leafMaterial=new T.MeshStandardMaterial({color:'#638960',side:T.DoubleSide,roughness:.70});
const plane=new T.PlaneGeometry(1,1);

function roundedFace(width,height,radius,depth){
  const x=width/2,y=height/2,r=radius,s=new T.Shape();
  s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
  s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);
  s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
  const bevel=Math.min(depth*.22,r*.17,.031);
  const geo=new T.ExtrudeGeometry(s,{depth,curveSegments:8,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3});
  geo.translate(0,0,-depth/2);
  const pos=geo.attributes.position,uv=geo.attributes.uv;
  for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/width+.5,pos.getY(i)/height+.5);
  return geo;
}
const top=roundedFace(workshopIsland.width,workshopIsland.depth,.24,.112).rotateX(-Math.PI/2);
const edging=roundedFace(workshopIsland.width-.035,workshopIsland.depth-.035,.23,.048).rotateX(-Math.PI/2);
const rail=new T.Shape();
rail.moveTo(-.76,.08);rail.lineTo(-.61,.08);rail.lineTo(-.30,.85);
rail.quadraticCurveTo(0,1.11,.30,.85);rail.lineTo(.61,.08);rail.lineTo(.76,.08);
rail.lineTo(.53,1.075);rail.lineTo(-.53,1.075);rail.closePath();
const trestle=new T.ExtrudeGeometry(rail,{depth:.132,bevelEnabled:true,bevelSize:.02,bevelThickness:.016,bevelSegments:3});
trestle.translate(0,0,-.066);trestle.rotateY(Math.PI/2);
const laptopBase=roundedFace(.99,.66,.042,.033).rotateX(-Math.PI/2);
const laptopLid=roundedFace(.99,.625,.044,.031);
const keyboardWell=roundedFace(.79,.274,.03,.009).rotateX(-Math.PI/2);
const pot=new T.LatheGeometry([[0,.00],[.145,.00],[.167,.025],[.22,.295],[.224,.337],[.202,.349],[.184,.316]]
  .map(([x,y])=>new T.Vector2(x,y)),32);

function laptop({px,pz,angle,screen,part,box}){
  const co=Math.cos(angle),si=Math.sin(angle);
  const at=(dx,y,dz)=>[px+dx*co+dz*si,y,pz-dx*si+dz*co];
  const pivotY=1.301,tilt=-.21;
  const hingeZ=-.257;
  const lidRotation=new T.Euler().setFromQuaternion(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle)
    .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),tilt)));
  const lidAt=(y,depth)=>at(0,pivotY+y*Math.cos(tilt)-depth*Math.sin(tilt),hingeZ+y*Math.sin(tilt)+depth*Math.cos(tilt));
  part(laptopBase,aluminum,...at(0,1.272,0),1,1,1,0,angle);
  part(keyboardWell,basalt,...at(0,1.295,-.07),1,1,1,0,angle);
  for(let row=0;row<3;row++)for(let col=0;col<10;col++)
    box(keycap,...at((col-4.5)*.073,1.304,-.153+row*.069),.059,.012,.050,0,angle);
  box(keycap,...at(0,1.304,.055),.35,.012,.040,0,angle);
  box(charcoal,...at(0,1.293,.177),.275,.010,.139,0,angle);
  box(aluminum,...at(0,1.299,.177),.26,.006,.124,0,angle);
  box(charcoal,...at(0,pivotY,hingeZ),.62,.048,.061,0,angle);
  part(laptopLid,charcoal,...lidAt(.315,0),1,1,1,lidRotation.x,lidRotation.y,lidRotation.z);
  part(plane,screen,...lidAt(.319,.026),.924,.531,1,lidRotation.x,lidRotation.y,lidRotation.z);
}

export function buildWorkshopIsland({maple,screens,box,part,cyl,blade,floorShade,stop}){
  const {x,z,width,depth}=workshopIsland;
  part(top,maple,x,1.19,z,1,1,1);
  part(edging,brass,x,1.105,z,1,1,1);
  box(charcoal,x,.98,z,width-.65,.15,.19);
  for(const dx of [-1.55,1.55]){
    part(trestle,maple,x+dx,0,z,1,1,1);
    for(const side of [-1,1])box(charcoal,x+dx,.095,z+side*.683,.183,.067,.19);
  }
  for(const side of [-1,1]){
    laptop({px:x+side*1.05,pz:z+.10,angle:-side*.11,screen:screens[side<0?0:1],part,box});
  }
  // A small potted peperomia leaves clear sightlines between the two workstations.
  const px=x+.04,pz=z-.30;
  part(pot,ceramic,px,1.254,pz,1,1,1);
  part(cyl,basalt,px,1.568,pz,.191,.012,.191);
  for(let i=0;i<11;i++){
    const a=i*2.40,scale=.32+.14*(.5+.5*Math.sin(i*2.1));
    part(blade,leafMaterial,px,1.58,pz,scale*1.45,scale,scale,-.28,a,0);
  }
  floorShade(x,z,.066,width+1.4,depth+1.34);
  stop(x,z,width,depth);
}
