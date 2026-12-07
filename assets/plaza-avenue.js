import {buildRecordShop} from './record-shop.js';
import * as T from '/three/three.module.js';

const point=(x,y,z)=>new T.Vector3(x,y,z);

// All positions are on the same floor as the three room entrances.
export function dressAvenue({scene,box,cyl,orb,shape,shops,skins,roofs,deck,material,cutout,tree,obstacles,teak,brass,stone,awning,canvasMap}){
  const cream='#fff1d6',metal='#314858',teal='#257e80',rose='#c34267';
  const umbrella=new T.ConeGeometry(1,1,12,1,false);
  const lightStrip=new T.MeshBasicMaterial({color:'#ffe5a0'});
  const aquaLight=new T.MeshBasicMaterial({color:'#8ffff1'});
  const shadeCloth=[rose,teal,'#d9883c','#665c9c'];
  function blockFootprint(x,z,w,d){obstacles.push([x-w/2,x+w/2,z-d/2,z+d/2])}
  function umbrellaTable(x,z,tint,scale=1,y=0){
    cyl(metal,x,y+.64*scale,z,.095*scale,1.27*scale);
    cyl(teak,x,y+.94*scale,z,.77*scale,.13*scale);
    cyl(brass,x,y+1.5*scale,z,.05*scale,2.9*scale);
    shape(umbrella,awning(tint),x,y+2.78*scale,z,1.65*scale,.68*scale,1.65*scale);
    cyl(cream,x,y+2.46*scale,z,1.62*scale,.07*scale);
    for(const side of [-1,1]){
      const sx=x+1.02*side*scale;
      box(metal,sx,y+.34*scale,z,.13*scale,.68*scale,.13*scale);
      box(tint,sx,y+.49*scale,z,.52*scale,.13*scale,.54*scale);
      box(tint,sx+side*.23*scale,y+.72*scale,z,.08*scale,.48*scale,.52*scale);
    }
    cyl(cream,x+.26*scale,y+1.1*scale,z,.09*scale,.16*scale);
  }
  const stallLabels=['VINYL EXCHANGE','TEA GARDEN','CAMERA WORKS','CITY BOOKS'].map((name,i)=>new T.MeshBasicMaterial({map:canvasMap(768,160,c=>{
    c.fillStyle=['#73364d','#185a55','#824f2a','#4c436b'][i];c.fillRect(0,0,768,160);
    c.strokeStyle='#ddbe86';c.lineWidth=3;c.strokeRect(8,8,752,144);
    c.fillStyle='#ffe7b9';c.textBaseline='middle';c.textAlign='center';c.font='600 71px Georgia';c.fillText(name,384,84,708);
  })}));
  function counter(x,z,kind){
    const tint=shadeCloth[kind%4];
    box(stone,x,.1,z,5.7,.2,3.4);
    box(teak,x,.94,z,4.9,1.62,2.3);
    for(const side of [-1,1]){
      for(let j=-5;j<=5;j++)box(brass,x+j*.44,.91,z+side*1.16,.028,1.43,.038);
      const plaque=new T.Mesh(new T.PlaneGeometry(2.93,.61),stallLabels[kind]);
      plaque.position.set(x,1.18,z+side*1.19);plaque.rotation.y=side===1?0:Math.PI;scene.add(plaque);
    }
    box(brass,x,1.81,z,5.1,.16,2.54);
    for(const side of [-1,1]){
      box(metal,x+side*2.28,2.48,z-.48,.13,2.56,.13);
      box(metal,x+side*2.28,2.48,z+.76,.11,2.56,.11);
    }
    for(let i=0;i<9;i++){
      const stripe=i%2===0?tint:cream;
      box(awning(stripe),x+(i-4)*.61,3.47,z,.62,.17,3.63,.095);
      box(awning(stripe),x+(i-4)*.61,3.17,z+1.78,.62,.31,.09);
    }
    for(let i=0;i<6;i++){
      box(teak,x-1.85+i*.71,1.99,z+.34,.54,.17,.64);
      const bx=x-1.85+i*.71;
      if(kind===0){
        for(let j=0;j<3;j++)box(shops[0],bx,2.24,z+.27-j*.09,.4,.43,.035,-.14);
      }else if(kind===1){
        for(let j=-1;j<=1;j++){cyl(cream,bx+j*.15,2.18,z+.31,.07,.19);cyl(teal,bx+j*.15,2.28,z+.31,.072,.022)}
      }else if(kind===2){
        box(metal,bx,2.18,z+.34,.34,.21,.18);
        orb('#283e50',bx+.025,2.17,z+.45,.082,.082,.07);
        box(brass,bx-.09,2.30,z+.34,.055,.026,.04);
      }else{
        for(let j=0;j<3;j++)box(shadeCloth[(i+j)%4],bx,2.1+j*.048,z+.31,.39,.041,.29,0,j*.09);
      }
    }
    blockFootprint(x,z,4.9,2.3);
  }
  const blade=new T.SphereGeometry(1,7,5);
  const leaves=['#25574a','#46744d','#709146','#a5b565'];
  const gardens=[[-26,-19],[26,-18],[-24,15],[24,15],[-19,24],[19,24]];
  for(let i=0;i<gardens.length;i++){
    const [x,z]=gardens[i];box(stone,x,.26,z,4.8,.52,1.34);
    box(brass,x,.49,z,4.85,.065,1.37);
    deck(roofs.garden,x,.535,z,4.78,1.32);
    for(let j=-4;j<=4;j++)for(let k=0;k<7;k++){
      const a=k*2.4+j*1.2,h=.25+.13*Math.cos(a*2);
      shape(blade,leaves[(k+i)%4],x+j*.49+.15*Math.cos(a),.67+h*.48,z+.26*Math.sin(a),.093,h,.06,.51*Math.cos(a),a,.8*Math.sin(a));
    }
    tree(x,z,i%2===0,.5,.76);
    blockFootprint(x,z,4.8,1.34);
  }
  const recordShop=buildRecordShop({box,shape,canvasMap,blockFootprint,teak,brass,stone});
  [[24,-10,2],[30,19,0],[30,9,2]].forEach(args=>counter(...args));
  [[-24,3,rose],[24,-4,teal],[24,2,'#eaa047'],[-28,26,teal],[28,23,rose]].forEach(([x,z,t])=>{umbrellaTable(x,z,t);blockFootprint(x,z,2.1,1.5)});
  // Upper floors, planted roofs and occupied terraces enclose the southern end of the plaza.
  for(const [x,z,w,h,d,k] of [[-19,40,13,12,7,2],[0,43,16,14,7,3],[21,40,14,17,8,0],[-31,-41,9,23,8,1],[19,-42,15,22,9,2]]){
    box(skins[k],x,h*.5,z,w,h,d);
    box(shops[k],x,2.2,z-d*.5, w,4.4,.2);
    box(shops[k],x,2.2,z+d*.5, w,4.4,.2);
    blockFootprint(x,z,w,d);
    for(const height of [4.5,h]){
      box(cream,x,height,z,w+1,.26,d+1);
      box('#355c55',x,height+.2,z+d*.5,w,.38,.8);
      for(let j=-2;j<=2;j++)cutout(j%2?'blossom':'canopy',x+j*w*.18,height+.29,z+d*.5,1.15,1.45);
    }
    deck(k%2?roofs.terrace:roofs.garden,x,h+.16,z,w+.98,d+.98);
    for(const side of [-1,1]){
      box(brass,x,h+1,z+side*(d*.5+.32),w+.7,.07,.07);
      for(let j=0;j<=5;j++)box(metal,x-w*.49+j*w*.195,h+.55,z+side*(d*.5+.32),.07,.9,.07);
    }
    umbrellaTable(x+w*.18,z,shadeCloth[k],.86,h+.15);
    tree(x-w*.27,z,false,h+.12,.68);
    box('#596979',x-w*.16,h+.62,z-d*.25,2.1,1,1.2);
  }
  // Hanging lights introduce a middle distance between storefront signs and the skyline.
  for(const [z,y] of [[-30.6,7.5],[37,8.5]]){
    for(let i=0;i<40;i++){
      const x=-25+i*1.25,h=y-1.65*(1-(x/25)**2);
      const h2=y-1.65*(1-((x+1.25)/25)**2);
      box('#646678',x+.625,(h+h2)/2,z,1.27,.038,.04,0,0,Math.atan2(h2-h,1.25));
      if(i%2===0){box(metal,x,h-.13,z,.035,.22,.035);orb(lightStrip,x,h-.28,z,.12,.14,.12)}
    }
    for(const x of [-25,25])cyl(metal,x,y/2,z,.12,y);
  }
  // Parcel lanes and a diagonal glazed skyway separate foot traffic from moving vehicles.
  const rail=new T.CatmullRomCurve3([point(-52,15,-40),point(-29,13,-33),point(0,12,-37),point(23,14,-26),point(46,18,-12)]);
  for(const [offset,radius,mat] of [[0,.68,'#627f91'],[.65,.09,aquaLight],[-.65,.09,aquaLight]]){
    const points=rail.getPoints(56).map(p=>point(p.x,p.y+(offset? .46:0),p.z+offset));
    const mesh=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),64,radius,8,false),typeof mat==='string'?material(mat):mat);
    mesh.castShadow=true;scene.add(mesh);
  }
  for(const t of [.15,.57,.87]){
    const p=rail.getPointAt(t);cyl('#b9c9c9',p.x,p.y*.5,p.z,.34,p.y);
  }
  const cars=[];
  const carBody=new T.CapsuleGeometry(.48,1.48,8,20);
  const windscreen=new T.MeshPhysicalMaterial({color:'#38718b',metalness:.62,roughness:.16,clearcoat:1});
  const cabin=new T.SphereGeometry(1,20,12);
  const chassis=new T.BoxGeometry(1.22,.17,2.36);
  const headlight=new T.SphereGeometry(.095,10,8);
  for(let i=0;i<6;i++){
    const car=new T.Group();scene.add(car);
    const shell=new T.Mesh(carBody,material('#28afbe'));shell.rotation.x=Math.PI/2;shell.scale.set(1.2,1,1.1);car.add(shell);
    const base=new T.Mesh(chassis,brass);base.position.y=-.35;car.add(base);
    const glass=new T.Mesh(cabin,windscreen);glass.scale.set(.55,.39,1.02);glass.position.y=.20;car.add(glass);
    for(const side of [-1,1]){
      const lamp=new T.Mesh(headlight,lightStrip);lamp.position.set(side*.31,-.02,.996);car.add(lamp);
    }
    cars.push(car);
  }
  const parcelRoute=new T.CatmullRomCurve3([
    point(10,0,11),point(14,0,5),point(13,0,-3),point(9,0,-9),
    point(12,0,-14),point(18,0,-12),point(15,0,-3),point(17,0,7),point(13,0,12)
  ],true);
  const couriers=[];
  for(let i=0;i<3;i++){
    const bot=new T.Group();scene.add(bot);
    function part(geo,mat,x,y,z,w,h,d){
      const m=new T.Mesh(geo,typeof mat==='string'?material(mat):mat);m.scale.set(w,h,d);m.position.set(x,y,z);bot.add(m);
    }
    const round=new T.SphereGeometry(1,12,8),unit=new T.BoxGeometry(1,1,1);
    part(round,'#ece1c9',0,.58,0,.62,.45,.71);
    part(unit,metal,0,.61,.52,.85,.31,.17);
    for(const side of [-1,1]){
      part(round,aquaLight,side*.23,.65,.63,.084,.054,.026);
      for(const end of [-1,1])part(round,metal,side*.48,.24,end*.37,.16,.19,.19);
    }
    part(unit,'#c38753',0,1.05,-.07,.65,.34,.54);
    part(unit,cream,.03,1.05,-.07,.075,.35,.55);couriers.push(bot);
  }
  const directory=new T.MeshBasicMaterial({map:canvasMap(384,512,c=>{
    c.fillStyle='#0b3041';c.fillRect(0,0,384,512);c.fillStyle='#ecddbd';c.font='bold 30px system-ui';c.fillText('TRIBE TRANSIT',24,58);
    c.font='16px system-ui';c.fillText('PLAZA DIRECTORY',26,94);
    for(const [x,y,col,label] of [[80,192,'#f28492','Studio'],[255,204,'#5bd8ce','CoLateral'],[170,325,'#f4c281','Tribe Center']]){
      c.strokeStyle=col;c.lineWidth=9;c.beginPath();c.moveTo(170,325);c.lineTo(170,275);c.lineTo(x,y);c.stroke();
      c.fillStyle=col;c.beginPath();c.arc(x,y,10,0,2*Math.PI);c.fill();c.font='17px system-ui';c.fillText(label,x-32,y-20);
    }
    c.fillStyle='#b6f3ed';c.fillRect(24,423,336,2);c.font='16px system-ui';c.fillText('PEDESTRIAN CONCOURSE',24,462);
  })});
  const terminals=[[-22,14],[22,14],[23,18],[-23,19]];
  for(const [x,z] of terminals){
    box(metal,x,.85,z,.25,1.7,.35);
    box(teal,x,1.77,z,.94,1.23,.29,-.16);
    const panel=new T.Mesh(new T.PlaneGeometry(.78,1.01),directory);panel.rotation.x=-.16;panel.position.set(x,1.79,z+.174);scene.add(panel);
  }
  // Stagger distinct groups around the entrance, counters and railings.
  const groups=[['fans',-18,6],['coffee',-17,-13],['founders',17,6],['coffee',5,-6],['fans',-6,10],
    ['parcel',21,12],['founders',-15,16],['coffee',-7,18],['parcel',8,17],['fans',-19,25],['coffee',18,23],['founders',22,16]];
  function animateAvenue(time){
    for(let i=0;i<cars.length;i++){
      const t=(time*.034+i/cars.length)%1,p=rail.getPointAt(t),d=rail.getTangentAt(t);
      cars[i].position.copy(p);cars[i].position.y+=1.12;cars[i].rotation.y=Math.atan2(d.x,d.z);
    }
    for(let i=0;i<couriers.length;i++){
      const t=(time*.021+i/couriers.length)%1,p=parcelRoute.getPointAt(t),d=parcelRoute.getTangentAt(t);
      couriers[i].position.copy(p);couriers[i].position.x+=14;couriers[i].rotation.y=Math.atan2(d.x,d.z);
    }
  }
  return {animateAvenue,standingGroups:groups,recordShop};
}
