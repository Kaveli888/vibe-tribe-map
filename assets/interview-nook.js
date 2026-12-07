import * as T from '/three/three.module.js';

// The camera rig and key light share this seated eye position in studio coordinates.
export const interviewSeat=Object.freeze({x:3.78,y:1.90,z:-2.05});
const v=(x,y,z)=>new T.Vector3(x,y,z);
const brass=new T.MeshStandardMaterial({color:'#c5a174',metalness:.68,roughness:.31});
const footFinish=new T.MeshStandardMaterial({color:'#664540',metalness:.16,roughness:.54});
const chenille=new T.MeshPhysicalMaterial({color:'#d47873',roughness:.90,sheen:.76,sheenRoughness:.74,sheenColor:'#e7a39b'});
const bolster=new T.MeshPhysicalMaterial({color:'#9c5967',roughness:.92,sheen:.51,sheenRoughness:.80,sheenColor:'#cc8b93'});
const welting=new T.MeshStandardMaterial({color:'#b4696b',roughness:.84});
const shade=new T.MeshStandardMaterial({color:'#f2d7ac',emissive:'#ffc791',emissiveIntensity:.42,roughness:.73,side:T.DoubleSide});
const cylinder=new T.CylinderGeometry(1,1,1,24);
const taperedFoot=new T.CylinderGeometry(.058,.035,.230,16);
const unitSphere=new T.SphereGeometry(1,16,12);

// Project the faces onto a box with a quarter-ellipsoid at each corner. This
// keeps the broad seat surface flat while giving the edges a rolled upholstery profile.
function cushion(w,h,d,r){
  const geo=new T.BoxGeometry(w,h,d,20,9,12),pos=geo.attributes.position,norm=geo.attributes.normal;
  const hx=w/2-r.x,hy=h/2-r.y,hz=d/2-r.z,delta=new T.Vector3();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const cx=T.MathUtils.clamp(x,-hx,hx),cy=T.MathUtils.clamp(y,-hy,hy),cz=T.MathUtils.clamp(z,-hz,hz);
    delta.set((x-cx)/r.x,(y-cy)/r.y,(z-cz)/r.z).normalize();
    pos.setXYZ(i,cx+delta.x*r.x,cy+delta.y*r.y,cz+delta.z*r.z);
    delta.set(delta.x/r.x,delta.y/r.y,delta.z/r.z).normalize();norm.setXYZ(i,delta.x,delta.y,delta.z);
  }
  return geo;
}
const rail=cushion(2.20,.23,.94,v(.12,.055,.16));
const lower=cushion(2.18,.29,1.02,v(.16,.078,.14));
const seat=cushion(.885,.214,.86,v(.115,.080,.13));
const back=cushion(1.006,.715,.228,v(.151,.138,.093));
const pillow=cushion(.68,.35,.24,v(.13,.11,.09));
const flank=(()=>{
  // In elevation the arm rises from the broad front roll into the padded back.
  const s=new T.Shape();
  s.moveTo(-.46,.43);s.quadraticCurveTo(-.54,.45,-.54,.66);
  s.quadraticCurveTo(-.54,.85,-.44,.865);
  s.bezierCurveTo(-.13,.88,.04,1.02,.29,1.25);
  s.quadraticCurveTo(.44,1.38,.49,1.26);s.lineTo(.49,.43);s.closePath();
  const geo=new T.ExtrudeGeometry(s,{depth:.117,bevelEnabled:true,bevelSize:.054,bevelThickness:.052,bevelSegments:4,curveSegments:16});
  geo.translate(0,0,-.0585);geo.rotateY(Math.PI/2);return geo;
})();
const binding=new T.TorusGeometry(1,.026,7,48);

function fabricRelief(){
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d');g.fillStyle='#999';g.fillRect(0,0,64,64);
  for(let i=0;i<64;i+=4){
    g.fillStyle='#b5b5b5';g.fillRect(0,i,64,1);g.fillStyle='#909090';g.fillRect(i,0,1,64);
  }
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(5.5,3.5);map.anisotropy=4;
  return map;
}
function pleatedShade(){
  const vertices=[],indices=[];
  for(let i=0;i<=64;i++){
    const a=i*Math.PI/32,r=i%2?.965:1;
    for(const [y,w] of [[0,.307],[.535,.229]]){
      vertices.push(Math.cos(a)*w*r,y,Math.sin(a)*w*r);
    }
    if(i){const n=2*i;indices.push(n-2,n-1,n,n,n-1,n+1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const pleats=pleatedShade();

export function interviewNook({p,piece,block,beam,barrier}){
  if(!chenille.bumpMap){
    chenille.bumpMap=fabricRelief();chenille.bumpScale=.004;chenille.needsUpdate=true;
    bolster.bumpMap=chenille.bumpMap;bolster.bumpScale=.004;bolster.needsUpdate=true;
  }
  const {x,z}=interviewSeat;
  const sofa=new T.Group();sofa.name='Coral interview settee';sofa.position.set(x,0,z);
  // The front points partly toward the door as well as the lens, giving the
  // camera a three-quarter angle on the guest and a view past the far arm.
  sofa.rotation.y=Math.atan2(-3.66-x,-1.68-z)+.47;p.add(sofa);
  const part=(geo,mat,px,y,pz,w=1,h=1,d=1,rx=0,ry=0,rz=0)=>piece(sofa,geo,mat,px,y,pz,w,h,d,rx,ry,rz);

  for(const side of [-1,1])for(const end of [-1,1]){
    const px=side*.88,pz=end*.36;
    part(taperedFoot,brass,px,.211,pz,1,1,1,.10*end,0,-.12*side);
    part(cylinder,footFinish,px+.010*side,.107,pz+.009*end,.042,.025,.042);
  }
  part(rail,footFinish,0,.361,-.005);
  part(lower,chenille,0,.500,0);
  for(const side of [-1,1]){
    part(flank,chenille,side*1.025,0,0);
    part(seat,chenille,side*.455,.676,.076);
    part(back,chenille,side*.491,1.008,-.406,1,1,1,-.154,side*.025);
    // Blinded tufts pull the upper padded panels into the timber frame.
    for(const offset of [-.19,.19])part(unitSphere,welting,side*.491+offset,1.045,-.296,.025,.030,.011);
  }
  part(pillow,bolster,.385,.886,-.190,1,1,1,-.21,.06,-.076);
  // A fitted outline follows the rotated frame instead of obstructing the aisle.
  for(const side of [-1,1]){
    barrier(sofa,v(-1.05,0,side*.48),v(1.05,0,side*.48));
    barrier(sofa,v(side*1.065,0,-.46),v(side*1.065,0,.46));
  }

  // A warm practical behind the far arm adds depth to the interview shot.
  const lx=5.17,lz=-3.56;
  piece(p,cylinder,footFinish,lx,.14,lz,.25,.095,.25);
  piece(p,cylinder,brass,lx,.205,lz,.225,.044,.225);
  piece(p,cylinder,brass,lx,1.22,lz,.026,2.02,.026);
  piece(p,unitSphere,shade,lx,2.42,lz,.13,.18,.13);
  piece(p,pleats,shade,lx,2.21,lz,1,1,1);
  for(const [r,y] of [[.306,2.213],[.229,2.743]]){
    piece(p,binding,brass,lx,y,lz,r,r,r,Math.PI/2);
  }
  barrier(p,v(lx-.20,0,lz),v(lx+.20,0,lz));
}
