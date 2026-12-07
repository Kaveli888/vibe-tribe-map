import * as T from '/three/three.module.js';

const graphite=new T.MeshStandardMaterial({color:'#29333d',metalness:.47,roughness:.35});
const satin=new T.MeshStandardMaterial({color:'#889693',metalness:.68,roughness:.31});
const gasket=new T.MeshStandardMaterial({color:'#19222d',metalness:.17,roughness:.48});
const statusLight=new T.MeshStandardMaterial({color:'#a9ece1',emissive:'#64c9bb',emissiveIntensity:.58});
const face=new T.PlaneGeometry(1,1);

function casePanel(w,h,r,d){
  const s=new T.Shape(),x=w/2,y=h/2;
  s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
  s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);
  s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);
  s.quadraticCurveTo(-x,-y,-x+r,-y);s.closePath();
  return new T.ExtrudeGeometry(s,{depth:d,curveSegments:8,bevelEnabled:true,
    bevelSize:.011,bevelThickness:.009,bevelSegments:2});
}

export function buildWorkshopDisplay({back,width,screens,box,part,rod}){
  const gap=.26,monitorW=(width-gap)/2,h=2.28,cy=3.045;
  const body=casePanel(monitorW,h,.068,.106);
  const lip=casePanel(monitorW-.015,h-.015,.063,.024);
  const surround=casePanel(monitorW-.055,h-.055,.049,.016);
  const tilt=.035;
  for(const side of [-1,1]){
    const cx=side*(monitorW+gap)/2,yaw=-side*.115,cz=back+.82;
    const rotation=new T.Euler(tilt,yaw,0,'YXZ');
    const quaternion=new T.Quaternion().setFromEuler(rotation);
    const e=new T.Euler().setFromQuaternion(quaternion),angles=[e.x,e.y,e.z];
    const at=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(quaternion).add(new T.Vector3(cx,cy,cz)).toArray();
    // A recessed VESA plate and two diagonal arms carry each head independently.
    box(graphite,cx,cy,back+.34,.53,.67,.095);
    for(const end of [-1,1]){
      rod(satin,cx+end*.18,cy-.22,back+.39,...at(end*.224,.12,-.188),.058);
      rod(graphite,cx+end*.18,cy+.22,back+.39,...at(end*.224,-.16,-.188),.063);
    }
    box(graphite,...at(0,0,-.154),.62,.53,.097,...angles);
    part(body,graphite,...at(0,0,-.110),1,1,1,...angles);
    part(lip,satin,...at(0,0,.004),1,1,1,...angles);
    part(surround,gasket,...at(0,0,.031),1,1,1,...angles);

    part(face,screens[side<0?0:1],...at(0,0,.066),monitorW-.115,h-.122,1,...angles);
    box(statusLight,...at(monitorW*.431,-h*.484,.067),.044,.015,.014,...angles);
  }
}
