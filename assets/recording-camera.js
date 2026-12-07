import * as T from '/three/three.module.js';
import {interviewSeat} from './interview-nook.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const up=v(0,1,0);
const carbon=new T.MeshStandardMaterial({color:'#343a40',roughness:.54,metalness:.34});
const cast=new T.MeshPhysicalMaterial({color:'#48505a',roughness:.38,metalness:.61,clearcoat:.22});
const grip=new T.MeshStandardMaterial({color:'#25272a',roughness:.79,metalness:.09});
const machined=new T.MeshStandardMaterial({color:'#bcc4c5',roughness:.24,metalness:.84});
const brass=new T.MeshStandardMaterial({color:'#af9462',roughness:.34,metalness:.61});
const iris=new T.MeshStandardMaterial({color:'#14323a',roughness:.27,metalness:.52});
const glass=new T.MeshPhysicalMaterial({color:'#779fa5',transparent:true,opacity:.65,depthWrite:false,
  clearcoat:1,clearcoatRoughness:.035,metalness:.4,roughness:.07,side:T.DoubleSide});
const tally=new T.MeshStandardMaterial({color:'#f97c67',emissive:'#f75443',emissiveIntensity:.8,roughness:.3});

function box(w,h,d,x,y,z){
  return new T.BoxGeometry(w,h,d).translate(x,y,z);
}
function rounded(path,w,h,r){
  const a=w/2,b=h/2;
  path.moveTo(-a+r,-b);path.lineTo(a-r,-b);path.quadraticCurveTo(a,-b,a,-b+r);
  path.lineTo(a,b-r);path.quadraticCurveTo(a,b,a-r,b);path.lineTo(-a+r,b);
  path.quadraticCurveTo(-a,b,-a,b-r);path.lineTo(-a,-b+r);path.quadraticCurveTo(-a,-b,-a+r,-b);
  return path;
}
function housing(w,h,d,r,x,y,z,opening=null){
  const path=rounded(new T.Shape(),w,h,r);
  if(opening)path.holes.push(rounded(new T.Path(),...opening));
  const geo=new T.ExtrudeGeometry(path,{depth:d,bevelEnabled:true,bevelSize:.009,bevelThickness:.009,bevelSegments:2,curveSegments:5});
  return geo.translate(x,y,z-d/2);
}
function strut(a,b,r,top=r,n=10){
  const axis=b.clone().sub(a),g=new T.CylinderGeometry(top,r,axis.length(),n);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis.normalize()));
  const mid=a.clone().lerp(b,.5);
  return g.translate(mid.x,mid.y,mid.z);
}
function turn(radius,depth,y,z,n=32){
  return new T.CylinderGeometry(radius,radius,depth,n).rotateX(Math.PI/2).translate(0,y,z);
}
function flange(r,y,z,teeth){
  const p=[],idx=[],count=teeth*4;
  for(let i=0;i<=count;i++){
    const a=i*2*Math.PI/count,tooth=i%4===1||i%4===2?.008:0;
    const profile=[[r-.018,-.066],[r+tooth,-.056],[r+tooth,.056],[r-.018,.066]];
    for(const [rr,dz] of profile)p.push(rr*Math.cos(a),y+rr*Math.sin(a),z+dz);
    if(i)for(let j=0;j<3;j++){const b=i*4+j;idx.push(b-4,b,b+1,b-4,b+1,b-3)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
  return g;
}
function combine(parts){
  const p=[],n=[],ix=[];
  for(const g of parts){
    const first=p.length/3;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);
    if(g.index)for(const i of g.index.array)ix.push(first+i);
    else for(let i=0;i<g.attributes.position.count;i++)ix.push(first+i);
    g.dispose();
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);return g;
}
// Carbon twins guide each sliding lower leg. The hinged spreader terminates on each lower clamp.
const pivotY=1.87,axisY=.29,lensZ=.700;
function legAssembly(){
  const materials=new Map([[carbon,[]],[machined,[]],[grip,[]],[cast,[]]]);
  const tubes=materials.get(carbon),silver=materials.get(machined),rubber=materials.get(grip),head=materials.get(cast);
  for(const [dx,dz] of [[.59,.37],[-.60,.305],[.04,-.552]]){
    const start=v(dx*.22,1.62,dz*.22),foot=v(dx,.138,dz);
    const norm=v(-dz,0,dx).normalize(),point=t=>start.clone().lerp(foot,t);
    for(const side of [-1,1]){
      const offset=norm.clone().multiplyScalar(side*.035);
      tubes.push(strut(start.clone().add(offset),point(.61).add(offset),.024,.027));
    }
    silver.push(strut(point(.56),point(.91),.028,.024));
    tubes.push(strut(point(.80),foot,.023,.020));
    head.push(strut(point(.59).addScaledVector(norm,-.062),point(.59).addScaledVector(norm,.062),.044));
    head.push(strut(start.clone().addScaledVector(norm,-.070),start.clone().addScaledVector(norm,.07),.049));
    silver.push(strut(v(0,.66,0),point(.68),.014));
    head.push(strut(point(.68).addScaledVector(norm,-.046),point(.68).addScaledVector(norm,.046),.031));
    rubber.push(new T.SphereGeometry(1,14,8).scale(.070,.053,.072).translate(dx,.125,dz));
  }
  head.push(strut(v(0,.624,0),v(0,.696,0),.069));
  head.push(strut(v(0,1.51,0),v(0,1.665,0),.099,.188,24));
  silver.push(strut(v(0,1.658,0),v(0,1.687,0),.187,.187,24));
  rubber.push(strut(v(0,1.684,0),v(0,1.726,0),.161,.160,22));
  head.push(strut(v(0,1.725,0),v(0,1.785,0),.143,.16,22));
  return [...materials].map(([mat,parts])=>[combine(parts),mat]);
}

function cameraAssembly(){
  const bins=new Map([carbon,cast,grip,machined,brass,iris,tally].map(m=>[m,[]]));
  const build=(m,...parts)=>bins.get(m).push(...parts);
  build(cast,housing(.39,.116,.58,.045,0,-.018,-.05),housing(.54,.45,.51,.075,0,axisY,-.17));
  build(carbon,housing(.48,.39,.135,.034,0,axisY,-.473),housing(.44,.39,.115,.030,0,axisY,-.574));
  build(grip,housing(.45,.32,.028,.03,0,axisY,-.644));
  for(const s of [-1,1]){
    build(machined,strut(v(s*.114,.030,-.34),v(s*.114,.030,.634),.017,.017,12));
    build(cast,box(.052,.075,.132,s*.117,.025,.44));
  }
  build(cast,box(.37,.064,.085,0,.040,.465),turn(.171,.123,axisY,.126));
  build(machined,turn(.179,.036,axisY,.191));build(brass,turn(.172,.022,axisY,.211));
  build(carbon,turn(.170,.474,axisY,.459),turn(.204,.053,axisY,.665));
  build(grip,flange(.194,axisY,.318,32),flange(.182,axisY,.558,32));
  // Witness marks on the focus scale and a tactile white-rimmed follow-focus wheel.
  for(let i=0;i<22;i++){
    const angle=i*Math.PI/11;
    build(machined,new T.BoxGeometry(.008,.008,i%3===0?.044:.022).translate(.173,0,.437).rotateZ(angle).translate(0,axisY,0));
  }
  build(cast,box(.176,.086,.114,-.188,.160,.332));
  build(machined,strut(v(-.22,.192,.328),v(-.286,.192,.328),.086,.086,20));
  build(grip,strut(v(-.241,.192,.328),v(-.300,.192,.328),.063,.064,20));
  build(grip,housing(.55,.420,.110,.044,0,axisY,.734,[.463,.351,.035]));
  // A thin brow shades the glass without obscuring the optical axis.
  build(carbon,new T.BoxGeometry(.57,.026,.156).rotateX(-.11).translate(0,axisY+.221,.787));
  build(iris,turn(.170,.019,axisY,.678),turn(.075,.021,axisY,.689));
  for(let k=0;k<7;k++){
    const a=k*Math.PI*2/7;
    const start=v(.066*Math.cos(a),axisY+.066*Math.sin(a),.692);
    const end=v(.111*Math.cos(a+.53),axisY+.111*Math.sin(a+.53),.692);
    build(carbon,strut(start,end,.003,.003,6));
  }
  build(brass,turn(.038,.011,axisY+.152,.089).translate(.19,0,0));
  for(const s of [-1,1]){
    build(machined,strut(v(s*.280,.15,-.32),v(s*.291,.15,-.32),.020,.020,10));
    for(let j=0;j<6;j++)build(grip,box(.014,.127,.012,s*.272,.30,-.35+j*.033));
  }
  build(tally,box(.011,.027,.052,-.278,.399,-.07));
  // Carry handle, shoe, and the dogleg of the articulating monitor bracket.
  for(const z of [-.335,-.002])build(cast,strut(v(0,.494,z),v(0,.633,z+.033),.030));
  build(grip,strut(v(0,.633,-.307),v(0,.633,.055),.047,.047,14));
  build(cast,strut(v(-.075,.493,-.244),v(-.287,.595,-.237),.024),strut(v(-.287,.595,-.237),v(-.395,.537,-.215),.023));
  // Pan bar is fixed to the tilting side plate, behind the operator's shoulder.
  build(cast,strut(v(.154,-.026,-.112),v(.213,-.106,-.341),.029));
  build(machined,strut(v(.213,-.106,-.341),v(.245,-.203,-.57),.017));
  build(grip,strut(v(.243,-.197,-.557),v(.274,-.285,-.755),.037,.041,12));
  const lensProfile=[[0,.003],[.062,.0025],[.108,-.0005],[.157,-.012],[.17,-.019]].map(([r,z])=>new T.Vector2(r,z));
  const optic=new T.LatheGeometry(lensProfile,40).rotateX(Math.PI/2).translate(0,axisY,lensZ);
  return [...bins].map(([mat,parts])=>[combine(parts),mat]).concat([[optic,glass]]);
}
const legs=legAssembly(),body=cameraAssembly();
const lcdFrame=housing(.504,.306,.045,.025,0,0,0),lcdPanel=new T.PlaneGeometry(.464,.261);
const trunnion=new T.CylinderGeometry(.127,.127,.271,22).rotateZ(Math.PI/2);

export function recordingCamera({p,x,z,piece,screen,stop}){
  const stand=new T.Group();stand.position.set(x,0,z);p.add(stand);
  for(const [geo,mat] of legs)piece(stand,geo,mat,0,0,0,1,1,1);
  const subject=new T.Object3D();subject.position.set(interviewSeat.x,interviewSeat.y,interviewSeat.z);p.add(subject);
  const dx=subject.position.x-x,dz=subject.position.z-z,dy=subject.position.y-pivotY;
  const horizontal=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
  // Pitch about the fluid head while preserving the optical axis above its pivot.
  const pitch=Math.asin(axisY/Math.hypot(horizontal,dy))-Math.atan2(dy,horizontal);
  const head=new T.Group();head.position.y=pivotY;head.rotation.y=yaw;stand.add(head);
  piece(head,trunnion,cast,0,-.057,0,1,1,1);
  const camera=new T.Group();camera.rotation.x=pitch;head.add(camera);
  for(const [geo,mat] of body)piece(camera,geo,mat,0,0,0,1,1,1);
  const monitor=new T.Group();monitor.position.set(-.403,.647,-.219);
  monitor.rotation.set(-.06,-1.92,.008,'YXZ');camera.add(monitor);
  piece(monitor,lcdFrame,cast,0,0,0,1,1,1);
  piece(monitor,lcdPanel,screen||iris,0,0,.033,1,1,1);
  const lens=new T.Object3D();lens.position.set(0,axisY,lensZ+.003);camera.add(lens);
  stop(x,z,1.46,1.33);
  return {lens,subject};
}
