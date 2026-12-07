import * as T from '/three/three.module.js';

const brass=new T.MeshStandardMaterial({color:'#c59c6a',metalness:.65,roughness:.33});
const walnut=new T.MeshPhysicalMaterial({color:'#795744',roughness:.36,clearcoat:.3});
const wool=new T.MeshStandardMaterial({color:'#4d8378',roughness:.94});
const china=new T.MeshPhysicalMaterial({color:'#e9d8bb',roughness:.29,clearcoat:.15});
const limestone=new T.MeshStandardMaterial({color:'#f1e4d1',roughness:.51});
const opal=new T.MeshStandardMaterial({color:'#ffedce',emissive:'#ffdc9b',emissiveIntensity:.79});
const revolve=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),48);

// A molded walnut tub and its upholstered lining rise from an arm to a full-height
// back. The closed end caps are visible as the visitor rounds either side.
function tub(inner){
  const positions=[],indices=[],profiles=40;
  const section=inner?[[.462,.515],[.450,.63],[.461,.94],[.481,1.0],[.494,.974],[.496,.51]]
    :[[.464,.437],[.513,.48],[.532,.93],[.520,1],[.487,.995],[.460,.47]];
  for(let i=0;i<=profiles;i++){
    const u=i/profiles,a=(u-.5)*(inner?4.00:4.12),side=Math.abs(2*u-1);
    const max=.735+.52*(1-side**1.85);
    for(const [j,[r,y]] of section.entries()){
      const cy=.50+(y-.50)*(max-.50)/.50;
      positions.push(Math.sin(a)*r,cy,-Math.cos(a)*r*.92-.08*(cy-.5));
      if(i){
        const k=i*section.length+j,q=i*section.length+(j+1)%section.length;
        indices.push(k-section.length,k,q,k-section.length,q,q-section.length);
      }
    }
  }
  for(const i of [0,profiles])for(let j=1;j<section.length-1;j++){
    const base=i*section.length;
    indices.push(base,base+j,base+j+1);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);geo.computeVertexNormals();return geo;
}

function pendantRing(radius){
  return revolve([[radius-.059,-.061],[radius+.034,-.061],[radius+.064,-.033],
    [radius+.064,.06],[radius+.042,.084],[radius-.046,.084],[radius-.065,.057],[radius-.059,-.061]]);
}

export function registrationLounge({x,z,width,depth,shape,box,collide}){
  const wood=walnut.clone(),cloth=wool.clone();wood.side=cloth.side=T.DoubleSide;
  const shell=tub(false),pad=tub(true);
  const cushion=new T.SphereGeometry(1,32,16);
  const shoe=revolve([[0,.103],[.34,.103],[.366,.125],[.35,.155],[.176,.186],[.096,.239],[.073,.433],[.182,.475]]);
  const tableFoot=revolve([[0,.10],[.34,.10],[.36,.128],[.34,.166],[.136,.204],[.085,.31],[.11,.60],[.26,.635]]);
  const tableTop=revolve([[0,0],[.615,0],[.66,.022],[.661,.066],[.643,.087],[0,.087]]);
  const bowl=revolve([[.08,0],[.13,.025],[.185,.154],[.190,.17],[.174,.17],[.116,.048],[.08,.032]]);
  const leaf=new T.SphereGeometry(1,12,9);
  for(const side of [-1,1]){
    const cx=x+side*width*.23,cz=z+depth*.046;
    shape(tableFoot,brass,cx,0,cz,1,1,1);
    shape(tableTop,china,cx,.63,cz,1,1,1);
    shape(bowl,wood,cx,.72,cz,1,1,1);
    for(let i=0;i<9;i++){
      const a=i*2.4,r=.10+.026*Math.sin(i*1.07);
      shape(leaf,cloth,cx+r*Math.sin(a),.93+.028*Math.cos(a),cz+r*Math.cos(a),
        .052,.132,.036,.81*Math.cos(a),a,-.81*Math.sin(a));
    }
    collide(cx,cz,1.32,1.32);
    for(const lateral of [-1,1])for(const end of [-1,1]){
      // The seat nearest each workstation faces the counter, with an open bay
      // beside it. The other three form a conversation group around the table.
      const atDesk=lateral===-side&&end===-1;
      const px=atDesk?x+side*3.23:cx+lateral*1.22,pz=atDesk?z-1.13:cz+end*.96;
      const yaw=atDesk?Math.PI+side*.34:Math.atan2(cx-px,cz-pz);
      shape(shoe,brass,px,0,pz,1,1,1);
      shape(shell,wood,px,0,pz,1,1,1,0,yaw);
      shape(pad,cloth,px,0,pz,1,1,1,0,yaw);
      shape(cushion,cloth,px,.513,pz,.451,.095,.417,0,yaw);
      collide(px,pz,1.02,1.0);
    }
  }
}

// A polished limestone rim turns into the soffit of each glazed rotunda.
// The roof slab uses the same ellipse centers and scale in its cutouts.
export const openingScale=.74;
export function registrationOculi({x,z,height,canopies,shape,box,cyl}){
  for(const {dx,dz,rx,rz} of canopies){
    const rim=revolve([[.991,-.02],[1.047,-.02],[1.058,0],[1.058,.054],[1.027,.115],[1.01,.24],[.991,.24],[.991,-.02]]);
    shape(rim,limestone,x+dx,height-.32,z+dz,rx*openingScale,1,rz*openingScale);
    const lip=revolve([[.989,0],[1.011,0],[1.011,.026],[.989,.026],[.989,0]]);
    shape(lip,brass,x+dx,height-.343,z+dz,rx*openingScale,1,rz*openingScale);
  }
  const well=canopies[0];
  for(const [offset,y,r] of [[.95,4.86,1.44],[-1.02,5.44,1.18]]){
    const cz=z+well.dz+offset,cx=x+well.dx;
    const span=2*well.rx*openingScale*Math.sqrt(1-(offset/(well.rz*openingScale))**2)+.32;
    const tieY=height-.10;
    box(brass,cx,tieY,cz,span,.078,.092);
    for(const side of [-1,1]){
      cyl(brass,cx+side*r,(y+tieY)/2,cz,.014,tieY-y);
      cyl(brass,cx+side*r,y+.10,cz,.042,.10);
    }
    shape(pendantRing(r),brass,cx,y,cz,1,1,1);
    const lens=revolve([[r-.053,0],[r+.040,0],[r+.047,.014],[r-.056,.014],[r-.053,0]]);
    shape(lens,opal,cx,y-.068,cz,1,1,1);
  }
}
