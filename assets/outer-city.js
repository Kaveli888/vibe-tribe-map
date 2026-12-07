import * as T from '/three/three.module.js';

const point=(x,y,z)=>new T.Vector3(x,y,z);
// The silhouettes are built from sections so setbacks, projecting floors and the spaces
// between the towers are visible from both the street and a moving flight camera.
function envelope(sections,power=3.4,segments=48){
  const positions=[],uv=[],indices=[];
  for(const [x,y,z,rx,rz,turn=0] of sections){
    for(let i=0;i<=segments;i++){
      const a=i*2*Math.PI/segments,c=Math.cos(a),s=Math.sin(a);
      const dx=rx*Math.sign(c)*Math.abs(c)**(2/power),dz=rz*Math.sign(s)*Math.abs(s)**(2/power);
      positions.push(x+dx*Math.cos(turn)-dz*Math.sin(turn),y,z+dx*Math.sin(turn)+dz*Math.cos(turn));
      uv.push(i/segments*4,y/26);
    }
  }
  for(let j=0;j<sections.length-1;j++)for(let i=0;i<segments;i++){
    const a=j*(segments+1)+i,b=a+segments+1;
    indices.push(a,b,a+1,a+1,b,b+1);
  }
  const last=sections.at(-1),cap=positions.length/3,base=(sections.length-1)*(segments+1);
  positions.push(last[0],last[1],last[2]);uv.push(.5,.5);
  for(let i=0;i<segments;i++)indices.push(cap,base+i+1,base+i);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
export function outerCity({scene,canvasMap,imageMaterial,shape,box,cyl,orb,sign,roofs,deck,material,random}){
  const silver=material('#c4d7dc'),framework=material('#536d79'),gold=material('#c69955');
  const aqua=new T.MeshBasicMaterial({color:'#84fff3'}),pink=new T.MeshBasicMaterial({color:'#ff89b9'});
  const glass=['#1b7194','#386580','#27867d','#575e89'].map((tint,variant)=>{
    const map=canvasMap(512,1024,c=>{
      const grad=c.createLinearGradient(0,0,512,970);grad.addColorStop(0,'#a4dfec');grad.addColorStop(.32,tint);grad.addColorStop(.68,'#356178');grad.addColorStop(1,'#99c5d2');
      c.fillStyle=grad;c.fillRect(0,0,512,1024);
      for(let y=0;y<24;y++)for(let x=0;x<12;x++){
        const cell=512/12,px=x*cell,py=y*cell,k=random();
        c.fillStyle=k<.12?'rgba(255,204,136,.60)':'rgba(220,245,255,'+(random()*.19)+')';c.fillRect(px+1,py+1,cell-2,cell-3);
        c.fillStyle='rgba(20,51,72,.34)';c.fillRect(px+1,py+cell*.73,cell-2,cell*.22);
        if(k<.36){c.fillStyle='rgba(251,224,177,.68)';c.fillRect(px+3,py+cell*.74,9+random()*20,1.7)}
      }
      for(let i=-2;i<7;i++){
        c.beginPath();c.moveTo(i*122,0);c.lineTo(i*122+21,0);c.lineTo(i*122+285,1024);c.lineTo(i*122+228,1024);c.closePath();
        c.fillStyle='rgba(211,246,255,.085)';c.fill();
      }
      for(let i=0;i<=24;i++){c.fillStyle='#527786';c.fillRect(0,i*512/12,512,2);c.fillStyle='#bed6d9';c.fillRect(0,i*512/12+2,512,1)}
      for(let i=0;i<=12;i++){c.fillStyle=variant===2?'#9ca88f':'#a8c6ce';c.fillRect(i*512/12,0,2,1024)}
    });
    map.wrapS=map.wrapT=T.RepeatWrapping;
    return new T.MeshPhysicalMaterial({map,metalness:.26,roughness:.34,clearcoat:.6,clearcoatRoughness:.22});
  });
  const posters=['airwaves','orbit','current','skyport'].map(name=>imageMaterial('screen-'+name+'.webp'));
  const zone=[
    {x:6,z:-78,r:16}, {x:-38,z:-62,r:13}, {x:42,z:-55,r:15},
    {x:-85,z:-15,r:21},{x:-52,z:34,r:14},{x:3,z:72,r:16},{x:65,z:28,r:14}
  ];
  function skin(x,z,levels,mat,power){
    const m=new T.Mesh(envelope(levels,power),mat);
    m.position.set(x,0,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);
  }
  function pipe(pts,r,mat){
    const mesh=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),36,r,8,false),mat);
    mesh.castShadow=true;scene.add(mesh);
  }
  const torus=new T.TorusGeometry(1,.035,8,72);
  function ring(x,y,z,r,mat){shape(torus,mat,x,y,z,r,r,r,Math.PI/2)}
  function poster(index,x,y,z,w,h,angle=0){
    box(framework,x,y,z,w+.58,h+.6,.56,0,angle);
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),posters[index]);
    panel.position.set(x+Math.sin(angle)*.31,y,z+Math.cos(angle)*.31);panel.rotation.y=angle;scene.add(panel);
  }
  function observatory(x,z){
    skin(x,z,[[0,0,0,10,10],[0,5,0,11,11],[0,10,0,7.4,7.4],[0,31,0,5.1,5.1],[0,35,0,8.6,8.6]],glass[0],2);
    for(const a of [0,1,2,3,4,5,6,7].map(i=>i*Math.PI/4)){
      const p=(r,y)=>point(x+r*Math.cos(a),y,z+r*Math.sin(a));
      pipe([p(10.1,1),p(8.4,9),p(5.6,27),p(9,35)],.22,silver);
    }
    cyl(framework,x,35.3,z,10.1,1.1);
    skin(x,z,[[0,35.6,0,10,10],[0,37.8,0,11.4,11.4],[0,39.3,0,9.4,9.4]],glass[1],2);
    ring(x,37.9,z,11.6,aqua);ring(x,39.3,z,9.8,silver);cyl(gold,x,40.1,z,6.3,1.5);
    const polished=new T.MeshPhysicalMaterial({color:'#69d7ef',metalness:.7,roughness:.16,clearcoat:1});
    orb(polished,x,45.6,z,5.4);shape(torus,gold,x,45.6,z,7.8,7.8,7.8,.91,0,.55);
    shape(torus,aqua,x,45.6,z,6.7,6.7,6.7,1.28,.46,-.4);
  }
  observatory(6,-78);
  function sail(x,z,h,dir){
    const levels=[[0,0,0,6.7,7],[0,h*.16,0,7.4,6.8],[dir*1.7,h*.58,0,5.7,5.9],[dir*4.2,h*.87,0,3.1,4.8],[dir*7,h,0,.5,2.8]];
    skin(x,z,levels,glass[dir<0?0:2],3);
    for(const s of [-1,1]){
      const pts=levels.map(([cx,y,,rx,rz])=>point(x+cx+s*rx*.85,y+.1,z+rz*.65));
      pipe(pts,.22,silver);pipe(pts.map(p=>point(p.x,p.y,p.z+.15)),.09,aqua);
    }
  }
  sail(36,-55,49,-1);sail(48,-57,65,1);
  for(const h of [14,29]){box(glass[0],42,h,-56,12,1.75,3);box(silver,42,h-.9,-56,13,.3,3.3)}
  function broadcast(x,z){
    skin(x,z,[[0,0,0,9,7],[0,7,0,9.6,7.4],[1.5,16,0,6.8,6.5],[2.2,31,0,6.2,5.7]],glass[3],4.6);
    for(const y of [16,28,31]){box(framework,x+1.6,y,z,14,.43,12.5);box(pink,x+1.6,y+.18,z+6.2,13.7,.1,.15)}
    poster(0,x-.3,21,z+6.4,10.4,15.4);
    const mast=new T.CylinderGeometry(.17,1.25,1,12);shape(mast,silver,x+2,38,z,1,14,1);
    for(let i=0;i<3;i++)ring(x+2,35.4+i*2.5,z,4.3-i*.78,i===1?pink:silver);
    orb(pink,x+2,45.3,z,.4);
  }
  broadcast(-38,-62);
  // Transit concourse: curved shed roof with spaced steel portals and a moored passenger airship.
  const sx=-85,sz=-15;
  box(glass[0],sx,3.6,sz,32,7.2,14);deck(roofs.utility,sx,7.23,sz,32,14);
  const barrel=new T.CylinderGeometry(1,1,1,40,1,true,-Math.PI,Math.PI);
  barrel.rotateZ(Math.PI/2);shape(barrel,glass[1],sx,7,sz,32,6.4,8.15);
  for(let i=-15;i<=15;i+=3){
    const pts=[];for(let j=0;j<=14;j++){const a=j*Math.PI/14;pts.push(point(sx+i,7+Math.sin(a)*6.4,sz+Math.cos(a)*8.15))}
    pipe(pts,.13,silver);
  }
  poster(3,sx+15,9.5,sz+7.5,4.3,7.8);
  for(const s of [-1,1]){cyl(silver,sx+s*11,10,sz-5,.33,20);orb(aqua,sx+s*11,20.1,sz-5,.32)}
  const ship=new T.Group();ship.position.set(sx-2,24,sz-4);scene.add(ship);
  const shell=new T.Mesh(new T.SphereGeometry(1,40,20),material('#ebc8a2'));shell.scale.set(11.4,3.1,3.2);ship.add(shell);
  const stripe=new T.Mesh(new T.SphereGeometry(1,40,16),material('#e68362'));stripe.scale.set(11.45,.62,3.24);ship.add(stripe);
  const gondola=new T.Mesh(new T.CapsuleGeometry(.62,4.6,5,18),glass[0]);gondola.rotation.z=Math.PI/2;gondola.position.y=-3.12;ship.add(gondola);
  const fin=new T.Mesh(new T.ConeGeometry(1,4,3),material('#ba694c'));fin.position.set(-8.8,2.55,0);fin.scale.set(2,1,.43);fin.rotation.z=.55;ship.add(fin);
  box(glass[1],-67,9,-16,17,1.4,2.7);box(aqua,-67,8.42,-14.55,17,.095,.13);
  // A broad stacked civic hall closes the view looking back across the fountain.
  for(let i=0;i<4;i++){
    const y=i*7;
    skin(3,72,[[i*1.15,y,0,14-i*1.6,8.8-i*.8],[i*1.15,y+6.75,0,14-i*1.6,8.8-i*.8]],glass[2],4.5);
    box(silver,3+i*1.15,y+6.9,72,28.5-i*3.2,.45,18-i*1.6);deck(roofs.garden,3+i*1.15,y+7.14,72,28-i*3.2,17.5-i*1.6);
  }
  poster(2,-3,17,64,7,11,Math.PI);
  for(const [x,z,h,art] of [[-52,34,42,1],[65,28,52,2]]){
    skin(x,z,[[0,0,0,8,8],[0,12,0,7.6,7.6],[0,h-10,0,5.4,5.4],[0,h-8,0,9,9],[0,h-3,0,9,9],[0,h,0,5.9,5.9]],glass[art],2);
    for(let y=h-8;y<=h-3;y+=2.5)ring(x,y,z,9,y===h-8?gold:aqua);
    poster(art,x,14,z-7.6,7,13,Math.PI);cyl(silver,x,h+2,z,.24,4);
  }
  // A suspended public concourse makes the southern districts legible on the flight home.
  const promenade=new T.CatmullRomCurve3([point(-81,14,41),point(-51,17,43),point(-26,12,48),point(0,11,50),point(26,15,49),point(59,20,39)]);
  const platform=new T.BoxGeometry(1,1,1);
  const slabs=promenade.getSpacedPoints(42);
  for(let i=1;i<slabs.length;i++){
    const a=slabs[i-1],b=slabs[i],mid=a.clone().lerp(b,.5),dir=b.clone().sub(a);
    const rot=-Math.atan2(dir.z,dir.x),slope=Math.atan2(dir.y,Math.hypot(dir.x,dir.z));
    shape(platform,framework,mid.x,mid.y,mid.z,dir.length()+.09,.44,2.9,0,rot,slope);
    for(const side of [-1,1]){
      const tx=mid.x+side*1.35*Math.sin(rot),tz=mid.z+side*1.35*Math.cos(rot);
      shape(platform,side<0?pink:aqua,tx,mid.y+.53,tz,dir.length()+.08,.12,.11,0,rot,slope);
      box(silver,tx,mid.y+.27,tz,.1,.52,.1);
    }
    if(i%8===0)cyl(silver,mid.x,mid.y/2,mid.z,.29,mid.y);
  }
  poster(1,4,27,48,8,12,Math.PI);
  box(framework,4,19,48,.7,8,.6);
  sign('ORBIT FM','#542650','#ffd69c',4,19.8,47.58,8,1.3,Math.PI);
  sign('SKYPORT','#164763','#a1fff6',sx,6.3,sz+7.12,14,1.65);
  return {glass,posters,reserved(x,z){return zone.some(p=>Math.abs(x-p.x)<p.r+5&&Math.abs(z-p.z)<p.r+5)}};
}
