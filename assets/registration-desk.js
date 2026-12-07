import * as T from '/three/three.module.js';

const brass=new T.MeshStandardMaterial({color:'#cba76f',metalness:.68,roughness:.28});
const teal=new T.MeshPhysicalMaterial({color:'#246164',roughness:.32,metalness:.19,clearcoat:.6});
const graphite=new T.MeshStandardMaterial({color:'#354047',roughness:.41,metalness:.35});
const oak=new T.MeshStandardMaterial({color:'#8b634f',roughness:.54});
const warm=new T.MeshStandardMaterial({color:'#fff2d8',emissive:'#ffca85',emissiveIntensity:1.02});
const paper=new T.MeshStandardMaterial({color:'#e6dbc6',roughness:.88});
const plane=new T.PlaneGeometry(1,1),hoop=new T.TorusGeometry(1,.020,8,72);
let limestone,atlas,directoryTitle;

function finishes(stone){
  if(limestone)return;
  limestone=stone.clone();limestone.map=null;limestone.color.set('#dfceb7');limestone.roughness=.51;limestone.metalness=.08;
  const tex=new T.TextureLoader().load('/assets/vibe-tribe-city-atlas.webp');
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  atlas=new T.MeshBasicMaterial({map:tex,color:'#ece7da',toneMapped:false});
  const c=document.createElement('canvas');c.width=896;c.height=120;
  const ctx=c.getContext('2d');ctx.fillStyle='#235653';ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle='#ffedcb';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='620 75px system-ui';
  ctx.fillText('City directory',448,58);
  const title=new T.CanvasTexture(c);title.colorSpace=T.SRGBColorSpace;title.anisotropy=4;
  directoryTitle=new T.MeshBasicMaterial({map:title,toneMapped:false});
}
function extruded(profile,depth,bevel=.035){
  return new T.ExtrudeGeometry(profile,{depth,curveSegments:18,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3});
}
function rounded(w,h,r){
  const x=w/2,y=h/2,p=new T.Shape();
  p.moveTo(-x+r,-y);p.lineTo(x-r,-y);p.quadraticCurveTo(x,-y,x,-y+r);
  p.lineTo(x,y-r);p.quadraticCurveTo(x,y,x-r,y);p.lineTo(-x+r,y);
  p.quadraticCurveTo(-x,y,-x,y-r);p.lineTo(-x,-y+r);p.quadraticCurveTo(-x,-y,-x+r,-y);
  return p;
}
function counterWing(w,side){
  const p=new T.Shape();
  // A straight staff-side edge, rounded end and bowed public face.
  const at=(u,z)=>[side*u,-z];
  p.moveTo(...at(0,-.47));p.lineTo(...at(w-.5,-.47));
  p.bezierCurveTo(...at(w+.15,-.43),...at(w+.18,.32),...at(w-.40,.42));
  p.bezierCurveTo(...at(w*.72,.57),...at(w*.25,.66),...at(.16,.59));
  p.quadraticCurveTo(...at(0,.57),...at(0,.43));p.closePath();return p;
}

// One accessible bay opens onto the main aisle. The pictures and shelving
// above the staff aisle all stand on the rear side of the counter.
export function buildRegistrationDesk({x,rear,halfWidth,shape,box,cyl,stone,material,collide}){
  finishes(stone);
  const boxAt=(mat,dx,y,dz,w,h,d,...rotation)=>box(mat,x+dx,y,rear+dz,w,h,d,...rotation);
  const shapeAt=(geo,mat,dx,y,dz,w=1,h=1,d=1,...rotation)=>shape(geo,mat,x+dx,y,rear+dz,w,h,d,...rotation);
  const counterZ=2.08,bay=1.32,wingWidth=halfWidth*.55-bay,ink=material('#334e50');
  const monitor=extruded(rounded(.92,.54,.048),.074,.014);
  const plinth=extruded(rounded(.63,.37,.065),.055,.014).rotateX(-Math.PI/2);
  for(const side of [-1,1]){
    const start=side*bay,p=counterWing(wingWidth,side);
    shapeAt(extruded(p,.16).rotateX(-Math.PI/2),graphite,start,.055,counterZ,.993,1,.93);
    shapeAt(extruded(p,.76).rotateX(-Math.PI/2),teal,start,.236,counterZ);
    shapeAt(extruded(p,.035,.014).rotateX(-Math.PI/2),brass,start,1.003,counterZ,1.005,1,1.018);
    shapeAt(extruded(p,.13).rotateX(-Math.PI/2),limestone,start,1.056,counterZ,1.014,1,1.072);
    // Fluted enamel on the end of each wing leaves a quiet face at the central desk.
    for(let i=0;i<14;i++){
      const t=.12+i*.046,dx=start+side*wingWidth*t;
      const front=.599+.066*Math.sin(Math.PI*t)-.16*t*t;
      cyl(teal,x+dx,.614,rear+counterZ+front,.040,.66);
    }
    collide(x+side*(bay+wingWidth*.47),rear+counterZ+.042,wingWidth*.94,.94);
    collide(x+side*(bay+wingWidth*.42),rear+counterZ+.48,wingWidth*.82,.20);
    collide(x+side*(bay+wingWidth*.97),rear+counterZ-.025,wingWidth*.07,.67);

    const mx=side*(bay+wingWidth*.38),mz=counterZ+.03;
    shapeAt(plinth,graphite,mx,1.208,mz);
    boxAt(brass,mx,1.435,mz,.10,.39,.10);
    shapeAt(monitor,graphite,mx,1.70,mz,1,1,1,0,-side*.14);
    boxAt(ink,mx,1.70,mz+.095,.56,.28,.023,0,-side*.14);
    for(let i=-3;i<=3;i++)boxAt(graphite,mx+i*.063,1.67,mz+.113,.022,.118,.016,0,-side*.14);
    // The display faces the staff aisle. Visitors see its stand and rear casing.
    shapeAt(plane,atlas,mx,1.70,mz-.026,.43,.43,1,0,Math.PI-side*.14);
    boxAt(graphite,mx,1.218,mz-.29,.59,.031,.18,0,-side*.14);
    const forms=mx+side*.85;
    for(let i=0;i<3;i++)boxAt(i===1?oak:paper,forms+i*.023,1.22+i*.031,counterZ+.13,.42,.025,.30,0,side*.16);
  }
  // Cantilever the writing surface over the recessed modesty panel, leaving
  // knee clearance through its full width. Its front is flush with the aisle.
  const low=extruded(rounded(bay*2+.06,.94,.12),.083,.018).rotateX(-Math.PI/2);
  shapeAt(low,limestone,0,.763,counterZ+.10);
  boxAt(teal,0,.40,counterZ-.306,bay*2,.72,.14);
  for(const side of [-1,1])boxAt(brass,side*(bay-.09),.443,counterZ-.18,.08,.58,.25);
  collide(x,rear+counterZ+.10,bay*2,.94);

  // The raised cartographic panel uses the exact illustrated atlas shown by the city.
  const centre=3.25,displayY=2.76,mapSize=2.28;
  const backPanel=extruded(rounded(4.22,4.25,.54),.21,.055);
  shapeAt(backPanel,brass,0,centre,.20);
  shapeAt(extruded(rounded(4.09,4.11,.49),.13),teal,0,centre,.39);
  shapeAt(extruded(rounded(2.50,2.50,.055),.055,.012),brass,0,displayY,.55);
  shapeAt(plane,atlas,0,displayY,.634,mapSize,mapSize,1);
  shapeAt(plane,directoryTitle,0,4.53,.580,3.29,.44,1);
  boxAt(warm,0,4.18,.56,1.16,.025,.029);

  for(const side of [-1,1]){
    const wingX=side*4.62;
    boxAt(limestone,wingX,2.58,.26,4.71,4.29,.35);
    for(let i=-5;i<=5;i++){
      const dx=wingX+i*.405,upper=4.34+.21*Math.cos(i*.35);
      boxAt(limestone,dx,upper*.5+.12,.47,.12,upper-.26,.18);
    }
    const cabinet=side*5.33,cz=.75;
    boxAt(oak,cabinet,.59,cz,2.19,1.03,.64);
    collide(x+cabinet,rear+cz,2.19,.64);
    boxAt(limestone,cabinet,1.158,cz,2.27,.096,.72);
    boxAt(teal,cabinet,2.10,.53,1.98,1.74,.110);
    for(const dx of [-1.04,1.04])boxAt(brass,cabinet+dx,2.05,cz,.068,1.82,.58);
    for(const y of [1.61,2.29,2.97]){
      boxAt(oak,cabinet,y,cz,2.15,.09,.53);
      boxAt(warm,cabinet,y-.061,cz+.195,1.97,.022,.032);
      if(y<2.9)for(let i=-2;i<=2;i++){
        const h=.25+.045*((i+3)%3);
        boxAt(i%2===0?paper:ink,cabinet+i*.21,y+h*.5+.053,cz,.15,h,.24,0,0,i===2?-.08:0);
      }
    }
  }
  // Two suspended rings echo the warm concentric lights beneath the painted rotunda.
  for(const [r,y] of [[1.44,5.41],[.94,5.13]]){
    shapeAt(hoop,brass,0,y,counterZ+.08,r,r,r,Math.PI/2);
    shapeAt(hoop,warm,0,y-.042,counterZ+.08,r*.99,r*.99,r*.99,Math.PI/2);
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3;
      cyl(brass,x+Math.cos(a)*r,(7.09+y)/2,rear+counterZ+.08+Math.sin(a)*r,.012,7.09-y);
    }
  }
}
