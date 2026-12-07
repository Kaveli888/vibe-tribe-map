import * as T from '/three/three.module.js';

const ink='#27384a';
const glazing=new T.MeshPhysicalMaterial({color:'#9cd8d8',metalness:.10,roughness:.16,
  clearcoat:.75,transparent:true,opacity:.30,depthWrite:false,side:T.DoubleSide});
const speaker=new T.CylinderGeometry(1,1,1,24);
speaker.rotateX(Math.PI/2);
const light=new T.MeshStandardMaterial({color:'#fff0cd',emissive:'#ffd49b',emissiveIntensity:.85});
const variants=['workshop','gallery','studio'];
const storefrontKind={'jade-workshop':'workshop','skylight-gallery':'gallery','coral-studio':'studio'};

function memberKind(room){
  return storefrontKind[room.storefront||room.art]||variants[Math.abs(room.slot||0)%variants.length];
}

// Unit round-corner slab shared by the step, cantilever, raised beds and roof monitors.
const outline=new T.Shape();
outline.moveTo(-.39,-.5);outline.lineTo(.39,-.5);outline.quadraticCurveTo(.5,-.5,.5,-.39);
outline.lineTo(.5,.39);outline.quadraticCurveTo(.5,.5,.39,.5);
outline.lineTo(-.39,.5);outline.quadraticCurveTo(-.5,.5,-.5,.39);
outline.lineTo(-.5,-.39);outline.quadraticCurveTo(-.5,-.5,-.39,-.5);
const slab=new T.ExtrudeGeometry(outline,{depth:1,bevelEnabled:false,curveSegments:5});
slab.translate(0,0,-.5);slab.rotateX(-Math.PI/2);
const vaultGeometry=new T.CylinderGeometry(1,1,1,32,1,true,0,Math.PI);
vaultGeometry.rotateZ(Math.PI/2);
vaultGeometry.rotateY(Math.PI/2);
const archEnd=new T.CircleGeometry(1,32,0,Math.PI);
const ring=new T.TorusGeometry(1,.037,8,48,Math.PI);

export function buildMemberStudio({room,x,z,w,d,h,top,roofWidth,roofDepth,color,box,shape,cyl,orb,brass,stone,teak,obstacles}){
  const kind=memberKind(room),front=z+d/2,glassColor=kind==='studio'?'#895267':kind==='gallery'?'#467989':'#3e7b78';
  const accent=kind==='studio'?'#e29b75':kind==='gallery'?'#e0c8a0':'#91c5ac';
  const cap=(finish,px,y,pz,width,height,depth)=>shape(slab,finish,px,y,pz,width,height,depth);
  // The front door lines up with the map even where the canopy and flower beds project.
  cap(stone,x,.045,z,w+.72,.09,d+.72);
  cap(color,x,h+.18,z,w+.45,.35,d+.46);
  cap(brass,x,h+.37,z,w+.54,.075,d+.55);
  cap(ink,x,h-.38,front-.22,w+.45,.29,1.98);
  cap(color,x,h-.16,front-.22,w+.57,.28,2.08);
  box(light,x,h-.52,front+.67,w-.45,.035,.072);

  // Window seats and working displays occupy the sides with a clear, walkable central aisle.
  for(const side of [-1,1]){
    const px=x+side*(w/2-.41);
    for(const finish of [brass,accent]){
      const dx=finish===brass?0:.13;
      box(finish,px-side*dx,h*.46,front-.18,.10,h*.88,.24);
    }
    const bedX=x+side*(w/2-.92),bedZ=front+.47;
    cap(stone,bedX,.23,bedZ,1.62,.44,.95);
    cap(brass,bedX,.46,bedZ,1.63,.045,.95);
    for(let i=0;i<5;i++){
      const dx=(i-2)*.245,dz=Math.sin(i*2)*.16;
      orb(i%2?'#568464':'#406e56',bedX+dx,.61,bedZ+dz,.30,.22,.21);
      orb(i%3?'#eab885':'#be6984',bedX+dx,.77,bedZ+dz,.083,.11,.077);
    }
    obstacles.push([bedX-.82,bedX+.82,bedZ-.48,bedZ+.48]);
    // A real, transparent curtain wall exposes the depth of each side aisle.
    const sideX=x+side*w/2,sideZ=z-.02;
    box(stone,sideX,.28,sideZ,.18,.56,d);
    box(glazing,sideX,h*.51,sideZ,.055,h-.82,d-.17);
    const bays=Math.max(3,Math.round(d/2.5));
    for(let j=0;j<=bays;j++){
      const pz=z+(j/bays-.5)*(d-.12);
      box(brass,sideX,h*.51,pz,.14,h-.18,.085);
    }
    box(ink,sideX,h*.72,sideZ,.13,.09,d);
    obstacles.push([sideX-.1,sideX+.1,z-d/2,z+d/2]);
  }

  // The street frame follows the use of the building, even below the common roofline.
  if(kind==='workshop'){
    for(const side of [-1,1]){
      const px=x+side*w*.43;
      for(let i=0;i<4;i++){
        const pz=front-.42-i*.53;
        box(teak,px,h*.52,pz,.24,h*.88,.23,0,side*.24);
        box(accent,px-side*.13,h*.52,pz,.055,h*.85,.21,0,side*.24);
      }
      box(color,px,h-.54,front-.78,.71,.52,2.72);
    }
  }else if(kind==='gallery'){
    const span=w*.18,rise=h*.54;
    for(const side of [-1,1]){
      const midpoint=x+side*w*.33;
      for(const offset of [-.20,.27]){
        shape(ring,brass,midpoint,h-rise-.48,front+offset,span,rise,1.95);
        box(stone,midpoint+side*span,(h-rise-.48)/2,front+offset,.23,h-rise-.48,.25);
      }
    }
  }else{
    for(const side of [-1,1]){
      const px=x+side*w*.44;
      for(let j=0;j<3;j++){
        const shift=side*j*.15;
        box(j%2?accent:color,px+shift,h*.50,front-.05+j*.11,.28,h*.92,.45,0,0,-side*.105);
      }
      box(light,px-side*.18,h*.50,front+.18,.052,h*.85,.07,0,0,-side*.105);
    }
  }

  const rear=z-d/2+.23;
  if(kind==='gallery'){
    // Uploaded art uses the center wall. The flanking reliefs are built from colored pieces.
    for(const side of [-1,1]){
      const px=x+side*w*.31;
      box(teak,px,2.88,rear+.045,1.86,2.32,.14);
      box('#e8d9bb',px,2.88,rear+.13,1.70,2.16,.045);
      for(let j=0;j<3;j++)
        box([color,'#c87d68','#b09c63'][j],px+(j-1)*.30,2.68+.23*j,rear+.17+j*.024,.42,1.12-j*.13,.07,0,0,-.29*j);
      box(brass,px,4.25,rear+.11,1.32,.10,.27);
      box(light,px,4.19,rear+.17,1.19,.035,.19);
    }
  }else{
    for(const side of [-1,1]){
      const px=x+side*w*.32;
      box(teak,px,1.08,rear+.41,2.55,.15,.90);
      box(color,px,.56,rear+.40,2.41,.92,.84);
      for(let j=0;j<3;j++)box(brass,px,.33+j*.27,rear+.84,.57,.035,.055);
      if(kind==='workshop'){
        for(let j=0;j<2;j++){
          const sy=2+j*1.03;
          box(teak,px,sy,rear+.34,2.59,.10,.63);
          for(let i=0;i<5;i++){
            const height=.22+.085*((i+j)%4);
            box(i%2?accent:color,px+(i-2)*.41,sy+.05+height/2,rear+.35,.31,height,.32);
            box('#efddbb',px+(i-2)*.41,sy+.14,rear+.52,.16,.065,.016);
          }
        }
      }else{
        box(ink,px,1.88,rear+.42,1.06,1.45,.65);
        for(const [sy,r] of [[1.65,.30],[2.25,.12]]){
          shape(speaker,brass,px,sy,rear+.76,r,r,.06);
          shape(speaker,ink,px,sy,rear+.80,r*.82,r*.82,.055);
        }
        for(let i=-3;i<=3;i++)
          box(i%2?color:accent,px+i*.27,3.48,rear+.17,.16,1.20-.15*Math.abs(i),.18);
      }
    }
  }

  const rw=roofWidth*.78,rd=roofDepth*.73,centerZ=z-.18;
  if(kind==='gallery'){
    const rise=Math.min(2.7,rd*.46);
    cap(brass,x,top+.11,centerZ,rw+.24,.21,rd+.20);
    // The barrel runs along Z, so its open arched end faces the street.
    shape(vaultGeometry,glazing,x,top+.18,centerZ,rw/2,rise,rd);
    for(const side of [-1,1]){
      shape(archEnd,glazing,x,top+.18,centerZ+side*rd/2,rw/2,rise,1);
      for(const t of [-.55,0,.55]){
        const height=rise*Math.sqrt(1-t*t);
        box(brass,x+rw*.5*t,top+.18+height/2,centerZ+side*rd/2,.059,height,.088);
      }
    }
    for(const t of [-.5,-.25,0,.25,.5])
      shape(ring,brass,x,top+.18,centerZ+t*rd,rw/2,rise,.95);
    for(const [dx,dy] of [[0,1],[-.7,.714],[.7,.714]])
      box(accent,x+rw*.5*dx,top+.18+dy*rise,centerZ,.065,.065,rd);
    return top+.22+rise;
  }
  if(kind==='workshop'){
    const rise=Math.min(1.78,rw*.24),bay=rw/3;
    // Each pitched panel meets a vertical north light, giving the workshop a sawtooth skyline.
    for(let j=0;j<3;j++){
      const px=x+(j-1)*bay,slope=Math.atan2(rise,bay);
      box(glassColor,px,top+.16+rise/2,centerZ,Math.hypot(rise,bay),.13,rd,0,0,slope);
      box(glazing,px+bay/2,top+.16+rise/2,centerZ,.065,rise,rd);
      for(const side of [-1,1])
        box(brass,px,top+.16+rise/2,centerZ+side*rd/2,Math.hypot(rise,bay),.086,.10,0,0,slope);
      box(accent,px+bay/2,top+.16+rise,centerZ,.13,.12,rd+.06);
    }
    return top+.26+rise;
  }
  // A stepped radio booth sets a different skyline for recording studios.
  const rx=x+rw*.10;
  for(let j=0;j<2;j++){
    const width=rw*(1-j*.27),depth=rd*(1-j*.3),y=top+.12+j*.87;
    cap(color,rx,y,centerZ,width+.24,.24,depth+.22);
    cap(glazing,rx,y+.46,centerZ,width,.68,depth);
    cap(brass,rx,y+.86,centerZ,width+.15,.10,depth+.10);
    for(const t of [-.38,0,.38])
      box(accent,rx+width*t,y+.51,centerZ+depth*.5,.057,.71,.09);
  }
  return top+1.93;
}
