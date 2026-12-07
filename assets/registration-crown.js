import * as T from '/three/three.module.js';
import {channelLetters} from './studio-signage.js';

export function registrationCanopies(width,depth){
  return [
    {dx:0,dz:depth*.125,rx:width*.216,rz:depth*.315,rise:3.25,spring:10.12},
    ...[-1,1].map(side=>({dx:side*width*.293,dz:depth*.005,rx:width*.162,rz:depth*.30,rise:1.60,spring:8.03}))
  ];
}
const gilt=new T.MeshPhysicalMaterial({color:'#e2ae55',metalness:.66,roughness:.24,clearcoat:.25});
const brass=new T.MeshStandardMaterial({color:'#88643a',metalness:.55,roughness:.31});
const emerald=new T.MeshPhysicalMaterial({color:'#125951',metalness:.28,roughness:.28,clearcoat:.74});
const warm=new T.MeshStandardMaterial({color:'#ffe4a4',emissive:'#ffbd61',emissiveIntensity:.66,roughness:.31,metalness:.18});
const glass=new T.MeshPhysicalMaterial({vertexColors:true,metalness:.22,roughness:.14,clearcoat:.91,envMapIntensity:1.20,side:T.DoubleSide,
  transparent:true,opacity:.71,depthWrite:false});
const windowGlass=new T.MeshPhysicalMaterial({color:'#6fbdc7',metalness:.16,roughness:.18,side:T.DoubleSide,transparent:true,opacity:.36,depthWrite:false});
const vec=(x,y,z)=>new T.Vector3(x,y,z);
function add(parent,geometry,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);m.castShadow=!mat.transparent;m.receiveShadow=!mat.transparent;parent.add(m);return m;
}
function pipe(points,r,close=false){
  return new T.TubeGeometry(new T.CatmullRomCurve3(points,close),close?64:24,r,8,close);
}
export function glazedLantern(group,canopy,floor,isCrown){
  const {dx,dz,rx,rz,rise,spring}=canopy;
  const at=(a,b)=>vec(rx*Math.cos(a)*Math.cos(b),spring+rise*Math.sin(b),rz*Math.sin(a)*Math.cos(b));
  const pointOnRing=(i,n,riseAngle)=>at(i*2*Math.PI/n,riseAngle);
  const root=new T.Group();root.position.set(dx,0,dz);group.add(root);
  const sectors=isCrown?20:16,levels=5,colors=[],positions=[],indices=[],normals=[];
  for(let i=0;i<sectors;i++)for(let j=0;j<levels;j++){
    // Each cut glass light has a subtle shade variation. Intermediate vertices retain the curvature.
    const shade=new T.Color(isCrown?'#1697b1':'#579db8');
    shade.offsetHSL(.013*Math.sin(i*5+j*3),0,.044*Math.sin(i*3.7+j*1.7));
    const first=positions.length/3;
    for(let row=0;row<=3;row++)for(let col=0;col<=3;col++){
      const a=(i+col/3)*2*Math.PI/sectors,b=(j+row/3)*Math.PI/(2*levels);
      positions.push(...at(a,b).toArray());
      normals.push(...vec(Math.cos(a)*Math.cos(b)/rx,Math.sin(b)/rise,Math.sin(a)*Math.cos(b)/rz).normalize().toArray());
      colors.push(shade.r,shade.g,shade.b);
      if(col&&row){const k=first+row*4+col;indices.push(k-5,k-1,k,k-5,k,k-4);}
    }
  }
  const panels=new T.BufferGeometry();
  panels.setAttribute('position',new T.Float32BufferAttribute(positions,3));panels.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  panels.setAttribute('normal',new T.Float32BufferAttribute(normals,3));panels.setIndex(indices);add(root,panels,glass);
  const goldwork=[];
  function annulus(y,ax,az,r,mat){
    const pts=Array.from({length:48},(_,i)=>vec(ax*Math.cos(i*Math.PI/24),y,az*Math.sin(i*Math.PI/24)));
    const tube=pipe(pts,r,true);
    if(mat===gilt)goldwork.push(tube);
    else add(root,tube,mat);
  }
  const drumHeight=spring-floor;
  const post=new T.CylinderGeometry(.061,.073,drumHeight,9);
  for(let i=0;i<sectors;i++){
    const theta=i*2*Math.PI/sectors;
    const pts=Array.from({length:11},(_,j)=>at(theta,j*Math.PI/20));
    goldwork.push(pipe(pts,isCrown?.041:.035));
    goldwork.push(post.clone().translate(rx*Math.cos(theta),floor+drumHeight/2,rz*Math.sin(theta)));
  }
  post.dispose();
  for(let j=1;j<levels;j++)goldwork.push(pipe(Array.from({length:48},(_,i)=>pointOnRing(i,48,j*Math.PI/(2*levels))),.041,true));
  const drum=new T.CylinderGeometry(1,1,drumHeight,64,1,true);
  drum.scale(rx,1,rz);add(root,drum,windowGlass,0,(spring+floor)/2,0);
  annulus(spring-.10,rx+.04,rz+.04,.16,gilt);annulus(spring+.067,rx+.03,rz+.03,.05,warm);
  annulus(floor+.08,rx,rz,.105,brass);
  if(isCrown){
    annulus(floor+.72,rx,rz,.076,gilt);
    goldwork.push(new T.SphereGeometry(.28,18,8).scale(1,.53,1).translate(0,spring+rise+.07,0));
    goldwork.push(new T.CylinderGeometry(.05,.13,.34,12).translate(0,spring+rise+.23,0));
  }
  // All gilt fittings share one indexed mesh. The glass, diffuser and dark curb retain their own finishes.
  const framePositions=[],frameNormals=[],frameIndices=[];
  for(const piece of goldwork){
    const offset=framePositions.length/3;
    framePositions.push(...piece.attributes.position.array);frameNormals.push(...piece.attributes.normal.array);
    for(const index of piece.index.array)frameIndices.push(index+offset);
    piece.dispose();
  }
  const frame=new T.BufferGeometry();
  frame.setAttribute('position',new T.Float32BufferAttribute(framePositions,3));
  frame.setAttribute('normal',new T.Float32BufferAttribute(frameNormals,3));frame.setIndex(frameIndices);add(root,frame,gilt);
}

function arcade(parent,sgn,faceZ,obstacles){
  // A jamb turns over the wing and dies into the underside of the central cartouche.
  const path=new T.CurvePath();
  const foot=vec(7.65,0,0),spring=vec(7.65,3.02,0),crown=vec(3.20,6.92,0);
  path.add(new T.LineCurve3(foot,spring));
  path.add(new T.CubicBezierCurve3(spring,vec(7.65,5.16,0),vec(6.04,7.08,0),crown));
  path.add(new T.LineCurve3(crown,vec(2.53,6.88,0)));
  const section=[[0,-.40],[.97,-.40],[1.05,.13],[1.03,.46],[.98,.57],[.90,.60],
    [.84,.54],[.78,.47],[.74,.47],[.66,.59],[.50,.63],[.38,.57],[.30,.47],[.23,.47],[.15,.57],[.085,.58],[0,.51],[0,.03]];
  const materials=[brass,gilt,gilt,gilt,warm,gilt,brass,brass,gilt,gilt,gilt,gilt,brass,gilt,gilt,warm,gilt,brass];
  const finishes=[brass,gilt,warm],byFinish=[[],[],[]];
  const positions=[],geometry=new T.BufferGeometry();
  for(let k=0;k<section.length;k++){
    const indices=byFinish[finishes.indexOf(materials[k])];
    for(let i=0;i<=70;i++){
      const p=path.getPoint(i/70),direction=path.getTangent(i/70),first=positions.length/3;
      for(const [offset,depth] of [section[k],section[(k+1)%section.length]]){
        positions.push(sgn*(p.x+offset*direction.y),p.y-offset*direction.x,faceZ+depth);
      }
      if(i){
        if(sgn<0)indices.push(first-2,first-1,first,first,first-1,first+1);
        else indices.push(first-2,first,first-1,first,first+1,first-1);
      }
    }
  }
  const indices=[];
  for(const [index,faces] of byFinish.entries()){
    geometry.addGroup(indices.length,faces.length,index);indices.push(...faces);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  add(parent,geometry,finishes);
  obstacles.push([sgn*8.16-.53,sgn*8.16+.53,faceZ-.4,faceZ+.62]);
  add(parent,new T.BoxGeometry(1.12,.20,1.12),brass,sgn*8.16,.1,faceZ+.12);
}

function cartouche(root,z){
  const w=11.45,h=3.31;
  const profile=new T.Shape();
  profile.moveTo(-4.72,-1.52);
  profile.quadraticCurveTo(0,-1.19,4.72,-1.52);
  profile.bezierCurveTo(4.76,-.90,5.23,.26,5.66,.96);
  profile.bezierCurveTo(4.28,1.84,-4.28,1.84,-5.66,.96);
  profile.bezierCurveTo(-5.23,.26,-4.76,-.90,-4.72,-1.52);
  const returnDepth=.31;
  const sign=new T.Group();sign.position.set(0,8.48,z);root.add(sign);
  add(sign,new T.ExtrudeGeometry(profile,{depth:returnDepth,bevelEnabled:true,bevelSize:.08,bevelThickness:.10,bevelSegments:4,curveSegments:18}),emerald);
  const rim=profile.getSpacedPoints(108).slice(0,-1).map(p=>vec(p.x,p.y,.385));
  add(sign,pipe(rim,.082,true),gilt);
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=358;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#ffedc2';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='650 137px system-ui';ctx.fillText('Registration',600,108,1030);
  ctx.font='650 134px system-ui';ctx.fillText('Hall',600,249,730);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const span=10.9,letterH=h-.04;
  const returns=channelLetters(canvas,span,letterH,w,0,0);
  add(sign,returns,gilt,0,0,.162);
  add(sign,new T.PlaneGeometry(span,letterH),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}),0,0,.522);
}

// Purple civic banners occupy the outer glazed bays, clear of the accessible entrance.
function bannerPanels(root,faceZ,obstacles){
  const c=document.createElement('canvas');c.width=192;c.height=384;
  const g=c.getContext('2d'),sky=g.createLinearGradient(0,0,c.width*.75,c.height);
  sky.addColorStop(0,'#492ca5');sky.addColorStop(.45,'#af51df');sky.addColorStop(.72,'#4a42bd');sky.addColorStop(1,'#35aaca');
  g.fillStyle=sky;g.fillRect(0,0,c.width,c.height);
  for(let i=0;i<6;i++){
    g.beginPath();g.moveTo(-27,318+i*11);g.bezierCurveTo(61,314+i*12,83,184-i*12,218,129+i*9);
    g.strokeStyle=i%2?'rgba(255,228,255,.25)':'rgba(135,243,255,.39)';g.lineWidth=4+i%3;g.stroke();
  }
  const colors=['#ffc975','#7ef6e8'];
  for(const [i,points] of [[[40,126],[88,196]],[[88,196],[151,96]]].entries()){
    g.beginPath();g.moveTo(...points[0]);g.lineTo(...points[1]);g.lineWidth=24;g.lineCap='round';g.strokeStyle=colors[i];g.stroke();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const faceMaterial=new T.MeshBasicMaterial({map,toneMapped:false});
  for(const side of [-1,1]){
    const x=side*9.43,z=faceZ+.06;
    for(const foot of [-1,1])add(root,new T.CylinderGeometry(.05,.07,.87,12),gilt,x+.525*foot,.495,z);
    add(root,new T.BoxGeometry(1.36,2.84,.23),brass,x,2.28,z);
    add(root,new T.BoxGeometry(1.27,2.74,.06),emerald,x,2.28,z+.134);
    add(root,new T.PlaneGeometry(1.15,2.60),faceMaterial,x,2.28,z+.169);
    add(root,new T.BoxGeometry(1.38,.105,.31),gilt,x,3.70,z);
    add(root,new T.BoxGeometry(1.43,.12,.61),brass,x,.11,z);
    obstacles.push([x-.72,x+.72,z-.31,z+.31]);
  }
}

export function registrationCrown({scene,venue,obstacles,floor}){
  const {x,z,width,depth}=venue;
  const root=new T.Group();root.position.set(x,0,z);scene.add(root);
  const faceZ=depth*.46+.66;
  for(const [i,canopy] of registrationCanopies(width,depth).entries())glazedLantern(root,canopy,floor,i===0);
  for(const sign of [-1,1])arcade(root,sign,faceZ,obstacles);
  cartouche(root,faceZ+.40);bannerPanels(root,faceZ,obstacles);
}
