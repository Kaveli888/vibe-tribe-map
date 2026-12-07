import * as T from '/three/three.module.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const turn=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),40);
const bent=(points,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>v(...p))),28,r,7,false);
const foot=turn([[.015,.10],[.31,.10],[.33,.12],[.32,.147],[.15,.185],[.065,.25],[.045,.71],[.15,.76]]);
const table=turn([[0,-.07],[.545,-.07],[.572,-.053],[.58,-.015],[.57,.005],[0,.005]]);
const band=turn([[.572,-.047],[.581,-.04],[.582,-.027],[.58,-.018]]);
const chairSeat=turn([[0,-.05],[.232,-.05],[.254,-.024],[.258,.015],[.245,.043],[.18,.058],[0,.061]]);
const timberBack=bent([[-.238,.42,.095],[-.239,.69,.135],[-.19,.91,.19],[0,.998,.217],[.19,.91,.19],[.239,.69,.135],[.238,.42,.095]],.031);
const backSplint=bent([[-.16,.52,.15],[-.103,.66,.17],[0,.80,.18],[.103,.66,.17],[.16,.52,.15]],.021);
const cup=turn([[0,0],[.056,0],[.075,.02],[.086,.091],[.089,.117],[.083,.12],[.078,.117],[.073,.101],[.059,.02],[0,.02]]);
const ear=new T.TorusGeometry(.040,.010,8,20);
const shade=turn([[.026,0],[.065,-.012],[.097,-.062],[.16,-.114],[.29,-.17],[.316,-.19],[.317,-.219],[.305,-.225],[.28,-.202],[.15,-.16],[.085,-.110],[.042,-.062]]);
const cream=new T.MeshStandardMaterial({color:'#f6e8cc',roughness:.25,metalness:.05});
const brass=new T.MeshStandardMaterial({color:'#c19a61',roughness:.34,metalness:.58});
const milky=new T.MeshStandardMaterial({color:'#fff0cf',emissive:'#ffd08c',emissiveIntensity:1.15});
const seatFabric=new T.MeshStandardMaterial({color:'#407061',roughness:.93});
const saddle=new T.MeshStandardMaterial({color:'#ac634c',roughness:.67});

export function cafeSeating({x,z,box,cyl,shape,teak,material,roundedSlab,collide}){
  const plinth=roundedSlab(3.74,.83,.21,.23);
  const cushion=roundedSlab(3.85,.76,.20,.14);
  const bolster=roundedSlab(3.83,.18,.083,.62);
  const shell=roundedSlab(3.93,.16,.068,.81);
  const verticalPad=roundedSlab(.334,.12,.055,.56);
  const wood=teak.clone();wood.color.set('#b4987c');
  const walnut=material('#634535'),coffee=material('#4b3026');
  const boxLeg=(a,b,r,finish)=>{
    const axis=b.clone().sub(a),middle=a.clone().lerp(b,.5);
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0),axis.clone().normalize()));
    box(finish,middle.x,middle.y,middle.z,r,axis.length(),r,rot.x,rot.y,rot.z);
  };
  for(const side of [-1,1]){
    const cx=x+side*4.85,seatZ=z+2.08;
    shape(plinth,wood,cx,.104,seatZ,1,1,1);
    shape(cushion,seatFabric,cx,.365,seatZ-.05,1,1,1);
    shape(shell,wood,cx,.30,seatZ+.35,1,1,1);
    shape(bolster,seatFabric,cx,.485,seatZ+.22,1,1,1);
    for(let j=-5;j<=5;j++)
      shape(verticalPad,seatFabric,cx+j*.338,.50,seatZ+.116,1,1,1);
    box(brass,cx,.31,seatZ-.4,3.55,.025,.05);
    collide(cx,seatZ,3.92,.93);
    for(const row of [-1,1]){
      const tx=cx+row*.97,tz=z+.99;
      shape(foot,brass,tx,0,tz,1,1,1);
      shape(table,cream,tx,.85,tz,1,1,1);
      shape(band,brass,tx,.85,tz,1,1,1);
      const cupX=tx+row*.16,cupZ=tz-.04;
      cyl(cream,cupX,.868,cupZ,.136,.023);
      shape(cup,cream,cupX,.883,cupZ,1,1,1);
      shape(ear,cream,cupX+.098,.947,cupZ,1,1,1);
      cyl(coffee,cupX,.987,cupZ,.077,.007);
      collide(tx,tz,1.12,1.12);
      // Each chair faces its table, with two continuous steam-bent rails and four splayed legs.
      const chairX=tx+row*.09,chairZ=tz-.94,yaw=Math.PI+row*.16;
      const local=(dx,y,dz)=>v(chairX+dx*Math.cos(yaw)+dz*Math.sin(yaw),y,chairZ-dx*Math.sin(yaw)+dz*Math.cos(yaw));
      for(const lx of [-1,1])for(const lz of [-1,1])
        boxLeg(local(lx*.202,.103,lz*.206),local(lx*.139,.501,lz*.13),.046,walnut);
      shape(chairSeat,saddle,chairX,.51,chairZ,1,1,1,0,yaw);
      shape(timberBack,walnut,chairX,.09,chairZ,1,1,1,0,yaw);
      shape(backSplint,walnut,chairX,.09,chairZ,1,1,1,0,yaw);
      collide(chairX,chairZ,.53,.57);
      const bottom=3.67;
      cyl(brass,tx,(6.92+bottom)/2,tz,.014,6.92-bottom);
      cyl(brass,tx,bottom-.015,tz,.054,.16);
      shape(shade,brass,tx,bottom-.07,tz,1,1,1);
      cyl(milky,tx,bottom-.287,tz,.299,.018);
    }
  }
}
