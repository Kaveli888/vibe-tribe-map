import * as T from '/three/three.module.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const trim=new T.MeshStandardMaterial({color:'#947659',metalness:.64,roughness:.37});
const enamel=new T.MeshPhysicalMaterial({color:'#342d3e',roughness:.36,metalness:.20,clearcoat:.43});
const velvet=new T.MeshStandardMaterial({color:'#984f67',roughness:.92});
const bolster=new T.MeshStandardMaterial({color:'#ae6478',roughness:.86});
const linoleum=new T.MeshStandardMaterial({color:'#464352',roughness:.87});
const aisleLight=new T.MeshStandardMaterial({color:'#ffe0b0',emissive:'#f3bd78',emissiveIntensity:.91});
const pivot=new T.CylinderGeometry(1,1,1,20);
const rowCount=2,seatsPerBank=6,inner=1.68,outer=6.68,pitch=2.16,firstRow=.14;
const curve=x=>-.019*(x-inner)**2;
const rowHeight=row=>.168+row*.19;

// Both the mesh and walking surface use the same bowed row centerlines.
export function arenaTreadHeight(across,along){
  const x=Math.abs(across);
  if(x<inner||x>outer)return 0;
  const row=Math.floor((along-curve(x)-firstRow+pitch/2)/pitch);
  return row>=0&&row<rowCount?rowHeight(row):0;
}

function upholsteredBack(){
  // The plan view wraps around the sitter's shoulders. A swept side profile
  // makes a continuous padded face, a raked back and a closed rounded crown.
  const positions=[],colors=[],indices=[];
  const profile=[[.50,.12],[.55,.085],[.67,.079],[.88,.107],[1.01,.127],[1.23,.14],
    [1.28,.166],[1.294,.202],[1.28,.239],[1.23,.25],[.58,.214],[.51,.198],[.50,.12]];
  const n=20,points=profile.length;
  for(let i=0;i<=n;i++){
    const t=2*i/n-1,edge=Math.abs(t),cx=t*.326;
    for(let j=0;j<points;j++){
      const [y,z]=profile[j],rise=T.MathUtils.smoothstep(y,.58,1.25);
      const web=Math.cos(t*Math.PI*2.5)**4;
      positions.push(cx*(.89+.11*rise),y-.065*edge**4*rise,z-.132*edge**2-.017*web*(j>0&&j<6));
      const shade=.94+.055*web-.045*edge*edge;
      colors.push(shade,shade,shade);
      if(i&&j){
        const b=i*points+j,a=b-points;indices.push(a-1,a,b,a-1,b,b-1);
      }
    }
  }
  // Seal the cheeks, which are visible from the central aisle.
  for(const edge of [0,n]){
    const start=edge*points;
    for(let j=1;j<points-2;j++)indices.push(start,start+j,start+j+1);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

function deckPlan(side,centerZ){
  const profile=new T.Shape();
  for(let step=0;step<=16;step++){
    const x=inner+(outer-inner)*step/16,z=centerZ+curve(x)-pitch/2;
    if(!step)profile.moveTo(x*side,-z);else profile.lineTo(x*side,-z);
  }
  for(let step=16;step>=0;step--){
    const x=inner+(outer-inner)*step/16;
    profile.lineTo(x*side,-centerZ-curve(x)-pitch/2);
  }
  profile.closePath();
  const geo=new T.ExtrudeGeometry(profile,{depth:1,bevelEnabled:false});
  geo.rotateX(-Math.PI/2);return geo;
}

export function arenaSeating({x,z,box,shape,roundedSlab,collide}){
  const pad=roundedSlab(.62,.56,.11,.102);
  const seatShell=roundedSlab(.65,.58,.12,.078);
  const arm=roundedSlab(.084,.39,.037,.062);
  const upholstery=velvet.clone();upholstery.vertexColors=true;upholstery.side=T.DoubleSide;
  const seatBack=upholsteredBack();
  for(const side of [-1,1]){
    for(let row=0;row<rowCount;row++){
      const center=z+firstRow+row*pitch,top=rowHeight(row);
      shape(deckPlan(side,center),linoleum,x,.098,0,1,top-.098,1);
      // Low step lights face into the aisle and mark each rise.
      box(trim,x+side*inner,top-.037,center,.045,.055,pitch-.18);
      box(aisleLight,x+side*(inner-.024),top-.036,center,.013,.026,.75);
      for(let j=0;j<seatsPerBank;j++){
        const across=2.13+j*.807+.048*(row%2);
        const cx=x+side*across,cz=center+curve(across),yaw=side*(.08+.049*j);
        function part(geo,mat,dx,y,dz,w=1,h=1,d=1,rx=0,rz=0){
          shape(geo,mat,cx+Math.cos(yaw)*dx+Math.sin(yaw)*dz,top+y,cz-Math.sin(yaw)*dx+Math.cos(yaw)*dz,w,h,d,rx,yaw,rz);
        }
        const cast=(dx,y,dz,w,h,d,mat=enamel)=>box(mat,cx+Math.cos(yaw)*dx+Math.sin(yaw)*dz,top+y,
          cz-Math.sin(yaw)*dx+Math.cos(yaw)*dz,w,h,d,0,yaw);
        cast(0,.046,0,.46,.088,.44);
        cast(0,.256,.02,.15,.40,.25);
        part(seatShell,enamel,0,.398,-.01);
        part(pad,velvet,0,.46,-.027);
        part(seatBack,upholstery,0,0,.03);
        for(const flank of [-1,1]){
          cast(flank*.335,.504,.09,.058,.32,.12);
          part(pivot,trim,flank*.354,.49,.09,.061,.034,.061,0,Math.PI/2);
          part(arm,bolster,flank*.335,.653,-.026);
        }
        collide(cx,cz,.81,.73);
      }
    }
  }
}
