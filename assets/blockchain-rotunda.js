import * as T from '/three/three.module.js';
import {glazedLantern} from './registration-crown.js';
import {channelLetters} from './studio-signage.js';

export function blockchainCanopy(width,depth){
  return {dx:0,dz:depth*.06,rx:width*.252,rz:depth*.278,spring:9.94,rise:2.42};
}
const gilt=new T.MeshPhysicalMaterial({color:'#dcae58',metalness:.68,roughness:.24,clearcoat:.58});
const brass=new T.MeshStandardMaterial({color:'#775532',metalness:.64,roughness:.27});
const enamel=new T.MeshPhysicalMaterial({color:'#14675a',metalness:.33,roughness:.24,clearcoat:.91});
const jadeGlass=new T.MeshPhysicalMaterial({color:'#549e9f',metalness:.16,roughness:.17,clearcoat:.85,
  transparent:true,side:T.DoubleSide,opacity:.55,depthWrite:false});
const shoulder=new T.MeshPhysicalMaterial({color:'#367d7c',roughness:.24,metalness:.38,clearcoat:.8,side:T.DoubleSide});
const neon=new T.MeshBasicMaterial({color:'#c2ffff',toneMapped:false});
const stroke=new T.MeshStandardMaterial({color:'#35e4ed',emissive:'#1ae0ed',emissiveIntensity:1.15,roughness:.27});
const vec=(x,y,z)=>new T.Vector3(x,y,z);
function add(parent,geometry,material,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=!material.transparent;m.receiveShadow=!material.transparent;parent.add(m);return m;
}
function rail(points,r,closed=false){return new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),closed?80:32,r,9,closed)}
function ellipse(rx,rz,y){return Array.from({length:60},(_,i)=>{const t=i*Math.PI/30;return vec(rx*Math.cos(t),y,rz*Math.sin(t))})}
function annulus(ax,az,bx,bz,y,pitch){
  const p=[],indices=[];
  for(let i=0;i<=64;i++){
    const t=i*Math.PI/32,cs=Math.cos(t),sn=Math.sin(t),a=i*2;
    p.push(ax*cs,y,az*sn,bx*cs,y+pitch,bz*sn);
    if(i)indices.push(a-2,a-1,a,a,a-1,a+1);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
function roofTier(root,ax,az,bx,bz,bottom,height,count){
  const upper=bottom+height;
  const drum=new T.CylinderGeometry(1,1,height,64,1,true);
  drum.scale(ax,1,az);add(root,drum,jadeGlass,0,(bottom+upper)/2,0);
  add(root,annulus(ax+.13,az+.13,bx,bz,upper,.10),shoulder);
  add(root,rail(ellipse(ax,az,upper),.11,true),gilt);
  add(root,rail(ellipse(ax,az,bottom+.015),.074,true),brass);
  const mullions=new T.InstancedMesh(new T.CylinderGeometry(.044,.05,height,10),gilt,count);
  for(let i=0;i<count;i++){
    const t=i*Math.PI*2/count;
    mullions.setMatrixAt(i,new T.Matrix4().makeTranslation(ax*Math.cos(t),(bottom+upper)/2,az*Math.sin(t)));
  }
  mullions.castShadow=true;root.add(mullions);
}
function signboard(root,z){
  const sign=new T.Group();sign.position.set(0,7.46,z);root.add(sign);
  const profile=new T.Shape();
  profile.moveTo(-4.04,-.81);profile.quadraticCurveTo(-4.04,-1.01,-3.76,-1.05);
  profile.bezierCurveTo(-1.83,-1.15,-1.70,-1.54,0,-1.54);
  profile.bezierCurveTo(1.70,-1.54,1.83,-1.15,3.76,-1.05);
  profile.quadraticCurveTo(4.04,-1.01,4.04,-.81);profile.lineTo(4.04,.94);
  profile.quadraticCurveTo(4.02,1.38,3.54,1.43);profile.quadraticCurveTo(0,1.80,-3.54,1.43);
  profile.quadraticCurveTo(-4.02,1.38,-4.04,.94);profile.closePath();
  const body=new T.ExtrudeGeometry(profile,{depth:.30,bevelEnabled:true,bevelSize:.075,bevelThickness:.065,bevelSegments:4,curveSegments:12});
  add(sign,body,enamel);
  add(sign,rail(profile.getSpacedPoints(104).slice(0,-1).map(p=>vec(p.x,p.y,.355)),.051,true),gilt);
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=405;
  const c=canvas.getContext('2d');c.fillStyle='#fff1cc';c.textAlign='center';c.textBaseline='middle';
  c.font='670 154px system-ui';c.fillText('Blockchain',512,133,929);
  c.font='660 153px system-ui';c.fillText('Hall',512,297,688);
  const span=7.86,height=3.12,map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  add(sign,channelLetters(canvas,span,height,8.08,0,0),gilt,0,0,.126);
  add(sign,new T.PlaneGeometry(span,height),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}),0,0,.485);
  // The solid side returns tie the sign to the layered roof behind it.
  for(const side of [-1,1])add(sign,new T.BoxGeometry(.21,1.29,1.28),brass,side*3.53,.13,-.57);

  const crest=new T.Group();crest.position.set(0,2.42,-.06);sign.add(crest);
  const oval=new T.Shape();oval.absellipse(0,0,2.17,1.28,0,Math.PI*2,false,0);
  add(crest,new T.ExtrudeGeometry(oval,{depth:.27,bevelEnabled:true,bevelSize:.065,bevelThickness:.08,bevelSegments:3,curveSegments:48}),enamel);
  const edge=oval.getSpacedPoints(76).slice(0,-1).map(p=>vec(p.x,p.y,.32));
  add(crest,rail(edge,.074,true),gilt);
  // The curling gold tube crosses at two different depths, giving the infinity crest a genuine underpass.
  const loop=Array.from({length:96},(_,i)=>{const a=2*Math.PI*i/96;
    return vec(1.49*Math.sin(a),.56*Math.sin(2*a)+.16*Math.sin(a),.59+.18*Math.cos(a));
  });
  add(crest,rail(loop,.138,true),gilt);
}
function cubeScreen(root,z,obstacles){
  const group=new T.Group();group.position.set(0,4.96,z);root.add(group);
  const w=4.36,h=1.91;
  add(group,new T.BoxGeometry(w+.18,h+.16,.29),brass,0,0,-.07);
  add(group,new T.BoxGeometry(w+.06,h+.05,.12),enamel,0,0,.11);
  const face=document.createElement('canvas');face.width=640;face.height=264;
  const c=face.getContext('2d'),glow=c.createRadialGradient(320,132,12,320,132,345);
  glow.addColorStop(0,'#1e99b5');glow.addColorStop(.42,'#167993');glow.addColorStop(1,'#10304f');c.fillStyle=glow;c.fillRect(0,0,640,264);
  for(const side of [-1,1])for(let i=0;i<8;i++){
    const x=320+side*(127+((i*53)%101)),y=21+i*32;
    c.lineWidth=2;c.strokeStyle='rgba(121,230,249,.38)';c.beginPath();c.moveTo(x,y);c.lineTo(x+side*22,y);c.lineTo(x+side*37,y+i-9);c.lineTo(x+side*69,y+i-9);c.stroke();
    c.fillStyle='#9ee8ee';c.fillRect(x+side*69-2,y+i-11,4,4);
  }
  const map=new T.CanvasTexture(face);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  add(group,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}),0,0,.178);
  const cube=new T.Group();cube.position.z=.39;cube.scale.z=.23;group.add(cube);
  const rotation=new T.Euler(.37,-.59,.02,'XYZ'),points=[];
  for(let i=0;i<8;i++)points.push(vec(i&1?.61:-.61,i&2?.61:-.61,i&4?.61:-.61).applyEuler(rotation));
  const links=[];
  for(let i=0;i<8;i++)for(const bit of [1,2,4])if(!(i&bit))links.push([i,i|bit]);
  links.push([0,3],[1,7],[0,6]);
  const lattice=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,10),neon,links.length);
  const nodes=new T.InstancedMesh(new T.SphereGeometry(.051,10,6),stroke,points.length);
  for(const [i,[a,b]] of links.entries()){
    const start=points[a],end=points[b],delta=end.clone().sub(start);
    const length=delta.length(),r=i<12?.030:.013;
    const q=new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP,delta.normalize());
    lattice.setMatrixAt(i,new T.Matrix4().compose(start.clone().lerp(end,.5),q,vec(r,length,r)));
  }
  points.forEach((p,i)=>nodes.setMatrixAt(i,new T.Matrix4().makeTranslation(p.x,p.y,p.z)));
  cube.add(lattice,nodes);
  for(const side of [-1,1]){
    const x=side*2.46;
    add(root,new T.CylinderGeometry(.13,.17,5.74,16),gilt,x,2.95,z-.11);
    add(root,new T.CylinderGeometry(.225,.225,.37,18),brass,x,.23,z-.11);
    add(root,new T.CylinderGeometry(.20,.20,.19,18),gilt,x,5.79,z-.11);
    add(root,new T.BoxGeometry(.79,.18,.53),brass,side*2.17,5.80,z-.11);
    obstacles.push([x-.23,x+.23,z-.35,z+.12]);
  }
}

export function blockchainRotunda({venue,scene,floor,obstacles}){
  const {x,z,width,depth}=venue,crown=blockchainCanopy(width,depth);
  const root=new T.Group();root.position.set(x,0,z);scene.add(root);
  const roof=new T.Group();roof.position.z=crown.dz;root.add(roof);
  const middleX=width*.354,middleZ=depth*.37;
  roofTier(roof,width*.467,depth*.445,middleX,middleZ,floor,.48,32);
  roofTier(roof,middleX,middleZ,crown.rx,crown.rz,floor+.58,.96,24);
  glazedLantern(root,crown,floor+1.64,true);
  const front=depth*.46;
  signboard(root,front+.52);
  cubeScreen(root,front+.45,obstacles);
}
