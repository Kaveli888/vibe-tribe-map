import * as T from '/three/three.module.js';
import {marqueeShell,letterHalo} from './marquee-shell.js';
import {glazedRibbons} from './center-ribbons.js';

const brass=new T.MeshStandardMaterial({color:'#dfb15e',metalness:.68,roughness:.27});
const warm=new T.MeshStandardMaterial({color:'#fff0c4',emissive:'#ffc875',emissiveIntensity:1.25,roughness:.34});
const cyan=new T.MeshStandardMaterial({color:'#9af8ec',emissive:'#2de7df',emissiveIntensity:1.05,roughness:.23});
const finish=color=>new T.MeshPhysicalMaterial({color,metalness:.43,roughness:.27,clearcoat:.65});

function roundedOutline(s,width,height,radius){
  const x=width/2,y=height/2,r=Math.min(radius,x,y);
  s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
  s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);
  s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
  s.closePath();return s;
}
function capsule(width,height,depth,radius){
  const profile=roundedOutline(new T.Shape(),width,height,radius);
  return new T.ExtrudeGeometry(profile,{depth,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:3,curveSegments:8});
}
function mount(parent,geometry,material,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material);m.position.set(x,y,z);
  m.castShadow=!material.transparent;m.receiveShadow=true;parent.add(m);return m;
}
// Bend both the fascia and its letter faces over the same shallow architectural arc.
function bend(geometry,width,rise,bow){
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),curve=1-(2*x/width)**2;
    p.setXYZ(i,x,p.getY(i)+rise*curve,p.getZ(i)+bow*curve);
  }
  geometry.computeVertexNormals();return geometry;
}
// Trace the lit face from its alpha mask. Each contour segment becomes a strip of
// metal between the fascia and diffuser, including the inside of an O or an R.
const letterMetal=new T.MeshStandardMaterial({
  color:'#df9f65',metalness:.57,roughness:.31,side:T.DoubleSide
});
export function channelLetters(canvas,span,height,width,rise,bow){
  const mask=document.createElement('canvas');
  mask.width=768;mask.height=Math.max(24,Math.round(mask.width*canvas.height/canvas.width));
  const ctx=mask.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(canvas,0,0,mask.width,mask.height);
  const {data}=ctx.getImageData(0,0,mask.width,mask.height);
  const vertices=[],indices=[],edgeVertices=new Map(),front=.355,back=.251;
  function edgeVertex([px,py,key]){
    if(edgeVertices.has(key))return edgeVertices.get(key);
    const x=((px+.5)/mask.width-.5)*span,y=(.5-(py+.5)/mask.height)*height;
    const arc=1-(2*x/width)**2,index=vertices.length/3;
    vertices.push(x,y+rise*arc,back+bow*arc,x,y+rise*arc,front+bow*arc);
    edgeVertices.set(key,index);return index;
  }
  function strip(a,b,gx,gy){
    const i=edgeVertex(a),j=edgeVertex(b);
    // Wind towards decreasing ink density. Sharing the edge vertices lets the
    // normals follow curved letters continuously around the metal return.
    if((b[0]-a[0])*gy<(b[1]-a[1])*gx)indices.push(i,j,i+1,j,j+1,i+1);
    else indices.push(i,i+1,j,j,i+1,j+1);
  }
  for(let y=0;y<mask.height-1;y++)for(let x=0;x<mask.width-1;x++){
    const i=(y*mask.width+x)*4+3,step=mask.width*4;
    const tl=data[i],tr=data[i+4],br=data[i+step+4],bl=data[i+step];
    if(Math.min(tl,tr,br,bl)>=128||Math.max(tl,tr,br,bl)<128)continue;
    const points=[],key=(y*mask.width+x)*2;
    if((tl>=128)!==(tr>=128))points.push([x+(128-tl)/(tr-tl),y,key]);
    if((tr>=128)!==(br>=128))points.push([x+1,y+(128-tr)/(br-tr),key+3]);
    if((br>=128)!==(bl>=128))points.push([x+(128-bl)/(br-bl),y+1,key+mask.width*2]);
    if((bl>=128)!==(tl>=128))points.push([x,y+(128-tl)/(bl-tl),key+1]);
    const gx=tr+br-tl-bl,gy=bl+br-tl-tr;
    strip(points[0],points[1],gx,gy);
    if(points.length===4)strip(points[2],points[3],gx,gy);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}
export function marquee(parent,{name,width,height,x=0,y,z,tint,rise=.2,labelInset=0,reflection=null}){
  const group=new T.Group();parent.add(group);group.position.set(x,y,z);
  const bow=.26;
  const lacquer=finish(tint);
  if(reflection){lacquer.envMap=reflection;lacquer.envMapIntensity=1.2}
  marqueeShell(group,width,height,rise,bow,lacquer,brass,cyan);
  const canvas=document.createElement('canvas');canvas.width=1536;
  // Local models are fitted into surveyed parcels with unequal vertical and horizontal
  // scale. Sample lettering in its actual mounted aspect ratio to keep type undistorted.
  const aspect=(width*.91*parent.scale.x)/(height*.95*parent.scale.y);
  canvas.height=Math.max(96,Math.round(canvas.width/aspect));
  const c=canvas.getContext('2d');c.font='700 '+Math.round(canvas.height*.90)+'px system-ui';
  c.textBaseline='middle';c.textAlign='center';c.fillStyle='#fff1cf';
  const reserved=canvas.width*labelInset/width;
  c.fillText(name,(canvas.width+reserved)/2,canvas.height*.47,canvas.width*.97-reserved);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const span=width*.91,letterHeight=height*.95;
  const halo=mount(group,bend(new T.PlaneGeometry(span,letterHeight,64,1),width,rise,bow),letterHalo(canvas),0,0,.238);
  halo.castShadow=false;
  mount(group,channelLetters(canvas,span,letterHeight,width,rise,bow),letterMetal);
  const letters=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});
  const face=mount(group,bend(new T.PlaneGeometry(span,letterHeight,64,1),width,rise,bow),letters,0,0,.357);
  face.castShadow=true;
  face.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:texture,alphaTest:.5});
  return group;
}
// Two open, beveled light boxes sit on different planes, clear of the lettering.
export function linkedSquareSign(sign){
  const profile=roundedOutline(new T.Shape(),1.40,1.78,.30);
  profile.holes.push(roundedOutline(new T.Path(),.97,1.29,.16));
  const ring=new T.ExtrudeGeometry(profile,{
    depth:.19,curveSegments:12,bevelEnabled:true,bevelSegments:3,bevelSize:.044,bevelThickness:.044
  });
  const returnMetal=finish('#247d85');
  const ivory=new T.MeshStandardMaterial({
    color:'#fff4d8',emissive:'#ffd9a1',emissiveIntensity:.55,metalness:.12,roughness:.31
  });
  const aqua=new T.MeshStandardMaterial({color:'#54dacd',emissive:'#1ac9b3',emissiveIntensity:.65,roughness:.26});
  mount(sign,ring,[aqua,returnMetal],-4.56,.12,.56);
  mount(sign,ring,[ivory,returnMetal],-4.00,.84,.84);
  // The brackets end at the backs of the light boxes, leaving both apertures open.
  mount(sign,new T.BoxGeometry(.12,.16,.18),returnMetal,-5.16,.13,.48);
  mount(sign,new T.BoxGeometry(.12,.16,.42),returnMetal,-3.40,.80,.64);
}
// Continuous beveled shells expose a lit soffit and a dark reveal as the visitor passes underneath.
export function centerArch(parent,reflection){
  const satin=new T.MeshPhysicalMaterial({color:'#e4af68',metalness:.74,roughness:.22,clearcoat:.51,envMap:reflection,envMapIntensity:1.26});
  const aqua=new T.MeshPhysicalMaterial({color:'#167c83',metalness:.47,roughness:.17,clearcoat:.90,envMap:reflection,envMapIntensity:1.32});
  function band(outerX,outerY,innerX,innerY,depth,front,mat,bevel){
    const profile=new T.Shape();
    profile.moveTo(outerX,.05);
    profile.absellipse(0,.05,outerX,outerY,0,Math.PI,false,0);
    profile.lineTo(-innerX,.05);
    profile.absellipse(0,.05,innerX,innerY,Math.PI,0,true,0);
    profile.closePath();
    const geo=new T.ExtrudeGeometry(profile,{depth,curveSegments:40,bevelEnabled:true,bevelSegments:4,bevelSize:bevel,bevelThickness:bevel});
    mount(parent,geo,mat,0,0,front-depth);
  }
  band(9.08,9.98,6.55,7.38,1.57,.28,satin,.13);
  // A rolled front face has a continuously changing normal, so its highlight moves as you walk.
  const pos=[],indices=[],colors=[],courses=20,panels=14,segments=6;
  const finish=satin.clone();finish.vertexColors=true;finish.roughness=.26;finish.envMapIntensity=.86;
  const shade=new T.Color();
  for(let part=0;part<panels;part++){
    const seam=.0019,start=part*Math.PI/panels+seam,end=(part+1)*Math.PI/panels-seam;
    for(let i=0;i<=segments;i++){
      const a=start+(end-start)*i/segments;
      for(let j=0;j<=courses;j++){
        const t=j/courses,curve=Math.sin(Math.PI*t);
        // The brass returns are individually pressed. A hairline reveals the
        // substrate at each joint, and the shallow crown rolls daylight across the panel.
        pos.push((6.76+1.87*t)*Math.cos(a),.05+(7.64+1.83*t)*Math.sin(a),.44+.56*curve+.035*Math.sin(i/segments*Math.PI));
        const tone=.86+.095*Math.sin(part*4.18)+.06*curve;
        shade.setRGB(tone,tone*(.955+.038*curve),tone*(.88+.09*t));
        colors.push(shade.r,shade.g,shade.b);
        if(i&&j){
          const d=pos.length/3-1,c=d-1,b=d-courses-1,first=b-1;
          indices.push(first,b,d,first,d,c);
        }
      }
    }
  }
  const rolled=new T.BufferGeometry();
  rolled.setAttribute('position',new T.Float32BufferAttribute(pos,3));rolled.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  rolled.setIndex(indices);rolled.computeVertexNormals();mount(parent,rolled,finish);

  band(9.10,10.00,8.62,9.47,1.73,.35,aqua,.065);
  band(8.64,9.49,8.56,9.40,1.74,.37,cyan,.024);
  band(6.83,7.68,6.59,7.44,1.66,.35,brass,.05);
  band(6.65,7.51,6.58,7.43,1.72,.37,warm,.018);
  glazedRibbons(parent,reflection,satin,cyan);
}
// A continuous folded canopy carries the studio's play motif across the whole roof.
export function broadcastCanopy(parent){
  const enamel=finish('#d82f58'),edge=finish('#fa7783'),rose=finish('#78263e');
  // Deep portal cheeks wrap the glazing and continue around the soffit.
  // Their apricot inner edge picks up the same light as the play marquee.
  const cheek=new T.Shape();
  cheek.moveTo(7.09,.12);cheek.lineTo(7.09,5.90);
  cheek.bezierCurveTo(7.09,6.77,6.43,7.20,5.54,7.20);
  cheek.lineTo(4.78,7.20);cheek.lineTo(4.78,6.36);cheek.lineTo(5.43,6.36);
  cheek.bezierCurveTo(6.07,6.36,6.43,5.94,6.43,5.26);
  cheek.lineTo(6.43,.12);cheek.closePath();
  const returnShell=new T.ExtrudeGeometry(cheek,{depth:1.24,bevelEnabled:true,
    bevelSize:.095,bevelThickness:.085,bevelSegments:4,curveSegments:24});
  const brassLip=new T.MeshPhysicalMaterial({color:'#ffba86',metalness:.66,roughness:.23,clearcoat:.70});
  const lightPath=new T.CurvePath();
  const p=(x,y)=>new T.Vector3(x,y,.566);
  lightPath.add(new T.LineCurve3(p(6.53,.22),p(6.53,5.26)));
  lightPath.add(new T.CubicBezierCurve3(p(6.53,5.26),p(6.53,6.03),p(6.10,6.47),p(5.43,6.47)));
  lightPath.add(new T.LineCurve3(p(5.43,6.47),p(4.84,6.47)));
  const lightSeat=new T.TubeGeometry(lightPath,72,.071,8,false);
  const diffuser=new T.TubeGeometry(lightPath,72,.040,8,false);
  for(const side of [-1,1]){
    const cheekGroup=new T.Group();cheekGroup.scale.x=side;parent.add(cheekGroup);
    mount(cheekGroup,returnShell,[enamel,edge],0,0,-.78);
    mount(cheekGroup,lightSeat,brassLip);
    mount(cheekGroup,diffuser,warm,0,0,.043);
  }
  const profile=new T.Shape();
  profile.moveTo(-6.95,6.82);
  profile.bezierCurveTo(-5.72,7.43,-5.89,11.71,-4.57,12.40);
  profile.bezierCurveTo(-3.51,13.00,-2.52,12.19,-1.28,11.18);
  profile.bezierCurveTo(1.02,9.40,3.25,8.14,6.92,8.24);
  profile.lineTo(6.92,7.06);
  profile.bezierCurveTo(3.27,7.11,.95,7.23,-1.86,7.10);
  profile.lineTo(-6.95,6.82);profile.closePath();
  const canopy=new T.ExtrudeGeometry(profile,{depth:2.55,bevelEnabled:true,bevelSize:.16,bevelThickness:.14,bevelSegments:4,curveSegments:28});
  mount(parent,canopy,[enamel,edge],0,0,-2.57);
  // A rolled shoulder gives the broad front a curved specular highlight, including
  // when the player approaches head-on. Both lips follow the same roof spline.
  const shoulder=new T.CurvePath();
  const point=(x,y)=>new T.Vector3(x,y,.10);
  for(const [a,b,c,d] of [
    [[-6.95,6.82],[-5.72,7.43],[-5.89,11.71],[-4.57,12.40]],
    [[-4.57,12.40],[-3.51,13.00],[-2.52,12.19],[-1.28,11.18]],
    [[-1.28,11.18],[1.02,9.40],[3.25,8.14],[6.92,8.24]]
  ])shoulder.add(new T.CubicBezierCurve3(point(...a),point(...b),point(...c),point(...d)));
  const frontFace=new T.BufferGeometry(),vertices=[],colors=[],indices=[];
  const wine=new T.Color('#9b214c'),coral=new T.Color('#e95462'),tint=new T.Color();
  const samples=shoulder.getSpacedPoints(80),rows=12;
  for(const [i,top] of samples.entries()){
    const foot=Math.min(top.y-.02,7.09);
    for(let j=0;j<=rows;j++){
      const t=j/rows,bulge=.19*Math.sin(Math.PI*t);
      vertices.push(top.x,foot+(top.y-foot)*t,.18+bulge);
      tint.copy(wine).lerp(coral,.70*t+.23*(i/80));
      colors.push(tint.r,tint.g,tint.b);
      if(i&&j){
        const d=i*(rows+1)+j,c=d-1,b=d-rows-1,a=b-1;
        indices.push(a,c,d,a,d,b);
      }
    }
  }
  frontFace.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  frontFace.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  frontFace.setIndex(indices);frontFace.computeVertexNormals();
  mount(parent,frontFace,new T.MeshPhysicalMaterial({vertexColors:true,metalness:.30,roughness:.29,clearcoat:.72}));
  const rolled=new T.TubeGeometry(shoulder,72,.151,10,false);
  mount(parent,rolled,edge);
  const filament=new T.TubeGeometry(shoulder,72,.035,6,false);
  mount(parent,filament,warm,0,.005,.156);
  const triangle=new T.Shape();
  triangle.moveTo(-.83,-1.09);triangle.quadraticCurveTo(-1.04,-1.17,-1.04,-.91);
  triangle.lineTo(-1.04,.90);triangle.quadraticCurveTo(-1.04,1.17,-.80,1.05);
  triangle.lineTo(.97,.17);triangle.quadraticCurveTo(1.26,0,.97,-.17);
  triangle.closePath();
  const plate=new T.ExtrudeGeometry(triangle,{depth:.16,bevelEnabled:true,bevelSize:.12,bevelThickness:.07,bevelSegments:4,curveSegments:12});
  const x=-3.71,y=9.73;
  const bezel=mount(parent,plate,rose,x,y,.36);bezel.scale.set(1.20,1.20,1);
  const collar=mount(parent,plate,brassLip,x,y,.52);collar.scale.set(1.08,1.08,1);
  const opal=new T.MeshPhysicalMaterial({color:'#fff1cc',emissive:'#ffb35d',emissiveIntensity:.75,
    roughness:.22,clearcoat:1,clearcoatRoughness:.12});
  mount(parent,plate,opal,x,y,.64);
  // The canopy returns into folded acoustic ribs on the side.
  for(const z of [-1.69,-.94]){
    const rail=mount(parent,rolled,rose,0,0,z);
    rail.scale.y=1.004;
  }
  for(const z of [-3.75,-5.00,-6.25]){
    const rib=mount(parent,canopy,[enamel,rose],0,0,z);
    rib.scale.set(1,.99,.19);
  }
}
export function crest(parent,x,y,z,scale=1,reflection=null){
  const group=new T.Group();group.position.set(x,y,z);group.scale.setScalar(scale);parent.add(group);
  for(const [i,angle] of [.55,-.55].entries()){
    const geometry=capsule(.68,2.46,.30,.31);
    const p=geometry.attributes.position,colors=[],c=new T.Color();
    const low=new T.Color(i?'#13c0ce':'#ee4278'),high=new T.Color(i?'#7ff4dd':'#ffbe53');
    for(let j=0;j<p.count;j++){c.copy(low).lerp(high,T.MathUtils.clamp(p.getY(j)/2.5+.5,0,1));colors.push(c.r,c.g,c.b)}
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const m=mount(group,geometry,new T.MeshPhysicalMaterial({vertexColors:true,metalness:.31,roughness:.15,clearcoat:.94,envMap:reflection,envMapIntensity:1.2}),i?.53:-.53,0,i?.03:0);
    m.rotation.z=angle;
  }
}
// A continuous side section connects the sloping display, keyboard tray and
// recessed toe kick. The extrusion exposes the same profile from the side aisle.
function terminalHousing(width){
  const section=new T.Shape();
  const move=(z,y)=>section.moveTo(-z,y),line=(z,y)=>section.lineTo(-z,y);
  const round=(cz,cy,z,y)=>section.quadraticCurveTo(-cz,cy,-z,y);
  move(-.56,.18);line(-.56,2.27);round(-.56,2.44,-.39,2.44);
  line(-.12,2.44);round(-.045,2.44,-.015,2.34);
  line(.28,1.45);round(.31,1.38,.39,1.35);
  line(.62,1.25);round(.70,1.22,.70,1.12);
  line(.70,.37);round(.70,.28,.58,.28);
  line(.48,.28);line(.46,.17);line(-.56,.17);section.closePath();
  const geo=new T.ExtrudeGeometry(section,{depth:width,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:3,curveSegments:8});
  geo.translate(0,0,-width/2);geo.rotateY(Math.PI/2);
  return geo;
}
const terminalCase=terminalHousing(1.36);
const terminalPorcelain=finish('#e0e2d9'),terminalInk=finish('#152c39');
const terminalGlass=new T.MeshStandardMaterial({color:'#142f48',emissive:'#15384c',emissiveIntensity:.52,metalness:.30,roughness:.21});
const signal=new T.MeshBasicMaterial({color:'#6beefa',toneMapped:false});

export function studioTerminal(parent,x,z,box,barrier,kind){
  const group=new T.Group();group.position.set(x,0,z);group.rotation.y=-.17;parent.add(group);
  const studio=kind==='studio';
  box(group,terminalInk,0,.105,-.015,1.39,.18,1.20);
  mount(group,terminalCase,terminalPorcelain);
  // The front service hatch and its illuminated slot sit below the keyboard ledge.
  box(group,terminalInk,0,.78,.753,1.09,.56,.036);
  box(group,brass,0,.91,.779,.78,.060,.030);
  box(group,signal,0,.62,.778,.89,.033,.024);
  for(const side of [-1,1]){
    box(group,terminalInk,side*.733,.61,-.15,.025,.45,.50);
    for(let i=0;i<3;i++)box(group,cyan,side*.751,.47+i*.13,-.15,.015,.045,.36);
  }
  const display=new T.Group();
  display.position.set(0,1.91,.153);display.rotation.x=-.32;group.add(display);
  mount(display,capsule(1.22,.92,.052,.13),terminalInk);
  mount(display,capsule(1.06,.77,.014,.085),terminalGlass,0,0,.077);
  if(studio){
    const play=new T.Shape();
    play.moveTo(-.16,-.22);play.quadraticCurveTo(-.20,-.25,-.20,-.18);
    play.lineTo(-.20,.18);play.quadraticCurveTo(-.20,.25,-.14,.21);
    play.lineTo(.20,.031);play.quadraticCurveTo(.25,0,.20,-.031);play.closePath();
    mount(display,new T.ShapeGeometry(play),signal,0,0,.146);
  }else{
    // Five straight segments form the code mark on the workshop's inset screen.
    const stroke=(x1,y1,x2,y2)=>{
      const length=Math.hypot(x2-x1,y2-y1);
      box(display,signal,(x1+x2)/2,(y1+y2)/2,.151,length,.055,.018,0,0,Math.atan2(y2-y1,x2-x1));
    };
    for(const side of [-1,1]){
      stroke(side*.21,.14,side*.34,0);stroke(side*.34,0,side*.21,-.14);
    }
    stroke(-.06,-.20,.06,.20);
  }
  const keys=new T.Group();keys.position.set(0,1.391,.49);keys.rotation.x=.36;group.add(keys);
  box(keys,terminalInk,0,0,0,.97,.039,.34);
  for(let row=0;row<3;row++)for(let col=0;col<7;col++)
    box(keys,row===2&&col===6?signal:brass,(col-3)*.128,.025,(row-1)*.1,.099,.018,.073);
  for(const bound of [-.54,0,.66])barrier(group,new T.Vector3(-.71,0,bound),new T.Vector3(.71,0,bound));
}
export const terminalLight={cyan,warm};
