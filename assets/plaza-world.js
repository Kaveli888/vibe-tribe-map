import {dressCivicLighting} from './civic-lighting.js';
import {courtPaving} from './court-paving.js';
import {paintedCamera} from './painted-camera.js';
import * as T from '/three/three.module.js';
import {buildGlobePlaza,plazaRooms,studioFloorHeight} from './globe-plaza.js';
import {avatar} from '/city-art.js';
import {courtSite} from './street-court.js';
import {streetCrowd} from './residents.js';
import {floorWidth} from './building-mass.js';
import {buildMemberStudio} from './member-studios.js';
import {atlasToWorld,worldToAtlas,streetBuildingFootprint,streetSpawn,railRadius,railDepth,railCenterZ,courtPoint,courtBounds,venueApproach,cityRadius,plotWidth,plotLabel,destinations,stations} from './plot-grid.js';
import {indexStreetObstacles,streetRoute} from './street-navigation.js';
import {dressRailLoop} from './rail-pavilions.js';
import {railLength,railStop,railPoint,railDistance} from './district-transit.js';
import {memberLot} from './member-lots.js';
import {promenades,corePromenade,civicPromenades} from './district-paths.js';
import {dressDistrict,dressVenue} from './district-streets.js';
import {arenaTreadHeight} from './arena-seating.js';
import {buildChair,buildCivicInterior} from './civic-interiors.js';
import {buildSkyline} from './city-skyline.js';
import {studioFascia,shopWindows} from './studio-fascia.js';
import {buildShowcaseLobby,buildShowcaseRoof} from './showcase-roofs.js';
import {createPortfolioWall} from './portfolio-wall.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const groundPoint=({x,z})=>v(x,0,z);
const centerPad=groundPoint(streetSpawn);
const arenaSite=destinations.find(venue=>venue.id==='arena');
const arenaDoor=venueApproach(arenaSite);
const arenaCos=Math.cos(arenaSite.angle),arenaSin=Math.sin(arenaSite.angle);
function walkingFloor(x,z){
  const dx=x-arenaSite.x,dz=z-arenaSite.z;
  return arenaTreadHeight(dx*arenaCos-dz*arenaSin,dx*arenaSin+dz*arenaCos)||studioFloorHeight(x,z);
}
const blockchainDoor=venueApproach(destinations.find(venue=>venue.id==='blockchain'));
const globeHeading=Math.atan2(centerPad.x-(arenaDoor.x*.66+blockchainDoor.x*.34),centerPad.z-(arenaDoor.z*.66+blockchainDoor.z*.34));
const studioPad=groundPoint(streetBuildingFootprint({id:'tommyyipxyz'}).approach);

import {pavingTexture,pavingRepeat} from './district-ground.js';

export function plazaWorld(canvas,onTexturesReady){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.03;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.12,420);
  const plazaCamera=new T.OrthographicCamera(-1,1,1,-1,.1,420);
  const atlasView=paintedCamera();
  let framed=false,streetZoom=1,atlasZoom=1;
  function setStreetZoom(zoom){
    streetZoom=zoom;
    camera.zoom=mode==='walk'?zoom:1;camera.updateProjectionMatrix();
    plazaCamera.zoom=zoom;plazaCamera.updateProjectionMatrix();
  }
  const wallLayer=2;
  const wallCamera=new T.OrthographicCamera(-1,1,1,-1,15,100);
  wallCamera.layers.set(wallLayer);
  const wallRay=new T.Raycaster(),wallPointer=new T.Vector2();
  wallRay.layers.set(wallLayer);
  const roomRecords=new Map();
  let wall=null,wallFocus=null;
  let activeCamera=camera;
  const publishedBuildings=[];
  const streetFog=new T.FogExp2('#b6bfdc',.005);scene.fog=streetFog;
  scene.add(new T.HemisphereLight('#d1dcff','#907d94',.77));
  const sun=new T.DirectionalLight('#ffdfb9',3.05);sun.position.set(-39,46,22);sun.target.position.set(0,0,-6);
  scene.add(sun,sun.target);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-51,right:51,top:54,bottom:-54,near:1,far:146});
  sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;sun.shadow.bias=-.00023;
  sun.shadow.radius=2.2;sun.shadow.camera.updateProjectionMatrix();
  const player=avatar(scene);player.root.scale.setScalar(.73);player.root.traverse(node=>{node.castShadow=false});
  let texturesReady=false;
  const manager=new T.LoadingManager(()=>{
    if(texturesReady)return;
    texturesReady=true;
    onTexturesReady?.();
  });
  const loader=new T.TextureLoader(manager), flat=new Map(), batches=new Map(), pads=new Map(), obstacles=[];
  const cube=new T.BoxGeometry(1,1,1), globe=new T.SphereGeometry(1,24,16), disk=new T.CylinderGeometry(1,1,1,48);
  const smallOrb=new T.SphereGeometry(1,12,8),smallCylinder=new T.CylinderGeometry(1,1,1,16);
  const paintedFinish=new T.MeshStandardMaterial({color:'#ffffff',roughness:.72,metalness:.08});
  const plainFinishes=new WeakSet();
  function material(color){
    if(!flat.has(color)){
      const finish=new T.MeshStandardMaterial({color,roughness:.72,metalness:.08});
      flat.set(color,finish);plainFinishes.add(finish);
    }
    return flat.get(color);
  }
  function imageMaterial(file){
    const map=loader.load('/assets/'+file);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshBasicMaterial({map,side:T.DoubleSide});
  }
  // Static geometry shares draw calls. Rooms approved later are flushed separately.
  function shape(geometry,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    if(typeof mat==='string')mat=material(mat);
    const tinted=plainFinishes.has(mat),finish=tinted?paintedFinish:mat;
    // Cull distant leaves by neighborhood. Every paint color shares one material per primitive.
    const cell=geometry.userData.planting?48:geometry===smallOrb?28:0;
    const region=cell?Math.floor(x/cell)+','+Math.floor(z/cell):'';
    const key=geometry.uuid+finish.uuid+region;
    if(!batches.has(key))batches.set(key,{geometry,finish,matrices:[],colors:tinted?[]:null});
    const batch=batches.get(key),obj=new T.Object3D();
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);obj.updateMatrix();
    batch.matrices.push(obj.matrix);
    if(tinted)batch.colors.push(mat.color);
  }
  function flush(parent=scene){
    for(const {geometry,finish,matrices,colors} of batches.values()){
      const mesh=new T.InstancedMesh(geometry,finish,matrices.length);
      for(const [index,matrix] of matrices.entries()){
        mesh.setMatrixAt(index,matrix);
        if(colors)mesh.setColorAt(index,colors[index]);
      }
      mesh.castShadow=!finish.transparent;mesh.receiveShadow=!finish.transparent;parent.add(mesh);
    }
    batches.clear();renderer.shadowMap.needsUpdate=true;
  }
  const box=(mat,x,y,z,w,h,d,...rot)=>shape(cube,mat,x,y,z,w,h,d,...rot);
  const cyl=(mat,x,y,z,r,h,rz=r)=>shape(Math.max(r,rz)<.7?smallCylinder:disk,mat,x,y,z,r,h,rz);
  const orb=(mat,x,y,z,r,h=r,d=r)=>shape(Math.max(r,h,d)<2.6?smallOrb:globe,mat,x,y,z,r,h,d);
  function canvasMap(w,h,draw){
    const el=document.createElement('canvas');el.width=w;el.height=h;draw(el.getContext('2d'));
    const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
  }
  function finish(name,repeatX=1,repeatY=1){
    const tex=loader.load('/assets/street-'+name+'.webp');tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;tex.repeat.set(repeatX,repeatY);tex.anisotropy=8;return tex;
  }
  const wood=finish('teak'),brushed=finish('brushed-brass');
  const stone=new T.MeshPhysicalMaterial({map:finish('plaza-stone',3,3),roughness:.35,color:'#f1ecf3',clearcoat:.42,clearcoatRoughness:.24});
  const brass=new T.MeshStandardMaterial({map:brushed,metalness:.76,roughness:.31});
  const teak=new T.MeshStandardMaterial({map:wood,roughness:.48,metalness:.04});
  const paving=loader.load(pavingTexture);
  const stoneRelief=loader.load('/assets/plaza-stone-relief.webp');
  paving.colorSpace=T.SRGBColorSpace;
  // Fixed world-space UVs preserve the size and alignment of a slab when the district grows.
  function alignPaving(span){
    for(const map of [paving,stoneRelief]){
      map.wrapS=map.wrapT=T.RepeatWrapping;
      map.anisotropy=Math.min(12,renderer.capabilities.getMaxAnisotropy());
      map.rotation=Math.PI/4;map.center.set(.5,.5);map.repeat.setScalar(span/pavingRepeat);
    }
  }
  const groundSize=1800;
  alignPaving(groundSize);
  // The surrounding blocks sit on a darker, honed finish of the same mineral,
  // with a wider slab pitch than the pedestrian terrace. Scale UVs with the city.
  const outerStone=new T.MeshStandardMaterial({map:paving,bumpMap:stoneRelief,
    color:'#94a7ce',roughness:.66,bumpScale:.018,metalness:.035});
  const ground=new T.Mesh(new T.PlaneGeometry(groundSize,groundSize),outerStone);
  ground.rotation.x=-Math.PI/2;ground.position.y=-.045;ground.receiveShadow=true;scene.add(ground);
  const sitePlan=new T.Group();
  scene.add(sitePlan);
  function tileMap(source){
    const map=source.clone();map.rotation=0;map.repeat.set(2.15,2.15);
    map.center.set(0,0);map.needsUpdate=true;return map;
  }
  // The reference courtyard uses cool honed slabs. The protective polish catches the
  // sky above the stone grain and the narrow joints remain visible at walking height.
  const planStone=new T.MeshPhysicalMaterial({map:tileMap(paving),bumpMap:tileMap(stoneRelief),
    bumpScale:.024,roughness:.37,metalness:.065,color:'#aebff3',clearcoat:.55,clearcoatRoughness:.21});
  // A single tiled terrace gives all six addresses a common edge and scale.
  const boundary=[[-33,-14],[-26,-23],[26,-23],[33,-14],[33,27],[24,40],[-24,40],[-33,27]];
  const terraceShape=new T.Shape(boundary.map(([x,z])=>new T.Vector2(x,-z)));
  const terraceGeometry=new T.ExtrudeGeometry(terraceShape,{depth:.50,bevelEnabled:false});
  const terraceUV=terraceGeometry.attributes.uv,coords=terraceGeometry.attributes.position;
  for(let i=0;i<coords.count;i++){
    const x=coords.getX(i),z=-coords.getY(i);
    terraceUV.setXY(i,(x+z)*Math.SQRT1_2/pavingRepeat,(x-z)*Math.SQRT1_2/pavingRepeat);
  }
  const terrace=new T.Mesh(terraceGeometry,[planStone,stone]);
  terrace.rotation.x=-Math.PI/2;terrace.position.y=-.50;terrace.receiveShadow=true;sitePlan.add(terrace);
  const roadSegments=new Set();
  function pavedRectangle(x,z,width,depth,top){
    const geometry=new T.BoxGeometry(width,.48,depth);
    const positions=geometry.attributes.position,uv=geometry.attributes.uv;
    for(let i=0;i<uv.count;i++){
      const px=x+positions.getX(i),pz=z+positions.getZ(i);
      uv.setXY(i,(px+pz)*Math.SQRT1_2/pavingRepeat,(px-pz)*Math.SQRT1_2/pavingRepeat);
    }
    const curb=material('#a29ba8');
    // All five curb faces share a draw, while the upper face keeps world-aligned stone.
    const faces=Array.from(geometry.index.array);
    geometry.setIndex([...faces.slice(0,12),...faces.slice(18),...faces.slice(12,18)]);
    geometry.clearGroups();geometry.addGroup(0,30,0);geometry.addGroup(30,6,1);
    const mesh=new T.Mesh(geometry,[curb,planStone]);
    mesh.position.set(x,top-.24,z);mesh.receiveShadow=true;sitePlan.add(mesh);
  }
  function connectPath(path,width=2.15){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      const key=[a.x+','+a.z,b.x+','+b.z].sort().join(':');
      if(roadSegments.has(key))continue;
      roadSegments.add(key);
      pavedRectangle((a.x+b.x)/2,(a.z+b.z)/2,Math.abs(a.x-b.x)+width,Math.abs(a.z-b.z)+width,.016);
    }
  }
  // The plaza panorama supplies warm shopfronts below and blue sky above.
  // Curved lacquer, bronze and glazing pick up distinct reflections as the camera turns.
  const reflectedSky=loader.load('/assets/studio-reflection.webp');
  reflectedSky.colorSpace=T.SRGBColorSpace;
  reflectedSky.mapping=T.EquirectangularReflectionMapping;
  scene.environment=reflectedSky;scene.environmentIntensity=.84;
  const sky=canvasMap(1024,512,c=>{
    const gradient=c.createLinearGradient(0,0,0,512);
    for(const [height,tint] of [[0,'#3970aa'],[.25,'#72a9dc'],[.48,'#d1ddf0'],[.54,'#e3dbe5'],[1,'#d0c5cb']])gradient.addColorStop(height,tint);
    c.fillStyle=gradient;c.fillRect(0,0,1024,512);
  });
  sky.mapping=T.EquirectangularReflectionMapping;scene.background=sky;
  function sign(text,back,ink,x,y,z,w,h,ry=0){
    const aspect=w/h,textureWidth=Math.min(2048,Math.max(160,Math.round(aspect*160)));
    const textureHeight=Math.round(textureWidth/aspect);
    const map=canvasMap(textureWidth,textureHeight,c=>{
      const pad=textureHeight*.055;
      c.fillStyle=back;c.fillRect(0,0,textureWidth,textureHeight);
      c.strokeStyle=ink;c.globalAlpha=.68;c.lineWidth=textureHeight*.012;
      c.strokeRect(pad,pad,textureWidth-2*pad,textureHeight-2*pad);
      c.globalAlpha=1;c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
      const maxSize=textureHeight*.65;
      c.font='650 '+maxSize+'px system-ui';
      const size=maxSize*Math.min(1,(textureWidth-textureHeight*.44)/Math.max(1,c.measureText(text).width));
      c.font='650 '+size+'px system-ui';c.fillText(text,textureWidth/2,textureHeight*.485);
    });
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);return m;
  }
  // UV corners follow the four edges of each illustrated shop window.
  const studioWindows={
    'district-web':[[.23,.55],[.83,.48],[.23,.85],[.83,.81]],
    'district-voice':[[.37,.52],[.80,.48],[.37,.84],[.80,.80]],
    'district-focus':[[.28,.60],[.82,.54],[.28,.86],[.82,.80]]
  };
  function frontage(file,x,y,z,w,h,corners){
    const geometry=new T.PlaneGeometry(w,h);
    if(corners)corners.forEach(([u,v],i)=>geometry.attributes.uv.setXY(i,u,1-v));
    const m=new T.Mesh(geometry,imageMaterial(file));m.position.set(x,y,z);scene.add(m);return m.material.map;
  }
  function surface(file,roughness=.47){
    const map=loader.load('/assets/'+file+'.webp');map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshStandardMaterial({map,roughness,metalness:.13});
  }
  const roofs={enamel:surface('roof-enamel')};
  const shadeMap=canvasMap(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(33,41,60,.32)');g.addColorStop(.62,'rgba(40,52,70,.18)');g.addColorStop(1,'rgba(55,64,78,0)');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  const shadowMaterial=new T.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false});
  const shadowGeo=new T.PlaneGeometry(1,1);
  function shadow(x,z,w,d,y=.045){
    const m=new T.Mesh(shadowGeo,shadowMaterial);m.rotation.x=-Math.PI/2;m.scale.set(w,d,1);m.position.set(x,y,z);scene.add(m);return m;
  }
  const playerShade=shadow(0,7,1.55,.95);
  const plazaMaterials=new Map();
  function plazaFinish(color){
    if(!plazaMaterials.has(color))plazaMaterials.set(color,material(color).clone());
    return plazaMaterials.get(color);
  }
  const shotMaterial=new T.MeshBasicMaterial({color:'#233849',toneMapped:false});
  const {layTrail,recordingRig}=buildGlobePlaza({scene,shotMaterial,brushed,stoneRelief,material:plazaFinish,obstacles,roofs,teak:teak.clone(),stone:stone.clone()});
  const gatherings=['cafe','arena'].map((id,index)=>{
    const venue=destinations.find(place=>place.id===id);
    const waiting=courtPoint(venue,index?2.8:-2.8,venue.depth/2+2.4);
    return [index?'founders':'coffee',waiting.x,waiting.z];
  });
  const animateCrowd=streetCrowd(scene,shadow,gatherings,civicPromenades);
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const interiorCamera={
    cafe:{eye:2.62,focus:1.90,portrait:3.85,landscape:3.85},
    arena:{eye:2.53,focus:2.42,portrait:4.65,landscape:3.62},
    registration:{eye:2.73,focus:2.64,portrait:3.78,landscape:4.25},
    blockchain:{eye:2.76,focus:2.58,portrait:5.35,landscape:4.15,portraitZoom:.78},
    tommyyipxyz:{eye:2.8,focus:1.83,portrait:4.15,landscape:5.45,portraitZoom:.64,shoulder:-1.62},
    colateral:{shoulder:-2.30,eye:2.83,focus:1.83,portrait:4.0,landscape:5.6,portraitZoom:.55}
  };
  const interiors=[...plazaRooms];
  // Mount the notice on the west coping, facing the walkway. The fountain already protects its footprint.
  const newsX=-8.16,newsZ=-.65;
  box(brass,newsX,1.19,newsZ,.16,.60,2.13);
  for(const end of [-1,1])cyl(brass,newsX,.62,newsZ+end*.78,.067,1.12);
  const newsSign=sign('TRIBE NEWS','#254a49','#fff0c9',newsX-.09,1.19,newsZ,2.03,.51,-Math.PI/2);
  newsSign.material.side=T.FrontSide;
  const arrival=centerPad;
  let emerging=1.35,ride=null,railOffset=0;
  const position=arrival.clone(),forward=v(0,0,-1),right=v(1,0,0),focus=v(0,0,0),desired=v(0,0,0);
  let raised=false,yaw=globeHeading,pitch=0,altitude=0,mode='walk',trip=null,elapsed=0,clickGoal=null,ready=false;
  let entranceView=null,studioEntry=null,studioBlend=0;
  let waypoints=[],guidedCurve=null,walkDestination=null,arrivalHeading=null,collisionIndex=null;
  let left=-cityRadius,rightBound=cityRadius,back=-cityRadius,front=cityRadius;
  const plotMarkers=new Map(),venueSites=[],plotDoors=new Map();
  const lobbyLight=new T.PointLight('#ffe7c7',0,25,2);
  scene.add(lobbyLight);
  let activePlot=null;
  flush();
  const elevatedRail=new T.Group();scene.add(elevatedRail);
  dressRailLoop({shape,box,cyl,stone,obstacles,pavedRectangle});
  flush(elevatedRail);
  for(const venue of destinations){
    const {width,depth,angle,x,z}=venue, bounds=courtBounds(venue);
    pavedRectangle(x,z,bounds.width+3,bounds.depth+3,.022);
    const group=new T.Group();
    group.position.set(x,0,z);group.rotation.y=angle;scene.add(group);
    const local={...venue,x:0,z:0},barriers=[];
    const hall=buildCivicInterior({parent:group,venue:local,box,cyl,shape,stone,teak,material,obstacles:barriers});
    dressCivicLighting({venue:local,box,cyl,shape,obstacles:barriers});
    dressVenue({venue:local,width,depth,box,cyl,orb,shape,material,stone,scene:group,obstacles:barriers});
    flush(group);
    for(const [l,r,b,f] of barriers){
      const a=courtPoint(venue,l,b),c=courtPoint(venue,r,f);
      obstacles.push([Math.min(a.x,c.x),Math.max(a.x,c.x),Math.min(a.z,c.z),Math.max(a.z,c.z)]);
    }
    hall.roofHeight=new T.Box3().setFromObject(group).max.y;
    group.localToWorld(hall.centerAisle);
    Object.assign(hall,{group,x,z,angle,contains:(px,pz)=>Math.abs(px-x)<bounds.width*.46 && Math.abs(pz-z)<bounds.depth*.46});
    const entrance=groundPoint(venueApproach(venue));
    interiors.push(hall);pads.set(venue.id,entrance);
    venueSites.push({...venue,entrance,hall});
  }
  pavedRectangle(0,4,76,78,.007);
  sitePlan.add(courtPaving());
  for(const [layer,{path,color}] of civicPromenades.entries()){
    layTrail(path.map(({x,z})=>[x,z]),plazaFinish(color),.83,true,layer);
  }
  buildSkyline({canvasMap,shape,box,cyl,material});
  const trainCars=Array.from({length:3},()=>new T.Group()),hover=new T.Group();
  scene.add(...trainCars,hover);
  function vehicleBox(color,x,y,z,w,h,d){
    const mesh=new T.Mesh(cube,material(color).clone());
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.userData.permanentPlaza=true;
    return mesh;
  }
  const trainShell=new T.CapsuleGeometry(1,4.2,8,24);
  for(const [index,car] of trainCars.entries()){
    const shell=new T.Mesh(trainShell,material('#1e7d87'));
    shell.rotation.x=Math.PI/2;shell.scale.set(1.2,1,.78);shell.position.y=.76;car.add(shell);
    const skirt=new T.Mesh(trainShell,brass);
    skirt.rotation.x=Math.PI/2;skirt.scale.set(1.23,1,.19);skirt.position.y=.42;car.add(skirt);
    car.add(vehicleBox('#a8d6d7',0,1.54,.12,1.65,.09,3.57));
    for(const side of [-1,1]){
      for(const z of [-1.85,-.62,.62,1.85]){
        car.add(vehicleBox('#e0b16c',side*1.15,1.02,z,.11,.55,1.09));
        car.add(vehicleBox('#34384a',side*1.212,1.02,z,.028,.43,.97));
        car.add(vehicleBox('#b5a18f',side*1.231,.9,z,.014,.07,.83));
      }
    }
    if(index===0){
      const cab=new T.Mesh(globe,material('#2b516d'));
      cab.position.set(0,1.03,-2.46);cab.scale.set(.87,.43,.48);car.add(cab);
    }
  }
  // The architectural camera can look through the elevated track on the viewer's
  // side of the front door. Rails behind the building stay in the composition.
  const frontagePlane=new T.Plane(),railFinishes=new Map();
  for(const part of [elevatedRail,...trainCars])part.traverse(node=>{
    if(!node.isMesh)return;
    const finish=node.material;
    if(!railFinishes.has(finish)){
      const clipped=finish.clone();
      clipped.clippingPlanes=[frontagePlane];railFinishes.set(finish,clipped);
    }
    node.material=railFinishes.get(finish);
  });
  hover.add(vehicleBox('#403165',0,0,0,1.1,.22,1.5),vehicleBox('#81edf0',0,-.12,0,1.15,.12,1.4),
    vehicleBox('#903ad1',0,.52,-.52,.075,1.02,.075),vehicleBox('#c5fbf5',0,1.02,-.52,.66,.07,.12));
  hover.visible=false;
  function startRide(kind,id){
    const venue=venueSites.find(site=>site.id===id);
    if(!venue||!['rail','hover'].includes(kind))return false;
    const station=stations.find(stop=>stop.id===id);
    if(kind==='rail'&&!station)return false;
    setMode('walk');emerging=0;
    if(kind==='rail'){
      const origin=stations.reduce((nearest,stop)=>
        Math.hypot(position.x-stop.x,position.z-stop.z)<Math.hypot(position.x-nearest.x,position.z-nearest.z)?stop:nearest);
      const path=walkPath(groundPoint(origin));
      if(!path.length)return false;
      const approach=groundCurve(path);
      const originOffset=railStop(origin.id);
      ride={kind,venue,station,approach,elapsed:0,originOffset,trainFrom:railOffset,
        approachTime:Math.max(1.4,(approach.getLength()||0)/5.2),duration:Math.max(3,railDistance(originOffset,railStop(id))/34)};
    }else{
      const route=new T.CatmullRomCurve3([
        v(position.x,.8,position.z),v(position.x,Math.max(22,(interior()?.roofHeight||0)+4),position.z),
        v(venue.entrance.x,venue.id==='meetings'?36:25,venue.entrance.z+5),
        v(venue.entrance.x,4,venue.entrance.z+2),v(venue.entrance.x,.65,venue.entrance.z)
      ],false,'catmullrom',.14);
      ride={kind,venue,route,elapsed:0,duration:Math.max(5,route.getLength()/17)};
    }
    return true;
  }
  function stopRide(){
    if(!ride)return;
    if(ride.kind==='rail'){
      position.copy(groundPoint(ride.station));railOffset=railStop(ride.station.id);
      yaw=heading(ride.venue.entrance.x-position.x,ride.venue.entrance.z-position.z);
    }else{
      position.copy(ride.venue.entrance);frameStreetDoor(ride.venue.id);
    }
    ride=null;altitude=0;hover.visible=false;ready=false;
  }
  function moveOnCurve(curve,t){
    const p=curve.getPointAt(t),direction=curve.getTangentAt(t);
    position.set(p.x,0,p.z);altitude=p.y;
    return direction;
  }
  function updateRail(dt){
    const {elapsed,approach,approachTime,originOffset,trainFrom,duration,station}=ride;
    const liftTime=1.3,boarding=elapsed-approachTime,journey=boarding-liftTime;
    const destinationOffset=railStop(station.id);
    if(boarding<0){
      const t=elapsed/approachTime;
      const incoming=(originOffset-trainFrom+railLength)%railLength;
      railOffset=trainFrom+incoming*t;
      if(approach.curves.length){
        const direction=moveOnCurve(approach,t);
        face(heading(direction.x,direction.z),Math.min(1,dt*6));
      }
    }else{
      const t=T.MathUtils.clamp(journey/duration,0,1);
      railOffset=originOffset+railDistance(originOffset,destinationOffset)*t;
      const point=railPoint(railOffset);
      position.set(point.x,0,point.z);yaw=point.yaw;
      const lift=boarding<liftTime?boarding/liftTime:1-Math.max(0,(journey-duration)/liftTime);
      altitude=10.45*T.MathUtils.smoothstep(lift,0,1);
    }
    return journey>=duration+liftTime;
  }
  const plotSites=new Set(),plotParks=new Map();
  connectPath(corePromenade,4);
  promenades.forEach(path=>connectPath(path,5.5));
  for(const id of ['tommyyipxyz','colateral','hey-quad','yiplabs','district-focus']){
    const site=streetBuildingFootprint({id});
    pavedRectangle(site.x,site.z,site.width+2.3,site.depth+3.2,.028);
  }
  const {tree,light}=dressDistrict({shape,box,cyl,orb,stone,teak,pavedRectangle,material,obstacles});
  flush();
  function addPlots(plots){
    for(const {slot,available,built} of plots){
      const {center}=memberLot({slot});
      if(!plotSites.has(slot)){
        plotSites.add(slot);
        pavedRectangle(center.x,center.z,plotWidth,plotWidth,.032);
        const park=new T.Group();scene.add(park);
        const barriers=[];
        park.userData.barriers=barriers;
        const parkBarrier=(x,z,w,d)=>barriers.push([x-w/2,x+w/2,z-d/2,z+d/2]);
        for(const side of [-1,1]){
          box(slot%3===1?'#93ab73':'#8aa277',center.x+side*5.1,.19,center.z-2.25,4.3,.34,10.3);
          tree(center.x+side*5.3,center.z-4.8,(slot+side)%3===0,.85);
          parkBarrier(center.x+side*5.1,center.z-2.25,4.3,10.3);
          parkBarrier(center.x+side*2.2,center.z+2.6,1.58,.64);
          orb('#c88896',center.x+side*5.5,.55,center.z+1.35,1.22,.43,.69);
          box(teak,center.x+side*2.2,.22,center.z+2.6,1.58,.44,.64);
        }
        if(slot%3===0){
          parkBarrier(center.x,center.z-1.7,3.44,3.44);
          cyl('#dcc19d',center.x,.31,center.z-1.7,1.72,.6);
          cyl('#80c8ca',center.x,.61,center.z-1.7,1.43,.07);
          cyl('#d0eddf',center.x,.78,center.z-1.7,.085,.43);
        }else if(slot%3===1){
          parkBarrier(center.x,center.z-1.7,2.6,3.9);
          box('#679077',center.x,.33,center.z-1.7,2.6,.62,3.9);
          for(const n of [-1,0,1])orb(n%2?'#ce929f':'#dfb777',center.x+n*.77,.75,center.z-1.7,.52,.3,1.35);
        }else{
          for(const side of [-1,1])for(const z of [-3.2,-.35]){
            parkBarrier(center.x+side*1.65,center.z+z,.15,.15);
            box('#7e6250',center.x+side*1.65,1.3,center.z+z,.15,2.6,.15);
          }
          for(let i=-2;i<=2;i++)box('#b78560',center.x+i*.7,2.65,center.z-1.8,.12,.16,3.4);
        }
        light(center.x+6.65,center.z+5.86);
        parkBarrier(center.x+6.65,center.z+5.86,.46,.46);
        flush(park);plotParks.set(slot,park);collisionIndex=null;
        front=Math.max(front,center.z+10);
        if(slot>0){
          const marker=sign('Plot '+plotLabel(slot),'#163a4c','#aaffed',center.x,1.13,center.z+plotWidth/2-1.05,4,.85);
          plotMarkers.set(slot,marker);
          plotDoors.set(slot,{x:center.x,z:center.z+plotWidth/2+1});
        }
      }
      const park=plotParks.get(slot);
      if(park && built!==undefined && park.visible!==!built){park.visible=!built;collisionIndex=null}
      const marker=plotMarkers.get(slot);
      if(marker && available!==undefined)marker.visible=available&&!built;
    }
  }
  const towerPane=new T.MeshStandardMaterial({color:'#537f90',metalness:.37,roughness:.24});
  function addTower(building,x,z,w,d,h){
    const {shape,floors,color}=building;
    const tiers=Math.min(floors,64);
    const floorHeight=floors<=64?1.25:(80+Math.log(floors/64)*13)/tiers;
    let width=w,depth=d;
    for(let floor=1;floor<tiers;floor++){
      const scale=floorWidth(shape,floor,tiers);
      width=w*scale;depth=d*scale;
      const base=h+.41+(floor-1)*floorHeight;
      box(towerPane,x,base+floorHeight/2,z,width,floorHeight,depth);
      box(color,x,base+.11,z,width+.25,.22,depth+.25);
      box(brass,x,base+.25,z,width+.16,.065,depth+.16);
      for(const side of [-1,1])for(const offset of [-.43,-.15,.15,.43]){
        box(color,x+width*offset,base+floorHeight/2,z+side*depth/2,.10,floorHeight,.12);
        box(color,x+side*width/2,base+floorHeight/2,z+depth*offset,.12,floorHeight,.10);
      }
    }
    const top=h+.41+(tiers-1)*floorHeight;
    box(brass,x,top,z,width+.17,.10,depth+.17);
    if(shape==='spire')cyl(brass,x,top+1.62,z-depth*.40,.065,3.2);
    return {top,roofWidth:width,roofDepth:depth};

  }
  function addRoom(room){
    const footprint=streetBuildingFootprint(room);
    roomRecords.set(room.id,room);
    if(pads.has(room.id))return;
    const core=plazaRooms.find(r=>r.id===room.id);
    if(core){
      pads.set(room.id,groundPoint(footprint.approach));
      if(room.edited)sign(room.name,'#173d31','#fff0d6',core.x+.25*Math.sin(core.angle),5.1,core.z+.25*Math.cos(core.angle),6,.64,core.angle);
      return;
    }
    const court=courtSite(room),lot=court?null:memberLot(room);
    const {x,z,width:w,depth:d}=footprint;
    if(lot && !plotSites.has(room.slot))addPlots([{slot:room.slot,available:false,built:true}]);
    if(court)layTrail(court.trail,material(court.tint),1.18);
    const group=new T.Group();group.name=room.id;scene.add(group);
    const initialChildren=scene.children.length,initialObstacles=obstacles.length;
    const color=room.building?.color||room.civicColor||({'jade-workshop':'#367365','skylight-gallery':'#d6bf96','coral-studio':'#ca6451','district-web':'#cb353c','district-voice':'#168a9f','district-focus':'#efac24'})[room.art] || '#437b76';
    const h=court?6.1:room.square?6.25:5.4,p=groundPoint(footprint.approach);
    let roofHeight=h;
    if(court)buildShowcaseLobby({group,room,x,z,width:w,depth:d,eave:h,box,cyl,orb,material,brass,stone,teak,obstacles});
    else box(stone,x,h/2,z-d/2,w,h,.22);
    const windowArt=studioWindows[room.art];
    const artworkWidth=w*.43,backWall=z-d/2;
    let studioTexture;
    if(windowArt&&!court){
      box(teak,x,h*.50,backWall+.14,artworkWidth+.16,h*.46+.16,.08);
      studioTexture=frontage(room.art+'.webp',x,h*.50,backWall+.20,artworkWidth,h*.46,windowArt);
    }
    if(!court)box(stone,x,h-.12,z,w+.18,.24,d+.23);
    if(lot && plotParks.has(room.slot))plotParks.get(room.slot).visible=false;
    const roof=room.building?addTower(room.building,x,z,w,d,h):{top:h+.40,roofWidth:w,roofDepth:d};
    if(!court){
      roofHeight=buildMemberStudio({room,x,z,w,d,h,...roof,color,box,shape,cyl,orb,brass,stone,teak,obstacles});
      if(room.building?.shape==='spire')roofHeight=Math.max(roofHeight,roof.top+3.23);
    }
    const frontZ=z+d/2;
    if(!court){
      const door=shopWindows(group,x,frontZ,w,h,box,brass,stone);
      obstacles.push([x-w/2,x-door,frontZ-.34,frontZ-.1],[x+door,x+w/2,frontZ-.34,frontZ-.1]);
      // Finish boards sit above the .09 m raised stone foundation.
      box(teak,x,.104,z,w-.32,.026,d-.2);
    }
    const chairFrame=material('#263a39'), chairSeat=material('#658278');
    for(const side of [-1,1]){
      const deskX=x+side*w*.32,deskZ=z-d*.06;
      box(teak,deskX,.86,deskZ,1.52,.13,.78);
      box(chairFrame,deskX,.45,deskZ,.25,.78,.51);
      buildChair(box,chairSeat,chairFrame,deskX,deskZ+.97,Math.PI);
      obstacles.push([deskX-.76,deskX+.76,deskZ-.39,deskZ+1.23]);
      box(brass,deskX,h-.17,deskZ,.14,.30,.14);
      box('#f6e4ba',deskX,h-.35,deskZ,1.64,.08,.16);
    }
    // Match the rooflines and street-level details visitors see on the illustrated map.
    if(court){
      roofHeight=buildShowcaseRoof({group,room,x,z,width:w,depth:d,eave:h,box,cyl,sign,material,brass,stone,teak});
    }else if(windowArt){
      // Use the same glazed lantern and brass roof joints seen around the central plaza.
      const lanternZ=z-1.28,lanternW=w*.68;
      box(stone,x,h+.28,lanternZ,lanternW+.36,.20,2.64);
      box(brass,x,h+.46,lanternZ,lanternW+.22,.18,2.53);
      box('#4c928d',x,h+.57,lanternZ,lanternW,.30,2.35);
      for(let i=0;i<=5;i++)box(brass,x+lanternW*(i/5-.5),h+.735,lanternZ,.055,.05,2.40);
      box(brass,x,h+.735,lanternZ,lanternW,.05,.055);
      studioFascia(group,room,x,frontZ,w,h+.22,brass,material(color),studioTexture);
      if(room.art==='district-focus'){
        for(let i=0;i<10;i++)box(i%2?'#fff4d6':'#d83630',x+(i-4.5),h-.78,frontZ+.65,.99,.13,1.3,.16);
      }
    }else{
      if(room.artUrl?.startsWith('/api/room-art/')){
        const poster=loader.load(room.artUrl);poster.colorSpace=T.SRGBColorSpace;
        const artMaterial=new T.MeshBasicMaterial({map:poster,alphaTest:.1});
        // The front print faces the plaza. The larger piece remains on the gallery's rear wall.
        for(const [px,pz,size] of [[x,z-d/2+.23,3.1],[x+3.13,frontZ-.21,2.35]]){
          box(brass,px,h*.49,pz,size,size,.12);
          box('#fff5df',px,h*.49,pz+.08,size-.13,size-.13,.06);
          const print=new T.Mesh(new T.PlaneGeometry(size-.28,size-.28),artMaterial);
          print.position.set(px,h*.49,pz+.13);group.add(print);
        }
      }
    }
    for(const side of [-1,1]){
      box(brass,x+side*(w/2-.15),h/2,frontZ,.13,h,.13);
    }
    if(windowArt){
      // Warm sill lights and planted brass pots frame the open shop entrance.
      box('#f5d798',x,h-.59,frontZ+.06,w-.4,.075,.12);
      for(const side of [-1,1]){
        const px=x+side*(w/2-.28),pz=frontZ-.08;
        cyl(stone,px,.34,pz,.34,.64);
        cyl(brass,px,.66,pz,.36,.08);
        for(let i=0;i<7;i++){
          const a=i*2.4;
          shape(smallOrb,material(i%2?'#46734b':'#76904c'),px+Math.cos(a)*.14,.91+i%3*.1,pz+Math.sin(a)*.14,.105,.34,.09,Math.sin(a)*.5,0,Math.cos(a)*.5);
        }
      }
    }
    if(!court){
      const glazing=material('#366e71');
      for(const offset of [-3,3]){
        box(brass,x+offset,2.3,z-d/2-.14,2.5,2.4,.1);
        box(glazing,x+offset,2.3,z-d/2-.21,2.33,2.21,.08);
      }
    }
    box(color,x,1.44,z-d/2-.16,1.6,2.86,.15);
    box(brass,x+.51,1.36,z-d/2-.27,.08,.55,.06);
    if(!court){
      const title=room.signText||room.creatorHandle||room.name;
      const enamel=room.creatorHandle?'#173d31':color;
      box(brass,x,h+.02,frontZ+.79,w*.85,1.04,.24);
      box(enamel,x,h+.02,frontZ+.93,w*.85-.10,.93,.07);
      sign(title,enamel,'#fff0d6',x,h+.02,frontZ+.98,w*.84,.82);
    }
    if(!court)obstacles.push([x-w/2,x+w/2,z-d/2-.12,z-d/2+.12]);

    interiors.push({id:room.id,x,z,w,d,h,roofHeight,angle:footprint.angle,cos:Math.cos(footprint.angle),sin:Math.sin(footprint.angle)});pads.set(room.id,p);
    left=Math.min(left,x-8);rightBound=Math.max(rightBound,x+8);back=Math.min(back,z-8);front=Math.max(front,z+8);
    const groundScale=Math.max(1,(-left+64)/900,(rightBound+64)/900,(-back+64)/900,(front+64)/900);
    if(ground.scale.x!==groundScale){
      ground.scale.setScalar(groundScale);alignPaving(groundScale*groundSize);
    }
    group.add(...scene.children.slice(initialChildren));flush(group);
    if(court){
      // These south-bank studios share a north-facing frontage and a centered footprint.
      group.rotation.y=Math.PI;group.position.set(2*x,0,2*z);
      for(const bounds of obstacles.slice(initialObstacles)){
        const [l,r,b,f]=bounds;
        bounds.splice(0,4,2*x-r,2*x-l,2*z-f,2*z-b);
      }
    }
    publishedBuildings.push({group,colliders:obstacles.slice(initialObstacles)});
    collisionIndex=null;
  }
  const voteTowers=new Map();
  const tierGlass=new T.MeshStandardMaterial({color:'#408784',roughness:.28});
  const tierBand=new T.MeshStandardMaterial({color:'#f4ce85',metalness:.45});
  const tierBox=new T.BoxGeometry(1,1,1);
  function setVoteTowers(votes){
    for(const [id,room] of roomRecords){
      const extra=(votes[id]?.tiles??1)-1;
      const roof=interiors.find(site=>site.id===id);
      if(!roof)continue;
      const base=roof.roofHeight||roof.h||7;
      const existing=voteTowers.get(id);
      if(existing?.userData.extra===extra && existing.position.y===base)continue;
      if(existing){
        scene.remove(existing);
        existing.traverse(part=>{if(part.isInstancedMesh)part.dispose()});
        voteTowers.delete(id);
      }
      if(extra<=0)continue;
      const footprint=streetBuildingFootprint(room);
      const group=new T.Group();
      group.position.set(footprint.x,base,footprint.z);
      group.rotation.y=footprint.angle;
      const count=Math.min(64,extra);
      const height=extra<=64?2:2+Math.log(extra/64);
      const walls=new T.InstancedMesh(tierBox,tierGlass,count);
      const bands=new T.InstancedMesh(tierBox,tierBand,count);
      const m=new T.Matrix4(),w=footprint.width*.65,d=footprint.depth*.65;
      for(let i=0;i<count;i++){
        walls.setMatrixAt(i,m.makeScale(w,height,d).setPosition(0,(i+.5)*height,0));
        bands.setMatrixAt(i,m.makeScale(w+.15,.16,d+.15).setPosition(0,(i+1)*height,0));
      }
      group.userData.extra=extra;group.add(walls,bands);scene.add(group);voteTowers.set(id,group);
    }
  }
  function refreshRoom(room){
    const index=publishedBuildings.findIndex(building=>building.group.name===room.id);
    if(index<0){addRoom(room);return}
    const [previous]=publishedBuildings.splice(index,1);
    scene.remove(previous.group);
    for(const collider of previous.colliders){
      const i=obstacles.indexOf(collider);
      if(i>=0)obstacles.splice(i,1);
    }
    const interiorIndex=interiors.findIndex(site=>site.id===room.id);
    if(interiorIndex>=0)interiors.splice(interiorIndex,1);
    pads.delete(room.id);
    addRoom(room);
  }
  flush();
  function streetObstacles(){
    if(!collisionIndex){
      const parkBarriers=[];
      for(const park of plotParks.values())if(park.visible)parkBarriers.push(...park.userData.barriers);
      collisionIndex=indexStreetObstacles(obstacles.concat(parkBarriers));
    }
    return collisionIndex;
  }
  function blocked(x,z){return streetObstacles()(x,z)}
  function walkPath(goal){
    return streetRoute(position,goal,{left,right:rightBound,back,front},streetObstacles()).map(groundPoint);
  }
  function cancelWalk(){
    clickGoal=null;waypoints=[];walkDestination=null;arrivalHeading=null;
  }
  function followWalk(goal,id=null){
    if(!goal||mode!=='walk'||ride)return false;
    const route=walkPath(goal);
    if(!route.length)return false;
    trip=null;waypoints=route;clickGoal=waypoints.shift();walkDestination=id;arrivalHeading=null;
    return true;
  }
  function interior(){return interiors.find(r=>r.contains?r.contains(position.x,position.z):Math.abs(position.x-r.x)<r.w/2 && Math.abs(position.z-r.z)<r.d/2)}
  function nearest(){
    const inside=interior();if(inside)return inside.id;
    const venue=venueSites.find(site=>site.entrance.distanceToSquared(position)<11.56);
    if(venue)return venue.id;
    for(const site of interiors){
      if(!roomRecords.has(site.id))continue;
      const dx=position.x-site.x,dz=position.z-site.z;
      const cos=site.cos??1,sin=site.sin??0;
      const across=dx*cos-dz*sin;
      const outside=dx*sin+dz*cos-(site.contains?0:site.d/2);
      if(Math.abs(across)<Math.min(2.4,site.w/3)&&outside>=0&&outside<2.8)return site.id;
    }
    let id=null,best=4;for(const [key,p] of pads){const d=Math.hypot(position.x-p.x,position.z-p.z);if(d<best){best=d;id=key}}return id;
  }
  const heading=(dx,dz)=>Math.atan2(-dx,-dz);
  function face(a,blend=1){yaw+=Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw))*blend}
  function cameraClearance(x,z){
    const dx=x-position.x,dz=z-position.z,distance=Math.hypot(dx,dz);
    const count=Math.max(1,Math.ceil(distance/.28));
    for(let i=1;i<=count;i++){
      const t=i/count;
      if(blocked(position.x+dx*t,position.z+dz*t))return Math.max(.02,(i-1)/count-.21/Math.max(1,distance));
    }
    return 1;
  }
  function railInSight(eye,door){
    const steps=Math.ceil(Math.hypot(eye.x-door.x,eye.z-door.z));
    for(let i=0;i<steps;i++){
      const t=i/steps,x=T.MathUtils.lerp(eye.x,door.x,t),z=T.MathUtils.lerp(eye.z,door.z,t);
      const radial=Math.hypot(x/railRadius,(z-railCenterZ)/railDepth);
      if(Math.abs(radial-1)*Math.min(railRadius,railDepth)<1.8)return true;
      if(stations.some(p=>Math.abs(x-p.x)<4&&Math.abs(z-p.z)<4))return true;
    }
    return false;
  }
  function frameStreetDoor(id){
    const site=interiors.find(r=>r.id===id);
    if(!site)return;
    const angle=site.angle??0,cos=Math.cos(angle),sin=Math.sin(angle);
    const core=plazaRooms.includes(site)?site:{...site,cos,sin,x:site.x+sin*site.d/2,z:site.z+cos*site.d/2};
    const portrait=canvas.clientWidth<canvas.clientHeight;
    // Meeting Tower's marquee projects over the south side of this small court.
    // Keep portrait arrivals on the hall's own apron, where its full sign is visible.
    const narrowCourt=portrait&&id==='blockchain';
    const fullDistance=narrowCourt?6.8:T.MathUtils.clamp(site.w*(portrait?1.13:.84),11,24);
    const street=streetObstacles();
    let best=-Infinity;
    for(const offset of [0,-.23,.23,-.46,.46,-.69,.69,-.92,.92]){
      const heading=angle+offset,c=Math.cos(heading),s=Math.sin(heading);
      for(const factor of [1,.77,.54,.37,.26]){
        const distance=fullDistance*factor;
        const eye={x:position.x+s*distance,z:position.z+c*distance};
        if(cameraClearance(eye.x,eye.z)<.998)continue;
        // Check a fan of sightlines across the actual face. A clear centre ray
        // can still put a rail pier over the name or a tree across the open lobby.
        let visibility=0;
        for(const fraction of [-.44,-.27,-.12,0,.12,.27,.44]){
          const lateral=fraction*site.w,standOff=1.6;
          const target={x:core.x+lateral*cos+standOff*sin,z:core.z-lateral*sin+standOff*cos};
          if(street.clear(eye,target))visibility+=Math.abs(fraction)<.2?2:1;
        }
        // The elevated railway allows walking beneath it. An arrival camera
        // also needs to see the roofline without looking through a station.
        const cutsThroughRail=railInSight(eye,core);
        // Leave room for the lens on both shoulders. A wide portrait framing can
        // otherwise see the back of the adjacent building around a clear centre ray.
        let lensRoom=0;
        for(const side of [-1,1]){
          const gap=portrait?2.1:1.3;
          if(street.clear(eye,{x:eye.x+side*c*gap,z:eye.z-side*s*gap}))lensRoom++;
        }
        const oblique=plazaRooms.includes(site)&&id!=='tribe-center'?.45:.18;
        const score=visibility+3*factor+2.4*lensRoom-4.0*Math.abs(Math.abs(offset)-oblique)-(cutsThroughRail?14:0);
        if(score>best){
          best=score;entranceView={id,core,anchor:position.clone(),angle:heading,distance,shoulder:0};
        }
      }
    }
    if(best===-Infinity)entranceView={id,core,anchor:position.clone(),angle,distance:fullDistance*.54,shoulder:0};
    yaw=entranceView.angle;pitch=0;ready=false;
  }
  // A clear chase position can still crop a wide facade on a narrow display.
  // Fit the rotated building envelope using the actual collision-limited camera pose.
  function entranceFrame(view){
    if(view.frame?.aspect===camera.aspect)return view.frame;
    const {core}=view,tanV=Math.tan(T.MathUtils.degToRad(camera.fov/2));
    const tanH=tanV*camera.aspect,corner=new T.Vector3(),bounds=new T.Box2();
    camera.updateMatrixWorld();
    for(const across of [-core.w/2,core.w/2])for(const depth of [-core.d,.6])for(const y of [0,Math.min(16,core.roofHeight)]){
      corner.set(core.x+across*core.cos+depth*core.sin,y,core.z-across*core.sin+depth*core.cos);
      corner.applyMatrix4(camera.matrixWorldInverse);
      if(corner.z<0)bounds.expandByPoint(new T.Vector2(corner.x/(-corner.z*tanH),corner.y/(-corner.z*tanV)));
    }
    if(bounds.isEmpty())return null;
    const size=bounds.getSize(new T.Vector2()),center=bounds.getCenter(new T.Vector2());
    const scale=Math.min(1,1.84/size.x,1.50/size.y);
    // Center the frontage horizontally and reserve lower-screen space for the entrance actions.
    view.frame={aspect:camera.aspect,scale,offsetX:center.x*scale/2,offsetY:(.18-center.y*scale)/2};
    return view.frame;
  }
  function setMode(next){
    studioEntry=null;studioBlend=0;entranceView=null;framed=next==='fly';
    hidePortfolioWall();
    if(ride){ride=null;hover.visible=false}
    trip=null;cancelWalk();mode=next;ready=false;
    setStreetZoom(streetZoom);
    renderer.shadowMap.needsUpdate=true;
    if(next==='fly'){altitude=Math.max(altitude,Math.min(69,Math.max(40,48*innerHeight/Math.max(1,innerWidth))),(interior()?.roofHeight||0)+2);ready=false}
    if(next==='walk'){
      if(blocked(position.x,position.z)||position.x<left||position.x>rightBound||position.z<back||position.z>front){
        const projected=worldToAtlas(position.x,position.z);
        setOverviewPosition(projected.x,projected.y);
      }
      altitude=0;
    }
  }
  function startTrip(kind){
    setMode(kind==='out'?'walk':'fly');framed=false;
    elapsed=0;pitch=0;emerging=0;trip=kind;
    if(kind==='out'){
      const route=walkPath(studioPad);
      if(!route.length||position.distanceTo(studioPad)<.15){trip=null;return false}
      guidedCurve=groundCurve(route);
      altitude=0;
    }else{
      const from=v(position.x,Math.max(0,altitude),position.z);
      guidedCurve=new T.CatmullRomCurve3([from,v(from.x,Math.max(28,from.y+2),from.z),
        v((from.x+arrival.x)/2,Math.max(31,from.y),(from.z+arrival.z)/2),
        v(arrival.x,9,arrival.z+6),arrival],false,'catmullrom',.12);
    }
    ready=false;
    return true;
  }
  function teleport(id){
    const pad=pads.get(id);if(!pad)return;
    position.copy(id==='tribe-center'?arrival:pad);setMode('walk');yaw=id==='tribe-center'?globeHeading:0;pitch=0;ready=false;
    if(id!=='tribe-center')frameStreetDoor(id);
    emerging=id==='tribe-center'?1.35:0;
  }
  function walkIntoVenue(id){
    if(ride||mode!=='walk')return false;
    const venue=venueSites.find(site=>site.id===id);
    const site=interiors.find(site=>site.id===id);
    if(!site)return false;
    const angle=site.angle??0;
    const anchor=venue?null:streetBuildingFootprint(roomRecords.get(id)||{id}).door;
    const distance=Math.min(3.4,site.d*.36);
    const goal=venue?.hall.centerAisle.clone()||v(anchor.x-distance*Math.sin(angle),0,anchor.z-distance*Math.cos(angle));
    // Stop slightly left of the lantern so the sculpture and its base remain
    // visible beside the visitor on both portrait and landscape displays.
    if(id==='tribe-center'){goal.x-=.95*Math.cos(angle);goal.z+=.95*Math.sin(angle)}
    // On a narrow display the arrival faces the espresso station. Its eye still
    // passes between the glazed door leaves on the way to the counter.
    const portrait=canvas.clientWidth<canvas.clientHeight;
    const narrowCafe=id==='cafe'&&portrait;
    if(narrowCafe){goal.x-=.52*Math.cos(angle);goal.z+=.52*Math.sin(angle)}
    // A portrait lens needs an aisle seat in the foreground to establish the
    // auditorium. Stop at the rear row, just left of the clear aisle's center.
    if(id==='arena'&&portrait){
      goal.x+=1.12*Math.sin(angle)-.5*Math.cos(angle);
      goal.z+=1.12*Math.cos(angle)+.5*Math.sin(angle);
    }
    // The wider foyer sightline includes a waiting chair and workstation beside
    // the directory, while the eye stays between the open door leaves.
    if(id==='registration'&&portrait){
      goal.x+=.62*Math.cos(angle)+1.52*Math.sin(angle);
      goal.z+=1.52*Math.cos(angle)-.62*Math.sin(angle);
    }
    if(id==='colateral'){
      // Stand to the right of the shared table. The sightline crosses its near
      // corner and both wall displays, with a clear return path to the doorway.
      const side=portrait ? .85 : 1.75,fore=portrait ? 1.48 : 1.44;
      goal.x+=side*Math.cos(angle)+fore*Math.sin(angle);
      goal.z+=fore*Math.cos(angle)-side*Math.sin(angle);
    }
    if(!followWalk(goal))return false;
    studioEntry=interiorCamera[id]?.shoulder&&portrait?goal.clone():null;
    const turns={'tribe-center':.25,cafe:narrowCafe?.18:-.085,arena:portrait?-.09:-.04,registration:portrait?-.14:.045,blockchain:portrait?-.105:.025,tommyyipxyz:portrait?.27:.30,colateral:portrait?.05:.37};
    arrivalHeading=angle+(turns[id]??(venue?-.56:.17));
    pitch=0;
    return true;
  }
  function walkToVenue(id){
    return followWalk(pads.get(id),id);
  }
  function groundCurve(points){
    const curve=new T.CurvePath();
    let previous=position.clone();
    for(const next of points){
      if(previous.distanceToSquared(next)>.000001)curve.add(new T.LineCurve3(previous,next));
      previous=next;
    }
    return curve;
  }
  function goToPlot(slot){
    const lot=memberLot({slot});
    if(!lot)return;
    position.set(lot.entrance.x,0,lot.entrance.z);
    setMode('walk');emerging=0;pitch=0;yaw=0;
  }
  function enterBuildingStreet(id){
    const room=roomRecords.get(id);
    if(!room){teleport(id);return}
    emerging=0;
    const approach=pads.get(id);
    position.copy(approach);
    setMode('walk');frameStreetDoor(id);
  }
  function setOverviewPosition(x,y){
    // Keep the exact map point whenever open, including floors inside an entrance.
    const mapped=atlasToWorld(x,y);
    const px=T.MathUtils.clamp(mapped.x,left,rightBound),pz=T.MathUtils.clamp(mapped.z,back,front);
    const available=(x,z)=>x>=left&&x<=rightBound&&z>=back&&z<=front&&!blocked(x,z);
    let landing=available(px,pz)?v(px,0,pz):null;
    const limit=Math.hypot(rightBound-left,front-back);
    for(let radius=.4;!landing&&radius<=limit+.4;radius+=.4){
      const count=Math.max(8,Math.ceil(2*Math.PI*radius/.4));
      for(let i=0;i<count;i++){
        const angle=i*2*Math.PI/count;
        const nx=px+Math.cos(angle)*radius,nz=pz+Math.sin(angle)*radius;
        if(available(nx,nz)){landing=v(nx,0,nz);break}
      }
    }
    if(landing)position.copy(landing);
    entranceView=null;trip=null;cancelWalk();altitude=0;ready=false;
  }
  function frameWall(){
    const {x,y,z,width,height,angle}=wallFocus;
    const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight),halfHeight=Math.max(height/2,width/(2*aspect))*1.09;
    if(wallCamera.top!==halfHeight||wallCamera.right!==halfHeight*aspect){
      Object.assign(wallCamera,{left:-halfHeight*aspect,right:halfHeight*aspect,top:halfHeight,bottom:-halfHeight});
      wallCamera.updateProjectionMatrix();
    }
    // Keep the host storefront in view behind the sign. Clip nearby shops in front of the camera.
    const bearing=angle+.10;
    wallCamera.position.set(x+Math.sin(bearing)*18,y+.95,z+Math.cos(bearing)*18);
    wallCamera.lookAt(x,y,z);wallCamera.updateMatrixWorld();
  }
  function showPortfolioWall(id){
    const room=roomRecords.get(id),site=interiors.find(r=>r.id===id);
    if(mode!=='walk'||!room||!site)return false;
    const angle=site.angle||0;
    const depth=site.contains?site.d-1:site.d/2-1;
    const target={x:site.x-depth*Math.sin(angle),z:site.z-depth*Math.cos(angle),angle};
    if(!wall){
      wall=createPortfolioWall(wallLayer);
      scene.add(wall.group);
      for(const light of scene.children)if(light.isLight)light.layers.enable(wallLayer);
    }
    wallFocus={...wall.show(room,target),id};
    frameWall();wall.group.updateWorldMatrix(true,true);return true;
  }
  function hidePortfolioWall(){
    if(!wallFocus)return;
    wall.hide();wallFocus=null;
  }
  function pickWallLink(clientX,clientY){
    if(mode!=='walk'||!wallFocus)return null;
    const r=canvas.getBoundingClientRect();
    if(!r.width||!r.height)return null;
    wallPointer.set((clientX-r.left)*2/r.width-1,1-(clientY-r.top)*2/r.height);
    if(Math.abs(wallPointer.x)>1||Math.abs(wallPointer.y)>1)return null;
    wallRay.setFromCamera(wallPointer,wallCamera);
    return wall.hit(wallRay);
  }
  function sizeWallRenderer(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w&&h&&(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio())))
      renderer.setSize(w,h,false);
  }
  const visitors=new Map();
  function syncVisitors(items){
    for(const [handle,node] of visitors){
      if(!items.some(item=>item.handle===handle)){
        const label=node.root.children.at(-1);
        label.material.map.dispose();label.material.dispose();
        node.dispose();visitors.delete(handle);
      }
    }
    for(const item of items){
      if(!visitors.has(item.handle)){
        const node=avatar(scene);
        node.root.scale.setScalar(.73);
        node.root.position.set(item.x,0,item.z);
        node.apply({name:item.handle,jacket:'#4fa9c6',skin:'#c68a65',hairStyle:'short',outfit:'jacket',gear:'none'});
        node.root.add(new T.Sprite(new T.SpriteMaterial({map:canvasMap(512,88,c=>{
          c.fillStyle='#17394b';c.fillRect(0,0,512,88);
          c.font='bold 54px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText('@'+item.handle,256,44,492);
        }),depthTest:true})));
        const label=node.root.children.at(-1);label.position.y=2.9;label.scale.set(2.8,.48,1);
        visitors.set(item.handle,node);
      }
      visitors.get(item.handle).destination=v(item.x,0,item.z);
    }
  }
  // Both physical monitors display one establishing shot from the actual lens.
  // Take it before binding the texture to either screen to avoid self-sampling.
  function photographStudio(){
    const target=new T.WebGLRenderTarget(448,252,{colorSpace:T.SRGBColorSpace});
    const shot=new T.PerspectiveCamera(19,16/9,.08,65);
    recordingRig.lens.getWorldPosition(shot.position);
    shot.lookAt(recordingRig.subject.getWorldPosition(new T.Vector3()));
    const previous=renderer.getRenderTarget(),clipping=renderer.localClippingEnabled;
    const people=[player.root,playerShade,...Array.from(visitors.values(),visitor=>visitor.root)];
    const visibility=people.map(person=>person.visible);
    try{
      people.forEach(person=>{person.visible=false});
      renderer.localClippingEnabled=false;
      renderer.setRenderTarget(target);
      renderer.render(scene,shot);
    }finally{
      renderer.setRenderTarget(previous);
      renderer.localClippingEnabled=clipping;
      people.forEach((person,i)=>{person.visible=visibility[i]});
    }
    shotMaterial.color.set(0xffffff);
    shotMaterial.map=target.texture;
    shotMaterial.needsUpdate=true;
  }
  function update(dt,time,input){
    if(wallFocus){
      sizeWallRenderer();frameWall();renderer.localClippingEnabled=false;
      // Render the room first so foreground furniture cannot cover an interactive plaque.
      wallCamera.layers.set(0);renderer.render(scene,wallCamera);
      const backdrop=scene.background;
      scene.background=null;renderer.autoClear=false;renderer.clearDepth();
      wallCamera.layers.set(wallLayer);renderer.render(scene,wallCamera);
      renderer.autoClear=true;scene.background=backdrop;
      return {near:wallFocus.id,placeName:roomRecords.get(wallFocus.id).name,height:0,finished:null,trip:null,heading:yaw,walkDestination:null,routePoints:[],stationId:null};
    }
    const oldX=position.x,oldZ=position.z;
    const {dx,dy,lift}=input,moving=!!(dx||dy);let finished=null;
    if(moving||lift){trip=null;framed=false;cancelWalk()}
    emerging=Math.max(0,emerging-dt);
    if(ride){
      ride.elapsed+=dt;
      let arrived;
      if(ride.kind==='rail')arrived=updateRail(dt);
      else{
        const t=Math.min(1,ride.elapsed/ride.duration),direction=moveOnCurve(ride.route,t);
        if(Math.hypot(direction.x,direction.z)>.12)face(heading(direction.x,direction.z),Math.min(1,dt*6));
        arrived=t===1;
      }
      if(arrived){finished=ride.kind;stopRide()}
    }else if(trip){
      elapsed+=dt;
      const outbound=trip==='out',curve=guidedCurve;
      const t=Math.min(elapsed/(curve.getLength()/(outbound?4.6:12)),1);
      const p=curve.getPointAt(t),tangent=curve.getTangentAt(t);
      position.set(p.x,0,p.z);altitude=p.y;
      let angle=heading(tangent.x,tangent.z);
      if(!outbound&&t>=.16)angle=heading(centerPad.x-p.x,centerPad.z-p.z);
      face(angle,Math.min(1,dt*4));
      if(t===1){finished=trip;trip=null;if(!outbound){mode='walk';altitude=0;yaw=globeHeading}}
    }else{
      forward.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(Math.cos(yaw),0,-Math.sin(yaw));
      const delta=forward.clone().multiplyScalar(-dy).addScaledVector(right,dx);
      const speed=mode==='fly'?13:walkDestination?4.6:2.1;
      if(clickGoal){
        const distance=position.distanceTo(clickGoal);
        delta.copy(clickGoal).sub(position);
        if(distance>0)delta.multiplyScalar(Math.min(1,dt*speed/distance));
        if(arrivalHeading!==null)face(arrivalHeading,1-Math.exp(-dt*1.8));
        else if(walkDestination&&distance>.12)face(heading(delta.x,delta.z),1-Math.exp(-dt*5));
      }else delta.multiplyScalar(Math.min(1,1/(delta.length()||1))*dt*speed);
      const margin=mode==='fly'?8:0;
      const nx=T.MathUtils.clamp(position.x+delta.x,left-margin,rightBound+margin),nz=T.MathUtils.clamp(position.z+delta.z,back-margin,front+margin);
      if(clickGoal){
        if(mode==='fly'||!blocked(nx,nz)){
          position.x=nx;position.z=nz;
          if(position.distanceToSquared(clickGoal)<.000001){
            clickGoal=waypoints.shift()||null;
            if(!clickGoal){
              if(walkDestination){yaw=interiors.find(site=>site.id===walkDestination)?.angle||0;frameStreetDoor(walkDestination)}
              walkDestination=null;arrivalHeading=null;
            }
          }
        }else cancelWalk();
      }else{
        if(mode==='fly'||!blocked(nx,position.z))position.x=nx;
        if(mode==='fly'||!blocked(position.x,nz))position.z=nz;
      }
      if(mode==='fly')altitude=T.MathUtils.clamp(altitude+lift*dt*9,(interior()?.roofHeight||0)+2,74);
    }
    if(ride?.kind!=='rail')railOffset=(railOffset+dt*13)%railLength;
    for(const [index,car] of trainCars.entries()){
      const point=railPoint(railOffset-index*6.44);
      car.position.set(point.x,9.75,point.z);car.rotation.y=point.yaw;
    }
    hover.visible=ride?.kind==='hover';
    if(hover.visible){hover.position.set(position.x,altitude-.15,position.z);hover.rotation.y=yaw}
    forward.set(-Math.sin(yaw),0,-Math.cos(yaw));
    const tread=mode==='walk'&&!ride?walkingFloor(position.x,position.z):0;
    player.root.position.set(position.x,tread+altitude+(input.jumpHeight||0)+Math.sin(emerging/1.35*Math.PI)*1.7,position.z);player.root.rotation.y=yaw+Math.PI;
    playerShade.position.set(position.x+.19,tread?tread+.015:.12,position.z+.14);playerShade.visible=altitude<2;
    activePlot=null;
    if(mode==='walk'&&!ride)for(const [slot,door] of plotDoors){
      if(plotMarkers.get(slot)?.visible&&Math.hypot(position.x-door.x,position.z-door.z)<4)activePlot=slot;
    }
    const walked=Math.hypot(position.x-oldX,position.z-oldZ);
    if(mode==='walk'&&walked>.0001)player.root.rotation.y=Math.atan2(position.x-oldX,position.z-oldZ);
    player.animate(time,walked>.0001,mode==='fly',walked/(.73*1.46));
    const air=mode==='fly'||(ride&&altitude>.15),airBlend=Math.min(1,altitude/10);
    const room=interior(),hall=Boolean(room?.centerAisle),showcase=room&&plazaRooms.includes(room);
    const plazaBlend=1-T.MathUtils.smoothstep(Math.hypot(position.x,position.z),12,20);
    if(entranceView&&(air||room||position.distanceTo(entranceView.anchor)>4))entranceView=null;
    const arrivalBlend=entranceView?1-T.MathUtils.smoothstep(position.distanceTo(entranceView.anchor),.6,4):0;
    const rig=interiorCamera[room?.id],portrait=canvas.clientWidth<canvas.clientHeight;
    const workroom=studioEntry&&rig?.shoulder&&portrait;
    const entryWeight=workroom?1-T.MathUtils.smoothstep(position.distanceTo(studioEntry),.65,3.0):0;
    if(workroom&&!entryWeight)studioEntry=null;
    studioBlend=rig?.shoulder&&portrait?T.MathUtils.damp(studioBlend,entryWeight,8,dt):0;
    const chase=rig?(portrait?rig.portrait:rig.landscape):hall?4.6:showcase?5.4:room?3.9:T.MathUtils.lerp(9-3.2*plazaBlend,entranceView?.distance||9,arrivalBlend);
    const nearbyHall=venueSites.find(site=>Math.abs(site.x-position.x)<site.width*.65
      && Math.abs(site.z-position.z)<site.depth*.65+4);
    if(nearbyHall){
      lobbyLight.position.set(nearbyHall.x,4.7,nearbyHall.z+1.1);
      lobbyLight.intensity=64;
    }else lobbyLight.intensity=0;
    const flightDistance=4+airBlend*4+altitude*.78;
    desired.copy(position).addScaledVector(forward,-(air?flightDistance:chase));
    desired.y=tread+altitude+(air?5:rig?rig.eye:hall?3.75:showcase?3.10:room?2.38:4.05-.35*plazaBlend);
    focus.copy(position).addScaledVector(forward,air?-1.7*airBlend:hall?5.8:8-5.4*arrivalBlend);
    focus.y=air?altitude*.09+pitch:tread+(rig?rig.focus:hall?1.15:showcase?1.95:room?2.65:2.65-.7*plazaBlend+2.25*arrivalBlend)+pitch;
    if(arrivalBlend>0&&!raised){
      const site=entranceView.core;
      const focalHeight=Math.min(site.roofHeight,14);
      desired.y=T.MathUtils.lerp(desired.y,Math.min(7.8,3.2+focalHeight*.28),arrivalBlend);
      focus.lerp(v(site.x-site.sin*site.d*.22,focalHeight*.47,site.z-site.cos*site.d*.22),arrivalBlend);
    }
    if(raised&&!air&&!room){
      const site=entranceView?.core;
      const aspect=canvas.clientWidth/canvas.clientHeight;
      const center=entranceView?.id==='tribe-center';
      const elevation=Math.PI*(center?.154:.166),oblique=center?.18:.53;
      const side=site&&(entranceView.angle-site.angle)>0?1:-1;
      const angle=site?site.angle+side*oblique:(trip==='out'?0:yaw-.19);
      const offset=v(Math.sin(angle),0,Math.cos(angle));
      focus.copy(position).addScaledVector(offset,-7.5);
      let width=Math.max(50,aspect*33),distance=48;
      if(site){
        const h=site.roofHeight||10;
        const across=site.w*Math.cos(oblique)+site.d*Math.sin(oblique);
        const deep=site.d*Math.cos(oblique)+site.w*Math.sin(oblique);
        const tall=h*Math.cos(elevation)+deep*Math.sin(elevation);
        const buildingWidth=Math.max(across*1.18,tall*aspect*1.24);
        width=T.MathUtils.lerp(width,buildingWidth,arrivalBlend);
        distance=T.MathUtils.lerp(distance,deep*.63+h*.38+2,arrivalBlend);
        focus.lerp(v(site.x-site.sin*site.d*.45,h*.46,site.z-site.cos*site.d*.45),arrivalBlend);
      }
      plazaCamera.left=-width/2;plazaCamera.right=width/2;
      plazaCamera.top=width/(2*aspect);plazaCamera.bottom=-plazaCamera.top;
      plazaCamera.updateProjectionMatrix();
      // At a tall aspect ratio the bottom of the orthographic frame can extend
      // behind the eye. Back up along the same sightline until the paving fills it.
      const halfHeight=plazaCamera.top/plazaCamera.zoom;
      distance=Math.max(distance,(halfHeight*Math.cos(elevation)+1-focus.y)/Math.tan(elevation));
      desired.copy(focus).addScaledVector(offset,distance);
      desired.y=focus.y+distance*Math.tan(elevation);
    }else if(!air){
      if(!room){
        const shoulder=v(Math.cos(yaw),0,-Math.sin(yaw));
        desired.addScaledVector(shoulder,T.MathUtils.lerp(1.35-.85*plazaBlend,entranceView?.shoulder||0,arrivalBlend));
        focus.addScaledVector(shoulder,.62-.34*plazaBlend);
      }
      if(studioBlend){
        // Frame the equipment across the visitor's left shoulder. As the visitor
        // leaves the entrance, ease back into the ordinary indoor follow camera.
        desired.addScaledVector(right,rig.shoulder*studioBlend);
        focus.addScaledVector(right,rig.shoulder*studioBlend);
      }
      if(room?.id==='cafe')desired.addScaledVector(right,-.65);
      if(room?.id==='blockchain')desired.addScaledVector(right,portrait?.12:-.62);
      // Test the final shoulder position as well as the line behind the character.
      const eye=v(position.x,2.15+tread,position.z);
      const clearance=cameraClearance(desired.x,desired.z);
      if(clearance<1)desired.lerpVectors(eye,desired,clearance);
    }
    const nextCamera=raised&&!air&&!room?plazaCamera:camera;
    if(nextCamera!==activeCamera)ready=false;
    activeCamera=nextCamera;
    if(framed){
      atlasView.fit(canvas.clientWidth,canvas.clientHeight,atlasZoom);
      activeCamera=atlasView.camera;
    }else{
      activeCamera.position.lerp(desired,ready?1-Math.exp(-dt*9):1);
      activeCamera.lookAt(focus);
    }
    ready=true;
    // Keep the sightline clear when the chase camera pulls inside the avatar.
    player.root.visible=!framed&&(activeCamera!==camera||Math.hypot(camera.position.x-position.x,camera.position.z-position.z)>1.35);
    animateCrowd(reduceMotion.matches?0:dt,position,air);
    for(const node of visitors.values()){
      const distance=Math.hypot(node.root.position.x-node.destination.x,node.root.position.z-node.destination.z);
      if(distance>.04){
        node.root.rotation.y=Math.atan2(node.destination.x-node.root.position.x,node.destination.z-node.root.position.z);
        node.root.position.lerp(node.destination,Math.min(1,dt*5));
      }
      node.root.position.y=walkingFloor(node.root.position.x,node.root.position.z);
      node.animate(time,distance>.04,false,Math.min(1,distance));
    }
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(camera.aspect!==w/h||canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio())){
      renderer.setSize(w,h,false);camera.aspect=w/h;
      camera.fov=T.MathUtils.lerp(78,61,T.MathUtils.smoothstep(camera.aspect,.47,.94));camera.updateProjectionMatrix();
    }
    const frame=arrivalBlend>0&&entranceView.core&&activeCamera===camera?entranceFrame(entranceView):null;
    const galleryLens=rig?.shoulder?T.MathUtils.lerp(1,rig.portraitZoom,studioBlend):portrait?(rig?.portraitZoom??1):1;
    const zoom=mode==='walk'?streetZoom*galleryLens*T.MathUtils.lerp(1,frame?.scale??1,arrivalBlend):1;
    if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
    if(frame){
      const offsetX=frame.offsetX*w*arrivalBlend,offsetY=frame.offsetY*h*arrivalBlend;
      const old=camera.view;
      if(!old?.enabled||old.width!==w||old.height!==h||old.offsetX!==offsetX||old.offsetY!==offsetY)
        camera.setViewOffset(w,h,offsetX,offsetY,w,h);
    }else if(camera.view?.enabled)camera.clearViewOffset();
    // Retain contact shadows at street scale as the visitor crosses the outer districts.
    const shadowX=Math.round(position.x/28)*28,shadowZ=Math.round((position.z+6)/28)*28-6;
    if(sun.target.position.x!==shadowX||sun.target.position.z!==shadowZ){
      sun.target.position.set(shadowX,0,shadowZ);
      sun.position.set(shadowX-39,46,shadowZ+28);
      renderer.shadowMap.needsUpdate=true;
    }
    renderer.localClippingEnabled=activeCamera===plazaCamera&&!!entranceView;
    if(renderer.localClippingEnabled){
      const site=entranceView.core;
      frontagePlane.normal.set(-site.sin,0,-site.cos);
      frontagePlane.constant=site.x*site.sin+site.z*site.cos+.22;
    }
    if(framed)scene.fog=null;
    if(texturesReady){
      if(!shotMaterial.map&&position.distanceToSquared(studioPad)<25*25)photographStudio();
      renderer.render(scene,activeCamera);
    }
    if(framed)scene.fog=streetFog;
    const streetAddress=mode==='walk'&&!ride?nearest():null;
    return {framed,heading:yaw,walkDestination,routePoints:walkDestination?[clickGoal,...waypoints]:[],
      stationId:mode==='walk'&&!ride?stations.find(stop=>Math.hypot(position.x-stop.x,position.z-stop.z)<4)?.id:null,
      near:streetAddress,showcaseDoor:!room&&roomRecords.has(streetAddress),placeName:room?.name,height:altitude,finished,trip:ride?.kind??trip,rideTo:ride?.venue.name,boarding:ride?.kind==='rail'&&ride.elapsed<ride.approachTime,activePlot,insideVenue:room?.centerAisle ? room.id : null};
  }
  return {update,setMode,setStreetZoom,startTrip,teleport,walkIntoVenue,walkToVenue,goToPlot,enterBuildingStreet,setOverviewPosition,addRoom,refreshRoom,setVoteTowers,addPlots,syncVisitors,startRide,stopRide,location:()=>({x:position.x,z:position.z}),apply:player.apply,setRaised(value){raised=value},
    setAtlasZoom(value){atlasZoom=value},
    setFramed(value){framed=mode==='fly'&&value;ready=false},
    showPortfolioWall,hidePortfolioWall,pickWallLink,
    overviewPosition(){
      return {...worldToAtlas(position.x,position.z),near:nearest()};
    },
    cancel(){trip=null;cancelWalk()},
    look(dx,dy){studioEntry=null;entranceView=null;framed=false;trip=null;arrivalHeading=null;yaw-=dx*.005;pitch=T.MathUtils.clamp(pitch+dy*.024,-5,5)},
    click(x,y){
      const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),activeCamera);
      if(framed){
        const box=new T.Box3(),hit=new T.Vector3(),localRay=new T.Ray(),up=new T.Vector3(0,1,0);
        let selected=null,best=Infinity;
        for(const site of interiors){
          const venue=venueSites.find(v=>v.id===site.id);
          const footprint=venue??streetBuildingFootprint(roomRecords.get(site.id)||{id:site.id});
          const {x,z,width,depth}=footprint;
          localRay.copy(ray.ray);
          localRay.origin.sub(v(x,0,z)).applyAxisAngle(up,-footprint.angle);
          localRay.direction.applyAxisAngle(up,-footprint.angle);
          box.min.set(-width/2,0,-depth/2);
          box.max.set(width/2,site.roofHeight||8,depth/2);
          if(localRay.intersectBox(box,hit)){
            const d=hit.distanceToSquared(localRay.origin);
            if(d<best){best=d;selected=site.id}
          }
        }
        if(selected)return {destination:selected};
        const point=ray.ray.intersectPlane(new T.Plane(v(0,1,0),0),hit);
        return point?{landing:worldToAtlas(point.x,point.z)}:null;
      }
      if(mode==='walk'&&!ride){
        const hall=interior(),screen=hall?.walletScreen;
        const target=screen&&ray.intersectObject(screen,false)[0];
        if(target){
          ray.far=target.distance;
          const covers=ray.intersectObject(hall.group,true).some(({object,distance})=>
            object!==screen&&!object.material?.transparent&&distance<target.distance-.015);
          const avatarInFront=player.root.visible&&ray.intersectObject(player.root,true).some(({object,distance})=>
            object.visible&&distance<target.distance-.015);
          if(!covers&&!avatarInFront)return {href:hall.href};
          ray.far=Infinity;
        }
      }
      if(mode==='walk'&&!ride&&Math.hypot(position.x,position.z)<17){
        if(ray.intersectObject(newsSign,false).length)return {news:true};
      }
      const hit=ray.ray.intersectPlane(new T.Plane(v(0,1,0),0),new T.Vector3());
      if(hit){
        if(mode==='walk'&&!ride&&activePlot){
          const door=plotDoors.get(activePlot);
          if(Math.hypot(hit.x-door.x,hit.z-door.z)<8)return {href:'/registration?plot='+activePlot};
        }
        if(!ride){trip=null;cancelWalk();waypoints=mode==='walk'?walkPath(hit):[hit];clickGoal=waypoints.shift()||null}
      }
      return null;
    }};
}
