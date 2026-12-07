import * as T from '/three/three.module.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const graphite=new T.MeshStandardMaterial({color:'#38404b',metalness:.48,roughness:.36});
const rubber=new T.MeshStandardMaterial({color:'#24262c',roughness:.77});
const keycap=new T.MeshStandardMaterial({color:'#58616c',roughness:.58});
const ivory=new T.MeshStandardMaterial({color:'#dbcdbc',roughness:.48});
const walnut=new T.MeshStandardMaterial({color:'#825139',roughness:.51});
const brass=new T.MeshStandardMaterial({color:'#b89a6c',metalness:.65,roughness:.34});
const cone=new T.MeshStandardMaterial({color:'#ce9e56',metalness:.11,roughness:.67});
const signal=new T.MeshBasicMaterial({color:'#8cceba'});
const dimSignal=new T.MeshBasicMaterial({color:'#d0997b'});
const drum=new T.CylinderGeometry(1,1,1,24);
const dome=new T.SphereGeometry(1,22,12);

function mapleVeneer(){
  const w=256,h=128,data=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=x/w*2*Math.PI,b=y/h*2*Math.PI;
    const grain=2.7*Math.sin(19*b+.82*Math.sin(a)) + 1.6*Math.sin(51*b+.4*Math.cos(2*a));
    const pore=Math.max(0,Math.cos(17*b+.6*Math.sin(2*a+.7*Math.sin(b))))**17;
    const tone=grain-4.9*pore*(1+.4*Math.cos(5*a));
    const i=(y*w+x)*4;
    data[i]=203+tone;data[i+1]=156+tone;data[i+2]=112+tone;data[i+3]=255;
  }
  const map=new T.DataTexture(data,w,h);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
  return new T.MeshPhysicalMaterial({map,roughness:.41,clearcoat:.19,clearcoatRoughness:.39});
}
const maple=mapleVeneer();

// A continuous eased writing edge wraps the EQ return. The same traced edge
// produces the recessed, dark ply line below the maple cap.
function top(y,thickness){
  const shape=new T.Shape();
  const line=(x,z)=>shape.lineTo(x,-z),arc=(cx,cz,x,z)=>shape.quadraticCurveTo(cx,-cz,x,-z);
  shape.moveTo(-3.68,-.75);line(3.68,.75);arc(3.82,.75,3.82,.89);
  line(3.82,3.00);arc(3.82,3.15,3.67,3.15);
  line(2.72,3.15);arc(2.54,3.15,2.54,2.97);
  line(2.54,2.42);arc(2.54,2.17,2.26,2.17);
  line(-3.62,2.17);arc(-3.82,2.17,-3.82,1.97);
  line(-3.82,.89);arc(-3.82,.75,-3.68,.75);
  const g=new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:true,
    bevelThickness:.018,bevelSize:.018,bevelSegments:3,curveSegments:10});
  g.rotateX(-Math.PI/2);g.translate(0,y,0);
  const pos=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)*.29,pos.getZ(i)*.68+pos.getY(i)*.63);
  return g;
}
const deskCap=top(1.245,.075),deskEdge=top(1.166,.048);

function enclosure(w,h,d,r){
  const a=w/2,b=h/2,s=new T.Shape();
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
  s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);
  s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.012,
    bevelThickness:.012,bevelSegments:2,curveSegments:6}).translate(0,0,-d/2);
}
const largeFrame=enclosure(4.02,2.10,.13,.067);
const smallFrame=enclosure(1.70,1.01,.14,.078);
const speakerFrame=enclosure(.57,.93,.42,.083);
const faceRing=new T.TorusGeometry(1,.090,8,30);
// The surround rolls back from the baffle, then the diaphragm sinks in toward the dust cap.
const woofer=new T.LatheGeometry([[1,0],[.91,.042],[.82,.033],[.71,.005],[.27,-.09],[0,-.085]]
  .map(([r,z])=>new T.Vector2(r,z)),36).rotateX(Math.PI/2);

export function recordingConsole({p,back,piece,block,beam,panel,stop,mainScreen,shotMaterial}){
  const desk=new T.Group();desk.name='Editing desk';desk.position.z=back;p.add(desk);
  const box=(...args)=>block(desk,...args);
  const part=(g,m,x,y,z,w=1,h=1,d=1,...rot)=>piece(desk,g,m,x,y,z,w,h,d,...rot);
  part(deskEdge,walnut,0,0,0);part(deskCap,maple,0,0,0);
  // Two working cabinets support the top, leaving the whole edit bay free for the chair.
  box(graphite,-3.17,.163,1.43,.86,.17,1.06);
  box(walnut,-3.17,.66,1.43,1.05,.96,1.21);
  for(const [y,h] of [[.379,.33],[.714,.27],[.991,.235]]){
    box(maple,-3.17,y,2.046,.95,h,.046);
    box(brass,-3.17,y+h*.24,2.082,.36,.035,.055);
  }
  box(graphite,3.16,.163,2.15,.88,.17,1.59);
  box(walnut,3.16,.66,2.15,1.10,.96,1.75);
  box(rubber,3.16,.69,3.032,.96,.77,.032);
  for(const y of [.42,.61,.85]){
    box(graphite,3.16,y,3.055,.87,.158,.023);
    for(let i=0;i<7;i++)box(keycap,2.84+i*.048,y,3.071,.022,.069,.014);
    box(signal,3.38,y+.013,3.077,.063,.022,.012);
    part(drum,rubber,3.51,y,3.08,.050,.029,.050,Math.PI/2);
  }
  box(graphite,0,.98,.98,5.94,.20,.13);
  stop(0,back+1.46,7.68,1.46);
  stop(3.18,back+2.64,1.32,1.05);

  function display(x,y,z,yaw,large,screen){
    const group=new T.Group();group.position.set(x,y,z);group.rotation.y=yaw;desk.add(group);
    const w=large?3.90:1.582,h=large?1.96:.891;
    const edge=large?.085:.091;
    piece(group,large?largeFrame:smallFrame,graphite,0,0,0,1,1,1);
    panel(group,v(-w/2,0,edge),v(w/2,0,edge),-h/2,h/2,screen);
    block(group,brass,0,-h/2-.032,edge-.007,large?.49:.20,.014,.021);
    block(group,signal,w*.44,-h/2-.031,edge,.036,.011,.014);
  }
  // The grading display sits on a VESA upright with a weighted, flared foot.
  box(graphite,-.76,1.365,1.11,1.07,.06,.41);box(brass,-.76,1.400,1.10,.52,.024,.16);
  box(graphite,-.76,2.10,1.002,.16,1.39,.14);box(rubber,-.76,2.64,1.11,.61,.35,.17);
  display(-.76,2.83,1.251,0,true,mainScreen);
  // The right-hand confidence monitor hangs on two linked arms and turns toward the editor.
  box(graphite,2.58,1.37,.93,.35,.078,.30);part(drum,brass,2.58,1.73,.93,.063,.68,.063);
  beam(desk,graphite,v(2.58,2.02,.93),v(2.39,2.18,1.06),.11);
  beam(desk,graphite,v(2.39,2.18,1.06),v(2.17,2.43,1.14),.105);
  box(rubber,2.17,2.43,1.14,.24,.20,.15);
  display(2.18,2.46,1.286,-.18,false,shotMaterial);

  for(const [x,angle] of [[-3.28,.25],[3.49,-.36]]){
    const s=new T.Group();s.position.set(x,0,1.24);s.rotation.y=angle;desk.add(s);
    block(s,graphite,0,1.371,0,.61,.071,.48);
    block(s,graphite,0,1.475,-.013,.24,.15,.21);
    block(s,rubber,0,1.577,0,.57,.068,.41);
    piece(s,speakerFrame,rubber,0,2.068,0,1,1,1);
    piece(s,drum,rubber,0,1.946,.224,.213,.036,.213,Math.PI/2);
    piece(s,woofer,cone,0,1.946,.264,.201,.201,.201);
    piece(s,faceRing,graphite,0,1.946,.252,.201,.201,.17);
    piece(s,dome,graphite,0,1.946,.256,.066,.066,.028);
    piece(s,faceRing,brass,0,2.309,.230,.077,.077,.072);
    piece(s,dome,keycap,0,2.309,.229,.060,.060,.025);
    block(s,signal,.191,1.72,.232,.024,.014,.009);
  }

  box(graphite,-.83,1.367,1.846,1.35,.050,.415);
  for(let row=0;row<3;row++){
    for(let i=0;i<13;i++)box(keycap,-1.404+i*.094,1.400,1.71+row*.088,.079,.023,.067);
  }
  box(keycap,-.87,1.401,1.975,.49,.022,.056);
  part(dome,ivory,.067,1.357,1.865,.104,.061,.143);
  // Eight physical audio channels share one chassis. Each gets a fader track,
  // an offset fader cap, a gain dial and a separate level lamp.
  box(graphite,1.26,1.394,1.83,1.57,.109,.54);
  for(let i=0;i<8;i++){
    const x=.629+i*.178;
    box(rubber,x,1.454,1.892,.031,.009,.238);
    box(ivory,x,1.468,1.84+(i*5%8)*.016,.105,.024,.043);
    part(drum,keycap,x,1.47,1.699,.045,.035,.045);
    box(i>5?dimSignal:signal,x+.054,1.452,1.718,.019,.008,.045);
  }
}
