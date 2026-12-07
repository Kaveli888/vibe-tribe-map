import * as T from '/three/three.module.js';

// Trace the fascia in each 300-pixel studio elevation. The sloping baseline
// rectifies the illustrated perspective, giving the sign a level sill in 3D.
const elevations={
  'district-web':{
    sill:[53,167,265,141],depth:2.8,scale:.030,
    outline:[[53,167],[52,155],[100,100],[61,17],[67,14],[201,81],[267,98],[265,141]]
  },
  'district-voice':{
    sill:[38,161,256,139],depth:1.55,scale:.035,
    outline:[[38,161],[28,154],[26,121],[33,107],[63,94],[63,65],[74,51],[109,37],[175,21],[209,17],[222,23],[225,33],[224,74],[248,81],[261,91],[263,102],[260,132],[251,140]]
  },
  'district-focus':{
    sill:[42,165,272,143],depth:2.1,scale:.034,
    outline:[[42,165],[24,141],[25,117],[33,107],[48,103],[52,87],[65,70],[83,59],[122,50],[133,34],[146,28],[149,16],[160,12],[173,15],[177,27],[191,32],[206,51],[228,59],[249,76],[263,96],[266,112],[276,117],[276,133],[272,143]]
  }
};
export function studioFascia(group,room,x,z,width,roofY,brass,enamel,texture){
  const elevation=elevations[room.art];
  if(!elevation)return;
  const {sill,depth,scale,outline}=elevation,[left,low,right,high]=sill;
  const baseline=u=>low+(high-low)*(u-left)/(right-left);
  const shape=new T.Shape(outline.map(([u,v])=>new T.Vector2((u-left)/(right-left)*width-width/2,(baseline(u)-v)*scale)));
  const solid=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.045,bevelThickness:.045,bevelSegments:2});
  const body=new T.Mesh(solid,[enamel,brass]);
  body.position.set(x,roofY,z-depth);body.castShadow=body.receiveShadow=true;group.add(body);
  const face=new T.ShapeGeometry(shape),position=face.attributes.position,uv=face.attributes.uv;
  for(let i=0;i<position.count;i++){
    const u=(position.getX(i)/width+.5)*(right-left)+left;
    uv.setXY(i,u/300,1-(baseline(u)-position.getY(i)/scale)/300);
  }
  const plate=new T.Mesh(face,new T.MeshBasicMaterial({map:texture,alphaTest:.4}));
  plate.position.set(x,roofY,z+.052);group.add(plate);
}

// Recess the display windows just behind the columns. At the plaza's camera pitch a
// sign on the far wall disappears under the roof; these three bays read from above.
const displayGlass=new T.MeshPhysicalMaterial({
  color:'#c3e4df', roughness:.18, metalness:.22, clearcoat:.6,
  transparent:true, opacity:.19, depthWrite:false, side:T.DoubleSide
});

export function shopWindows(group,x,frontZ,width,height,box,brass,stone){
  const sill=.23,lintel=height-.52,edge=width/2-.23,door=1.28;
  for(const side of [-1,1]){
    const mesh=new T.Mesh(new T.PlaneGeometry(edge-door,lintel-sill),displayGlass);
    mesh.position.set(x+side*(edge+door)/2,(sill+lintel)/2,frontZ-.32);
    group.add(mesh);
  }
  // Visitors pass through the central opening to the furnished interior in Street Walk.
  for(const side of [-1,1]){
    const bayX=x+side*(edge+door)/2,bayWidth=edge-door;
    box(stone,bayX,sill*.5,frontZ-.14,bayWidth,sill,.42);
    box(brass,bayX,sill+.04,frontZ-.10,bayWidth+.06,.08,.28);
    box(brass,x+side*door,lintel/2,frontZ-.11,.105,lintel,.19);
    box(brass,bayX,(sill+lintel)/2,frontZ-.22,.048,lintel-sill,.10);
  }
  box(brass,x,lintel+.035,frontZ-.11,width-.32,.12,.22);
  box(new T.MeshBasicMaterial({color:'#ffe7ad'}),x,lintel-.06,frontZ-.13,width-.45,.065,.13);
  return door;
}
