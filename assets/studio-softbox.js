import * as T from '/three/three.module.js';
import {interviewSeat} from './interview-nook.js';

const graphite=new T.MeshStandardMaterial({color:'#394048',roughness:.44,metalness:.46});
const silver=new T.MeshStandardMaterial({color:'#a9acaa',roughness:.30,metalness:.72});
const rubber=new T.MeshStandardMaterial({color:'#222731',roughness:.78});
const binding=new T.MeshStandardMaterial({color:'#4a4b55',roughness:.81,side:T.DoubleSide});
const thread=new T.MeshStandardMaterial({color:'#909086',roughness:.86});
const v=(x,y,z)=>new T.Vector3(x,y,z);
const intervals=8,rimRadius=.674,depth=.625;
const corner=i=>new T.Vector2(Math.cos((i+.5)*Math.PI/4),Math.sin((i+.5)*Math.PI/4));

function weave(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const c=canvas.getContext('2d');c.fillStyle='#ddd9d4';c.fillRect(0,0,64,64);
  for(let i=0;i<64;i+=3){
    c.fillStyle='#cbc8c4';c.fillRect(0,i,64,1);c.fillStyle='#ebe8e2';c.fillRect(i,0,1,64);
  }
  const tex=new T.CanvasTexture(canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(7,9);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
const nylon=new T.MeshPhysicalMaterial({color:'#41424c',roughness:.89,sheen:.68,sheenRoughness:.84,
  sheenColor:'#84858a',side:T.DoubleSide});
const silk=new T.MeshStandardMaterial({color:'#fff0d7',roughness:.93,emissive:'#ffd5a4',
  emissiveIntensity:.40,vertexColors:true,side:T.DoubleSide});
function canopy(){
  const pos=[],uv=[],indices=[];
  for(let i=0;i<8;i++){
    const a=corner(i),b=corner(i+1),base=pos.length/3;
    for(let j=0;j<=7;j++){
      const t=j/7,r=.165+(rimRadius-.165)*Math.sin(t*1.14)/Math.sin(1.14);
      for(let k=0;k<=4;k++){
        const u=k/4,px=a.x+(b.x-a.x)*u,py=a.y+(b.y-a.y)*u;
        const bow=.026*Math.sin(u*Math.PI)*Math.sin(t*Math.PI);
        pos.push(px*(r+bow),py*(r+bow),t*depth);
        uv.push(u,t);
        if(j&&k){
          const d=base+j*5+k;
          indices.push(d-6,d-5,d,d-6,d,d-1);
        }
      }
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
function diffuser(){
  const pos=[0,0,depth-.049],colors=[1,1,.98],indices=[];
  for(let j=1;j<=4;j++)for(let i=0;i<8;i++){
    const p=corner(i),t=j/4,r=t*(rimRadius-.047),value=1-.18*t*t;
    pos.push(p.x*r,p.y*r,depth-.049-.028*t*t);colors.push(value,value*.985,value*.96);
    const a=1+(j-1)*8+i,b=1+(j-1)*8+(i+1)%8;
    if(j===1)indices.push(0,a,b);else indices.push(a-8,a,b,a-8,b,b-8);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function innerHem(){
  const vertices=[];
  for(let i=0;i<intervals;i++){
    const a=corner(i),b=corner(i+1);
    const front=v(a.x*rimRadius,a.y*rimRadius,depth),next=v(b.x*rimRadius,b.y*rimRadius,depth);
    const ai=v(a.x*rimRadius*.944,a.y*rimRadius*.944,depth-.076),bi=v(b.x*rimRadius*.944,b.y*rimRadius*.944,depth-.076);
    vertices.push(...front,...next,...bi,...front,...bi,...ai);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.computeVertexNormals();return g;
}
const cloth=canopy(),face=diffuser(),hem=innerHem();
const collar=new T.TorusGeometry(.17,.022,8,32),knuckle=new T.CylinderGeometry(.084,.084,.08,20);

export function studioSoftbox({p,x,z,piece,block,cylinder,stop}){
  if(!nylon.map){nylon.map=weave();nylon.needsUpdate=true}
  function strut(group,mat,a,b,r){
    const delta=b.clone().sub(a),length=delta.length(),mid=a.clone().lerp(b,.5);
    const q=new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP,delta.divideScalar(length));
    const e=new T.Euler().setFromQuaternion(q);
    piece(group,cylinder,mat,mid.x,mid.y,mid.z,r,length,r,e.x,e.y,e.z);
  }

  // The main pole, collars, brace links and three rubber feet share one tripod.
  for(let i=0;i<3;i++){
    const angle=i*Math.PI*2/3+.27,dx=Math.sin(angle),dz=Math.cos(angle);
    strut(p,graphite,v(x,.71,z),v(x+.51*dx,.071,z+.51*dz),.035);
    strut(p,silver,v(x,.36,z),v(x+.31*dx,.32,z+.31*dz),.016);
    piece(p,cylinder,rubber,x+.51*dx,.065,z+.51*dz,.076,.079,.076);
  }
  const py=3.06,headMount=py-.38/p.scale.y;
  piece(p,cylinder,graphite,x,.89,z,.055,1.39,.055);
  piece(p,cylinder,silver,x,(1.45+headMount)/2,z,.031,headMount-1.45,.031);
  for(const y of [.36,.70,1.47,headMount-.09]){
    piece(p,cylinder,rubber,x,y,z,.074,.105,.074);
    block(p,graphite,x+.081,y,z,.12,.048,.049);
  }

  // Correct for the architectural model's unequal parcel scales before aiming
  // the circular head at the chair. Hardware dimensions below are in metres.
  const mount=new T.Group();mount.name='Octabox swivel mount';mount.position.set(x,py,z);
  mount.scale.set(1/p.scale.x,1/p.scale.y,1/p.scale.z);p.add(mount);
  const target=v(interviewSeat.x-x,interviewSeat.y-py,interviewSeat.z-z).multiply(p.scale);
  const fork=new T.Group();fork.rotation.y=Math.atan2(target.x,target.z);mount.add(fork);
  block(fork,graphite,0,-.362,0,.50,.087,.102);
  piece(fork,cylinder,graphite,0,.012,0,.044,.48,.044,0,0,Math.PI/2);
  for(const side of [-1,1]){
    strut(fork,graphite,v(side*.234,-.35,0),v(side*.234,.012,0),.034);
    piece(fork,knuckle,side<0?graphite:silver,side*.236,.012,0,1,1,1,0,0,Math.PI/2);
  }
  block(fork,rubber,.304,-.048,.041,.067,.129,.045,-.46);
  const head=new T.Group();head.rotation.x=Math.atan2(-target.y,Math.hypot(target.x,target.z));fork.add(head);
  // The fan casing and speed ring bear the fabric load; the yoke turns at the barrel.
  piece(head,cylinder,graphite,0,0,-.092,.158,.47,.158,Math.PI/2);
  piece(head,cylinder,rubber,0,0,-.336,.148,.031,.148,Math.PI/2);
  for(let i=-2;i<=2;i++)block(head,graphite,i*.043,0,-.357,.018,.17-.015*Math.abs(i),.016);
  piece(head,collar,silver,0,0,.125,1,1,1);
  const shell=new T.Group();shell.position.z=.133;head.add(shell);
  piece(shell,cloth,nylon,0,0,0,1,1,1);
  piece(shell,face,silk,0,0,0,1,1,1);
  piece(shell,hem,binding,0,0,0,1,1,1);
  for(let i=0;i<intervals;i++){
    const a=corner(i),b=corner(i+1),front=v(a.x*rimRadius,a.y*rimRadius,depth);
    const next=v(b.x*rimRadius,b.y*rimRadius,depth),inner=front.clone().multiplyScalar(.944);
    inner.z=depth-.076;
    strut(shell,binding,front,next,.021);
    strut(shell,rubber,inner,v(b.x*rimRadius*.944,b.y*rimRadius*.944,inner.z),.014);
    const seam=[0,.33,.67,1].map(t=>{
      const r=.165+(rimRadius-.165)*Math.sin(t*1.14)/Math.sin(1.14);
      return v(a.x*r,a.y*r,t*depth);
    });
    for(let j=1;j<seam.length;j++)strut(shell,binding,seam[j-1],seam[j],.006);
    // Paired stitch runs are visible along each flat of the octagonal rolled hem.
    for(const t of [.17,.38,.59,.80]){
      const start=front.clone().lerp(next,t),end=front.clone().lerp(next,t+.072);
      start.z+=.019;end.z+=.019;strut(shell,thread,start,end,.0027);
    }
  }
  stop(x,z,.98,.98);
}
