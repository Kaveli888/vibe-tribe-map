import * as T from '/three/three.module.js';

const tau=2*Math.PI;
const sphere=new T.SphereGeometry(1,16,12);
const block=new T.BoxGeometry(1,1,1);
const palettes=[
  ['#8c5841','#26202c','#138c83','#223855','#f2b57c'],
  ['#e1aa84','#693f31','#c26446','#423951','#f2d398'],
  ['#704737','#271e29','#dfae46','#384c53','#83cac3'],
  ['#bc845f','#352739','#7968a0','#303e58','#f1ae81'],
  ['#eac1a0','#9c553a','#35769c','#414957','#efbb9b'],
  ['#986447','#302626','#d57888','#344952','#8ad6ce']
];
const hairStyles=['short','swept','curls','bob','puffs','high'];
const outfits=['jacket','tee','dress','hoodie'];
const loader=new T.TextureLoader();
const surfaceMap=loader.load('/assets/resident-surfaces.webp'),roughMap=loader.load('/assets/resident-roughness.webp');
surfaceMap.colorSpace=T.SRGBColorSpace;surfaceMap.anisotropy=roughMap.anisotropy=4;
const cloth=new T.MeshStandardMaterial({map:surfaceMap,roughnessMap:roughMap,vertexColors:true,roughness:1,metalness:.035});

// Profiles, in centimeters converted to world units, describe each garment and its seams.
function tailored(rings,depth){
  const profile=rings.map(([y,r])=>new T.Vector2(r,y));
  const geo=new T.LatheGeometry(profile,16);
  geo.scale(1,1,depth);
  return geo;
}
const jacket=tailored([[-.015,.11],[0,.19],[.04,.204],[.19,.215],[.34,.253],[.4,.234],[.435,.14],[.45,.1]],.69);
// A softly squared silhouette gives the resident the oversized, toy-like head
// seen in the reference while keeping its face dimensional from every angle.
function portrait(){
  const geometry=new T.SphereGeometry(1,48,32);
  const p=geometry.attributes.position;
  const rounded=v=>Math.sign(v)*Math.pow(Math.abs(v),.27);
  for(let i=0;i<p.count;i++){
    p.setXYZ(i,rounded(p.getX(i))*.36,.30+rounded(p.getY(i))*.30,rounded(p.getZ(i))*.225);
  }
  geometry.computeVertexNormals();return geometry;
}
const head=portrait();
const bag=tailored([[-.198,.09],[-.174,.155],[-.112,.182],[.108,.177],[.163,.15],[.184,.08],[.185,.001]],.63);
jacket.rotateY(Math.PI);
// A single garment spans each moving joint. Two-bone weights bend the fabric around the joint.
const skirt=tailored([[-.40,.30],[-.36,.31],[-.22,.27],[-.08,.205],[.02,.19]],.78);
const shortSleeve=tailored([[-.20,.082],[-.18,.108],[-.08,.115],[0,.113],[.055,.085],[.08,.01]],.98);
const trousers=tailored([[-.792,.065],[-.778,.078],[-.735,.076],[-.63,.083],[-.52,.094],[-.447,.084],[-.414,.083],[-.38,.088],[-.34,.095],[-.20,.108],[-.07,.117],[.008,.112],[.055,.087]],.95);
const sleeves=tailored([[-.488,.06],[-.467,.07],[-.44,.067],[-.34,.082],[-.276,.076],[-.25,.078],[-.219,.083],[-.15,.094],[-.067,.103],[.0,.104],[.043,.09],[.076,.057],[.084,.005]],.98);
const templates=new Map();

// Bake the shaped pieces into a single vertex-colored skin per character style.
function makeTemplate(index,colors,gear,backpack,hairStyle,outfit){
  const [skin,hair,coat,pants,accent]=colors;
  const pos=[],norm=[],rgb=[],uv=[],idx=[],joint=[],weights=[],joints=[];
  function bone(name,parent,x,y,z){
    const base=new T.Vector3(x,y,z);
    if(parent>=0)base.add(joints[parent].base);
    joints.push({name,parent,offset:[x,y,z],base});return joints.length-1;
  }
  const root=bone('pelvis',-1,0,.84,0),torso=bone('jacket',root,0,.005,0),skull=bone('head',torso,0,.49,0);
  const arms=[],legs=[];
  const headWidth=[1.68,1.61,1.66,1.73,1.62,1.69][index%6];
  const headHeight=[1.46,1.49,1.41,1.44,1.48,1.42][index%6];
  const tmp=new T.Object3D(),P=new T.Vector3(),N=new T.Vector3(),normalMatrix=new T.Matrix3();
  function part(b,g,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,bend=null){
    // A single soft neutral swatch keeps clothing and hair colorful and graphic.
    const tile=8,start=pos.length/3,c=new T.Color(color);
    if(g===head)c.multiplyScalar(1.43);
    tmp.position.set(x,y,z).add(joints[b].base);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();normalMatrix.getNormalMatrix(tmp.matrix);
    const a=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<a.count;i++){
      P.fromBufferAttribute(a,i).applyMatrix4(tmp.matrix);N.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();
      // Shorten the body as a whole while keeping the head large and broad.
      if(b===skull){P.x*=headWidth*1.08;P.y=joints[b].base.y*.72+(P.y-joints[b].base.y)*headHeight;N.x/=headWidth*1.08;N.y/=headHeight}
      else{P.x*=.76;P.y*=.72;P.z*=.84;N.x/=.76;N.y/=.72;N.z/=.84}
      N.normalize();
      const u=g.attributes.uv.getX(i);
      let v=g.attributes.uv.getY(i);
      if(g===head)v=a.getY(i)/.6;
      if(g===jacket)v=(a.getY(i)+.015)/.465;
      if(g===sleeves)v=(a.getY(i)+.488)/.572;
      if(g===trousers)v=(a.getY(i)+.792)/.847;
      if(g===bag)v=(a.getY(i)+.198)/.383;
      uv.push((tile%4+.002+.996*T.MathUtils.clamp(u,0,1))/4,(3-Math.floor(tile/4)+.002+.996*T.MathUtils.clamp(v,0,1))/4);
      pos.push(P.x,P.y,P.z);norm.push(N.x,N.y,N.z);rgb.push(c.r,c.g,c.b);
      const blend=bend?T.MathUtils.smoothstep(-a.getY(i),bend.start,bend.end):0;
      joint.push(b,bend?.joint??0,0,0);weights.push(1-blend,blend,0,0);
    }
    for(const i of g.index.array)idx.push(start+i);
  }
  const oval=(b,c,x,y,z,w,h,d,...rot)=>part(b,sphere,c,x,y,z,w,h,d,...rot);
  const box=(b,c,x,y,z,w,h,d,...rot)=>part(b,block,c,x,y,z,w,h,d,...rot);
  part(torso,jacket,coat,0,0,0,1,1,1);
  // Simple, colorful silhouettes give the crowd distinct outfits.
  if(outfit==='dress'){
    // A flared skirt reaches the upper legs and clears their walking swing.
    part(torso,skirt,coat,0,0,0,1,1,1);
    oval(torso,accent,0,.015,0,.207,.032,.15);
    oval(torso,accent,0,.30,.15,.085,.055,.018);
  }else if(outfit==='hoodie'){
    const hoodShade=new T.Color(coat).multiplyScalar(.72).getStyle();
    oval(torso,hoodShade,0,.39,-.09,.235,.17,.15);
    oval(torso,coat,0,.34,-.03,.22,.12,.14);
    for(const side of [-1,1])box(torso,'#fff4d9',side*.052,.29,.153,.012,.13,.015,0,0,side*.10);
    oval(torso,hoodShade,0,.12,.153,.135,.075,.02);
    oval(torso,coat,0,.125,.17,.11,.055,.012);
  }else if(outfit==='tee'){
    oval(torso,'#fff4d9',0,.40,.13,.13,.035,.025);
    oval(torso,accent,0,.22,.151,.085,.085,.017);
    oval(torso,'#fff4d9',0,.22,.167,.039,.039,.012);
  }else{
    box(torso,'#f7dfc2',0,.214,.147,.012,.33,.012);
    for(const side of [-1,1])box(torso,accent,side*.12,.13,.13,.085,.024,.018,0,0,side*.18);
  }
  oval(torso,pants,0,.003,-.012,.209,.12,.153);
  oval(torso,skin,0,.456,0,.092,.107,.095);
  oval(torso,accent,0,.414,0,.141,.041,.112);
  if(backpack){
    for(const s of [-1,1]){
      oval(torso,'#344151',s*.14,.244,.126,.029,.19,.022,0,0,s*.16);
      oval(torso,'#344151',s*.14,.24,-.119,.032,.21,.043);
    }
    part(torso,bag,'#485a68',0,.22,-.177,1,1,1);
    for(const s of [-1,1]){
      box(torso,'#344151',s*.131,.147,-.246,.025,.108,.014,0,0,s*.075);
      box(torso,'#cfbba5',s*.131,.163,-.256,.034,.021,.013);
    }
    oval(torso,'#cca46f',-.12,.186,-.267,.012,.03,.007,0,0,-.24);
  }
  part(skull,head,skin,0,0,0,1,1,1);
  // Raised facial features read clearly even when the characters are small on screen.
  const iris=['#654531','#3e7064','#473328','#48687d','#704b33','#424d5c'][index%6];
  const brow=new T.Color(hair).multiplyScalar(.75).getStyle();
  const complexion=new T.Color(skin);
  const lidTone=complexion.clone().lerp(new T.Color('#583337'),.30).getStyle();
  const lipTone=complexion.clone().lerp(new T.Color('#bd6661'),.38).getStyle();
  const irisRim=new T.Color(iris).multiplyScalar(.46).getStyle();
  const expression=(index+Math.floor(index/6)*2)%6;
  for(const side of [-1,1]){
    oval(skull,skin,side*.355,.285,0,.047,.071,.045,0,0,-side*.12);
    oval(skull,new T.Color(skin).multiplyScalar(.76).getStyle(),side*.381,.286,.016,.014,.037,.025);
    const eyeY=.305+(expression===1?side*.014:0);
    const eyeHeight=[.084,side<0?.047:.103,.055,.094,.113,.047][expression];
    const look=[.004,.034,-.015,-.022,0,.018][expression];
    const pupilX=side*.124+look;
    const pupilY=eyeY+[.003,.006,.004,-.018,.012,.006][expression];
    // The lid follows the eye tilt and peeks out just above the white.
    const tilt=side*[-.13,.12,.49,-.30,0,-.20][expression];
    oval(skull,lidTone,side*.132,eyeY+.009,.217,.094,eyeHeight,.034,0,0,tilt);
    oval(skull,'#fffaf0',side*.132,eyeY,.219,.093,eyeHeight,.037,0,0,tilt);
    oval(skull,irisRim,pupilX,pupilY,.249,.054,eyeHeight*.72,.016);
    oval(skull,iris,pupilX,pupilY,.25,.051,eyeHeight*.68,.017);
    oval(skull,'#211b25',pupilX,pupilY,.264,.035,eyeHeight*.48,.011);
    oval(skull,'#ffffff',pupilX-.013,pupilY+eyeHeight*.23,.275,.012,.014,.006);

    // Place the brow below the fringe, with a different inner and outer lift.
    const inner=[.392,.382,.332,.448,.449,.373][expression];
    const outer=[.392,.375,.417,.355,.415,.367][expression];
    const lift=expression===1 && side===1?.062:0;
    const arch=new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(side*.049,inner+lift,.244),
      new T.Vector3(side*.116,(inner+outer)*.5+[.034,.044,.004,.012,.046,.030][expression]+lift,.247),
      new T.Vector3(side*.213,outer+lift,.239)
    ]),12,.014,8,false);
    // A heavier inner brow and a fine tail make the angle readable at a distance.
    const browVertices=arch.attributes.position;
    const browPoint=new T.Vector3();
    for(let i=0;i<browVertices.count;i++){
      const along=Math.floor(i/9)/12;
      const center=arch.parameters.path.getPointAt(along);
      browPoint.fromBufferAttribute(browVertices,i).sub(center)
        .multiplyScalar(1.4-1.08*along*along).add(center);
      browVertices.setXYZ(i,browPoint.x,browPoint.y,browPoint.z);
    }
    arch.computeVertexNormals();
    part(skull,arch,brow,0,0,0,1,1,1);
  }
  oval(skull,skin,0,.25,.229,.024,.047,.026);
  oval(skull,skin,0,.238,.245,.038,.031,.036);
  for(const side of [-1,1]){
    oval(skull,lidTone,side*.019,.225,.270,.008,.004,.004);
  }
  const mouth=new T.Color(skin).multiplyScalar(.38).getStyle();
  const firstLipVertex=pos.length/3;
  if(expression===4){
    oval(skull,mouth,0,.157,.23,.034,.042,.015);
    oval(skull,'#df9c94',0,.145,.245,.017,.012,.008);
  }else if(expression===0||expression===5){
    // Curved strips share the same lifted corners, so the tooth line follows the grin.
    const width=expression===0?.112:.133;
    const depth=expression===0?.058:.084;
    function smileStrip(color,top,bottom,z){
      const vertices=[],indices=[],texcoords=[];
      for(let i=0;i<=16;i++){
        const u=i/8-1;
        const opening=1-u*u;
        const edge=.175+.028*u*u+.009*u;
        vertices.push(width*u,edge-depth*opening*top,z,width*u,edge-depth*opening*bottom,z);
        texcoords.push(i/16,1,i/16,0);
        if(i<16){const k=i*2;indices.push(k,k+1,k+2,k+2,k+1,k+3)}
      }
      const strip=new T.BufferGeometry();
      strip.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      strip.setAttribute('uv',new T.Float32BufferAttribute(texcoords,2));
      strip.setIndex(indices);strip.computeVertexNormals();
      part(skull,strip,color,0,0,0,1,1,1);
    }
    smileStrip(lipTone,-.05,1.11,.230);
    smileStrip(mouth,0,1,.232);
    smileStrip('#fff8eb',.03,.34,.234);
  }else{
    const center=expression===2?.181:expression===3?.191:.147;
    const corner=expression===2?.162:expression===3?.144:.164;
    const smile=new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(-.067,corner,.230),new T.Vector3(0,center,.232),new T.Vector3(.067,corner+(expression===1?.038:0),.230)
    ]),16,.008,6,false);
    part(skull,smile,mouth,0,0,0,1,1,1);
  }

  // Blend each lip vertex between two mouth corners so residents sharing a mesh
  // can have individually wider, higher or more lopsided smiles.
  const corners=[bone('left smile corner',skull,0,0,0),bone('right smile corner',skull,0,0,0)];
  let halfWidth=0;
  for(let i=firstLipVertex;i<pos.length/3;i++)halfWidth=Math.max(halfWidth,Math.abs(pos[i*3]));
  for(let i=firstLipVertex;i<pos.length/3;i++){
    const x=pos[i*3];
    const influence=Math.min(1,Math.abs(x)/halfWidth);
    joint[4*i+1]=corners[Number(x>0)];
    weights[4*i]=1-influence;
    weights[4*i+1]=influence;
  }

  // Each cut is made of broad, sculptural volumes and has its own silhouette.
  oval(skull,hair,0,.515,-.045,.37,.18,.235);
  if(hairStyle==='short'){
    // Closely cropped coils follow a flat crown and wrap around the temples.
    part(skull,head,hair,0,.482,-.006,1.025,.25,1.04);
    for(let i=0;i<24;i++){
      const angle=i*tau/24;
      oval(skull,hair,.33*Math.cos(angle),.525+.009*Math.cos(3*angle),.195*Math.sin(angle),.048,.052,.046);
    }
  }else if(hairStyle==='swept'){
    for(let i=0;i<4;i++){
      oval(skull,hair,-.18+i*.093,.518+i*.019,.166,.163,.068,.078,0,0,.41);
    }
    oval(skull,hair,-.31,.393,.03,.076,.147,.15,0,0,-.18);
  }else if(hairStyle==='curls'){
    // Overlapping coils follow a dome, including the back visible while walking.
    oval(skull,hair,0,.555,-.024,.411,.20,.275);
    for(let row=0;row<4;row++){
      const latitude=-.28+row*.48;
      const count=20-row*3;
      for(let i=0;i<count;i++){
        const angle=(i+row*.45)*tau/count;
        const radius=Math.cos(latitude);
        oval(skull,hair,.396*radius*Math.cos(angle),.555+.19*Math.sin(latitude),
          -.024+.246*radius*Math.sin(angle),.061,.061,.058);
      }
    }
  }else if(hairStyle==='bob'){
    for(let i=-3;i<=3;i++)oval(skull,hair,i*.088,.51,.15,.085,.08,.07);
    for(const side of [-1,1]){
      oval(skull,hair,side*.315,.29,-.08,.10,.24,.17);
      oval(skull,hair,side*.30,.13,-.09,.11,.09,.16);
    }
  }else if(hairStyle==='puffs'){
    for(let i=-2;i<=2;i++)oval(skull,hair,i*.10,.52,.15,.09,.085,.07);
    for(const side of [-1,1]){
      oval(skull,hair,side*.36,.48,-.055,.16,.16,.15);
      oval(skull,accent,side*.32,.39,-.01,.035,.035,.035);
    }
  }else{
    oval(skull,accent,0,.632,-.075,.13,.045,.11);
    oval(skull,hair,0,.716,-.08,.16,.12,.14);
    for(let i=-2;i<=2;i++)oval(skull,hair,i*.1,.58,.14,.095,.11,.075);
  }
  if(gear==='headphones'){
    for(const side of [-1,1]){
      oval(skull,'#334158',side*.372,.30,-.01,.053,.112,.10);
      oval(skull,accent,side*.409,.30,-.01,.026,.086,.075);
      oval(skull,'#f7dfaa',side*.43,.30,-.01,.009,.044,.04);
    }
    const points=Array.from({length:25},(_,i)=>{
      const a=i*Math.PI/24;return new T.Vector3(.39*Math.cos(a),.30+.405*Math.sin(a),-.025);
    });
    const band=new T.TubeGeometry(new T.CatmullRomCurve3(points),40,.018,8,false);
    part(skull,band,'#334158',0,0,0,1,1,1);
  }
  if(gear==='visor')box(skull,'#38b8c6',0,.326,.284,.52,.078,.045);
  for(const s of [-1,1]){
    const arm=bone('shoulder',torso,s*.242,.347,0),elbow=bone('elbow',arm,0,-.253,0);
    arms.push([arm,elbow]);
    const short=outfit==='tee'||outfit==='dress';
    part(arm,sleeves,short?skin:coat,0,0,0,.64,1,.67,0,0,0,{joint:elbow,start:.16,end:.32});
    if(short){
      part(arm,shortSleeve,coat,0,0,0,1,1,1);
      oval(arm,accent,0,-.185,0,.070,.022,.069);
    }else{
      oval(elbow,accent,0,-.212,.003,.046,.026,.048);
      if(outfit==='jacket'){
        oval(arm,accent,s*.056,-.092,-.005,.017,.05,.038,0,0,-s*.1);
        box(arm,'#e8cfaf',s*.066,-.094,-.003,.007,.039,.011,0,0,-s*.12);
      }
    }
    oval(elbow,skin,0,-.264,.018,.056,.075,.044);
    oval(elbow,skin,-s*.043,-.256,.048,.023,.044,.023,-.35,0,s*.27);
    for(let i=0;i<4;i++)oval(elbow,skin,(i-1.5)*.023,-.306+.008*Math.abs(i-1),.028,.014,.044-.004*Math.abs(i-1),.022,-.15);
    const hip=bone('hip',root,s*.108,0,0),knee=bone('knee',hip,0,-.405,0),ankle=bone('ankle',knee,0,-.39,0);
    legs.push([hip,knee,ankle]);
    part(hip,trousers,pants,0,0,0,.63,1,.68,0,0,0,{joint:knee,start:.30,end:.51});
    oval(ankle,'#f4edda',0,-.009,.051,.085,.037,.143);
    oval(ankle,index%2?accent:'#526779',0,.024,.046,.082,.056,.127);
    for(let j=0;j<3;j++)box(ankle,'#fff4d9',0,.071-j*.008,.06+j*.025,.073,.009,.011);
  }
  const geometry=new T.BufferGeometry();
  for(const [name,array,size] of [['position',pos,3],['uv',uv,2],['normal',norm,3],['color',rgb,3],['skinWeight',weights,4]])
    geometry.setAttribute(name,new T.Float32BufferAttribute(array,size));
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4));geometry.setIndex(idx);geometry.computeBoundingSphere();
  for(const joint of joints){
    joint.offset[0]*=.76;
    joint.offset[1]*=.72;
    joint.offset[2]*=.84;
  }
  return {geometry,joints,torso,skull,arms,legs,corners};
}

export function resident(index,style=null,faceId=index){
  const palette=palettes[index%palettes.length].slice();
  if(style){palette[0]=style.skin;palette[2]=style.jacket}
  const gear=style?style.gear:(index%4===0?'headphones':'none');
  const hairStyle=hairStyles.includes(style?.hairStyle)?style.hairStyle:hairStyles[(index+Math.floor(index/palettes.length))%hairStyles.length];
  const outfit=outfits.includes(style?.outfit)?style.outfit:outfits[index%outfits.length];
  const key=[index,...palette,gear,hairStyle,outfit].join('/');
  let model=templates.get(key);
  if(!model){model=makeTemplate(index,palette,gear,!!style||index%3===0,hairStyle,outfit);if(!style)templates.set(key,model)}
  const bones=model.joints.map(({name,offset})=>{const b=new T.Bone();b.name=name;b.position.fromArray(offset);return b});
  model.joints.forEach(({parent},i)=>{if(parent>=0)bones[parent].add(bones[i])});
  const mesh=new T.SkinnedMesh(model.geometry,cloth);mesh.add(bones[0]);mesh.bind(new T.Skeleton(bones));mesh.receiveShadow=true;
  const smileWidth=.034*Math.cos(faceId*2.4);
  const smileLift=.024*Math.sin(faceId*1.7+.6);
  const smirk=.023*Math.sin(faceId*2.1+.45);
  model.corners.forEach((corner,i)=>{
    const side=i===0?-1:1;
    bones[corner].position.set(side*smileWidth,smileLift+side*smirk,0);
  });
  const root=new T.Group();root.name=style?'Visitor':'Walking resident';root.add(mesh);
  function pose(distance,walking,flying=false,gesture=null){
    const stride=.6624,cycle=distance/stride;
    for(let i=0;i<2;i++){
      const phase=(cycle+i*.5)%1,stance=.56,reach=stride*stance;
      let z=0,up=0;
      if(walking&&!flying){
        if(phase<stance)z=reach*.5-stride*phase;
        else{const t=(phase-stance)/(1-stance);z=reach*(T.MathUtils.smoothstep(t,0,1)-.5);up=.0684*Math.sin(Math.PI*t)}
      }
      // Hold the sole at ground height throughout stance. Only the swinging shoe lifts.
      const down=.54288-up,L=.2916,S=.2808,D=Math.min(L+S-.0001,Math.hypot(down,z));
      const thigh=-Math.atan2(z,down)-Math.acos(T.MathUtils.clamp((L*L+D*D-S*S)/(2*L*D),-1,1));
      const knee=Math.PI-Math.acos(T.MathUtils.clamp((L*L+S*S-D*D)/(2*L*S),-1,1));
      const [h,k,a]=model.legs[i];bones[h].rotation.x=flying?.25:thigh;bones[k].rotation.x=flying?.33:knee;bones[a].rotation.x=flying?-.24:-(thigh+knee);
      const [arm,elbow]=model.arms[i];
      bones[arm].rotation.x=walking&&!flying?.38*Math.cos(phase*tau):.055;
      bones[arm].rotation.z=(i?1:-1)*(flying?.96:.13);bones[elbow].rotation.x=-.23;
    }
    if(gesture){
      const [arm,elbow]=model.arms[index%2];
      bones[arm].rotation.x=gesture==='coffee'?-.39:-.23;
      bones[elbow].rotation.x=gesture==='coffee'?-1.35:gesture==='parcel'?-.98:-.68;
      bones[arm].rotation.z=index%2?.21:-.21;
    }
    bones[model.torso].rotation.y=walking&&!flying?.045*Math.sin(cycle*tau):0;
    bones[model.skull].rotation.y=-bones[model.torso].rotation.y*.55;
  }
  // With the bent idle knees, the sole is .04 below the ankle.
  mesh.position.y=-.03312;pose(0,false);
  return {root,pose,hand:bones[model.arms[index%2][1]],dispose(){mesh.skeleton.dispose();if(style)model.geometry.dispose()}};
}

export function streetCrowd(scene,shadow,standingGroups,promenades){
  let seed=571;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  let faceId=1;
  function person(index,x,z,angle){
    const actor=resident(index,null,faceId++);
    actor.root.scale.setScalar(.94+.15*random());actor.root.position.set(x,.012,z);actor.root.rotation.y=angle;scene.add(actor.root);
    return {actor,shade:shadow(x+.08,z+.04,.75,.61,.115)};
  }
  const cup=new T.CylinderGeometry(.036,.025,.091,14),lid=new T.CylinderGeometry(.039,.036,.011,14);
  const tablet=new T.BoxGeometry(.145,.019,.103),screen=new T.MeshStandardMaterial({color:'#16515e',emissive:'#206575',emissiveIntensity:.28,roughness:.2});
  const paper=new T.MeshStandardMaterial({color:'#dcac76',roughness:.81}),rim=new T.MeshStandardMaterial({color:'#fbecda',roughness:.64});
  for(const [i,[activity,x,z]] of standingGroups.entries()){
    const count=activity==='fans'?3:2;
    for(let j=0;j<count;j++){
      const a=j*tau/count+.38*i,rx=x+Math.sin(a)*.49,rz=z+Math.cos(a)*.49;
      const {actor}=person(i+j,rx,rz,activity==='fans'?Math.PI+.12*j:a+Math.PI);actor.root.name='Standing resident';actor.pose(0,false,false,activity);
      actor.root.children[0].castShadow=true;
      if(activity==='coffee'){
        const mug=new T.Mesh(cup,paper);mug.position.set(0,-.200,.054);mug.rotation.x=1.38;
        const cover=new T.Mesh(lid,rim);cover.position.y=.048;mug.add(cover);actor.hand.add(mug);
      }else if(activity==='parcel'||activity==='founders'){
        const device=new T.Mesh(tablet,screen);device.position.set(0,-.209,.072);device.rotation.x=.95;actor.hand.add(device);
      }
    }
  }
  const walkers=[],p=new T.Vector3(),tangent=new T.Vector3();
  // Walk the same graded paths as the player. The center is a raised fountain.
  for(const [i,{path}] of promenades.entries()){
    const lane=new T.CurvePath();
    for(let j=1;j<path.length;j++){
      const a=path[j-1],b=path[j];
      if(a.x!==b.x||a.z!==b.z)lane.add(new T.LineCurve3(new T.Vector3(a.x,0,a.z),new T.Vector3(b.x,0,b.z)));
    }
    const length=lane.getLength(),progress=(.18+.64*random())*length;
    lane.getPoint(progress/length,p);
    walkers.push({...person(i,p.x,p.z,0),lane,length,progress,speed:.85+.48*random(),pace:1});
  }
  return function walk(dt,visitor,air){
    for(const w of walkers){
      const previous=w.actor.root.position;
      // Slow down for a visitor in the lane without shifting a pedestrian sideways.
      const clear=air||Math.hypot(visitor.x-previous.x,visitor.z-previous.z)>1.18;
      w.pace=T.MathUtils.damp(w.pace,clear?1:0,5,dt);
      w.progress+=dt*w.speed*w.pace;
      const phase=(w.progress/w.length)%2,t=phase<=1?phase:2-phase;
      w.lane.getPoint(t,p);w.lane.getTangent(t,tangent);
      if(phase>1)tangent.negate();
      previous.set(p.x,.012,p.z);w.actor.root.rotation.y=Math.atan2(tangent.x,tangent.z);
      w.actor.pose(w.progress/w.actor.root.scale.x,true);
      w.shade.position.set(p.x+.08,.115,p.z+.04);
    }
  };
}
