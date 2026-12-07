import * as T from '/three/three.module.js';

const midnight=new T.MeshStandardMaterial({color:'#29283f',metalness:.35,roughness:.34});
const ruby=new T.MeshPhysicalMaterial({color:'#9f3456',metalness:.33,roughness:.27,clearcoat:.67});
const bronze=new T.MeshStandardMaterial({color:'#d4a472',metalness:.67,roughness:.30});
const brassLight=new T.MeshStandardMaterial({color:'#ffe5bd',emissive:'#ffc488',emissiveIntensity:.84});
const roseLight=new T.MeshStandardMaterial({color:'#ffb3bc',emissive:'#dd577b',emissiveIntensity:.58});
const cone=new T.ConeGeometry(1,1,24,1),rim=new T.TorusGeometry(1,.092,8,32);
const screenPlane=new T.PlaneGeometry(1,1);
let screenMaterial;

function holdingGraphic(){
  if(screenMaterial)return screenMaterial;
  const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=560;
  const c=canvas.getContext('2d');
  const back=c.createRadialGradient(640,255,0,650,255,760);
  back.addColorStop(0,'#412a61');back.addColorStop(.58,'#302242');back.addColorStop(1,'#201c32');
  c.fillStyle=back;c.fillRect(0,0,1280,560);
  // Facets fall away at the periphery. Keep the mark and title together inside
  // the centre of the display, as seen through the portrait player's sightline.
  function facet(points,bright,dark){
    const sheen=c.createLinearGradient(points[0][0],0,points[1][0],560);
    sheen.addColorStop(0,bright);sheen.addColorStop(1,dark);
    c.fillStyle=sheen;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();
  }
  for(const side of [-1,1]){
    c.save();c.translate(side===-1?0:1280,0);c.scale(-side,1);
    facet([[0,0],[222,0],[98,307],[0,452]],'#76508a','#39294f');
    facet([[0,560],[0,452],[98,307],[271,560]],'#414168','#4b2f62');
    facet([[98,307],[222,0],[306,0]],'#604778','#3b2e58');
    facet([[98,307],[265,500],[271,560]],'#815788','#43315d');c.restore();
  }
  c.save();c.translate(640,187);
  function ribbon(x1,y1,x2,y2,a,b){
    const g=c.createLinearGradient(x1,y1,x2,y2);g.addColorStop(0,a);g.addColorStop(1,b);
    c.lineWidth=32;c.lineCap='round';
    c.beginPath();c.moveTo(x1+3,y1+5);c.lineTo(x2+3,y2+5);c.strokeStyle='#271932';c.stroke();
    c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=g;c.stroke();
  }
  ribbon(-55,-34,-2,41,'#ffd582','#db698c');
  ribbon(-2,41,55,-39,'#c071de','#63e6df');c.restore();
  c.textAlign='center';c.fillStyle='#ffeddb';c.font='600 32px system-ui';c.fillText('Vibe Tribe',640,296);
  c.font='700 96px system-ui';c.fillText('App Arena',640,401,520);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  screenMaterial=new T.MeshBasicMaterial({map,toneMapped:false});return screenMaterial;
}

function extrude(p,depth,bevel){
  return new T.ExtrudeGeometry(p,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:14});
}

// Each layer of the proscenium has a rolled upper corner and a real side return.
// Geometry is in the plane of the screen, extrusion toward the audience.
function portal(width,height,thickness,depth){
  const p=new T.Shape(),w=width/2,r=.69,t=thickness;
  p.moveTo(-w,0);p.lineTo(-w,height-r);p.quadraticCurveTo(-w,height,-w+r,height);
  p.lineTo(w-r,height);p.quadraticCurveTo(w,height,w,height-r);p.lineTo(w,0);
  p.lineTo(w-t,0);p.lineTo(w-t,height-r);
  p.quadraticCurveTo(w-t,height-t,w-r,height-t);p.lineTo(-w+r,height-t);
  p.quadraticCurveTo(-w+t,height-t,-w+t,height-r);p.lineTo(-w+t,0);p.closePath();
  return extrude(p,depth,Math.min(.045,t*.20));
}
function apron(width){
  const w=width/2,p=new T.Shape();
  p.moveTo(-w,0);p.lineTo(w,0);p.lineTo(w,-1.64);
  p.quadraticCurveTo(w,-2.00,w-.45,-2.04);
  p.bezierCurveTo(w*.42,-2.29,-w*.42,-2.29,-w+.45,-2.04);
  p.quadraticCurveTo(-w,-2.00,-w,-1.64);p.closePath();
  return extrude(p,.39,.035).rotateX(-Math.PI/2);
}

// The curtain gathers at its outer tie and opens toward the projector sightline.
// The folds deepen at the hem so the weave catches alternating light and shadow.
function curtain(side,outer,width,height){
  const vertices=[],colors=[],indices=[],nx=72,ny=20;
  const base=new T.Color('#663054'),light=new T.Color('#bf566e'),color=new T.Color();
  for(let j=0;j<=ny;j++){
    const t=j/ny,gather=Math.exp(-((t-.38)**2)/.031);
    for(let i=0;i<=nx;i++){
      const u=i/nx,a=u*Math.PI*12.0+Math.sin(t*4+u*2)*.24;
      const billow=.5+.5*Math.cos(a);
      const breadth=width*(1-.43*gather);
      vertices.push(side*(outer-u*breadth),t*height+.075*(1-t)*Math.sin(a*.5),
        .77+.058*Math.sin(t*4)+billow*(.19+.08*Math.cos(t*4))-.075*gather);
      color.copy(base).lerp(light,.10+.28*billow+.32*t*t*billow);
      colors.push(color.r,color.g,color.b);
      if(i&&j){const d=j*(nx+1)+i,b=d-nx-1,c=d-1,f=b-1;indices.push(f,b,d,f,d,c)}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
const velvet=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.91,sheen:.72,sheenRoughness:.67,sheenColor:'#9b5177',side:T.DoubleSide});
const lampBody=new T.CylinderGeometry(.18,.21,.39,20);
const lens=new T.CylinderGeometry(.159,.159,.034,20);

export function buildArenaStage({x,rear,halfWidth,shape,box,cyl,material,collide}){
  const width=halfWidth*1.58,screenWidth=Math.min(5.8,width*.47),screenHeight=screenWidth*560/1280;
  const screenBase=1.56,portalHeight=5.28;
  const black=material('#282630'),rubber=material('#1c1e29'),paper=material('#585168');
  const boxAt=(mat,dx,y,dz,w,h,d,...rotation)=>box(mat,x+dx,y,rear+dz,w,h,d,...rotation);
  const shapeAt=(geo,mat,dx,y,dz,w=1,h=1,d=1,...rotation)=>shape(geo,mat,x+dx,y,rear+dz,w,h,d,...rotation);

  const deck=apron(width);
  shapeAt(deck,midnight,0,.022,.055);
  shapeAt(deck,bronze,0,.418,.055,1,.11,1);
  shapeAt(deck,material('#4e3e40'),0,.465,.055,.992,.10,.99);
  // The collider follows the bow of the platform; both side aisles stay clear.
  collide(x,rear+.875,width,1.65);
  collide(x,rear+1.87,width-.32,.34);
  collide(x,rear+2.085,width*.86,.09);
  collide(x,rear+2.16,width*.64,.06);
  collide(x,rear+2.203,width*.40,.026);

  const shellWidth=width*.93;
  boxAt(midnight,0,portalHeight*.50,.29,shellWidth-.13,portalHeight,.25);
  shapeAt(portal(shellWidth,portalHeight,.37,.53),ruby,0,.50,.24);
  shapeAt(portal(shellWidth-.63,portalHeight-.31,.095,.28),bronze,0,.50,.47);
  shapeAt(portal(shellWidth-.84,portalHeight-.42,.045,.17),brassLight,0,.50,.51);
  const innerEdge=screenWidth*.5+.27,outerEdge=shellWidth*.5-.57;
  const hangingHeight=portalHeight-.64;
  boxAt(black,0,portalHeight-.075,.73,shellWidth-1.05,.16,.24);
  for(const side of [-1,1]){
    shapeAt(curtain(side,outerEdge,outerEdge-innerEdge,hangingHeight),velvet,0,.57,0);
    const dx=side*(innerEdge+.32),lightY=portalHeight-.30;
    boxAt(bronze,dx,lightY+.18,.88,.053,.26,.055);
    boxAt(black,dx,lightY,.93,.45,.055,.13);
    for(const arm of [-1,1])boxAt(black,dx+arm*.197,lightY-.12,.92,.051,.26,.076);
    shapeAt(lampBody,midnight,dx,lightY-.27,.94,1,1,1,-.50,0,-side*.22);
    shapeAt(lens,brassLight,dx-side*.038,lightY-.448,1.042,1,1,1,-.50,0,-side*.22);
    // A folded curtain tie spans the narrowed waist, with a short bronze drop.
    const gathered=(outerEdge-innerEdge)*.57;
    boxAt(bronze,side*(outerEdge-gathered*.50),.57+hangingHeight*.38,1.015,gathered,.058,.065);
    cyl(bronze,x+side*(outerEdge-gathered*.77),.57+hangingHeight*.38-.18,rear+1.014,.023,.34);
  }
  const sy=screenBase+screenHeight/2;
  boxAt(black,0,sy,.51,screenWidth+.18,screenHeight+.18,.24);
  shapeAt(screenPlane,holdingGraphic(),0,sy,.637,screenWidth,screenHeight,1);
  boxAt(bronze,0,screenBase-.105,.59,screenWidth+.20,.035,.18);

  for(const side of [-1,1]){
    const dx=side*(width*.439),dz=1.15;
    boxAt(rubber,dx,.60,dz,.86,.18,.58);
    boxAt(black,dx,1.55,dz,.81,1.79,.54);
    boxAt(midnight,dx,1.55,dz+.285,.74,1.69,.035);
    for(const [y,r] of [[1.15,.237],[1.82,.165]]){
      shapeAt(rim,rubber,dx,y,dz+.313,r,r,r);
      shapeAt(cone,paper,dx,y,dz+.310,r*.90,.048,r*.90,Math.PI/2);
    }
    boxAt(black,dx,2.16,dz+.30,.39,.13,.035);
    boxAt(bronze,dx,2.31,dz+.30,.11,.027,.026);
  }

  const lx=-width*.244,lz=1.67;
  boxAt(midnight,lx,.57,lz,1.03,.13,.60);
  boxAt(ruby,lx,1.05,lz,.61,.90,.34,-.10);
  boxAt(bronze,lx-.22,1.04,lz+.182,.041,.77,.030,-.10);
  boxAt(midnight,lx,1.57,lz,1.08,.11,.65,-.10);
  boxAt(ruby,lx,1.66,lz+.245,.99,.16,.085);
  boxAt(roseLight,lx,1.58,lz+.299,.85,.024,.017);
  boxAt(black,lx+.04,1.673,lz-.045,.56,.033,.35);
  boxAt(midnight,lx+.04,1.84,lz+.112,.56,.33,.032,.13);
  boxAt(bronze,lx+.04,1.84,lz+.138,.10,.035,.013,.13);
  cyl(black,x+lx-.35,1.79,rear+lz-.12,.021,.31);
  boxAt(black,lx-.34,1.95,lz-.14,.075,.059,.14,-.27);
}
