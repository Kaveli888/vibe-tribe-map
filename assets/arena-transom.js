import * as T from '/three/three.module.js';

const housing=new T.MeshStandardMaterial({color:'#3e193f',metalness:.52,roughness:.31});
const cherry=new T.MeshPhysicalMaterial({color:'#832b52',metalness:.26,roughness:.27,clearcoat:.85});
const champagne=new T.MeshStandardMaterial({color:'#dfae64',metalness:.66,roughness:.23});
const porcelain=new T.MeshStandardMaterial({color:'#fff2fc',emissive:'#ffc5fa',emissiveIntensity:1.36,roughness:.24});
const rose=new T.MeshStandardMaterial({color:'#f8c6fb',emissive:'#ff70e2',emissiveIntensity:1.05,roughness:.3});
const teal=new T.MeshStandardMaterial({color:'#c5fcff',emissive:'#63ecf2',emissiveIntensity:.76,roughness:.28});

function mesh(parent,geometry,material,x,y,z){
  const result=new T.Mesh(geometry,material);
  result.position.set(x,y,z);result.castShadow=true;result.receiveShadow=true;parent.add(result);
  return result;
}
function face(w,h,r){
  const path=new T.Shape();
  const x=w/2,y=h/2;
  path.moveTo(-x+r,-y);path.lineTo(x-r,-y);path.quadraticCurveTo(x,-y,x,-y+r);
  path.lineTo(x,y-r);path.quadraticCurveTo(x,y,x-r,y);path.lineTo(-x+r,y);
  path.quadraticCurveTo(-x,y,-x,y-r);path.lineTo(-x,-y+r);path.quadraticCurveTo(-x,-y,-x+r,-y);
  return path;
}
function shell(path,depth,bevel){
  return new T.ExtrudeGeometry(path,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:12});
}
function diffuser(width,height){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=288;
  const c=canvas.getContext('2d'),cx=canvas.width/2,cy=canvas.height*.48;
  const g=c.createRadialGradient(cx,cy,10,cx,cy,cx*1.14);
  g.addColorStop(0,'#e685ff');g.addColorStop(.25,'#b547ee');g.addColorStop(.56,'#713ad6');g.addColorStop(1,'#2e154f');
  c.fillStyle=g;c.fillRect(0,0,canvas.width,canvas.height);
  // Printed radial bands sit behind the dimensional neon channel and fade towards the perimeter.
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12+.045*Math.sin(i*8),dx=Math.cos(a),dy=Math.sin(a),r=74+(i%3)*16,len=132+(i%5)*31;
    const x=cx+r*dx,y=cy+r*dy,ex=x+len*dx,ey=y+len*dy;
    const gradient=c.createLinearGradient(x,y,ex,ey);
    gradient.addColorStop(0,'rgba(255,151,242,0)');gradient.addColorStop(.32,'rgba(255,184,251,.54)');gradient.addColorStop(1,'rgba(251,145,255,0)');
    c.strokeStyle=gradient;c.lineWidth=4+(i%3)*2;c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const geometry=new T.ShapeGeometry(face(width,height,.22));
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/width+.5,uv.getY(i)/height+.5);
  return {geometry,material:new T.MeshBasicMaterial({map,toneMapped:false})};
}

// Rounded spandrels meet the lightbox and follow the same corner radius as the glazed hall.
function arenaWings(root,{width,depth}){
  const half=width*.46,radius=Math.min(depth*.46*.86,half*.53),flat=half-radius;
  const straight=flat-2.64,length=straight+radius*Math.PI/2;
  const section=[[.08,-.53],[.31,-.48],[.39,-.41],[.42,-.30],[.42,.23],[.37,.35],[.25,.41],[.08,.37]];
  const trimGlow=new T.MeshStandardMaterial({color:'#ffe4af',emissive:'#ffb352',emissiveIntensity:.65,roughness:.33});
  const finishes=[champagne,champagne,trimGlow,cherry,cherry,champagne,champagne,housing];
  for(const side of [-1,1]){
    const surface=(t,out,height)=>{
      const travel=length*t,corner=Math.max(0,travel-straight)/radius;
      const x=Math.min(2.64+travel,flat)+(radius+out)*Math.sin(corner);
      const z=(radius+out)*Math.cos(corner)-radius;
      return new T.Vector3(side*x,5.84+.39*Math.sin(t*Math.PI*.75)+height,z);
    };
    const positions=[],indices=[],geometry=new T.BufferGeometry();
    for(let k=0;k<section.length;k++){
      const start=indices.length;
      for(let i=0;i<=36;i++){
        const offset=positions.length/3;
        for(const point of [section[k],section[(k+1)%section.length]])positions.push(...surface(i/36,...point).toArray());
        if(i){
          if(side>0)indices.push(offset-2,offset,offset-1,offset,offset+1,offset-1);
          else indices.push(offset-2,offset-1,offset,offset,offset-1,offset+1);
        }
      }
      geometry.addGroup(start,indices.length-start,k);
    }
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
    mesh(root,geometry,finishes,0,0,0);
    const lamps=new T.InstancedMesh(new T.SphereGeometry(.049,10,6),trimGlow,21);
    const placement=new T.Matrix4();
    for(let i=0;i<lamps.count;i++) lamps.setMatrixAt(i,placement.makeTranslation(...surface((i+.5)/lamps.count,.435,-.19).toArray()));
    root.add(lamps);
  }
}

export function mountArenaTransom(root,venue){
  arenaWings(root,venue);
  const group=new T.Group();group.position.set(0,5.85,.84);root.add(group);
  const w=5.45,h=2.14;
  for(const side of [-1,1]){
    mesh(group,new T.BoxGeometry(.17,2.54,.72),champagne,side*2.42,.02,-.26);
    mesh(group,new T.BoxGeometry(.36,.16,.80),housing,side*2.42,1.22,-.29);
  }
  mesh(group,shell(face(w,h,.24),.28,.045),housing,0,0,0);
  mesh(group,shell(face(w-.07,h-.07,.235),.055,.026),champagne,0,0,.28);
  const light=diffuser(w-.22,h-.22);
  mesh(group,light.geometry,light.material,0,0,.379);

  const outline=new T.Shape();
  outline.moveTo(-1.20,-.35);
  outline.bezierCurveTo(-1.24,-.14,-1.06,.42,-.91,.52);
  outline.bezierCurveTo(-.72,.68,-.42,.55,-.27,.47);
  outline.quadraticCurveTo(0,.43,.27,.47);
  outline.bezierCurveTo(.43,.56,.72,.68,.91,.52);
  outline.bezierCurveTo(1.08,.40,1.24,-.15,1.20,-.35);
  outline.bezierCurveTo(1.10,-.68,.85,-.58,.64,-.38);
  outline.quadraticCurveTo(.51,-.23,.34,-.23);outline.lineTo(-.34,-.23);
  outline.quadraticCurveTo(-.51,-.23,-.64,-.38);
  outline.bezierCurveTo(-.85,-.58,-1.10,-.68,-1.20,-.35);
  const pad=new T.Group();pad.position.z=.39;pad.scale.setScalar(1.24);group.add(pad);
  mesh(pad,shell(outline,.09,.045),cherry,0,0,0);
  const edges=outline.getSpacedPoints(90).slice(0,-1).map(p=>new T.Vector3(p.x,p.y,.148));
  mesh(pad,new T.TubeGeometry(new T.CatmullRomCurve3(edges,true),100,.048,7,true),porcelain,0,0,0);
  const cross=face(.36,.106,.035);
  mesh(pad,shell(cross,.028,.014),porcelain,-.68,.13,.134);
  const vertical=mesh(pad,shell(cross,.028,.014),porcelain,-.68,.13,.146);vertical.rotation.z=Math.PI/2;
  const button=new T.SphereGeometry(.080,14,8);
  for(const [x,y,mat] of [[.55,.13,rose],[.80,.13,rose],[.675,.265,teal],[.675,0,teal]])
    mesh(pad,button,mat,x,y,.156).scale.z=.53;
}
