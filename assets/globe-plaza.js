import * as T from '/three/three.module.js';
import {workshopIsland} from './workshop-island.js';
import {interviewNook} from './interview-nook.js';
import {furnishHeroStudio} from './studio-furnishings.js';
import {crownGardens,atriumInlays} from './center-ribbons.js';
import {centerAtrium} from './center-atrium.js';
import {forecourtSeating,studioWindowBeds} from './forecourt-seating.js';
import {workshopGlazing,workshopPortal} from './workshop-glazing.js';
import {limestoneFloor} from './workshop-finishes.js';
import {fitStudioWall} from './studio-joinery.js';
import {marquee,linkedSquareSign,centerArch,broadcastCanopy,crest,studioTerminal,terminalLight} from './studio-signage.js';
import {streetBuildingFootprint,globeRadius} from './plot-grid.js';

const scale=23, depthScale=11.2, heightScale=Math.sqrt(scale**2-depthScale**2);
export const plazaTilt=Math.asin(depthScale/scale);
const v=(x,y,z)=>new T.Vector3(x,y,z);

// The artist's elevation supplies the front finishes. Each footprint, entrance,
// roof and collision boundary is built in the same local coordinate system.
function room(id,first,last,centerU,modelWidth,modelDepth,modelHeight,roofHeight){
  const slope=(last[1]-first[1])/(last[0]-first[0]);
  const base=u=>first[1]+slope*(u-first[0]);
  const {door:{x,z},width,depth,angle}=streetBuildingFootprint({id});
  const cos=Math.cos(angle),sin=Math.sin(angle);
  return {id,x,z,w:width,d:depth,roofHeight,modelWidth,modelDepth,modelHeight,angle,cos,sin,base,centerU,
    contains(px,pz){
      const lateral=(px-x)*cos-(pz-z)*sin,longitudinal=(px-x)*sin+(pz-z)*cos;
      return Math.abs(lateral)<width/2-.12&&longitudinal<0&&longitudinal>-depth;
    }};
}
export const plazaRooms=[
  room('tribe-center',[212,276],[784,276],496,24.9,8,14.1,14.1),
  room('tommyyipxyz',[82,492],[371,428],224,14.3,7.4,12.85,10.4),
  room('colateral',[659,433],[920,491],789,15.4,7.8,11.90,10.8)
];

// Local dimensions are shared by the cut-stone apron and its walking surface.
const landing={rise:.28,front:1.63,side:.46,back:.40,radius:.72,ramp:2.42,rampHalf:2.03};
export function studioFloorHeight(x,z){
  for(let i=1;i<plazaRooms.length;i++){
    const site=plazaRooms[i];
    const dx=x-site.x,dz=z-site.z;
    const u=(dx*site.cos-dz*site.sin)*site.modelWidth/site.w;
    const t=(dx*site.sin+dz*site.cos)*site.modelDepth/site.d;
    if(t>landing.front){
      if(Math.abs(u)<=landing.rampHalf && t<landing.front+landing.ramp)
        return T.MathUtils.lerp(landing.rise,.026,(t-landing.front)/landing.ramp);
      continue;
    }
    const halfW=site.modelWidth/2+landing.side,back=-site.modelDepth-landing.back;
    const edgeX=Math.max(0,Math.abs(u)-(halfW-landing.radius));
    const edgeZ=Math.max(0,t-(landing.front-landing.radius),back+landing.radius-t);
    if(edgeX*edgeX+edgeZ*edgeZ<=landing.radius**2)return landing.rise;
  }
  return 0;
}

const studioLintel=[[78,369],[114,311],[317,265],[374,290],[373,428],[356,435],[356,317],[353,305],[347,297],[339,295],[114,355],[98,363],[87,375],[83,399],[83,491],[77,491]];

export function buildGlobePlaza({scene,obstacles,material,roofs,teak,stone,brushed,stoneRelief,shotMaterial}){
  const plaza=new T.Group();plaza.name='Globe plaza';scene.add(plaza);
  const gold=new T.MeshPhysicalMaterial({color:'#ffc58a',metalness:.79,roughness:.32,roughnessMap:brushed,clearcoat:.45,clearcoatRoughness:.18});
  const glazing=new T.MeshPhysicalMaterial({color:'#8fe5ee',metalness:.29,roughness:.085,
    clearcoat:1,clearcoatRoughness:.055,envMapIntensity:1.65,transparent:true,opacity:.24,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  // The fixed architecture around the doorway is baked once into this panorama.
  // PBR samples it from the viewing direction as the visitor turns along the glass.
  const studioPane=glazing.clone();
  const reflection=new T.TextureLoader().load('/assets/studio-reflection.webp');
  reflection.colorSpace=T.SRGBColorSpace;reflection.mapping=T.EquirectangularReflectionMapping;
  studioPane.envMap=reflection;studioPane.envMapIntensity=1.45;studioPane.opacity=.38;
  const gasket=material('#473938');
  const lamp=new T.MeshStandardMaterial({color:'#ffebbf',emissive:'#ffcb89',emissiveIntensity:.95});
  const lightGold=new T.MeshBasicMaterial({color:'#ffe8af'});
  const trim=material('#e9dfd3');
  const lacquer=color=>new T.MeshPhysicalMaterial({color,metalness:.34,roughness:.26,clearcoat:.88,clearcoatRoughness:.16});
  const ruby=lacquer('#bb244d'),pine=lacquer('#177a83');
  const glass=new T.MeshPhysicalMaterial({color:'#4a9d92',metalness:.44,roughness:.19,clearcoat:.65,side:T.DoubleSide});
  const roofGlass=new T.MeshPhysicalMaterial({color:'#40adc6',metalness:.46,roughness:.18,clearcoat:.8,side:T.DoubleSide});
  const cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,32);
  const leaf=new T.SphereGeometry(1,7,5),instances=new Map(),panelBatches=new Map();
  const enamel=roofs.enamel;
  enamel.side=T.DoubleSide;
  const clerestory=studioPane.clone();clerestory.color.set('#8ddfe1');clerestory.opacity=.52;
  const porcelain=new T.MeshPhysicalMaterial({color:'#f4e7d9',metalness:.24,roughness:.26,clearcoat:.72});
  function mesh(parent,geometry,mat){
    const m=new T.Mesh(geometry,mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  function piece(parent,geo,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const key=parent.uuid+geo.uuid+mat.uuid;
    if(!instances.has(key))instances.set(key,{parent,geo,mat,matrices:[]});
    const transform=new T.Object3D();transform.position.set(x,y,z);transform.scale.set(w,h,d);
    transform.rotation.set(rx,ry,rz);transform.updateMatrix();instances.get(key).matrices.push(transform.matrix);
  }
  const block=(p,mat,x,y,z,w,h,d,...rotation)=>piece(p,cube,mat,x,y,z,w,h,d,...rotation);
  function beam(p,mat,a,b,width,depth=width){
    const axis=b.clone().sub(a),mid=a.clone().lerp(b,.5);
    const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0),axis.clone().normalize()));
    block(p,mat,mid.x,mid.y,mid.z,width,axis.length(),depth,e.x,e.y,e.z);
  }
  function barrier(parent,a,b){
    const start=parent.localToWorld(a.clone()),end=parent.localToWorld(b.clone());
    const n=Math.max(1,Math.ceil(start.distanceTo(end)/.35));
    for(let i=0;i<n;i++){
      const p=start.clone().lerp(end,i/n),q=start.clone().lerp(end,(i+1)/n);
      obstacles.push([Math.min(p.x,q.x)-.08,Math.max(p.x,q.x)+.08,Math.min(p.z,q.z)-.08,Math.max(p.z,q.z)+.08]);
    }
  }
  function quad(parent,points,coords,mat){
    const key=parent.uuid+mat.uuid;
    if(!panelBatches.has(key))panelBatches.set(key,{parent,mat,vertices:[],tex:[],indices:[]});
    const batch=panelBatches.get(key),start=batch.vertices.length/3;
    batch.vertices.push(...points.flatMap(q=>q.toArray()));batch.tex.push(...coords.flat());
    batch.indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  const fullUV=[[0,0],[1,0],[1,1],[0,1]];
  function panel(p,a,b,bottom,top,mat,coords=fullUV){
    return quad(p,[v(a.x,bottom,a.z),v(b.x,bottom,b.z),v(b.x,top,b.z),v(a.x,top,a.z)],coords,mat);
  }
  function groupFor(r){
    const p=new T.Group();p.name=r.id;p.position.set(r.x,0,r.z);p.rotation.y=r.angle;
    p.scale.set(r.renderWidth/r.modelWidth,r.roofHeight/r.modelHeight,r.renderDepth/r.modelDepth);plaza.add(p);
    p.updateWorldMatrix(true,false);return p;
  }
  function stonePlanter(p,x,z,r,y=0,tall=1){
    piece(p,cylinder,stone,x,y+.29*tall,z,r,.58*tall,r);
    piece(p,cylinder,gold,x,y+.1*tall,z,r+.024,.052,r+.024);
    piece(p,cylinder,material('#403d2d'),x,y+.58*tall,z,r*.96,.035,r*.96);
    for(let i=0;i<22;i++){
      const a=i*2.39996,h=tall*(.42+.38*(1+Math.sin(i*1.73)));
      piece(p,leaf,material(['#337753','#609344','#749643','#9ca94d'][i%4]),
        x+Math.sin(a)*r*.41,y+.57*tall+h*.42,z+Math.cos(a)*r*.41,
        r*.16,h*.57,r*.09,.7*Math.cos(a),0,-.7*Math.sin(a));
    }
    if(!y){
      // A flower head and short branching stem stay legible at walking distance.
      const stems=material('#4d7845'),flowers=[material('#e087a0'),material('#f4bc93'),material('#ae719d')];
      for(let i=0;i<11;i++){
        const a=i*2.39996,dx=Math.cos(a)*r*.63,dz=Math.sin(a)*r*.63,top=.98*tall+.30*(i%3);
        beam(p,stems,v(x+dx*.41,.63*tall,z+dz*.42),v(x+dx,top,z+dz),.027);
        for(let k=0;k<4;k++){
          const f=k*Math.PI/2;
          piece(p,leaf,flowers[i%3],x+dx+.052*Math.cos(f),top,z+dz+.052*Math.sin(f),.071,.061,.067);
        }
      }
      barrier(p,v(x-r*.55,0,z),v(x+r*.55,0,z));
    }
  }
  function roundedPlan(width,depth,r,front=0){
    const x=width/2,back=front-depth,pts=[];
    for(const [cx,cz,start] of [[x-r,front-r,90],[x-r,back+r,0],[-x+r,back+r,-90],[-x+r,front-r,-180]]){
      for(let i=0;i<=6;i++){
        const a=(start-i*15)*Math.PI/180;
        pts.push(v(cx+r*Math.cos(a),0,cz+r*Math.sin(a)));
      }
    }
    return pts;
  }
  function cap(p,outline,y,mat,down=false,opening=null){
    const g=new T.BufferGeometry();
    const project=loop=>loop.map(q=>new T.Vector2(q.x,q.z));
    const face=T.ShapeUtils.triangulateShape(project(outline),opening?[project(opening)]:[]).flat();
    const points=opening?outline.concat(opening):outline;
    const xs=points.map(q=>q.x),zs=points.map(q=>q.z),minX=Math.min(...xs),minZ=Math.min(...zs);
    const w=Math.max(...xs)-minX,d=Math.max(...zs)-minZ;
    g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(q=>[q.x,y,q.z]),3));
    g.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(q=>[(q.x-minX)/w,(q.z-minZ)/d]),2));
    g.setIndex(down?face:face.reverse());g.computeVertexNormals();return mesh(p,g,mat);
  }
  // Every tier uses exactly the same perimeter for its walls, fascia and cap.
  const curtainWall=workshopGlazing({reflection,block,barrier,porcelain});
  function storey(p,points,bottom,top,wall,roof,street=false,entry=0,opening=null){
    if((p.name==='colateral'||p.name==='tribe-center')&&wall===glass){
      curtainWall(p,points,bottom,top,street,entry);
      cap(p,points,top,roof,false,opening);cap(p,points,top-.09,trim,true,opening);
      return;
    }
    const front=points[0].z;
    function bay(a,b){
      const length=a.distanceTo(b);if(length<.01)return;
      const n=Math.max(1,Math.ceil(length/1.4)),glazed=wall===glass;
      const studioSide=street&&p.name==='tommyyipxyz'&&Math.abs(a.x-b.x)<.001&&length>3;
      if(street&&glazed){
        panel(p,a,b,bottom+.33,top-.16,glazing);
        panel(p,a,b,bottom,bottom+.33,stone);
      }else if(studioSide){
        // A real opening in the red envelope lets the side window see the plaza.
        panel(p,a,b,bottom,1.04,enamel);panel(p,a,b,4.85,top,enamel);
        panel(p,a,b,1.04,4.85,studioPane);
        for(const y of [1.04,4.85])beam(p,gold,v(a.x,y,a.z),v(b.x,y,b.z),.105);
      }else if(glazed){
        panel(p,a,b,bottom,top,clerestory);
      }else panel(p,a,b,bottom,top,wall);
      for(let i=0;i<n;i++){
        const s=a.clone().lerp(b,i/n);block(p,gold,s.x,(bottom+top)/2,s.z,.07,top-bottom,.07);
      }
      for(const y of [bottom+.12,bottom+(top-bottom)*.5,top-.09])
        beam(p,gold,v(a.x,y,a.z),v(b.x,y,b.z),.08);
      if(street)barrier(p,a,b);
    }
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      if(street&&Math.abs(a.z-front)<.001&&Math.abs(b.z-front)<.001){
        bay(a,v(-entry,0,front));bay(v(entry,0,front),b);
      }else bay(a,b);
      beam(p,trim,v(a.x,top,a.z),v(b.x,top,b.z),.21);
      beam(p,gold,v(a.x,top-.16,a.z),v(b.x,top-.16,b.z),.065);
    }
    cap(p,points,top,roof,false,opening);cap(p,points,top-.09,trim,true,opening);
  }
  const neonCoral=new T.MeshBasicMaterial({color:'#ff8da9'});
  const neonTeal=new T.MeshBasicMaterial({color:'#89f8ef'});
  function balconyLight(p,plan,y,lit){
    for(const [index,a] of plan.entries()){
      const b=plan[(index+1)%plan.length];
      beam(p,lit,v(a.x,y,a.z),v(b.x,y,b.z),.084);
    }
  }
  function elevation(p,r,outline,depth,finish,z=.1){
    const points=outline.map(([u,y])=>new T.Vector2((u-r.centerU)/(scale*r.cos),(r.base(u)-y)/heightScale));
    const shape=new T.Shape(points),thick=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.048,bevelSize:.045,bevelSegments:3});
    const body=mesh(p,thick,finish);body.position.z=z-depth;
  }
  function furniture(p,r,kind){
    const h=kind==='studio'?6.9:6.2;
    const back=-r.d+.17,half=r.w/2-1.15;
    // Bring a pair of lit display bays near the windows while keeping the central door clear.
    const bayWidth=2.15;
    const displaySides=kind==='workshop'?[1]:[];
    for(const side of displaySides){
      const bx=side*(r.w/2-bayWidth/2-.70),bz=-1.45;
      block(p,teak,bx,.57,bz,bayWidth,1.14,.68);
      block(p,gold,bx,1.18,bz,bayWidth+.10,.08,.76);
      const a=v(bx-bayWidth/2,0,bz),b=v(bx+bayWidth/2,0,bz);
      // Objects and shelves have depth when the visitor walks around a bay.
      for(const y of [1.97,2.78]){
        block(p,teak,bx,y,bz,bayWidth-.16,.072,.42);
        block(p,lamp,bx,y-.045,bz+.17,bayWidth-.26,.024,.036);
        for(let i=-1;i<=1;i++){
          const px=bx+i*bayWidth*.255;
          piece(p,cylinder,gold,px,y+.09,bz,.12,.12,.12);
          piece(p,leaf,material(i===0?'#77bdb2':'#52805b'),px,y+.32,bz,.15,.23,.14);
        }
      }
      for(const x of [a.x,b.x])block(p,gold,x,2.24,bz,.07,2.10,.11);
      block(p,lamp,bx,3.29,bz,bayWidth+.07,.065,.12);
      barrier(p,v(a.x-.04,0,bz),v(b.x+.04,0,bz));
    }
    fitStudioWall({parent:p,kind,half,back,height:h,block,piece,material,teak,gold,light:lamp,cylinder,barrier});
    for(const x of [-half,half])block(p,gold,x,h*.5,back,.10,h,.12);
    beam(p,lightGold,v(-half,h-.1,back),v(half,h-.1,back),.055);
    return furnishHeroStudio({p,r,kind,back,block,piece,panel,beam,barrier,stone,cylinder,shotMaterial});
  }
  function serviceEntrance(p,r,tint,label){
    const z=-r.d-.06;
    block(p,tint,0,1.65,z,2.7,3.3,.16);
    for(const x of [-.62,.62]){
      block(p,glass,x,1.63,z-.115,1.14,2.9,.10);
      block(p,gold,x*.28,1.26,z-.19,.05,.52,.07);
    }
    block(p,gold,0,3.35,z-.26,3.1,.11,.75);
    // A narrow exterior header identifies the back entrance on the fly-around.
    const c=document.createElement('canvas');c.width=640;c.height=96;const ctx=c.getContext('2d');
    ctx.fillStyle=tint.color.getStyle();ctx.fillRect(0,0,640,96);ctx.fillStyle='#ffe8b3';
    ctx.font='600 51px system-ui';ctx.textAlign='center';ctx.fillText(label,320,66,604);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    panel(p,v(2.1,0,z-.115),v(-2.1,0,z-.115),3.57,4.2,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));
  }
  function localLight(p,x,y,z,color,intensity,range){
    const light=new T.PointLight(color,intensity,range,2);
    light.position.set(x,y,z);p.add(light);
  }
  // The original traced elevations and their furniture are modeled in local meters.
  // Scale the entire assembly, including its barriers, into its painted parcel.
  const [hall,studio,lab]=plazaRooms.map(site=>({...site,renderWidth:site.w,renderDepth:site.d,w:site.modelWidth,d:site.modelDepth}));
  const hallGroup=groupFor(hall),hallPlan=roundedPlan(hall.w,hall.d,1.6);
  const atriumOpening=roundedPlan(16.90,6.07,.65,-.81);
  storey(hallGroup,hallPlan,0,6.66,glass,roofGlass,true,6.55,atriumOpening);
  crownGardens(hallGroup,piece,porcelain,gold);
  // An arched glass vault springs directly from the two continuous eaves.
  const width=hall.w-3.1,depth=hall.d-1.0;
  const sections=22,vertices=[],coords=[],faces=[];
  for(let i=0;i<=sections;i++){
    const x=(i/sections-.5)*width;
    const y=6.65+2.65*Math.sin(Math.PI*i/sections);
    vertices.push(x,y,-.4,x,y,-depth-.4);coords.push(i/sections,0,i/sections,1);
    if(i){const n=i*2;faces.push(n-2,n,n-1,n,n+1,n-1)}
    if(i%2===0)beam(hallGroup,gold,v(x,y+.045,-.4),v(x,y+.045,-depth-.4),.075);
    if(i){
      const prev=v(x-width/sections,6.65+2.65*Math.sin(Math.PI*(i-1)/sections),0);
      for(const z of [-.4,-depth-.4]){
        prev.z=z;const end=v(x,y,z);beam(hallGroup,gold,prev,end,.12);
        quad(hallGroup,[v(prev.x,6.62,z),v(x,6.62,z),end,prev],fullUV,studioPane);
      }
    }
  }
  const vault=new T.BufferGeometry();vault.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  vault.setAttribute('uv',new T.Float32BufferAttribute(coords,2));vault.setIndex(faces);vault.computeVertexNormals();
  mesh(hallGroup,vault,studioPane);
  centerArch(hallGroup,reflection);
  marquee(hallGroup,{name:'Tribe Center',width:13.7,height:1.69,y:7.36,z:.89,tint:'#18626d',rise:.95,reflection});
  const crown=roundedPlan(10.50,5.05,2.28,-1.37);
  const crownOpening=roundedPlan(9.96,4.51,2.02,-1.64);
  storey(hallGroup,crown,8.18,11.12,glass,roofGlass,false,0,crownOpening);
  const crownLite=cap(hallGroup,crownOpening,11.095,studioPane);
  crownLite.castShadow=false;
  for(const x of [-2.4,-.8,.8,2.4]){
    const inset=Math.max(0,Math.abs(x)-2.2)*.32;
    beam(hallGroup,gold,v(x,11.11,-1.67-inset),v(x,11.11,-6.1+inset),.046);
  }
  balconyLight(hallGroup,crown,11.13,terminalLight.cyan);
  // The lantern has an open center so daylight and the vault are visible from the hall.
  const lanternRim=new T.TorusGeometry(2.22,.10,12,72);lanternRim.rotateX(Math.PI/2);
  for(const [y,m] of [[9.11,gold],[9.23,lamp],[10.85,gold]])
    piece(hallGroup,lanternRim,m,0,y,-3.91,1,1,.64);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    block(hallGroup,gold,2.22*Math.cos(a),10,-3.91+1.42*Math.sin(a),.045,1.72,.045);
  }
  crest(hallGroup,0,11.51,.86,1.85,reflection);
  cap(hallGroup,roundedPlan(hall.w-.33,hall.d-.32,1.52,-.13),.055,limestoneFloor()).castShadow=false;
  atriumInlays(hallGroup);
  centerAtrium({p:hallGroup,block,piece,cylinder,material,stone:porcelain,gold,lamp,glass:studioPane,barrier});
  // Cambered timber ribs tuck just below the glazing; their ends bear on the eaves.
  for(const z of [-1.45,-4.22,-6.60]){
    const ribProfile=new T.Shape();
    for(let i=0;i<=sections;i++){
      const x=(i/sections-.5)*width,y=6.63+2.65*Math.sin(Math.PI*i/sections);
      if(!i)ribProfile.moveTo(x,y);else ribProfile.lineTo(x,y);
    }
    for(let i=sections;i>=0;i--)
      ribProfile.lineTo((i/sections-.5)*width,6.61+2.45*Math.sin(Math.PI*i/sections));
    ribProfile.closePath();
    const rib=mesh(hallGroup,new T.ExtrudeGeometry(ribProfile,{depth:.16,bevelEnabled:false}),teak);
    rib.position.z=z;
  }
  for(const side of [-1,1])stonePlanter(hallGroup,side*8.14,-2.4,.68,0,1.35);
  serviceEntrance(hallGroup,hall,pine,'Vibe Tribe Center');
  localLight(plaza,0,2.12,0,'#eac097',15,7.5);
  const studioGroup=groupFor(studio),studioPlan=roundedPlan(studio.w,studio.d,.30);
  storey(studioGroup,studioPlan,0,6.97,enamel,enamel,true,6.55);
  const studioHalf=studio.w/2;
  for(const side of [-1,1]){
    for(let i=1;i<17;i++){
      const z=-studio.d*i/17;
      block(studioGroup,ruby,side*studioHalf,5.87,z,.10,1.99,.09);
      block(studioGroup,ruby,side*studioHalf,.49,z,.11,.95,.09);
    }
    const jamb=2.72,outer=6.27,yTop=5.94;
    const inner=v(side*jamb,0,-.14),edge=v(side*outer,0,-.14);
    panel(studioGroup,inner,edge,.10,yTop,studioPane);
    for(const x of [side*jamb,side*outer]){
      block(studioGroup,gasket,x,yTop/2,-.14,.104,yTop,.135);
      block(studioGroup,gold,x,yTop/2,-.052,.072,yTop,.092);
    }
    for(const y of [.11,yTop]){
      block(studioGroup,gold,side*(jamb+outer)/2,y,-.14,outer-jamb,.11,.15);
    }
    for(const y of [.96,1.005])block(studioGroup,material('#ddc699'),side*(jamb+outer)/2,y,-.12,outer-jamb-.16,.014,.013);
    barrier(studioGroup,inner,edge);
  }
  // Recessed soffit, timber ceiling battens, and a warm linear light at the threshold.
  const soffit=material('#552c35'),charcoal=material('#352c30');
  block(studioGroup,soffit,0,6.77,-studio.d*.5,studio.w-.30,.18,studio.d-.38);
  for(let i=-10;i<=10;i++)block(studioGroup,teak,i*.62,6.59,-studio.d*.5,.12,.16,studio.d-.64);
  for(const z of [-.68,-3.32,-6.0]){
    block(studioGroup,charcoal,0,6.46,z,studio.w-.88,.14,.24);
    block(studioGroup,lamp,0,6.375,z,studio.w-1.04,.044,.079);
  }
  for(const x of [-4.7,4.7]){
    piece(studioGroup,cylinder,charcoal,x,4.61,-1.42,.39,.16,.39);
    piece(studioGroup,cylinder,lamp,x,4.515,-1.42,.32,.036,.32);
    block(studioGroup,gold,x,5.56,-1.42,.037,1.77,.037);
  }
  localLight(studioGroup,0,4.05,-.65,'#ffdbc4',25,9);
  localLight(studioGroup,-1.0,3.05,-5.38,'#ffbc86',55,8);
  elevation(studioGroup,studio,studioLintel,.55,ruby,.14);
  marquee(studioGroup,{name:'TOMMYYIPXYZ',width:12.22,height:1.57,y:6.18,z:.55,tint:'#86203d',rise:.26});
  studioTerminal(studioGroup,studio.w*.307,.32,block,barrier,'studio');
  broadcastCanopy(studioGroup);
  const recordingRig=furniture(studioGroup,studio,'studio');
  serviceEntrance(studioGroup,studio,ruby,'Tommy’s Studio');
  // A low glass gallery lights the rear of the recording booth.
  const gallery=roundedPlan(12.4,4.2,.72,-2.77);
  storey(studioGroup,gallery,6.98,8.80,glass,enamel);balconyLight(studioGroup,gallery,8.79,neonCoral);
  interviewNook({p:studioGroup,piece,block,beam,barrier});
  const labGroup=groupFor(lab),baseHeight=6.65;
  const labPlan=roundedPlan(lab.w,lab.d,1.09);
  storey(labGroup,labPlan,0,baseHeight,glass,porcelain,true,5.65);
  const sill=lacquer('#214b65');
  function fascia(p,plan,bottom,top,finish,opening=null){
    for(let i=0;i<plan.length;i++)panel(p,plan[i],plan[(i+1)%plan.length],bottom,top,finish);
    cap(p,plan,top,finish,false,opening);
  }
  fascia(labGroup,roundedPlan(lab.w+.22,lab.d+.22,1.18,.11),baseHeight-.50,baseHeight+.16,sill);
  balconyLight(labGroup,labPlan,baseHeight-.55,terminalLight.cyan);
  workshopPortal(labGroup,porcelain,gold);
  const labSign=marquee(labGroup,{name:'CoLateral',width:11.48,height:1.80,y:6.86,z:.70,tint:'#163f59',rise:.34,labelInset:3.75});
  linkedSquareSign(labSign);
  studioTerminal(labGroup,lab.w*.277,.34,block,barrier,'workshop');
  // The lab's low receding volumes have occupied glass bays, deep cobalt eaves,
  // and a roof lantern. Each footprint is offset toward the back of the parcel.
  const mezzanine=roundedPlan(13.16,5.78,1.41,-.84);
  storey(labGroup,mezzanine,baseHeight+.16,8.91,glass,porcelain);
  fascia(labGroup,roundedPlan(13.46,6.04,1.53,-.71),8.72,9.07,sill);
  balconyLight(labGroup,mezzanine,8.65,terminalLight.cyan);
  const upper=roundedPlan(9.18,3.68,1.48,-2.32);
  const lantern=roundedPlan(7.71,2.80,1.22,-2.74);
  storey(labGroup,upper,9.08,11.23,glass,roofGlass,false,0,lantern);
  fascia(labGroup,roundedPlan(9.52,3.98,1.57,-2.16),11.20,11.58,porcelain,lantern);
  const roofPane=studioPane.clone();roofPane.color.set('#66c9c9');roofPane.opacity=.38;
  cap(labGroup,lantern,11.56,roofPane).castShadow=false;
  for(let i=0;i<lantern.length;i++){
    const a=lantern[i],b=lantern[(i+1)%lantern.length];
    panel(labGroup,b,a,11.14,11.56,sill);
    beam(labGroup,gold,v(a.x,11.58,a.z),v(b.x,11.58,b.z),.055);
  }
  for(let i=-2;i<=2;i++){
    block(labGroup,sill,i*1.16,11.46,-4.14,.095,.16,2.80);
    block(labGroup,gold,i*1.16,11.59,-4.14,.048,.043,2.80);
  }
  // Side partitions recede behind the bent glass. The work surface, ceiling
  // strip and uprights sit on separate planes and stay visible through the skylight.
  for(const [w,base,ceiling,z] of [[9.9,6.81,8.91,-2.17],[6.1,9.08,11.19,-3.74]]){
    const h=ceiling-base,desk=base+.77;
    block(labGroup,teak,0,base+h/2,z-.64,w,h,.13);
    for(const side of [-1,1]){
      const x=side*(w*.5-.08);
      block(labGroup,porcelain,x,base+h*.48,z-.16,.14,h*.96,1.05);
      block(labGroup,teak,side*w*.29,desk,z+.03,w*.36,.12,.84);
      for(const dx of [-.13,.13])
        block(labGroup,sill,side*w*.29+dx*w,base+.35,z+.04,.09,.70,.53);
      const screenX=side*w*.28;
      block(labGroup,sill,screenX,desk+.44,z-.08,w*.17,.68,.14);
      block(labGroup,side<0?pine:roofGlass,screenX,desk+.44,z+.002,w*.17-.09,.55,.028);
      block(labGroup,gold,screenX,desk+.10,z-.035,.12,.19,.19);
    }
    for(let i=-2;i<=2;i++){
      const x=i*w*.195;
      block(labGroup,teak,x,ceiling-.11,z+.10,.10,.19,1.61);
    }
    block(labGroup,gold,0,ceiling-.20,z+.72,w,.12,.10);
    block(labGroup,lamp,0,ceiling-.24,z+.78,w-.20,.065,.048);
  }
  for(const side of [-1,1])for(const z of [-2.38,-4.08,-5.68]){
    stonePlanter(labGroup,side*7.09,z,.37,baseHeight+.19,.50);
  }
  // Suspended timber fins and recessed linear luminaires reveal the ceiling depth from the street.
  for(let i=0;i<9;i++){
    const x=(i-4)*1.45;
    block(labGroup,teak,x,baseHeight-.31,-lab.d*.49,.14,.32,lab.d*.89);
    if(i%3===1)block(labGroup,terminalLight.warm,x,baseHeight-.49,-lab.d*.49,.074,.04,lab.d*.76);
  }
  for(const side of [-1,1]){
    block(labGroup,pine,side*lab.w*.432,baseHeight-.42,-lab.d*.48,.36,.43,lab.d*.87);
    block(labGroup,neonTeal,side*lab.w*.432,baseHeight-.635,-lab.d*.48,.27,.033,lab.d*.82);
  }
  const floor=roundedPlan(lab.w-.32,lab.d-.30,.98,-.10);
  cap(labGroup,floor,.056,limestoneFloor()).castShadow=false;
  // The island's pendant hangs independently of the timber ceiling and lights
  // the actual work surface. Its lower lens stays visible from the pavement.
  const {x:pendantX,z:pendantZ}=workshopIsland,pendantY=5.57;
  for(const side of [-1,1]){
    const x=pendantX+side*1.26,ceiling=baseHeight-.20;
    piece(labGroup,cylinder,sill,x,ceiling-.05,pendantZ,.095,.10,.095);
    block(labGroup,gasket,x,(ceiling+pendantY)/2,pendantZ,.025,ceiling-pendantY,.025);
  }
  block(labGroup,sill,pendantX,pendantY,pendantZ,3.24,.14,.26);
  block(labGroup,gold,pendantX,pendantY-.056,pendantZ,3.18,.045,.25);
  block(labGroup,lamp,pendantX,pendantY-.087,pendantZ,3.05,.047,.215);
  localLight(labGroup,pendantX,pendantY-.19,pendantZ,'#ffd2a1',81,9.6);
  furniture(labGroup,lab,'workshop');serviceEntrance(labGroup,lab,pine,'CoLateral');
  studioWindowBeds({studio:studioGroup,lab:labGroup,stone:porcelain,bronze:gold,ruby,blue:sill,material,piece,barrier});
  // Lift the two studios onto dressed stone with a broad, flush-ended ramp.
  // The luminous reveals stop at the ramp and continue around the side returns.
  for(const [p,r,accent] of [[studioGroup,studio,neonCoral],[labGroup,lab,terminalLight.cyan],[hallGroup,hall,terminalLight.cyan]]){
    if(p===hallGroup){
      const plan=roundedPlan(r.w+.64,r.d+1.38,.68,.91);
      cap(p,plan,.012,stone);balconyLight(p,plan,.066,accent);
    }else{
      p.position.y=landing.rise;
      const height=landing.rise/p.scale.y,front=landing.front,half=landing.rampHalf;
      const plan=roundedPlan(r.w+2*landing.side,r.d+front+landing.back,landing.radius,front);
      cap(p,plan,.008,limestoneFloor()).castShadow=false;
      const rim=(a,b)=>{
        panel(p,a,b,-height,-height*.72,gasket);
        panel(p,a,b,-height*.72,-height*.47,porcelain);
        panel(p,a,b,-height*.47,-height*.34,accent);
        panel(p,a,b,-height*.34,.009,porcelain);
        beam(p,gold,v(a.x,-height*.50,a.z),v(b.x,-height*.50,b.z),.018);
      };
      for(const [i,a] of plan.entries()){
        const b=plan[(i+1)%plan.length];
        if(Math.abs(a.z-front)<1e-6&&Math.abs(b.z-front)<1e-6){
          rim(a,v(-half,0,front));rim(v(half,0,front),b);
        }else rim(a,b);
      }
      const end=front+landing.ramp,low=-height+.026/p.scale.y;
      const path=limestoneFloor();path.map.repeat.set(1,.65);
      quad(p,[v(-half,.009,front),v(-half,low,end),v(half,low,end),v(half,.009,front)],fullUV,path);
      for(const side of [-1,1]){
        const x=side*half;
        const slope=[v(x,-height,front),v(x,-height,end),v(x,low,end),v(x,.009,front)];
        quad(p,side===-1?slope:slope.reverse(),fullUV,porcelain);
        beam(p,gold,v(x,.012,front),v(x,low,end),.031);
      }
    }
    for(const side of [-1,1]){
      const x=side*(r.w/2-.32);
      block(p,gold,x,.38,.69,.19,.68,.19);
      block(p,lamp,x,.79,.69,.18,.28,.18);
      block(p,gold,x,.96,.69,.22,.057,.22);
    }
  }
  forecourtSeating({hall:hallGroup,stone:porcelain,wood:teak,metal:gold,light:lamp,material,block,piece,cylinder,barrier});
  // The base tile grid continues through the doorways. Only colored inlays are layered over it.
  const inlayRelief=stoneRelief.clone();
  inlayRelief.rotation=0;inlayRelief.repeat.set(1,1);inlayRelief.center.set(0,0);
  inlayRelief.needsUpdate=true;
  function inlay(points,tint,width,linear=false,layer=0){
    const controls=points.map(([x,z])=>v(x,0,z));
    const samples=linear?controls:new T.CatmullRomCurve3(controls).getSpacedPoints(64);
    const bands=samples.map((point,i)=>{
      const incoming=i?point.clone().sub(samples[i-1]).normalize():samples[1].clone().sub(point).normalize();
      const outgoing=i+1<samples.length?samples[i+1].clone().sub(point).normalize():incoming;
      const tangent=incoming.clone().add(outgoing).normalize();
      return {point,tangent,miter:1/Math.max(.4,tangent.dot(incoming))};
    });
    const edges=[[-width/2-.06,-width/2,gold],[-width/2,width/2,tint],[width/2,width/2+.06,gold]];
    for(const [left,right,mat] of edges){
      const vertices=[],indices=[],coords=[];
      let along=0;
      for(const [i,{point,tangent,miter}] of bands.entries()){
        if(i)along+=point.distanceTo(samples[i-1]);
        for(const offset of [left,right])vertices.push(point.x+tangent.z*offset*miter,.046+layer*.003,point.z-tangent.x*offset*miter);
        coords.push(0,along/3.8,(right-left)/3.8,along/3.8);
        if(i){const n=i*2;indices.push(n-2,n,n-1,n,n+1,n-1)}
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
      g.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
      const finish=mat.clone();finish.side=T.DoubleSide;
      // The café and registration paths share a junction. Keep one stable tile face on top.
      finish.polygonOffset=true;finish.polygonOffsetFactor=-1-layer;finish.polygonOffsetUnits=-1-layer*3;
      if(mat!==gold){finish.bumpMap=inlayRelief;finish.bumpScale=.005;finish.roughnessMap=inlayRelief;finish.roughness=.8}
      mesh(plaza,g,finish).castShadow=false;
    }
  }
  const fountain=new T.Group();fountain.name='Globe fountain';
  fountain.scale.setScalar(globeRadius/4.48);plaza.add(fountain);
  for(const radius of [4.51,5.22]){
    const band=mesh(fountain,new T.RingGeometry(radius,radius+.045,100),lightGold);band.rotation.x=-Math.PI/2;band.position.y=.027;band.castShadow=false;
  }
  // The sphere has a blue crystalline upper shell and an illuminated amber core at its foot.
  const gem=new T.IcosahedronGeometry(1.88,4),norm=gem.attributes.normal,colors=[];
  const zenith=new T.Color('#213fa2'),equator=new T.Color('#8fb5e6'),fire=new T.Color('#ffb52c');
  for(let i=0;i<norm.count;i++){
    const y=norm.getY(i),x=norm.getX(i),z=norm.getZ(i);
    const grade=equator.clone().lerp(zenith,.48+.52*Math.max(0,y));
    grade.lerp(fire,T.MathUtils.smoothstep(-y,.18,.95));
    const facet=Math.sin(Math.floor(i/3)*87.193)*953.38;
    grade.multiplyScalar(.76+.34*(facet-Math.floor(facet)));
    grade.offsetHSL(.026*Math.sin(x*9+z*8+y*5),0,0);
    colors.push(grade.r,grade.g,grade.b);
  }
  gem.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const jewel=new T.Group();jewel.scale.setScalar(1.18);jewel.position.set(0,3.09,0);fountain.add(jewel);
  const crystal=new T.MeshPhysicalMaterial({vertexColors:true,metalness:.12,roughness:.19,
    clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.65});
  jewel.add(new T.Mesh(gem,crystal));
  const lattice=new T.MeshStandardMaterial({color:'#ffca59',emissive:'#ffae31',emissiveIntensity:.90,
    roughness:.34,metalness:.32});
  const starGeo=new T.IcosahedronGeometry(1,0),starMat=new T.MeshBasicMaterial({color:new T.Color('#fff3c0').multiplyScalar(2.3)});
  const network=new T.WireframeGeometry(new T.IcosahedronGeometry(1.9,1));
  const lines=network.getAttribute('position'),stars=new Map();
  for(let i=0;i<lines.count;i+=2){
    const a=v(lines.getX(i),lines.getY(i),lines.getZ(i)),b=v(lines.getX(i+1),lines.getY(i+1),lines.getZ(i+1));
    let prev=a;
    for(let j=1;j<=4;j++){
      const next=a.clone().lerp(b,j/4).normalize().multiplyScalar(1.905);
      beam(jewel,lattice,prev,next,.016,.016);prev=next;
    }
    for(const vertex of [a,b])stars.set(vertex.toArray().map(n=>n.toFixed(3)).join(','),vertex);
  }
  for(const vertex of stars.values()){
    piece(jewel,starGeo,starMat,vertex.x,vertex.y,vertex.z,.080,.080,.080);
    piece(jewel,starGeo,starMat,vertex.x,vertex.y,vertex.z,.035,.155,.035);
  }
  const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
  const glowContext=glowCanvas.getContext('2d'),halo=glowContext.createRadialGradient(64,64,0,64,64,64);
  halo.addColorStop(0,'rgba(255,252,192,1)');halo.addColorStop(.20,'rgba(255,211,78,.84)');
  halo.addColorStop(.52,'rgba(255,151,40,.33)');halo.addColorStop(1,'rgba(255,126,22,0)');
  glowContext.fillStyle=halo;glowContext.fillRect(0,0,128,128);
  const glowMap=new T.CanvasTexture(glowCanvas);glowMap.colorSpace=T.SRGBColorSpace;
  const amber=new T.SpriteMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
  for(const vertex of [...stars.values()].filter((_,i)=>i%4===0)){
    const sparkle=new T.Sprite(amber);sparkle.position.copy(vertex).multiplyScalar(1.015);
    const size=.31+.15*Math.abs(vertex.y);
    sparkle.scale.set(size,size,1);jewel.add(sparkle);
  }
  for(let i=0;i<7;i++){
    const angle=i*2*Math.PI/7,flare=new T.Sprite(amber);
    flare.position.set(Math.cos(angle)*.85,1.02,Math.sin(angle)*.85);
    flare.scale.set(1.95,1.5,1);fountain.add(flare);
  }
  const profile=[[2.58,.04],[2.60,.23],[2.53,.31],[2.42,.40],[2.27,.45],[2.23,.54],[2.05,.59],[1.87,.63],[1.81,.77],[1.70,.84],[1.41,.87],[1.31,.88]];
  const pedestal=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),96);
  mesh(fountain,pedestal,gold);
  const socket=mesh(fountain,new T.CircleGeometry(1.315,96),gold);
  socket.rotation.x=-Math.PI/2;socket.position.y=.88;
  for(const [radius,y] of [[2.565,.248],[2.235,.512],[1.802,.755]]){
    const bead=mesh(fountain,new T.TorusGeometry(radius,.031,8,96),lamp);
    bead.rotation.x=Math.PI/2;bead.position.y=y;bead.castShadow=false;
  }
  // Layer fine caustics over a gently displaced surface; the brass rim and reflected sky stay continuous around the pool.
  const waterCanvas=document.createElement('canvas');waterCanvas.width=waterCanvas.height=256;
  const waterContext=waterCanvas.getContext('2d'),pattern=waterContext.createImageData(256,256);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const u=2*Math.PI*x/256,w=2*Math.PI*y/256;
    const a=Math.sin(4*u+.85*Math.sin(3*w)+.4*Math.cos(5*w+u));
    const b=Math.cos(4*w+1.1*Math.sin(2*u)+.55*Math.cos(4*u+w));
    const caustic=Math.pow(Math.max(0,1-Math.abs(a+b)*2.8),4);
    const fleck=Math.max(0,a*b),i=(y*256+x)*4;
    pattern.data[i]=29+88*caustic+12*fleck;pattern.data[i+1]=136+62*caustic+18*fleck;
    pattern.data[i+2]=162+53*caustic+14*fleck;pattern.data[i+3]=255;
  }
  waterContext.putImageData(pattern,0,0);
  const waterMap=new T.CanvasTexture(waterCanvas);waterMap.colorSpace=T.SRGBColorSpace;
  waterMap.wrapS=waterMap.wrapT=T.RepeatWrapping;waterMap.repeat.set(4,4);
  const water=new T.MeshPhysicalMaterial({map:waterMap,bumpMap:waterMap,bumpScale:.023,
    color:'#e6ffff',emissive:'#006275',emissiveIntensity:.18,metalness:.23,
    roughness:.20,clearcoat:.85,clearcoatRoughness:.12,envMapIntensity:.72});
  const surface=new T.RingGeometry(2.56,4.37,120,16),surfacePoints=surface.attributes.position;
  for(let i=0;i<surfacePoints.count;i++){
    const x=surfacePoints.getX(i),z=surfacePoints.getY(i);
    surfacePoints.setZ(i,.010*Math.sin(x*11+z*4)+.016*Math.sin(z*9-x*3));
  }
  surface.computeVertexNormals();
  const basin=mesh(fountain,surface,water);
  basin.rotation.x=-Math.PI/2;basin.position.y=.074;basin.castShadow=false;
  const basinTrim=mesh(fountain,new T.TorusGeometry(4.40,.076,8,96),gold);
  basinTrim.rotation.x=-Math.PI/2;basinTrim.position.y=.10;basinTrim.castShadow=false;
  const ripple=new T.MeshBasicMaterial({color:'#a2d5d9',transparent:true,opacity:.29,depthWrite:false});
  const jet=new T.MeshPhysicalMaterial({color:'#8fe2ef',emissive:'#79dfe9',emissiveIntensity:.47,
    metalness:.07,roughness:.17,transparent:true,opacity:.82,depthWrite:false});
  const plume=new T.SphereGeometry(1,7,5);
  const ringGeometry=new T.RingGeometry(.17,.20,20);
  for(let i=0;i<12;i++){
    const a=i*2*Math.PI/12,x=Math.sin(a),z=Math.cos(a),height=.57+(i%2)*.12;
    const start=v(x*3.89,.10,z*3.89),end=v(x*3.39,.10,z*3.39);
    const curve=new T.QuadraticBezierCurve3(start,v(x*3.81,height*2,z*3.81),end);
    const stream=mesh(fountain,new T.TubeGeometry(curve,12,.027,5,false),jet);
    stream.castShadow=false;
    for(let k=0;k<3;k++){
      const p=curve.getPoint(.32+k*.15);
      piece(fountain,plume,jet,p.x,p.y+.04*k,p.z,.034,.071,.034);
    }
    piece(fountain,ringGeometry,ripple,end.x,.085,end.z,1,1,1,-Math.PI/2);
  }
  for(const {parent,mat,vertices,tex,indices} of panelBatches.values()){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(tex,2));geometry.setIndex(indices);
    geometry.computeVertexNormals();mesh(parent,geometry,mat).castShadow=!mat.transparent;
  }
  for(const {parent,geo,mat,matrices} of instances.values()){
    const batch=new T.InstancedMesh(geo,mat,matrices.length);matrices.forEach((m,i)=>batch.setMatrixAt(i,m));
    batch.castShadow=true;batch.receiveShadow=true;parent.add(batch);
  }
  plaza.traverse(o=>{o.userData.permanentPlaza=true});
  return {layTrail:inlay,recordingRig};
}
