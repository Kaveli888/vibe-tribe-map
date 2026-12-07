import * as T from '/three/three.module.js';
import {registrationLounge,registrationOculi,openingScale} from './registration-lounge.js';
import {blockchainCanopy} from './blockchain-rotunda.js';
import {buildBlockchainGallery} from './blockchain-gallery.js';
import {buildBlockchainStations} from './blockchain-stations.js';
import {registrationCanopies} from './registration-crown.js';
import {buildRegistrationDesk} from './registration-desk.js';
import {limestoneFloor} from './workshop-finishes.js';
import {arenaSeating} from './arena-seating.js';
import {buildArenaStage} from './arena-stage.js';
import {cafeSeating} from './cafe-seating.js';
import {buildCafeBar} from './cafe-bar.js';

const glazing=new T.MeshPhysicalMaterial({
  color:'#b5d4cf',transparent:true,opacity:.18,roughness:.15,metalness:.18,
  clearcoat:.78,clearcoatRoughness:.14,envMapIntensity:.70,depthWrite:false
});
const anodized=new T.MeshStandardMaterial({color:'#323835',metalness:.64,roughness:.33});
const bronze=new T.MeshStandardMaterial({color:'#a17c4b',metalness:.71,roughness:.36});
const meetingGlass=glazing.clone();meetingGlass.color.set('#93bbb8');meetingGlass.opacity=.22;
const spandrel=new T.MeshStandardMaterial({color:'#453d39',roughness:.81,metalness:.08});
const cloth=new T.MeshStandardMaterial({color:'#705965',roughness:.94});
const leather=new T.MeshStandardMaterial({color:'#80614c',roughness:.66});
const solidGlass=new T.MeshPhysicalMaterial({color:'#35494f',metalness:.23,roughness:.16,clearcoat:.82});
let wood,carpet,roomPlan;
function meetingFinishes(teak){
  if(wood)return;
  const grain=teak.map.clone();grain.repeat.set(.72,1.85);grain.needsUpdate=true;
  wood=new T.MeshStandardMaterial({color:'#795e49',map:grain,metalness:.04,roughness:.47});
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#82737f';ctx.fillRect(0,0,64,64);
  for(let i=0;i<64;i+=2){
    ctx.fillStyle=i%4===0?'#6e636e':'#a08e94';ctx.fillRect(0,i,64,1);
    ctx.fillStyle='#51485855';ctx.fillRect(i,0,1,64);
  }
  const weave=new T.CanvasTexture(canvas);weave.colorSpace=T.SRGBColorSpace;
  weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(10,17);
  carpet=new T.MeshStandardMaterial({color:'#776775',map:weave,roughness:1});
  const board=document.createElement('canvas');board.width=448;board.height=224;
  const c=board.getContext('2d'),wash=c.createLinearGradient(0,0,448,224);
  wash.addColorStop(0,'#163238');wash.addColorStop(1,'#20494e');c.fillStyle=wash;c.fillRect(0,0,448,224);
  c.strokeStyle='#59787a';c.lineWidth=1;
  for(let i=0;i<448;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i,224);c.stroke()}
  for(let i=0;i<224;i+=16){c.beginPath();c.moveTo(0,i);c.lineTo(448,i);c.stroke()}
  c.lineWidth=4;c.strokeStyle='#a3cfbd';c.beginPath();c.moveTo(194,194);c.lineTo(94,194);
  c.quadraticCurveTo(48,194,48,155);c.lineTo(48,31);c.lineTo(400,31);c.lineTo(400,155);
  c.quadraticCurveTo(400,194,354,194);c.lineTo(254,194);c.stroke();
  for(const tx of [145,303]){
    c.fillStyle='#bcad87';c.fillRect(tx-16,65,32,96);
    for(const dy of [77,111,145])for(const dir of [-1,1]){
      c.fillStyle='#71a89e';c.fillRect(tx+dir*32-5,dy-7,10,14);
    }
  }
  c.fillStyle='#edd4a1';c.beginPath();c.moveTo(224,148);c.lineTo(212,173);c.lineTo(236,173);c.closePath();c.fill();
  const diagram=new T.CanvasTexture(board);diagram.colorSpace=T.SRGBColorSpace;
  roomPlan=new T.MeshBasicMaterial({map:diagram,color:'#cde3de'});
}

// A rounded horizontal slab with a narrow bevel catches light along table edges and chair cushions.
function roundedSlab(width,depth,radius,thickness){
  const w=width/2,d=depth/2,outline=new T.Shape();
  outline.moveTo(-w+radius,-d);outline.lineTo(w-radius,-d);
  outline.quadraticCurveTo(w,-d,w,-d+radius);outline.lineTo(w,d-radius);
  outline.quadraticCurveTo(w,d,w-radius,d);outline.lineTo(-w+radius,d);
  outline.quadraticCurveTo(-w,d,-w,d-radius);outline.lineTo(-w,-d+radius);
  outline.quadraticCurveTo(-w,-d,-w+radius,-d);
  const geometry=new T.ExtrudeGeometry(outline,{depth:thickness,bevelEnabled:true,bevelSize:.018,bevelThickness:.012,bevelSegments:2,curveSegments:4});
  geometry.rotateX(-Math.PI/2);return geometry;
}
const tableSlab=roundedSlab(1.32,4.92,.24,.085),seatPad=roundedSlab(.48,.46,.10,.075);
const shellProfile=new T.Shape();
shellProfile.moveTo(-.26,-.078);shellProfile.quadraticCurveTo(-.20,-.265,0,-.269);
shellProfile.quadraticCurveTo(.20,-.265,.26,-.078);shellProfile.lineTo(.232,-.065);
shellProfile.quadraticCurveTo(.17,-.216,0,-.220);shellProfile.quadraticCurveTo(-.17,-.216,-.232,-.065);shellProfile.closePath();
const chairBack=new T.ExtrudeGeometry(shellProfile,{depth:.42,bevelEnabled:true,bevelThickness:.018,bevelSize:.012,bevelSegments:2,curveSegments:6});
chairBack.rotateX(Math.PI/2); // Preserve the local -Z backrest beside the front-facing open seat.
const fixtureLight = new T.MeshStandardMaterial({
  color:'#fff5d9', emissive:'#ffe3a6', emissiveIntensity:.85
});

const interiors = {
  cafe: {material:'#574033', fixture:'coffee'},
  arena: {material:'#262739', fixture:'stage'},
  meetings: {material:'#373646', fixture:'meeting'},
  registration: {material:'#34514c', fixture:'reception'},
  blockchain: {material:'#343c48', fixture:'ledger'},
  exchange: {material:'#3d4a54', fixture:'meeting'}
};

export const civicHallHeight = 7.2;

export function buildChair(box,seat,frame,x,z,heading){
  const sin=Math.sin(heading),cos=Math.cos(heading);
  const piece=(mat,dx,y,dz,w,h,d)=>box(mat,x+dx*cos+dz*sin,y,z-dx*sin+dz*cos,w,h,d,0,heading);
  piece(seat,0,.53,0,.49,.12,.49);
  piece(seat,0,.83,-.21,.51,.49,.10);
  for(const legX of [-.18,.18])for(const legZ of [-.17,.17])piece(frame,legX,.30,legZ,.04,.45,.04);
}

export function buildCivicInterior({parent,venue,box,cyl,shape,stone,teak,material,obstacles}){
  const {x,z,width,depth}=venue;
  const style=interiors[venue.id];
  const halfWidth=width*.46, halfDepth=depth*.46;
  const face=z+halfDepth, rear=z-halfDepth;
  const opening=1.6, height=civicHallHeight;
  const conference=style.fixture==='meeting';
  if(conference)meetingFinishes(teak);
  const frame=anodized,trim=bronze,wall=conference?spandrel:material('#b7afa1');
  const glass=conference?meetingGlass:glazing;
  const ceiling=conference?material('#8c8278'):material('#b8b9aa');
  const footing=stone.clone();footing.color.set(conference?'#817b70':'#b3a99c');footing.roughness=.77;
  const collide=(px,pz,w,d)=>obstacles.push([px-w/2,px+w/2,pz-d/2,pz+d/2]);

  const radius=Math.min(halfDepth*.86,halfWidth*(venue.id==='registration'?.30:.53));
  const flatFront=halfWidth-radius;
  const outline=new T.Shape();
  outline.moveTo(-halfWidth,halfDepth);outline.lineTo(halfWidth,halfDepth);
  outline.lineTo(halfWidth,-halfDepth+radius);
  outline.absarc(flatFront,-halfDepth+radius,radius,0,-Math.PI/2,true);
  outline.lineTo(-flatFront,-halfDepth);
  outline.absarc(-flatFront,-halfDepth+radius,radius,-Math.PI/2,-Math.PI,true);
  outline.closePath();
  const slab=new T.ExtrudeGeometry(outline,{depth:1,bevelEnabled:false,curveSegments:8});
  slab.rotateX(-Math.PI/2);
  const uv=slab.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/width,uv.getY(i)/depth);
  shape(slab,stone,x,0,z,1,.08,1);
  const reception=style.fixture==='reception';
  const ledger=style.fixture==='ledger';
  const hasLantern=reception||ledger;
  const floor=hasLantern?limestoneFloor():stone.clone();
  if(ledger)floor.color.set('#c7ded4');
  if(!hasLantern)floor.color.set(style.material).lerp(new T.Color('#b6a598'),.34);
  floor.roughness=hasLantern?.47:.68;
  shape(slab,floor,x,.08,z,.96,.018,.95);
  if(hasLantern){
    const canopies=ledger?[blockchainCanopy(width,depth)]:registrationCanopies(width,depth);
    const openingRatio=ledger?.84:openingScale;
    const roofPlan=outline.clone();
    for(const {dx,dz,rx,rz} of canopies){
      const hole=new T.Path();
      hole.absellipse(dx/1.02,-dz/1.025,rx*openingRatio/1.02,rz*openingRatio/1.025,0,Math.PI*2,true);
      roofPlan.holes.push(hole);
    }
    const roof=new T.ExtrudeGeometry(roofPlan,{depth:1,bevelEnabled:false,curveSegments:40});
    roof.rotateX(-Math.PI/2);
    shape(roof,ceiling,x,height-.30,z,1.02,.30,1.025);
    if(ledger){
      const {dx,dz,rx,rz}=canopies[0];
      const ring=new T.TorusGeometry(1,.012,10,96).rotateX(Math.PI/2);
      shape(ring,trim,x+dx,height-.308,z+dz,rx*openingRatio,2.6,rz*openingRatio);
    }else registrationOculi({x,z,height,canopies,shape,box,cyl});
  }else shape(slab,ceiling,x,height-.30,z,1.02,.30,1.025);
  if(reception){
    // Flush rose terrazzo and paired brass fillets lead to the public writing bay.
    const run=face-(rear+2.72),center=face-run/2;
    const terrazzo=floor.clone();terrazzo.color.set('#d7a69a');
    box(terrazzo,x,.102,center,2.28,.009,run);
    for(const side of [-1,1]){
      box(trim,x+side*1.157,.103,center,.032,.008,run);
      box(trim,x+side*1.235,.103,center,.018,.008,run);
    }
  }else{
    const floorInlay=material('#827c6b');
    for(const side of [-1,1])box(floorInlay,x+side*1.51,.098,z,.025,.004,halfDepth*2-.7);
  }
  // Service counters and the stage need a solid backing. A band of set-back
  // glazing admits daylight above them and gives the rear street a full elevation.
  const sill=style.fixture==='meeting'?1.05:4.65;
  const head=height-.72, bayCount=6, bayWidth=halfWidth*2/bayCount;
  box(footing,x,.18,rear-.06,halfWidth*2,.36,.46);
  box(wall,x,sill/2,rear,halfWidth*2,sill,.27);
  box(frame,x,sill,rear-.07,halfWidth*2,.14,.39);
  box(wall,x,(head+height)/2,rear,halfWidth*2,height-head,.32);
  for(let i=0;i<bayCount;i++){
    const cx=x-halfWidth+(i+.5)*bayWidth,glassHeight=head-sill;
    box(glass,cx,(head+sill)/2,rear+.075,bayWidth-.11,glassHeight,.042);
    box(frame,cx,(head+sill)/2,rear-.025,.056,glassHeight,.12);
    box(trim,cx,head-.04,rear-.13,bayWidth-.13,.045,.12);
    if(conference){
      box(wood,cx,sill*.61,rear-.165,bayWidth-.20,sill*.54,.09);
      box(trim,cx,sill-.06,rear-.19,bayWidth-.14,.032,.08);
      box(frame,cx,4.44,rear-.04,bayWidth-.13,.115,.15);
      box(trim,cx,4.45,rear-.129,bayWidth-.13,.028,.025);
    }else{
      box(footing,cx,sill*.53,rear-.15,bayWidth-.42,sill-.92,.08);
    }
  }
  for(let i=0;i<=bayCount;i++){
    const px=x-halfWidth+i*bayWidth;
    box(frame,px,height/2,rear-.04,.15,height,.28);
    box(trim,px,height/2,rear-.20,.056,height-.25,.055);
    if(conference)box(trim,px,height/2,rear+.112,.037,height-.36,.045);
    box(footing,px,.28,rear-.08,.25,.56,.35);
    box(frame,px,head-.12,rear-.06,.22,.22,.37);
  }
  box(frame,x,height-.23,rear-.08,halfWidth*2+.23,.21,.48);
  collide(x,rear,halfWidth*2,.27);

  // Faceted glazing follows the curved corners of the gallery. Lower stone
  // sills, recessed panes and projecting bronze heads occupy separate planes.
  const fascias={arena:'#983954',blockchain:'#28736c',exchange:'#385e6b',meetings:'#5e5487',cafe:'#517153',registration:'#377774'};
  const fascia=new T.MeshPhysicalMaterial({color:fascias[venue.id],roughness:.32,metalness:.33,
    clearcoat:.74,clearcoatRoughness:.19,envMapIntensity:.69});
  function glazedBay(ax,az,bx,bz){
    const px=(ax+bx)/2,pz=(az+bz)/2;
    const span=Math.hypot(bx-ax,bz-az),angle=-Math.atan2(bz-az,bx-ax);
    const band=(mat,y,h,d)=>box(mat,px,y,pz,span+.016,h,d,0,angle);
    band(glass,2.72,4.86,.042);
    band(footing,.24,.48,.35);
    band(frame,.51,.12,.23);
    band(frame,3.7,.11,.17);
    band(trim,5.28,.18,.40);
    band(frame,5.47,.09,.30);
    band(fascia,6.06,1.22,.29);
    band(trim,6.78,.19,.55);
    band(footing,6.95,.18,.40);
    box(frame,ax,2.87,az,.13,5.68,.24,0,angle);
    const sign=Math.sign((px-x)*Math.sin(angle)+(pz-z)*Math.cos(angle))||1;
    const nx=sign*Math.sin(angle),nz=sign*Math.cos(angle);
    box(trim,ax+nx*.138,2.80,az+nz*.138,.060,5.39,.037,0,angle);
    box(trim,px+nx*.096,3.74,pz+nz*.096,span+.006,.024,.031,0,angle);
    box(frame,ax+nx*.149,6.05,az+nz*.149,.018,1.06,.021,0,angle);
    // Short segments keep the collision outline close to the physical glass.
    const pieces=Math.ceil(span/.44);
    for(let i=0;i<pieces;i++){
      const t=(i+.5)/pieces;
      collide(ax+(bx-ax)*t,az+(bz-az)*t,Math.abs(bx-ax)/pieces+.16,Math.abs(bz-az)/pieces+.16);
    }
  }
  for(const side of [-1,1]){
    const sideX=x+side*halfWidth;
    const cornerZ=face-radius;
    for(let i=0;i<4;i++)glazedBay(sideX,rear+(cornerZ-rear)*i/4,sideX,rear+(cornerZ-rear)*(i+1)/4);
    const at=t=>[x+side*(flatFront+radius*Math.cos(t)),cornerZ+radius*Math.sin(t)];
    for(let i=0;i<6;i++)glazedBay(...at(i*Math.PI/12),...at((i+1)*Math.PI/12));
    for(let i=0;i<2;i++){
      const a=opening+(flatFront-opening)*i/2,b=opening+(flatFront-opening)*(i+1)/2;
      glazedBay(x+side*a,face,x+side*b,face);
    }
    box(frame,x+side*opening,2.59,face,.20,5.18,.46);
    box(trim,x+side*opening,2.61,face+.247,.074,5.08,.065);
    box(footing,x+side*opening,.30,face,.27,.60,.49);
    // Each door is held open against its jamb, with its pull and pivot clear of the central aisle.
    const hingeX=x+side*opening,tipX=hingeX-side*.24,tipZ=face-1.31;
    const leafX=(hingeX+tipX)/2,leafZ=(face+tipZ)/2;
    const leafWidth=Math.hypot(hingeX-tipX,face-tipZ),leafAngle=-Math.atan2(tipZ-face,tipX-hingeX);
    box(glass,leafX,1.72,leafZ,leafWidth,3.28,.042,0,leafAngle);
    box(frame,leafX,3.36,leafZ,leafWidth,.071,.062,0,leafAngle);
    box(trim,leafX,.20,leafZ,leafWidth,.25,.063,0,leafAngle);
    box(trim,tipX,1.73,tipZ,.048,3.27,.048);
    const pullX=tipX-side*.075,pullZ=tipZ+.22;
    cyl(trim,pullX,1.22,pullZ,.030,.54);
    for(const y of [1.03,1.41])box(trim,pullX+side*.042,y,pullZ,.12,.033,.037);
    collide(leafX,leafZ,.32,1.35);
  }
  box(glass,x,6.12,face,opening*2,1.58,.06);
  for(const side of [-1,0,1])box(trim,x+side*(opening-.04),6.12,face+.05,.065,1.58,.12);
  box(frame,x,4.04,face,opening*2,.15,.35);
  box(glass,x,4.64,face,opening*2,1.02,.045);
  box(stone,x,.04,face+.44,opening*2,.08,1.12);
  // The aisle stays open from the entrance to the rear of the hall.
  if(conference){
    // Slatted walnut clouds frame the pendant suspension and absorb sound above each table.
    for(const side of [-1,1]){
      const cx=x+side*halfWidth*.55,pz=z-1;
      box(frame,cx,height-.31,pz,2.22,.18,5.80);
      for(let i=-6;i<=6;i++)box(wood,cx+i*.167,height-.45,pz,.096,.14,5.72);
      for(const edge of [-1,1])box(trim,cx+edge*1.11,height-.40,pz,.045,.08,5.82);
    }
  }else if(!hasLantern){
    for(const row of [-1,0,1]){
      const lightZ=z+row*halfDepth*.59;
      for(const side of [-1,1]){
        const lightX=x+side*halfWidth*.48;
        box(trim,lightX,height-.28,lightZ,.17,.27,.17);
        box(frame,lightX,height-.43,lightZ,halfWidth*.59,.10,.20);
        box(fixtureLight,lightX,height-.49,lightZ,halfWidth*(conference?.24:.55),.03,.09);
      }
    }
  }
  for(const side of [-1,1]){
    const returnX=x+side*(halfWidth-1.05);
    box(stone,returnX,1.45,rear+.54,.19,2.8,.8);
    box(fixtureLight,returnX,2.72,rear+.91,.12,.85,.065);
  }

  let walletScreen;
  if(style.fixture==='stage'){
    buildArenaStage({x,rear,halfWidth,shape,box,cyl,teak,material,collide});
    arenaSeating({x,z,box,shape,roundedSlab,collide});
  }else if(style.fixture==='meeting'){
    for(const side of [-1,1]){
      const tableX=x+side*halfWidth*.55;
      box(wood,tableX,.110,z-1,2.99,.027,5.88);
      box(carpet,tableX,.130,z-1,2.92,.022,5.80);
      shape(tableSlab,wood,tableX,.81,z-1,1,1,1);
      for(const offset of [-1.65,1.65]){
        box(frame,tableX,.46,z-1+offset,.42,.67,.22);
        box(trim,tableX,.18,z-1+offset,.96,.10,.37);
      }
      // The wire channel and personal folios make the clear work surface readable through the glass.
      box(frame,tableX,.908,z-1,.115,.018,2.49);
      for(const direction of [-1,1])for(const row of [-1,0,1]){
        const pz=z-1+row*1.36,px=tableX+direction*.97,heading=-direction*Math.PI/2;
        shape(seatPad,cloth,px,.52,pz,1,1,1,0,heading);
        shape(chairBack,cloth,px,.98,pz,1,1,1,0,heading);
        cyl(frame,px,.38,pz,.052,.27);
        for(const angle of [Math.PI/4,-Math.PI/4])box(frame,px,.22,pz,.058,.062,.52,0,angle);
        if(row===direction){
          box(leather,tableX+direction*.35,.921,pz,.35,.029,.48,0,-direction*.14);
          box('#d6c9b5',tableX+direction*.35,.938,pz,.32,.012,.43,0,-direction*.14);
          box(frame,tableX+direction*.52,.948,pz+.18,.028,.024,.26,0,-direction*.14);
        }
      }
      const shelfX=x+side*(halfWidth-1.2),shelfZ=rear+.56;
      box(wood,shelfX,1.24,shelfZ,1.39,2.20,.32);
      for(let shelf=0;shelf<3;shelf++){
        const y=.61+shelf*.51;
        box(wood,shelfX,y,shelfZ+.17,1.43,.08,.38);
        for(let book=0;book<5;book++){
          const bookHeight=.23+.08*((shelf+book)%3);
          box([cloth,leather,frame][(book+shelf)%3],shelfX-.47+book*.16,y+.04+bookHeight/2,shelfZ+.26,.112,bookHeight,.19);
        }
      }
      if(side===1){
        // An arrival indicator and the actual two-table floor plan sit between window piers.
        const boardX=tableX-.12,boardZ=rear+.31;
        box(wood,boardX,1.52,boardZ,2.22,2.79,.27);
        box(frame,boardX,2.35,boardZ+.18,2.10,1.16,.14);
        box(roomPlan,boardX,2.35,boardZ+.26,1.98,1.02,.025);
        box(trim,boardX,1.69,boardZ+.21,2.20,.057,.11);
        box(wood,boardX,.76,boardZ+.10,2.22,1.15,.49);
        for(let i=-9;i<=9;i++)box(wood,boardX+i*.109,.77,boardZ+.365,.043,1.03,.037);
        collide(boardX,boardZ,2.22,.63);
      }else{
        const laptopX=tableX+.27,laptopZ=z-1.55;
        box(frame,laptopX,.927,laptopZ,.53,.026,.35,0,.12);
        box(frame,laptopX,1.09,laptopZ-.16,.53,.32,.032,-.14,.12);
        box(solidGlass,laptopX,1.09,laptopZ-.138,.49,.278,.017,-.14,.12);
      }
      collide(shelfX,shelfZ,1.43,.70);
      collide(tableX,z-1,2.27,5.18);
    }
  }else if(style.fixture==='coffee'){
    cafeSeating({x,z,box,cyl,shape,teak,material,roundedSlab,collide});
    buildCafeBar({x,rear,counterZ:rear+1.39,counterWidth:halfWidth*1.6,box,cyl,shape,material,stone,teak,collide});
  }else if(reception){
    registrationLounge({x,z,width,depth,shape,box,collide});
    buildRegistrationDesk({x,rear,halfWidth,shape,box,cyl,stone,material,collide});
  }else if(ledger){
    buildBlockchainGallery({x,rear,halfWidth,shape,box,cyl,stone,teak,material,collide});
    walletScreen=buildBlockchainStations({parent,x,z,shape,box,cyl,teak,roundedSlab,collide});
  }

  // The café's shallow forecourt has two open glass door leaves. Bring a guided
  // visitor past both of them before turning toward the coffee bar.
  const centerAisle=style.fixture==='coffee'?new T.Vector3(x+.72,0,z-.52)
    :new T.Vector3(x,0,face-Math.min(4.65,halfDepth*.8));
  if(style.fixture==='stage')centerAisle.set(x,0,z-.14);
  if(reception)centerAisle.set(x+.28,0,z+.60);
  if(ledger)centerAisle.set(x+.25,0,z+.34);
  return {id:venue.id,walletScreen,href:venue.href,x,z,w:halfWidth*2,d:halfDepth*2,roofHeight:height,centerAisle};
}
