import * as T from '/three/three.module.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);

// The glass twists around an open core. Four separate edges give the casting
// thickness, allowing its face, reflection and silhouette to change as you walk.
function ribbonPoint(t,edge,inner=0){
  const a=t*Math.PI*2.18-.62,flare=Math.max(0,Math.sin(t*Math.PI));
  const radius=.70+.27*flare-inner,half=.04+.51*Math.pow(flare,.62);
  return v(radius*Math.sin(a),.48+4.78*t+edge*half,.83*radius*Math.cos(a));
}

function castRibbon(){
  const positions=[],colors=[],indices=[];
  const stops=['#4cd3d3','#8bdacb','#7eb8ea','#af9ae0','#eb8ba1','#ffc277'].map(c=>new T.Color(c));
  const shade=new T.Color();
  for(let i=0;i<=100;i++){
    const t=i/100;
    for(const [edge,inner] of [[1,0],[-1,0],[-1,.11],[1,.11]]){
      positions.push(...ribbonPoint(t,edge,inner).toArray());
      const grade=Math.min(4.99,t*5);
      shade.copy(stops[Math.floor(grade)]).lerp(stops[Math.floor(grade)+1],grade%1);
      shade.multiplyScalar(edge<0?.87:1.08);colors.push(shade.r,shade.g,shade.b);
    }
    if(i)for(let j=0;j<4;j++){
      const p=(i-1)*4+j,q=(i-1)*4+(j+1)%4;
      indices.push(p,q,q+4,p,q+4,p+4);
    }
  }
  indices.push(0,2,1,0,3,2,400,401,402,400,402,403);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

// Revolved upholstered sections follow the two seating alcoves. A recessed
// bronze foot and a separate padded back leave a shadow line below each seat.
function seatSection(profile){
  const points=profile.map(([r,y])=>new T.Vector2(r,y));
  const lathe=new T.LatheGeometry(points,44,-.98,1.96);
  const vertices=Array.from(lathe.attributes.position.array),normals=Array.from(lathe.attributes.normal.array);
  const indices=Array.from(lathe.index.array);
  const outline=points.slice(0,-1),tris=T.ShapeUtils.triangulateShape(outline,[]).flat();
  for(const side of [-1,1]){
    const a=side*.98,first=vertices.length/3;
    for(const {x:r,y} of outline){
      vertices.push(r*Math.sin(a),y,r*Math.cos(a));normals.push(side*Math.cos(a),0,-side*Math.sin(a));
    }
    indices.push(...(side===1?tris.slice().reverse():tris).map(i=>first+i));
  }
  const geo=new T.BufferGeometry();geo.setIndex(indices);
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  return geo;
}

export function centerAtrium({p,block,piece,cylinder,material,stone,gold,lamp,glass,barrier}){
  const part=(g,m,x,y,z,w=1,h=1,d=1,ry=0)=>piece(p,g,m,x,y,z,w,h,d,0,ry);
  const bronze=material('#80664e');
  const ivory=new T.MeshStandardMaterial({color:'#efe4d3',emissive:'#bdaa91',emissiveIntensity:.16,roughness:.58});
  const upholstery=new T.MeshStandardMaterial({color:'#afcec0',roughness:.89});
  // Fritted opal glass shields the service door. Clear sidelights reveal
  // actual plantings and streets beyond the reading alcoves.
  const opal=new T.MeshPhysicalMaterial({color:'#f2ddba',roughness:.37,metalness:.08,
    clearcoat:.43,emissive:'#eccb9d',emissiveIntensity:.32});
  const etched=glass.clone();etched.opacity=.20;
  const steps=20,span=6.65,bottom=.32,top=6.49;
  const back=x=>-7.78+1.00*(x/span)**2;
  for(let i=0;i<steps;i++){
    const x0=span*(2*i/steps-1),x1=x0+span*2/steps;
    const a=v(x0,0,back(x0)),b=v(x1,0,back(x1)),mid=a.clone().lerp(b,.5);
    const yaw=-Math.atan2(b.z-a.z,b.x-a.x),w=a.distanceTo(b);
    const central=Math.abs(mid.x)<3.2;
    block(p,central?opal:etched,mid.x,(top+bottom)/2,mid.z,w,top-bottom,.075,0,yaw);
    block(p,ivory,mid.x,.275,mid.z+.065,w+.005,.54,.32,0,yaw);
    if(i%2===1&&!central)block(p,gold,a.x,3.43,a.z+.11,.044,5.73,.10,0,yaw);
    for(const y of [.56,6.41])block(p,lamp,mid.x,y,mid.z+.17,w+.004,.035,.062,0,yaw);
    barrier(p,a,b);
  }
  const artZ=-6.00;
  // A low stone display apron fills the narrow space behind the lantern.
  // Its arc is also the walk boundary, so a visitor cannot squeeze between
  // the glazing and the sculpture and lose the third-person sightline.
  const apron=new T.Shape();apron.moveTo(-3.33,0);apron.lineTo(-3.33,1.05);
  apron.absellipse(0,1.05,3.33,1.97,Math.PI,0,true);
  apron.lineTo(3.33,0);apron.closePath();
  const slab=new T.ExtrudeGeometry(apron,{depth:.12,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,curveSegments:32});
  slab.rotateX(Math.PI/2);part(slab,ivory,0,.15,-7.75);
  for(let i=0;i<36;i++){
    const a=i*Math.PI/36,b=(i+1)*Math.PI/36;
    barrier(p,v(3.33*Math.cos(a),0,-6.7+1.97*Math.sin(a)),v(3.33*Math.cos(b),0,-6.7+1.97*Math.sin(b)));
  }
  for(const side of [-1,1])barrier(p,v(side*3.33,0,-7.75),v(side*3.33,0,-6.70));
  const plinth=new T.LatheGeometry([[0,.05],[1.25,.05],[1.32,.12],[1.32,.19],[1.23,.24],
    [1.18,.26],[1.18,.37],[1.12,.42],[.96,.46],[0,.46]].map(([r,y])=>new T.Vector2(r,y)),80);
  part(plinth,stone,0,0,artZ);
  for(const [r,y,m] of [[1.26,.22,gold],[1.165,.365,lamp],[.86,.465,gold]]){
    const hoop=new T.TorusGeometry(r,.032,8,80);hoop.rotateX(Math.PI/2);
    part(hoop,m,0,y,artZ);
  }
  const crystal=new T.MeshPhysicalMaterial({vertexColors:true,metalness:.24,roughness:.16,
    emissive:'#809da8',emissiveIntensity:.23,clearcoat:1,clearcoatRoughness:.09,side:T.DoubleSide,envMap:glass.envMap,envMapIntensity:.75});
  part(castRibbon(),crystal,0,0,artZ);
  const luminousEdge=new T.MeshStandardMaterial({color:'#fff1d4',emissive:'#fff1d4',emissiveIntensity:1.35});
  for(const edge of [-1,1]){
    const rail=new T.CatmullRomCurve3(Array.from({length:81},(_,i)=>ribbonPoint(i/80,edge)));
    part(new T.TubeGeometry(rail,92,.021,6,false),luminousEdge,0,0,artZ);
  }
  // A partially open crystal lantern catches reflections at its real thickness.
  // Narrow caps at the top and foot hold the glazing clear of the sculpture.
  const lantern=glass.clone();lantern.opacity=.14;lantern.color.set('#aeedef');lantern.envMapIntensity=.69;
  const y0=.47,y1=5.57,r=1.12,start=1.15,end=2*Math.PI-1.15;
  const sleeve=new T.CylinderGeometry(r,r,y1-y0,72,1,true,start,end-start);
  part(sleeve,lantern,0,(y0+y1)/2,artZ);
  for(const a of [start,end])
    part(cylinder,gold,r*Math.sin(a),(y0+y1)/2,artZ+r*Math.cos(a),.018,y1-y0,.018);
  for(const [y,radius,thickness,m] of [[y0,r,.046,gold],[y1,r,.049,gold],[y1-.068,r,.026,luminousEdge]]){
    const hoop=new T.TorusGeometry(radius,thickness,10,72);hoop.rotateX(Math.PI/2);
    part(hoop,m,0,y,artZ);
  }
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,b=a+Math.PI/8;
    barrier(p,v(1.31*Math.cos(a),0,artZ+1.31*Math.sin(a)),v(1.31*Math.cos(b),0,artZ+1.31*Math.sin(b)));
  }
  const foot=seatSection([[2.7,.09],[3.35,.09],[3.35,.39],[2.7,.39],[2.7,.09]]);
  const cushion=seatSection([[2.55,.36],[3.49,.36],[3.50,.54],[3.43,.61],[2.61,.61],[2.55,.57],[2.55,.36]]);
  const backrest=seatSection([[3.25,.60],[3.50,.52],[3.59,1.06],[3.55,1.13],[3.36,1.13],[3.29,1.07],[3.25,.60]]);
  for(const side of [-1,1]){
    const x=side*6.60,z=-3.03,yaw=Math.PI-side*.28;
    for(const [g,m] of [[foot,bronze],[cushion,upholstery],[backrest,upholstery]])part(g,m,x,0,z,1,1,1,yaw);
    for(let i=0;i<12;i++){
      const a=yaw-.98+i*1.96/12,b=a+1.96/12;
      for(const r of [2.63,3.09,3.49])barrier(p,v(x+r*Math.sin(a),0,z+r*Math.cos(a)),v(x+r*Math.sin(b),0,z+r*Math.cos(b)));
    }
  }
}
