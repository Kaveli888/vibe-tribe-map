import * as T from '/three/three.module.js';

const enamel=new T.MeshPhysicalMaterial({color:'#29696e',metalness:.30,roughness:.27,clearcoat:.73});
const champagne=new T.MeshStandardMaterial({color:'#c9a16e',metalness:.67,roughness:.28});
const stoneware=new T.MeshStandardMaterial({color:'#dbd2bf',roughness:.52,metalness:.06});
const rubber=new T.MeshStandardMaterial({color:'#28383e',roughness:.56});
const linen=new T.MeshPhysicalMaterial({color:'#597d77',roughness:.86,sheen:.60,sheenRoughness:.78,sheenColor:'#8ca299'});
const welt=new T.MeshStandardMaterial({color:'#688b82',roughness:.72});
const light=new T.MeshStandardMaterial({color:'#beeee2',emissive:'#66baad',emissiveIntensity:.71});
let screenFinish;

function display(){
  if(screenFinish)return screenFinish;
  const canvas=document.createElement('canvas');canvas.width=900;canvas.height=600;
  const c=canvas.getContext('2d'),ground=c.createLinearGradient(0,0,900,600);
  ground.addColorStop(0,'#18434c');ground.addColorStop(1,'#183039');
  c.fillStyle=ground;c.fillRect(0,0,900,600);
  // The whole glass face opens the hall's real wallet page. A single action
  // label keeps the kiosk legible from the aisle.
  c.strokeStyle='#a1ddcc';c.lineWidth=11;c.lineJoin='round';
  c.beginPath();c.roundRect(79,88,134,92,14);c.stroke();
  c.beginPath();c.roundRect(157,116,65,38,8);c.fillStyle='#18414a';c.fill();c.stroke();
  c.beginPath();c.arc(173,135,4,0,Math.PI*2);c.fillStyle='#f5d39d';c.fill();
  c.fillStyle='#ffefd4';c.font='650 120px system-ui';c.fillText('Wallet',75,342);
  c.fillStyle='#b7ecdf';c.fillRect(80,405,740,2);
  c.font='550 58px system-ui';c.fillText('Open wallet page',79,511);
  c.strokeStyle='#b7ecdf';c.lineWidth=8;c.lineCap='round';
  c.beginPath();c.moveTo(747,489);c.lineTo(810,489);c.moveTo(788,466);c.lineTo(812,489);c.lineTo(788,512);c.stroke();
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  screenFinish=new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.FrontSide});return screenFinish;
}

function verticalPanel(width,height,r,depth){
  const p=new T.Shape(),w=width/2,h=height/2;
  p.moveTo(-w+r,-h);p.lineTo(w-r,-h);p.quadraticCurveTo(w,-h,w,-h+r);
  p.lineTo(w,h-r);p.quadraticCurveTo(w,h,w-r,h);p.lineTo(-w+r,h);
  p.quadraticCurveTo(-w,h,-w,h-r);p.lineTo(-w,-h+r);p.quadraticCurveTo(-w,-h,-w+r,-h);
  p.closePath();
  if(depth)return new T.ExtrudeGeometry(p,{depth,bevelEnabled:true,bevelSize:.026,bevelThickness:.020,curveSegments:12,bevelSegments:3});
  const geometry=new T.ShapeGeometry(p,12),pos=geometry.attributes.position,uv=geometry.attributes.uv;
  for(let i=0;i<pos.count;i++)uv.setXY(i,.5+pos.getX(i)/width,.5+pos.getY(i)/height);
  return geometry;
}

export function buildBlockchainStations({parent,x,z,shape,box,cyl,roundedSlab,collide}){
  const kx=x+3.20,kz=z-.60,tilt=-.24;
  shape(roundedSlab(1.33,.91,.20,.10),rubber,kx,.025,kz,1,1,1);
  shape(roundedSlab(1.21,.81,.19,.075),champagne,kx,.135,kz,1,1,1);
  // A tapered cast upright leans back below the display; its toe stays on the plinth.
  const column=new T.Shape();
  column.moveTo(-.50,.20);column.lineTo(.50,.20);column.lineTo(.45,.48);
  column.quadraticCurveTo(.42,.91,.29,1.40);column.lineTo(-.29,1.40);
  column.quadraticCurveTo(-.42,.91,-.45,.48);column.closePath();
  const post=new T.ExtrudeGeometry(column,{depth:.32,bevelEnabled:true,bevelThickness:.05,bevelSize:.044,bevelSegments:3});
  shape(post,enamel,kx,0,kz-.18,1,1,1);
  for(let i=-3;i<=3;i++)box(champagne,kx+i*.098,.46,kz+.152,.028,.23,.022);
  const py=1.64,pz=kz-.025,co=Math.cos(tilt),si=Math.sin(tilt);
  function mount(g,finish,depth){
    shape(g,finish,kx,py-si*depth,pz+co*depth,1,1,1,tilt);
  }
  mount(verticalPanel(1.61,1.17,.13,.21),stoneware,-.15);
  mount(verticalPanel(1.48,1.043,.083,.036),rubber,.087);
  const face=new T.Mesh(verticalPanel(1.36,.9067,.053,0),display());
  const glassDepth=.151;
  face.position.set(kx,py-si*glassDepth,pz+co*glassDepth);face.rotation.x=tilt;
  face.name='Blockchain Hall wallet screen';face.userData.href='/blockchain';
  parent.add(face);
  box(light,kx,1.067,kz+.235,.51,.024,.038);
  collide(kx,kz,1.64,.91);

  // The benches face the gallery, angled inward to leave the main aisle open.
  const seat=roundedSlab(2.25,.79,.24,.14),base=roundedSlab(2.34,.83,.25,.14);
  const cushion=roundedSlab(1.08,.75,.15,.095);
  const back=verticalPanel(2.16,.42,.16,.117);
  for(const side of [-1,1]){
    const bx=x+side*5.51,bz=z+.93,angle=side*.26,cos=Math.cos(angle),sin=Math.sin(angle);
    const at=(dx,dz)=>[bx+dx*cos+dz*sin,bz-dx*sin+dz*cos];
    shape(base,stoneware,bx,.327,bz,1,1,1,0,angle);
    shape(seat,linen,bx,.464,bz,1,1,1,0,angle);
    for(const end of [-1,1]){
      const [fx,fz]=at(end*.82,0);
      cyl(champagne,fx,.21,fz,.112,.23);
      cyl(rubber,fx,.102,fz,.17,.046);
      const [sx,sz]=at(end*.556,-.029);
      shape(cushion,linen,sx,.579,sz,1,1,1,0,angle);
      const [px,pz]=at(end*.77,.33);
      box(champagne,px,.733,pz,.072,.54,.083,0,angle);
    }
    const [backX,backZ]=at(0,.345);
    shape(back,welt,backX,.898,backZ,1,1,1,0,angle);
    const [padX,padZ]=at(0,.315);
    shape(back,linen,padX,.899,padZ,.975,.92,.80,0,angle);
    for(const dx of [-.77,0,.77]){
      const [cx,cz]=at(dx,.035);
      collide(cx,cz,.79,1.00);
    }
  }
  return face;
}
