import * as T from '/three/three.module.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const ivory=new T.MeshPhysicalMaterial({color:'#e6ded0',metalness:.055,roughness:.36,clearcoat:.29,clearcoatRoughness:.35});
const alloy=new T.MeshPhysicalMaterial({color:'#918979',metalness:.70,roughness:.30,clearcoat:.23});
const graphite=new T.MeshStandardMaterial({color:'#343b40',metalness:.47,roughness:.39});
const rubber=new T.MeshStandardMaterial({color:'#303035',roughness:.86});

// Sampling the whole face preserves the bucket curve through its centre.
// Front and rear grids share a closed rim, so the shell has real thickness on either side.
function paddedSurface(point){
  const n=16,m=11,vertices=[],indices=[],stride=n+1,count=(n+1)*(m+1);
  const index=(a,b)=>b*stride+a;
  for(const side of [-1,1]){
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=2*i/n-1,t=2*j/m-1,edge=Math.max(Math.abs(u),Math.abs(t));
      const norm=(u**6+t**6)**(1/6),round=norm?edge/norm:1;
      vertices.push(...point(u*round,t*round,edge,side).toArray());
      if(i&&j){
        const d=index(i,j)+(side>0?count:0),a=d-stride-1,b=d-stride,c=d-1;
        if(side===1)indices.push(a,b,d,a,d,c);
        else indices.push(a,d,b,a,c,d);
      }
    }
  }
  const edge=[];
  for(let i=0;i<=n;i++)edge.push(index(i,0));
  for(let j=1;j<=m;j++)edge.push(index(n,j));
  for(let i=n-1;i>=0;i--)edge.push(index(i,m));
  for(let j=m-1;j>0;j--)edge.push(index(0,j));
  for(let i=0;i<edge.length;i++){
    const a=edge[i],b=edge[(i+1)%edge.length];
    indices.push(a,b,b+count,a,b+count,a+count);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}
function seat(width,depth,level,thickness){
  return paddedSurface((u,t,edge,q)=>{
    const x=width*u*(1-.055*t),z=t*depth-.026;
    const waterfall=.057*Math.pow(Math.max(0,-t),3),bolster=.052*u*u;
    const loft=thickness*(.38+.62*(1-edge**4));
    return v(x,level+bolster-waterfall-q*loft,z);
  });
}
function back(width,low,high,offset,thickness){
  return paddedSurface((u,t,edge,q)=>{
    const f=(t+1)/2;
    const x=u*width*(.77+.23*f+.08*Math.sin(f*Math.PI));
    const y=low+(high-low)*f-.034*u*u;
    // Side wings wrap toward the sitter. A convex lumbar pad peaks below the shoulder blades.
    const lumbar=.055*Math.sin(Math.PI*f*1.3)*(1-u*u);
    const z=.343+.124*f-.208*u*u-lumbar+offset;
    return v(x,y,z+q*thickness*(.48+.52*(1-edge**4)));
  });
}
function tube(points,r){
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>v(...p))),12,r,6,false);
}
function cylinder(r1,r2,h,x,y,z,segments=14){
  return new T.CylinderGeometry(r1,r2,h,segments).translate(x,y,z);
}
function merge(parts){
  const positions=[],normals=[],indices=[];
  for(const part of parts){
    const base=positions.length/3;
    positions.push(...part.attributes.position.array);normals.push(...part.attributes.normal.array);
    if(part.index){for(const i of part.index.array)indices.push(base+i)}
    else for(let i=0;i<part.attributes.position.count;i++)indices.push(base+i);
    part.dispose();
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setIndex(indices);
  return g;
}

function chairParts(){
  const shell=[seat(.432,.41,.679,.035),back(.447,.927,1.596,.022,.027)];
  const cushions=[seat(.405,.39,.741,.061),back(.413,.965,1.565,-.036,.039)];
  const metal=[cylinder(.044,.046,.25,0,.50,.015),cylinder(.072,.075,.027,0,.424,.015)];
  const chassis=[cylinder(.078,.091,.212,0,.337,.015),cylinder(.11,.092,.087,0,.274,.015),
    new T.BoxGeometry(.32,.093,.35).translate(0,.613,.045)];
  const tyres=[];
  for(const s of [-1,1]){
    // The arms have a real opening below the pads. The rear yoke carries the curved backrest.
    metal.push(tube([[s*.23,.636,.054],[s*.352,.71,.093],[s*.402,.91,.13],[s*.414,.979,.09],[s*.414,.979,-.104]],.027));
    chassis.push(tube([[s*.12,.602,.11],[s*.14,.63,.30],[s*.178,.779,.388],[s*.174,1.074,.340]],.031));
    metal.push(tube([[s*.174,.800,.397],[s*.193,.99,.412],[s*.245,1.143,.328]],.019));
    const bolt=new T.CylinderGeometry(.030,.030,.025,12).rotateX(Math.PI/2).translate(s*.245,1.140,.330);
    metal.push(bolt);
    // Soft, thin forearm rests follow the rake of the support, rounded at both ends.
    chassis.push(new T.CapsuleGeometry(.047,.230,4,12).rotateX(Math.PI/2).scale(1.08,.66,1).translate(s*.411,.994,-.009));
  }
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5+.31;
    const spoke=new T.CubicBezierCurve3(v(0,.295,0),v(0,.295,.125),v(0,.188,.27),v(0,.171,.359));
    // Dished cast-alloy spokes taper into the caster pins.
    const pos=[],ix=[];
    for(let j=0;j<=9;j++){
      const t=j/9,p=spoke.getPoint(t),width=.061-.031*t,h=.032-.012*t;
      for(let k=0;k<8;k++){const b=k*Math.PI/4;pos.push(width*Math.cos(b),p.y+h*Math.sin(b),p.z)}
      if(j)for(let k=0;k<8;k++){
        const n=(k+1)%8,start=(j-1)*8,lo=start+k,hi=start+n;
        ix.push(lo,hi,hi+8,lo,hi+8,lo+8);
      }
    }
    const arm=new T.BufferGeometry();arm.setAttribute('position',new T.Float32BufferAttribute(pos,3));arm.setIndex(ix);arm.computeVertexNormals();
    metal.push(arm.rotateY(a));
    const casterZ=.365;
    chassis.push(cylinder(.034,.034,.075,0,.153,casterZ).rotateY(a));
    for(const flank of [-1,1]){
      const wheel=new T.CylinderGeometry(.065,.065,.042,16).rotateZ(Math.PI/2);
      tyres.push(wheel.translate(flank*.036,.119,casterZ+.019).rotateY(a));
      const hub=new T.CylinderGeometry(.026,.026,.011,12).rotateZ(Math.PI/2);
      metal.push(hub.translate(flank*.059,.119,casterZ+.019).rotateY(a));
    }
  }
  return {shell:merge(shell),cushions:merge(cushions),alloy:merge(metal),chassis:merge(chassis),tyres:merge(tyres)};
}

const chair=chairParts();

export function workshopChair({x,z,yaw,fabric,part,stop}){
  for(const [geometry,finish] of [[chair.shell,ivory],[chair.cushions,fabric],[chair.alloy,alloy],[chair.chassis,graphite],[chair.tyres,rubber]])
    part(geometry,finish,x,0,z,1,1,1,0,yaw,0);
  stop(x,z,.86,.83);
}
