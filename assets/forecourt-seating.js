import * as T from '/three/three.module.js';
import {borderPlants,foliage} from './atlas-gardens.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const bow=x=>.24*(1-(x/2.8)**2);

function rounded(path,width,depth,r){
  const x=width/2,z=depth/2;
  path.moveTo(-x+r,-z);path.lineTo(x-r,-z);
  path.quadraticCurveTo(x,-z,x,-z+r);path.lineTo(x,z-r);
  path.quadraticCurveTo(x,z,x-r,z);path.lineTo(-x+r,z);
  path.quadraticCurveTo(-x,z,-x,z-r);path.lineTo(-x,-z+r);
  path.quadraticCurveTo(-x,-z,-x+r,-z);path.closePath();
  return path;
}

// All the bench slats follow the planting trough. Bend the extrusion before
// instancing so the grain, rounded corners and bevels follow one continuous arc.
function casting(width,depth,height,radius,bevel,wall=0,curved=true){
  const profile=rounded(new T.Shape(),width,depth,radius);
  if(wall)profile.holes.push(rounded(new T.Path(),width-2*wall,depth-2*wall,radius-wall));
  const geo=new T.ExtrudeGeometry(profile,{
    depth:height,curveSegments:10,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3
  });
  geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position;
  if(curved)for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)+bow(pos.getX(i)));
  geo.computeVertexNormals();return geo;
}

// Broad leaves grow on individual petioles. The blade folds along a pale
// midrib, and the heavier outer leaves arch back toward the planting bed.
function canna(){
  const positions=[],colors=[],indices=[];
  const base=new T.Color(),tip=new T.Color('#99ad65'),shade=new T.Color();
  const heights=[1.04,1.48,.96,1.68,1.22,1.55,.88,1.27,1.06];
  for(const [leaf,height] of heights.entries()){
    const a=leaf*2.40+.23*Math.sin(leaf*4),dx=Math.cos(a),dz=Math.sin(a);
    const reach=.52+.27*Math.cos(leaf*1.6),droop=.15+.14*Math.sin(leaf*.71);
    base.set(['#397154','#547e4b','#376e53','#5a8b58'][leaf%4]);
    const first=positions.length/3,rows=16;
    for(let j=0;j<=rows;j++){
      const t=j/rows,blade=Math.max(0,(t-.23)/.77),distance=.09+t*t*reach;
      const width=.012*(1-t)+.22*Math.pow(Math.max(0,Math.sin(Math.PI*blade)),.78);
      const y=height*t-droop*blade**3;
      for(const flank of [-1,-.12,0,.12,1]){
        const twist=flank*width,fold=(1-Math.abs(flank))*.23*width;
        positions.push(dx*distance-dz*twist,y+fold+twist*.16*Math.sin(leaf),dz*distance+dx*twist);
        shade.copy(base).lerp(tip,.16+.18*t+.24*(flank===0));
        shade.multiplyScalar(.85+.13*(flank>0)+.065*Math.sin(j*3.3+leaf));
        colors.push(shade.r,shade.g,shade.b);
      }
      if(j)for(let k=0;k<4;k++){
        const pos=first+j*5+k;
        indices.push(pos-5,pos,pos-4,pos-4,pos,pos+1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);
  geo.computeVertexNormals();return geo;
}

function underSeat(){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=48;
  const c=canvas.getContext('2d');c.scale(64,24);
  const shade=c.createRadialGradient(1,1,.06,1,1,1);
  shade.addColorStop(0,'rgba(60,44,42,.32)');shade.addColorStop(.67,'rgba(65,45,41,.20)');
  shade.addColorStop(1,'rgba(65,45,41,0)');c.fillStyle=shade;c.fillRect(0,0,2,2);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  return new T.Mesh(new T.PlaneGeometry(4.30,.92),mat);
}

export function forecourtSeating({hall,stone,wood,metal,light,material,block,piece,cylinder,barrier}){
  const base=casting(5.64,1.75,.084,.47,.032);
  const foot=casting(5.47,1.00,.13,.46,.027);
  const trough=casting(5.56,1.08,.55,.48,.034,.14);
  const soil=casting(5.29,.81,.04,.34,.009);
  const slat=casting(3.70,.122,.060,.052,.016);
  const backrest=casting(3.69,.085,.146,.035,.018);
  const endBlock=casting(.24,.69,.48,.105,.029);
  const tallLeaves=canna(),seatShadow=underSeat();
  const charcoal=material('#384449'),earth=material('#524437');
  const bronze=new T.MeshStandardMaterial({color:'#846b52',metalness:.57,roughness:.38});
  for(const side of [-1,1]){
    const bay=new T.Group();
    bay.position.set(side*9.12,0,1.72);bay.rotation.y=-side*.065;
    hall.add(bay);bay.updateWorldMatrix(true,false);
    const part=(geo,mat,x,y,z,w=1,h=1,d=1,ry=0)=>piece(bay,geo,mat,x,y,z,w,h,d,0,ry);
    part(base,stone,0,.044,.31);
    const shade=seatShadow.clone();shade.rotation.x=-Math.PI/2;
    shade.position.set(0,.166,.91);bay.add(shade);
    part(foot,bronze,0,.125,0);
    part(trough,stone,0,.237,0);
    part(soil,earth,0,.69,0);
    for(const x of [-1.89,1.89])part(endBlock,stone,x,.14,.60);
    for(const x of [-1.46,0,1.46]){
      const z=bow(x);
      block(bay,bronze,x,.48,z+.77,.085,.13,.69);
      block(bay,bronze,x,.74,z+.52,.057,.57,.067);
    }
    for(let i=0;i<4;i++)part(slat,wood,0,.55,.60+i*.143);
    for(const y of [.78,.956])part(backrest,wood,0,y,.536);
    // Alternate soft flowers and broad leaves along the bed, leaving soil
    // visible around the lamp and at the rounded ends of the stone rim.
    for(let i=0;i<16;i++){
      const x=-2.42+i*.319,flower=(i+side+1)%5<3;
      const z=bow(x)+Math.sin(i*2.4)*.17;
      const scale=.82+.29*(1+Math.cos(i*1.53+side));
      part(borderPlants[Number(flower)],foliage,x,.74,z,scale,scale*(i%4===1?1.32:1),scale,i*2.39);
    }
    part(tallLeaves,foliage,side*1.97,.735,.03,.94,1.06,.78,side*.48);
    part(tallLeaves,foliage,side*1.24,.735,.07,.63,.65,.60,side*1.86);
    // Frosted reading lights at the plaza-facing ends rest on the stone apron.
    const x=-side*2.35,z=bow(x)+.77;
    part(cylinder,metal,x,.205,z,.145,.16,.145);
    part(cylinder,charcoal,x,.48,z,.092,.43,.092);
    part(cylinder,light,x,.91,z,.088,.44,.088);
    part(cylinder,metal,x,1.152,z,.107,.066,.107);
    // Follow the curved outer face and the seat edge in local metres, leaving
    // the entire surveyed doorway and the path from the fountain open.
    for(const offset of [-.40,.01,.42,.81]){
      const half=offset>.42?2.15:2.56;
      for(let i=0;i<8;i++){
        const a=half*(i/4-1),b=half*((i+1)/4-1);
        barrier(bay,v(a,0,bow(a)+offset),v(b,0,bow(b)+offset));
      }
    }
  }
}


// Pair the studios' glazed front corners with planted stone troughs. The ends
// step around the entrance kiosks and stay inside the surveyed building apron.
export function studioWindowBeds({studio,lab,stone,bronze,ruby,blue,material,piece,barrier}){
  const earth=material('#493b32');
  const leaves=canna();
  for(const [group,workshop] of [[studio,false],[lab,true]]){
    const length=workshop?2.38:2.15,depth=workshop?.95:1.03;
    const foot=casting(length-.14,depth-.13,.105,.26,.025,0,false);
    const trough=casting(length,depth,.48,.32,.043,.108,false);
    const soil=casting(length-.19,depth-.19,.05,.225,.009,0,false);
    const belt=casting(length+.015,depth+.015,.040,.32,.010,.05,false);
    for(const side of [-1,1]){
      const bed=new T.Group();
      bed.position.set(side*(workshop?6.69:6.41),.014,.80);
      bed.rotation.y=side*(workshop?.17:.26);
      group.add(bed);bed.updateWorldMatrix(true,false);
      const part=(geo,mat,x,y,z,w=1,h=1,d=1,angle=0)=>piece(bed,geo,mat,x,y,z,w,h,d,0,angle);
      part(foot,bronze,0,.012,0);
      part(trough,stone,0,.117,0);
      part(soil,earth,0,.509,0);
      part(belt,workshop?blue:ruby,0,.204,0);
      for(let i=0;i<9;i++){
        const x=(i-4)*(length-.61)/8,z=.16*Math.cos(i*2.40+side);
        const scale=.77+.24*Math.sin(i*1.80+side);
        part(borderPlants[workshop?Number(i%3===0):Number(i%4!==1)],foliage,x,.554,z,scale,scale,scale,i*2.4);
      }
      for(const [i,x] of (workshop?[-.57,.12,.67]:[-.53,.44]).entries()){
        const tall=workshop?.81+i*.10:1.12-i*.23;
        part(leaves,foliage,x,.56,-.09,.55,tall,.55,side*(i*1.8+.42));
      }
      for(const z of [-.33,0,.33])barrier(bed,v(-length*.44,0,z),v(length*.44,0,z));
    }
  }
}
