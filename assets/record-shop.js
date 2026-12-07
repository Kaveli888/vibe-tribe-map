import * as T from '/three/three.module.js';

// The south window wraps onto the east return. The entrance sits one bay back.
export function buildRecordShop({box,shape,canvasMap,blockFootprint,teak,brass,stone}){
  const x=-28,z=-8, ink='#253b3d',enamel='#086c69',paper='#ffe8bb';
  const plane=new T.PlaneGeometry(1,1);
  const glass=new T.MeshPhysicalMaterial({color:'#b8e1d8',roughness:.13,metalness:.16,
    transparent:true,opacity:.15,depthWrite:false});
  const lamp=new T.MeshBasicMaterial({color:'#ffe5ab'});
  function trim(mat,u,y,v,w,h,d){box(mat,x+u,y,z+v,w,h,d)}
  function solid(mat,u,y,v,w,h,d){
    trim(mat,u,y,v,w,h,d);
    blockFootprint(x+u,z+v,w,d);
  }
  const prints=new Map();
  function print(map,u,y,v,w,h,angle=0){
    if(!prints.has(map))prints.set(map,new T.MeshBasicMaterial({map,side:T.DoubleSide}));
    const mat=prints.get(map);
    shape(plane,mat,x+u,y,z+v,w,h,1,0,angle);
  }
  const fascia=canvasMap(1536,192,c=>{
    c.fillStyle=enamel;c.fillRect(0,0,1536,192);
    c.fillStyle=paper;c.textAlign='center';c.font='bold 108px Georgia';c.fillText('Vinyl Exchange',768,111);
    c.font='26px sans-serif';c.fillText('R E C O R D S     /     L I S T E N I N G   R O O M',768,159);
    for(const y of [12,179])c.fillRect(18,y,1500,2);
  });
  trim(stone,0,.025,-3,9,.05,6);
  solid(teak,0,1.95,-6,9,3.9,.18);
  solid(ink,-4.45,1.95,-3,.16,3.9,6);
  trim(enamel,0,3.99,-3,9.3,.29,6.3);
  trim(teak,0,3.79,-2.86,9.2,.12,6.7);
  trim(enamel,0,3.49,.02,9.1,.53,.2);
  print(fascia,0,3.51,.132,8.85,.95);
  const sideBand=canvasMap(1024,96,c=>{
    c.fillStyle=enamel;c.fillRect(0,0,1024,96);
    c.fillStyle=paper;c.font='bold 38px Georgia';c.textAlign='center';
    c.fillText('LPs    ·    Singles    ·    Listening room',512,60);
  });
  print(sideBand,4.547,3.49,-3,5.85,.52,Math.PI/2);
  // Recessed portal and a door held open along its hinge wall.
  solid(enamel,-4.12,1.54,-.85,.58,3.08,1.7);
  solid(teak,-1.86,1.54,-.85,.18,3.08,1.7);
  solid(enamel,-3.76,1.42,-2.24,.10,2.84,1.02);
  trim(brass,-3.67,1.05,-2.17,.09,.43,.07);
  trim(lamp,-2.86,3.14,-.83,1.79,.055,.09);
  for(const u of [-3.97,-1.86,1.19,4.43])trim(brass,u,1.69,.015,.09,3.28,.13);
  solid(ink,1.31,.31,0,6.28,.62,.21);
  trim(glass,1.31,1.91,0,6.17,2.59,.048);
  solid(ink,4.43,.31,-3,.16,.62,6);
  trim(glass,4.43,1.94,-3,.05,2.66,5.93);
  for(const v of [-2.15,-4.18,-5.93])trim(brass,4.43,1.92,v,.13,2.64,.08);
  trim(enamel,4.43,3.49,-3,.22,.57,6.1);
  trim(brass,1.32,.65,0,6.34,.05,.25);
  trim(brass,4.43,.65,-3,.22,.05,6.1);
  // Separate sleeve jackets, exposed records and racks give the window depth.
  const titles=['SOLAR FM','BLUE HOUR','SIDE A','CIRCUIT','AFTER DARK','ORBIT'];
  const colors=['#ec6744','#349899','#cc9c42','#6977a0','#a14465','#477b61'];
  const jackets=titles.map((title,i)=>canvasMap(256,256,c=>{
    c.fillStyle=colors[i];c.fillRect(0,0,256,256);
    c.save();c.beginPath();c.rect(12,52,232,150);c.clip();
    c.strokeStyle=i%2?paper:ink;c.lineWidth=5;
    if(i%3===0){
      for(let j=0;j<9;j++){c.beginPath();c.arc(77,114+j*4,19+j*9,0,Math.PI*2);c.stroke()}
    }else if(i%3===1){
      c.fillStyle=paper;c.beginPath();c.arc(164,96,37,0,Math.PI*2);c.fill();
      for(let j=0;j<8;j++){c.beginPath();c.moveTo(0,177+j*8);c.bezierCurveTo(75,91+j*8,167,219+j*5,256,111+j*8);c.stroke()}
    }else{
      c.translate(130,129);c.rotate(-.55);
      for(let j=-3;j<=3;j++){c.fillStyle=j%2?ink:paper;c.fillRect(j*30,-95+j*8,18,171)}
    }
    c.restore();c.fillStyle=paper;c.font='bold 26px sans-serif';c.fillText(title,12,35);
    c.font='12px monospace';c.fillText('VX   /   STEREO     00'+(i+1),13,235);
  }));
  const disc=new T.CylinderGeometry(1,1,1,40);
  function sleeve(i,u,y,v,size,angle=0){
    const du=Math.cos(angle),dv=-Math.sin(angle);
    box(ink,x+u,y,z+v,size,size,.065,0,angle);
    print(jackets[i%6],u+.038*Math.sin(angle),y,v+.038*Math.cos(angle),size,size,angle);
    shape(disc,ink,x+u+du*size*.35,y,z+v+dv*size*.35,.45*size,.022,.45*size,Math.PI/2,0,-angle);
  }
  solid(teak,1.25,.67,-.91,5.53,.98,.76);
  for(let i=0;i<4;i++)sleeve(i,-.78+i*1.27,1.65,-.92,.93);
  solid(teak,3.52,.67,-3.34,.78,.98,3.31);
  for(let i=0;i<2;i++)sleeve(i+4,3.52,1.62,-2.56-i*1.54,.89,Math.PI/2);
  solid(teak,0,.57,-5.46,7.83,1.14,.85);
  for(const y of [1.22,2.32]){
    trim(brass,0,y,-5.57,7.95,.09,.66);
    for(let i=0;i<8;i++)sleeve(i+(y>2?3:0),-3.42+i*.97,y+.46,-5.48,.79);
  }
  for(const u of [-3.1,0,3.1])trim(lamp,u,3.66,-3,.076,.07,4.71);
  // A listening deck occupies the back counter, leaving the entrance aisle clear.
  trim(ink,-2.65,1.29,-4.94,1.35,.19,.86);
  shape(disc,ink,x-2.81,1.41,z-4.94,.34,.044,.34);
  shape(disc,'#f79b64',x-2.81,1.44,z-4.94,.115,.018,.115);
  trim(brass,-2.24,1.46,-4.98,.035,.04,.4);
  for(const u of [-3.58,-1.65]){
    trim(teak,u,1.55,-5.04,.45,.72,.42);
    for(const [y,r] of [[1.43,.143],[1.74,.073]])
      shape(disc,ink,x+u,y,z-4.814,r,.033,r,Math.PI/2);
  }
  // Double-sided projecting sign is legible when approaching along the side street.
  trim(brass,4.94,3.93,-.58,1.16,.085,.1);
  const blade=canvasMap(256,320,c=>{
    c.fillStyle=enamel;c.fillRect(0,0,256,320);c.strokeStyle=paper;c.lineWidth=3;c.strokeRect(8,8,240,304);
    c.fillStyle=ink;c.beginPath();c.arc(128,113,81,0,Math.PI*2);c.fill();
    for(let r=36;r<=69;r+=10){c.beginPath();c.arc(128,113,r,.3,4.8);c.stroke()}
    c.fillStyle='#ed895b';c.beginPath();c.arc(128,113,22,0,Math.PI*2);c.fill();
    c.fillStyle=paper;c.textAlign='center';c.font='bold 40px Georgia';c.fillText('VINYL',128,246);
    c.font='20px sans-serif';c.fillText('EXCHANGE',128,280);
  });
  trim(ink,5.04,3.19,-.58,.91,1.27,.10);
  for(const side of [-1,1])print(blade,5.04,3.19,-.58+side*.056,.9,1.25,side===1?0:Math.PI);
  return {id:'vinyl-exchange',name:'Vinyl Exchange',x,z:z-3,w:9,d:6,roofHeight:4.14};
}
