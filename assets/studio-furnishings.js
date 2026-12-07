import * as T from '/three/three.module.js';
import {buildWorkshopIsland,workshopIsland} from './workshop-island.js';
import {buildWorkshopDisplay} from './workshop-display.js';
import {workshopChair} from './workshop-chair.js';
import {recordingCamera} from './recording-camera.js';
import {studioSoftbox} from './studio-softbox.js';
import {recordingConsole} from './recording-console.js';
import {workstationScreen} from './workstation-screen.js';

const vec=(x,y,z)=>new T.Vector3(x,y,z);
const graphite=new T.MeshStandardMaterial({color:'#28313c',roughness:.39,metalness:.47});
const coral=new T.MeshStandardMaterial({color:'#be5e5c',roughness:.80});
const cream=new T.MeshStandardMaterial({color:'#e6d2b9',roughness:.66});
const teal=new T.MeshStandardMaterial({color:'#4e7379',roughness:.82});
const rim=new T.MeshStandardMaterial({color:'#9c825c',metalness:.62,roughness:.36});
const leaves=['#2c7151','#4f8f55','#83ad5f'].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.63}));
function mapleFinish(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#cfaa81';ctx.fillRect(0,0,512,128);
  for(let i=0;i<82;i++){
    ctx.lineWidth=.4+(i%3)*.19;
    ctx.strokeStyle=i%4===0?'rgba(87,47,29,.16)':'rgba(255,228,189,.24)';
    const y=(i*59)%128,wave=2+3*Math.sin(i*13);
    ctx.beginPath();ctx.moveTo(0,y);
    ctx.bezierCurveTo(140,y+wave,270,y-wave*2,512,y+wave);
    ctx.stroke();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,roughness:.52,metalness:.04});
}
const maple=mapleFinish();

// Broad, lance-shaped leaves curl above the sill. The ridge catches the sun
// separately on each half of the blade.
function leafBlade(){
  const positions=[],indices=[];
  for(let i=0;i<=9;i++){
    const t=i/9,width=Math.max(.009,Math.sin(t*Math.PI)**.78)*.17;
    const y=.92*t-.36*t*t,z=.10*t+.75*t*t;
    positions.push(-width,y-.046*width/.17,z,0,y,z,width,y-.046*width/.17,z);
    if(i){const k=i*3;indices.push(k-3,k-2,k,k,k-2,k+1,k-2,k-1,k+1,k+1,k-1,k+2)}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
const blade=leafBlade();
const planter=new T.LatheGeometry([[0,0],[.70,0],[.80,.06],[.97,.84],[1,.91],[.97,.99],[.88,1],[.87,.90]].map(([x,y])=>new T.Vector2(x,y)),32);

// A soft contact shadow ties each fixed piece of furniture to its finish, even
// deep under the canopy where the directional shadow map receives little light.
function contactFinish(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d'),shade=ctx.createRadialGradient(32,32,0,32,32,32);
  shade.addColorStop(0,'rgba(57,36,46,.42)');shade.addColorStop(.52,'rgba(72,51,58,.27)');
  shade.addColorStop(1,'rgba(86,65,64,0)');ctx.fillStyle=shade;ctx.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
}
const contact=contactFinish(),shadowPlane=new T.PlaneGeometry(1,1);
export function furnishHeroStudio({p,r,kind,back,block,piece,panel,beam,barrier,stone,cylinder,shotMaterial}){
  const recording=kind==='studio';
  const box=(...args)=>block(p,...args),part=(...args)=>piece(p,...args);
  const rod=(mat,x,y,z,ax,ay,az,width)=>beam(p,mat,vec(x,y,z),vec(ax,ay,az),width);
  const stop=(x,z,w,d)=>{
    for(const edge of [-1,1]){
      barrier(p,vec(x-w/2,0,z+edge*d/2),vec(x+w/2,0,z+edge*d/2));
      barrier(p,vec(x+edge*w/2,0,z-d/2),vec(x+edge*w/2,0,z+d/2));
    }
  };
  function floorShade(x,z,y,w,d){
    const shade=new T.Mesh(shadowPlane,contact);shade.rotation.x=-Math.PI/2;
    shade.position.set(x,y,z);shade.scale.set(w,d,1);shade.castShadow=false;p.add(shade);
  }
  function palm(x,z){
    part(planter,stone,x,.025,z,.49,.77,.49);
    part(cylinder,rim,x,.70,z,.493,.041,.493);
    part(cylinder,graphite,x,.763,z,.43,.045,.43);
    for(let i=0;i<18;i++){
      const a=i*2.40,h=.60+.32*(i%4),ox=.14*Math.cos(a),oz=.14*Math.sin(a);
      rod(leaves[i%3],x+ox*.45,.78,z+oz*.45,x+ox,.78+h*.56,z+oz,.027);
      part(blade,leaves[i%3],x+ox,.78+h*.53,z+oz,.90,h*1.14,1.06,a%1*.12,a,0);
    }
    stop(x,z,.82,.82);
  }
  const deskZ=back+1.47,width=recording?5.32:6.32;
  let rig;
  if(recording){
    const screen=workstationScreen('studio');
    recordingConsole({p,back,piece,block,beam,panel,stop,mainScreen:screen,shotMaterial});
    const boards=13,boardWidth=(r.w-.36)/boards;
    for(let i=0;i<boards;i++){
      const px=(i-(boards-1)/2)*boardWidth;
      box(maple,px,.054,-r.d*.50,r.d-.28,.035,boardWidth-.015,0,Math.PI/2);
    }
    workshopChair({x:-1.18,z:deskZ+1.70,yaw:-.66,fabric:coral,part,stop});
    floorShade(0,deskZ,.076,width+1.17,2.28);
    floorShade(-1.18,deskZ+1.70,.115,1.54,1.18);
    floorShade(-3.66,-1.68,.077,2.19,1.67);
    floorShade(3.78,-2.05,.077,2.03,3.26);
    part(cylinder,coral,-.50,.097,deskZ+1.03,2.20,.027,1.39);
    part(cylinder,rim,-.50,.085,deskZ+1.03,2.24,.019,1.43);
    rig=recordingCamera({p,x:-3.66,z:-1.68,piece,screen:shotMaterial,stop});
    studioSoftbox({p,x:-5.18,z:-2.62,piece,block,beam,cylinder,stop});
  }else{
    const screens=['code','graph'].map(workstationScreen);
    buildWorkshopDisplay({back,width,screens,box,part,rod});
    // A low equipment cabinet keeps the shared work surface in front of the displays.
    const cabinetZ=back+.89;
    box(graphite,0,.22,cabinetZ,width-.32,.29,.59);
    box(maple,0,.81,cabinetZ,width,1.01,.79);
    box(cream,0,1.36,cabinetZ,width+.14,.097,.85);
    for(const side of [-1,1]){
      box(teal,side*width*.25,.82,cabinetZ+.405,width*.48,.87,.034);
      box(rim,side*.27,1.09,cabinetZ+.44,.32,.034,.037);
    }
    stop(0,cabinetZ,width+.14,.85);
    floorShade(0,cabinetZ,.067,width+1.09,1.58);
    buildWorkshopIsland({maple,screens,box,part,cyl:cylinder,blade,floorShade,stop});
    const {x,z}=workshopIsland;
    for(const side of [-1,1])for(const row of [-1,1]){
      const px=x+side*1.04,pz=z+row*1.30;
      const yaw=row===1?side*.23:Math.PI-side*.17;
      floorShade(px,pz,.069,1.58,1.23);
      workshopChair({x:px,z:pz,yaw,fabric:side===row?teal:cream,part,stop});
    }
  }
  palm(recording?r.w*.418:-r.w*.345,-.85);
  return rig;
}
