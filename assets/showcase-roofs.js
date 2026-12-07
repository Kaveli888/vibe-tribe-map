import * as T from '/three/three.module.js';
import {buildChair} from './civic-interiors.js';

const canopyGlass=new T.MeshPhysicalMaterial({
  color:'#319fc6',roughness:.15,metalness:.24,clearcoat:.80,side:T.DoubleSide,
  transparent:true,opacity:.67,depthWrite:false
});
const litTrim=new T.MeshStandardMaterial({color:'#fff1ba',emissive:'#ffad4e',emissiveIntensity:.7,roughness:.48});

// The painted corner shops have distinct roof structures visible from all four elevations.
export function buildShowcaseRoof({group,room,x,z,width,depth,eave,box,cyl,sign,material,brass,stone,teak}){
  const quad=room.id==='hey-quad',redStudio=room.id==='yiplabs',clockHall=!quad&&!redStudio;
  const enamel=material(quad?'#146767':redStudio?'#85263e':'#9b3f2f');
  const front=z+depth/2;
  const crestZ=z-depth*.12;
  const yBase=eave+.45;
  function add(geometry,finish,px,py,pz){
    const mesh=new T.Mesh(geometry,finish);
    mesh.position.set(px,py,pz);mesh.castShadow=!finish.transparent;mesh.receiveShadow=true;group.add(mesh);
    return mesh;
  }
  function spar(ax,ay,az,bx,by,bz,size,finish=brass){
    const a=new T.Vector3(ax,ay,az),b=new T.Vector3(bx,by,bz),delta=b.clone().sub(a);
    const rotation=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP,delta.clone().normalize()));
    const mid=a.lerp(b,.5);
    box(finish,mid.x,mid.y,mid.z,size,delta.length(),size,rotation.x,rotation.y,rotation.z);
  }
  if(redStudio){
    const studio=studioMonitor(width,depth,10.3,'code');
    studio.position.set(x,yBase,z+depth*.40);group.add(studio);
  }else{
    const radius=width*(quad?.315:.245),rise=quad?3.3:2.4;
    const widthZ=depth*(quad?.65:.49);
    const deckY=yBase+(quad?2.45:1.86);
    if(clockHall){
      const cladding=new T.MeshPhysicalMaterial({color:'#852539',metalness:.34,roughness:.33,clearcoat:.62});
      // The skylight sits on the narrow upper step of a broad, curved metal roof.
      const sections=[[1,0],[1,.26],[.975,.36],[.949,.48],[.909,.68],[.850,.89],[.772,1.20],[.693,1.44],[.63,1.61],[.60,1.74],[0,1.74]];
      const shellShape=sections.map(([r,y])=>new T.Vector2(r,y));
      const shell=add(new T.LatheGeometry(shellShape,64),cladding,x,yBase,crestZ);
      const rx=width*.473,rz=depth*.472;
      shell.scale.set(rx,1,rz);
      for(const [r,h] of [[1,.15],[.943,.50],[.604,1.72]]){
        const trim=add(new T.TorusGeometry(1,.009,6,64),brass,x,yBase+h,crestZ);
        trim.rotation.x=Math.PI/2;trim.scale.set(rx*r,rz*r,3.8);
      }
    }else cyl(canopyGlass,x,yBase+(deckY-yBase)/2,crestZ,radius+.24,deckY-yBase,widthZ*.55);
    if(quad){
      cyl(enamel,x,yBase+.26,crestZ,radius+.27,.51,widthZ*.56);
      cyl(brass,x,yBase+.56,crestZ,radius+.28,.075,widthZ*.565);
      for(let i=0;i<20;i++){
        const a=i*2*Math.PI/20;
        cyl(brass,x+(radius+.25)*Math.cos(a),(yBase+deckY)/2,crestZ+widthZ*.55*Math.sin(a),.064,deckY-yBase);
      }
    }
    cyl(brass,x,deckY,crestZ,radius+.34,.17,widthZ*.57);
    const archPoints=[];
    for(let i=0;i<=16;i++){
      const theta=i*Math.PI/16;
      archPoints.push([x+Math.cos(theta)*radius,deckY+Math.sin(theta)*rise]);
    }
    const positions=[],indices=[];
    for(const [i,[px,py]] of archPoints.entries()){
      for(const side of [-1,1])positions.push(px,py,crestZ+side*widthZ/2);
      if(i){const a=2*i;indices.push(a-2,a-1,a,a,a-1,a+1)}
      if(i%3===0)spar(px,py+.04,crestZ-widthZ/2,px,py+.04,crestZ+widthZ/2,.10);
      if(i)for(const rail of [-.5,0,.5]){
        const [ax,ay]=archPoints[i-1];spar(ax,ay,crestZ+rail*widthZ,px,py,crestZ+rail*widthZ,.085);
      }
    }
    const skin=new T.BufferGeometry();skin.setAttribute('position',new T.Float32BufferAttribute(positions,3));skin.setIndex(indices);skin.computeVertexNormals();
    add(skin,canopyGlass,0,0,0);
    // Both end walls of the glazed vault rise from the actual roof deck.
    const end=new T.Shape();
    for(const [i,[px,py]] of archPoints.entries())end[i?'lineTo':'moveTo'](px-x,py-deckY);
    end.closePath();
    const endPane=new T.ShapeGeometry(end);
    for(const side of [-1,1]){
      add(endPane,canopyGlass,x,deckY,crestZ+side*widthZ/2);
      for(const t of [-.72,-.35,0,.35,.72]){
        const h=rise*Math.sqrt(1-t*t);
        box(brass,x+t*radius,deckY+h/2,crestZ+side*widthZ/2,.09,h,.09);
      }
    }
    if(quad){
      // Two deep enamel ribs wrap the broadcast pavilion. Raised sound bars fill the front lunette.
      const rib=new T.Shape();
      rib.absellipse(0,0,radius+.24,rise+.20,0,Math.PI,false,0);
      rib.absellipse(0,0,radius-.22,rise-.22,Math.PI,0,true,0);
      rib.closePath();
      const shell=new T.ExtrudeGeometry(rib,{depth:.46,bevelEnabled:true,bevelThickness:.045,bevelSize:.055,bevelSegments:2,curveSegments:30});
      for(const side of [-1,1])
        add(shell,enamel,x,deckY,crestZ+side*widthZ/2-.23);
      const faceZ=crestZ+widthZ/2+.16;
      for(let j=-3;j<=3;j++){
        const barH=[.45,.85,1.4,2.10,1.25,.79,.46][j+3];
        box(brass,x+j*.46,deckY+rise*.46,faceZ,.27,barH+.13,.20);
        box(litTrim,x+j*.46,deckY+rise*.46,faceZ+.12,.15,barH,.055);
      }
    }
    if(clockHall){
      const faceY=10.3,faceZ=front+.26;
      box(brass,x,8.67,front-.15,.32,2.5,.40);
      add(new T.CylinderGeometry(1.83,1.83,.42,48),brass,x,faceY,faceZ).rotation.x=Math.PI/2;
      add(new T.CircleGeometry(1.58,48),material('#f4dd9a'),x,faceY,faceZ+.23);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        box(enamel,x+1.35*Math.sin(a),faceY+1.35*Math.cos(a),faceZ+.27,.09,i%3===0?.41:.24,.07,0,0,-a);
      }
      spar(x,faceY,faceZ+.34,x-.58,faceY+.5,faceZ+.34,.13,enamel);
      spar(x,faceY,faceZ+.35,x+.38,faceY+1.08,faceZ+.35,.10,enamel);
    }
  }
  const signY=clockHall?eave+.55:eave+.6,signWidth=width*(quad?.69:.77);
  box(brass,x,signY,front+.08,signWidth+.24,1.68,.41);
  box(enamel,x,signY,front+.29,signWidth+.06,1.50,.13);
  sign(room.signText||(redStudio?'YipLabs':room.name),quad?'#175d61':redStudio?'#781c32':'#813628','#fff3d1',
    x,signY,front+.38,signWidth,1.31);
  if(clockHall){
    const number=20,span=width*.86;
    for(let i=0;i<number;i++){
      const px=x+span*((i+.5)/number-.5),finish=material(i%2?'#fae3ba':'#bb433f');
      box(finish,px,eave-.94,front+.88,span/number,.095,1.92,.20);
      box(finish,px,eave-1.29,front+1.78,span/number,.38,.095);
    }
  }else{
    for(const side of [-1,1]){
      const awningX=x+side*width*.33;
      box(teak,awningX,eave-1.12,front+.47,width*.23,.16,.94);
      cyl(stone,awningX+width*.075,.36,front+.6,.48,.72);
    }
  }
  return redStudio?yBase+10.5:clockHall?12.2:yBase+5.95;
}

export function buildShowcaseLobby({group,room,x,z,width,depth,eave,box,cyl,orb,material,brass,stone,teak,obstacles}){
  const rounded=room.id!=='yiplabs';
  const radius=rounded?Math.min(2.6,depth*.26):.75;
  const accent=material(room.id==='hey-quad'?'#146767':room.id==='yiplabs'?'#85263e':'#9b3f2f');
  const halfW=width/2,halfD=depth/2,points=[],door=1.55;
  const domeGlass=new T.MeshStandardMaterial({color:'#94cecf',metalness:.24,roughness:.16,transparent:true,opacity:.23,depthWrite:false});
  const crownGold=material('#b58843');
  for(const [cx,cz,start] of [[halfW-radius,halfD-radius,90],[halfW-radius,-halfD+radius,0],
    [-halfW+radius,-halfD+radius,-90],[-halfW+radius,halfD-radius,-180]]){
    for(let i=0;i<=6;i++){
      const theta=(start-i*15)*Math.PI/180;
      points.push({x:x+cx+radius*Math.cos(theta),z:z+cz+radius*Math.sin(theta)});
    }
  }
  function cap(level,height,offset,finish){
    const outline=new T.Shape();
    for(const [i,point] of points.entries()){
      const px=(point.x-x)*(1+offset/width),pz=-(point.z-z)*(1+offset/depth);
      if(i)outline.lineTo(px,pz);else outline.moveTo(px,pz);
    }
    outline.closePath();
    const geometry=new T.ExtrudeGeometry(outline,{depth:height,bevelEnabled:false});
    geometry.rotateX(-Math.PI/2);
    const mesh=new T.Mesh(geometry,finish);mesh.position.set(x,level,z);
    mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  }
  cap(.015,.09,0,stone);
  cap(eave-.18,.29,.57,accent);
  cap(eave+.11,.10,.67,brass);
  // Use the same rounded perimeter for the storefront glass, balcony rails, and visitor barriers.
  function bay(a,b){
    const dx=b.x-a.x,dz=b.z-a.z,span=Math.hypot(dx,dz);
    if(span<.001)return;
    const px=(a.x+b.x)/2,pz=(a.z+b.z)/2,angle=-Math.atan2(dz,dx);
    const back=Math.abs(pz-(z-halfD))<.01;
    box(stone,px,.23,pz,span,.46,.25,0,angle);
    box(back?accent:domeGlass,px,eave/2,pz,span,eave-.73,.075,0,angle);
    box(brass,px,1.01,pz,span,.079,.14,0,angle);
    box(crownGold,px,eave*.67,pz,span,.12,.16,0,angle);
    for(const [y,h] of [[eave-.06,.18],[eave+.42,.06],[eave+.84,.075]]){
      box(brass,px,y,pz,span+.04,h,.09,0,angle);
    }
    const divisions=Math.max(1,Math.ceil(span/1.85));
    for(let i=0;i<divisions;i++){
      const t=i/divisions,px=a.x+dx*t,pz=a.z+dz*t;
      box(brass,px,eave*.5,pz,.12,eave,.12);
      cyl(brass,px,eave+.52,pz,.052,.68);
    }
    const divisionsForCollision=Math.ceil(span/.7);
    for(let i=0;i<divisionsForCollision;i++){
      const ax=a.x+dx*i/divisionsForCollision,bx=a.x+dx*(i+1)/divisionsForCollision;
      const az=a.z+dz*i/divisionsForCollision,bz=a.z+dz*(i+1)/divisionsForCollision;
      obstacles.push([Math.min(ax,bx)-.09,Math.max(ax,bx)+.09,Math.min(az,bz)-.09,Math.max(az,bz)+.09]);
    }
  }
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    if(Math.abs(a.z-(z+halfD))<.01&&Math.abs(b.z-a.z)<.01){
      bay(a,{x:x-door,z:a.z});bay({x:x+door,z:a.z},b);
    }else bay(a,b);
  }
  // Deep timber coffers below the occupied roof carry a warm slot light at each end.
  box(teak,x,eave-.22,z,width*.88,.095,depth*.91);
  for(let i=-4;i<=4;i++){
    const px=x+i*width*.095;
    box(teak,px,eave-.33,z,.12,.22,depth*.89);
    if(i%2===0)box(litTrim,px,eave-.46,z-.22,.066,.044,depth*.64);
  }
  const back=z-halfD,workZ=back+.72,consoleW=width*.64;
  box(teak,x,1.10,workZ,consoleW,.16,1.06);
  for(const side of [-1,1]){
    const cabinet=x+side*consoleW*.36;
    box(accent,cabinet,.55,workZ,consoleW*.27,1.05,.92);
    for(let j=0;j<3;j++)box(brass,cabinet,.32+j*.27,workZ+.47,.56,.032,.065);
    const end=x+side*width*.405;
    for(let i=0;i<8;i++)box(teak,end+(i-3.5)*.18,2.62,back+.23,.115,4.44,.21);
    box(litTrim,end,4.88,back+.32,1.55,.06,.17);
  }
  obstacles.push([x-consoleW/2,x+consoleW/2,workZ-.53,workZ+.53]);
  if(room.id==='hey-quad'){
    // Acoustic wall and the two podcast arms read through the curved bay from the street.
    for(let i=-16;i<=16;i++){
      const height=.48+1.55*Math.abs(Math.sin(i*.49)*Math.cos(i*.21));
      box(i%4===0?brass:litTrim,x+i*.23,3.14,back+.38,.106,height,.13);
    }
    for(const side of [-1,1]){
      const px=x+side*consoleW*.32;
      cyl(brass,px,1.24,workZ+.16,.32,.12);
      box(accent,px+side*.19,1.64,workZ+.16,.084,.91,.095,0,0,-side*.43);
      box(brass,px+side*.60,2.06,workZ+.16,.72,.073,.088,0,0,side*.13);
      orb(material('#303c40'),px+side*.94,1.96,workZ+.16,.145,.27,.15);
    }
    const screen=studioDisplay(2.32,.92);
    screen.position.set(x,1.73,workZ);group.add(screen);
    for(let j=0;j<8;j++)box(j%3?accent:litTrim,x+(j-3.5)*.18,1.2,workZ+.34,.12,.042,.14);
  }else if(room.id!=='yiplabs'){
    const cy=3.38,r=1.27;
    const housing=new T.Mesh(new T.CylinderGeometry(r+.11,r+.11,.36,48),brass);
    housing.rotation.x=Math.PI/2;housing.position.set(x,cy,back+.32);group.add(housing);
    const dial=new T.Mesh(new T.CircleGeometry(r,48),material('#f2d9ae'));
    dial.position.set(x,cy,back+.51);group.add(dial);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      box(accent,x+Math.sin(a)*1.10,cy+Math.cos(a)*1.10,back+.54,.075,i%3?.17:.30,.05,0,0,-a);
    }
    box(accent,x-.20,cy+.24,back+.57,.105,.68,.075,0,0,.69);
    box(accent,x+.25,cy+.38,back+.58,.071,.94,.075,0,0,-.59);
    for(const side of [-1,1]){
      const shelfX=x+side*width*.20;
      for(let shelf=0;shelf<2;shelf++){
        const sy=1.88+shelf*1.12;
        box(teak,shelfX,sy,back+.40,2.16,.10,.70);
        for(let i=0;i<8;i++){
          const height=.37+(i%3)*.13;
          box(['#9f6456','#537e73','#d6b57c','#6d7384'][i%4],shelfX+(i-3.5)*.19,sy+.05+height/2,back+.4,.14,height,.37);
        }
      }
    }
  }
  if(room.id==='yiplabs'){
    for(const side of [-1,1]){
      const deskX=x+side*width*.32,deskZ=z-depth*.06;
      box(accent,deskX,1.19,deskZ,.15,.54,.16);
      const display=studioDisplay(1.86,1.03,side<0?'blue':'violet');
      display.position.set(deskX,1.82,deskZ);group.add(display);
      const wall=studioDisplay(width*.25,1.72,side<0?'violet':'blue');
      wall.position.set(x+side*width*.29,3.31,z-halfD+.24);group.add(wall);
      box(litTrim,deskX,4.82,z-halfD+.32,width*.23,.052,.09);
    }
  }
  if(rounded){
    const steel=material('#453e37'),leather=material('#a8744d');
    const canopyY=3.4;
    for(const side of [-1,1]){
      const px=x+side*width*.33,pz=z+halfD+1.5;
      cyl(steel,px,.50,pz,.09,.80);
      cyl(stone,px,.92,pz,.77,.12);
      cyl(brass,px,1.64,pz,.035,3.18);
      const canopy=new T.ConeGeometry(1.43,.48,8,1,false);
      const fabric=new T.Mesh(canopy,material(room.id==='hey-quad'?'#dca64e':'#eec998'));
      fabric.position.set(px,canopyY,pz);fabric.castShadow=fabric.receiveShadow=true;group.add(fabric);
      for(const direction of [-1,1]){
        buildChair(box,leather,steel,px+direction*1.02,pz,-direction*Math.PI/2);
      }
      obstacles.push([px-1.33,px+1.33,pz-.82,pz+.82]);
    }
    // A planted roof promenade wraps the glass storefront below each vaulted pavilion.
    for(const side of [-1,1])for(let i=0;i<6;i++){
      const px=x+side*(halfW-1.35),pz=z+(i/5-.5)*(depth-3.5);
      cyl(stone,px,eave+.34,pz,.40,.23);
      orb(material(i%3?'#577c56':'#ce8b8c'),px,eave+.60,pz,.44,.34,.40);
    }
  }
}

// A glazed soundstage rises behind the crimson portal. The roof skin, inner reveals,
// and illuminated mark each have their own depth at the front of the building.
export function studioMonitor(width,depth,rise,kind){
  const root=new T.Group(),isPlay=kind==='play';
  const crimson=new T.MeshPhysicalMaterial({color:'#a72843',roughness:.27,metalness:.33,clearcoat:.73});
  const burgundy=new T.MeshStandardMaterial({color:'#681d34',roughness:.39,metalness:.18});
  const bronze=new T.MeshStandardMaterial({color:'#df9657',roughness:.31,metalness:.50});
  const rose=new T.MeshStandardMaterial({color:'#ff594c',emissive:'#ed413a',emissiveIntensity:.90});
  const lamp=new T.MeshBasicMaterial({color:new T.Color('#ffdf95').multiplyScalar(2.7)});
  const skin=new T.MeshPhysicalMaterial({color:'#76aac0',transparent:true,opacity:.35,depthWrite:false,
    metalness:.14,roughness:.15,clearcoat:.83,side:T.DoubleSide});
  const xyz=(x,y,z)=>new T.Vector3(x,y,z);
  const transform=new T.Object3D(),beams=new Map(),up=new T.Vector3(0,1,0);
  function spar(a,b,size,mat,thickness=size){
    if(!beams.has(mat))beams.set(mat,[]);
    const axis=b.clone().sub(a),length=axis.length();
    transform.position.copy(a).lerp(b,.5);transform.quaternion.setFromUnitVectors(up,axis.normalize());
    transform.scale.set(size,length,thickness);transform.updateMatrix();beams.get(mat).push(transform.matrix.clone());
  }
  function panel(points,finish){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(p=>p.toArray()),3));
    geo.setIndex(points.length===3?[0,1,2]:[0,1,2,0,2,3]);geo.computeVertexNormals();
    const face=new T.Mesh(geo,finish);face.castShadow=!finish.transparent;face.receiveShadow=true;root.add(face);
  }

  const p=[xyz(-width*.44,rise,0),xyz(-width*.24,rise*.035,0),xyz(width*.45,rise*.22,0)];
  const center=p[0].clone().add(p[1]).add(p[2]).divideScalar(3);
  const inner=p.map(q=>q.clone().lerp(center,.17));
  const recess=inner.map(q=>xyz(q.x,q.y,-depth*.13));
  const outerBack=p.map(q=>xyz((q.x+width*.04)*.91,q.y*.55,-depth*(isPlay?.40:.59)));
  const innerBack=recess.map(q=>xyz(q.x,q.y,-depth*.17));
  const flank=crimson.clone();flank.side=T.DoubleSide;
  const reveal=burgundy.clone();reveal.side=T.DoubleSide;
  for(let i=0;i<3;i++){
    const j=(i+1)%3;
    panel([p[i],p[j],inner[j],inner[i]],flank);
    panel([inner[i],inner[j],recess[j],recess[i]],reveal);
    panel([p[i],outerBack[i],outerBack[j],p[j]],i===0?skin:flank);
    spar(p[i],p[j],width*.019,crimson);
    const lip=p[i].clone().lerp(center,.022),end=p[j].clone().lerp(center,.022);
    lip.z=end.z=.035;spar(lip,end,width*.0075,bronze);
    spar(inner[i],inner[j],width*.012,rose);
    spar(p[i],outerBack[i],width*.010,bronze);
  }
  const diffuser=new T.BufferGeometry(),hotspot=innerBack[0].clone().add(innerBack[1]).add(innerBack[2]).divideScalar(3);
  diffuser.setAttribute('position',new T.Float32BufferAttribute([...innerBack,hotspot].flatMap(v=>v.toArray()),3));
  diffuser.setAttribute('color',new T.Float32BufferAttribute(['#7f2638','#902237','#901e2d','#fa8051'].flatMap(hex=>new T.Color(hex).toArray()),3));
  diffuser.setIndex([0,1,3,1,2,3,2,0,3]);diffuser.computeVertexNormals();
  const backlit=new T.Mesh(diffuser,new T.MeshStandardMaterial({vertexColors:true,roughness:.49,metalness:.15,
    emissive:'#661427',emissiveIntensity:.20,side:T.DoubleSide}));
  backlit.receiveShadow=true;root.add(backlit);
  panel([outerBack[2],outerBack[1],outerBack[0]],skin);
  // The open side has real glazing and mullions beneath the inclined roof.
  for(let i=1;i<6;i++){
    const t=i/6,side=p[0].clone().lerp(outerBack[0],t),foot=p[1].clone().lerp(outerBack[1],t);
    spar(side,foot,width*.0085,bronze);
  }
  const mx=-width*.11,my=rise*(isPlay?.47:.383);
  const symbol=isPlay?[
    [[-.074,-.115],[.098,.015]],[[.098,.015],[-.074,.145]],[[-.074,.145],[-.074,-.115]]
  ]:[
    [[-.095,.17],[-.17,.035]], [[-.17,.035],[-.095,-.105]],
    [[.065,.165],[.145,.035]],[[.145,.035],[.065,-.095]], [[-.045,-.14],[.029,.19]]
  ];
  for(const [a,b] of symbol){
    const grade=isPlay?1.22:.96;
    for(const [size,mat,dz] of [[.028,rose,.045],[.013,lamp,.045+width*.012]]){
      const tip=q=>xyz(mx+width*q[0]*grade,my+rise*q[1]*grade,-depth*.115+dz);
      spar(tip(a),tip(b),width*size,mat,width*size*.48);
    }
  }
  const unit=new T.BoxGeometry(1,1,1);
  for(const [finish,matrices] of beams){
    const mesh=new T.InstancedMesh(unit,finish,matrices.length);
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  }
  return root;
}

export function studioDisplay(width,height,palette='blue'){
  const canvas=document.createElement('canvas');canvas.width=448;canvas.height=192;
  const c=canvas.getContext('2d'),warm=palette==='violet';
  const wash=c.createLinearGradient(0,0,390,180);
  wash.addColorStop(0,warm?'#43205a':'#12375b');wash.addColorStop(1,warm?'#aa4f98':'#445384');
  c.fillStyle=wash;c.fillRect(0,0,448,192);
  c.fillStyle='#a3c7f6';c.fillRect(10,12,428,4);
  for(let col=0;col<3;col++)for(let row=0;row<2;row++){
    const x=11+col*146,y=26+row*80;
    c.fillStyle=warm?'#4d325f':'#223f68';c.fillRect(x,y,135,70);
    c.strokeStyle=warm?'#ffb6d5':'#8ce9e3';c.lineWidth=3;c.beginPath();
    for(let i=0;i<=18;i++){
      const px=x+7+i*6.6,py=y+34+(8+row*5)*Math.sin(i*.56+col*1.4+row*.74);
      if(i)c.lineTo(px,py);else c.moveTo(px,py);
    }c.stroke();
    c.fillStyle='#cfd7f4';c.fillRect(x+7,y+8,42+col*7,3);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const body=new T.Mesh(new T.BoxGeometry(width+.10,height+.10,.13),
    new T.MeshStandardMaterial({color:'#28323e',roughness:.47,metalness:.25}));
  const front=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,color:'#ebf1ff'}));
  front.position.z=.068;body.add(front);
  return body;
}
