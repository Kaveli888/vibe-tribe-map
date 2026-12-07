import * as T from '/three/three.module.js';
import {borderPlants,foliage} from './atlas-gardens.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);

// Each arch starts on the entry plinth, rises beside the fascia, then turns back into the vault.
export function glazedRibbons(parent,reflection,gold,light){
  const shell=new T.MeshPhysicalMaterial({color:'#207981',envMap:reflection,envMapIntensity:1.03,
    metalness:.53,roughness:.16,clearcoat:1,clearcoatRoughness:.07});
  const glass=shell.clone();glass.color.set('#2bb2bb');glass.metalness=.39;glass.roughness=.10;
  const reveal=gold.clone();reveal.color.set('#dea55d');reveal.envMap=reflection;reveal.envMapIntensity=1.25;
  const materials=[shell,glass,reveal,light];
  const path=new T.CatmullRomCurve3([[8.87,.05,.38],[8.78,4.2,.52],[7.39,7.42,.63],
    [6.82,9.19,-.27],[6.94,10.86,-1.29],[7.63,12.13,-2.55],[7.61,12.16,-3.51],
    [6.83,10.83,-4.65],[5.32,8.51,-5.21]].map(p=>v(...p)),false,'centripetal');
  // Cross-section moves from the inner lip across the convex aqua face and around the deep gold return.
  const profile=[[-.55,-.21],[-.56,.040],[-.54,.14],[-.34,.209],[-.315,.215],[-.29,.216],
    [-.25,.231],[0,.252],[.28,.214],[.47,.15],[.54,.09],[.55,-.12],[.51,-.22],[.32,-.30],[-.38,-.30]];
  const finishes=[2,2,3,2,0,1,1,1,1,0,2,2,2,2,0];
  for(const side of [-1,1]){
    const positions=[],groups=materials.map(()=>[]),geo=new T.BufferGeometry(),sections=90;
    for(let k=0;k<profile.length;k++){
      const face=groups[finishes[k]];
      for(let i=0;i<=sections;i++){
        const t=i/sections,p=path.getPoint(t),d=path.getTangent(t),n=v(0,-d.z,d.y).normalize();
        const breadth=.60+.83*Math.sin(Math.PI*t);
        const at=positions.length/3;
        for(const [cross,depth] of [profile[k],profile[(k+1)%profile.length]]) positions.push(
          side*(p.x+cross*breadth),p.y+n.y*depth,p.z+n.z*depth);
        if(i&&side>0)face.push(at-2,at-1,at,at,at-1,at+1);
        else if(i)face.push(at-2,at,at-1,at,at+1,at-1);
      }
    }
    const indices=[];
    for(const [i,g] of groups.entries()){geo.addGroup(indices.length,g.length,i);indices.push(...g)}
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,materials);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
  }
}

// Narrow roof terraces follow the return of each curved corner while the central vault remains open.
export function crownGardens(parent,piece,porcelain,metal){
  const bed=new T.Shape();
  bed.moveTo(-.62,-2.01);bed.quadraticCurveTo(-.62,-2.31,-.32,-2.31);bed.lineTo(.28,-2.31);
  bed.quadraticCurveTo(.62,-2.31,.62,-1.95);bed.lineTo(.62,1.49);bed.quadraticCurveTo(.62,2.29,-.16,2.29);
  bed.lineTo(-.32,2.29);bed.quadraticCurveTo(-.62,2.29,-.62,1.94);bed.closePath();
  const casting=new T.ExtrudeGeometry(bed,{depth:.34,bevelEnabled:true,bevelSize:.065,bevelThickness:.06,bevelSegments:3,curveSegments:12});
  casting.rotateX(-Math.PI/2);
  const soil=new T.MeshStandardMaterial({color:'#3b3529',roughness:.96});
  for(const side of [-1,1]){
    const x=side*11.47,z=-3.85;
    piece(parent,casting,metal,x,6.64,z,1,.44,1);
    piece(parent,casting,porcelain,x,6.79,z,1,1,1);
    piece(parent,casting,soil,x,7.117,z,.84,.15,.94);
    for(let i=0;i<14;i++){
      const t=i/13,px=x+.19*Math.sin(i*2.13),pz=z-1.94+3.88*t;
      const s=.88+.26*(1+Math.sin(i*3.44))*.5;
      piece(parent,borderPlants[(i+Number(side>0))%4===0?0:1],foliage,px,7.17,pz,s,s*(i%4===0?1.33:1),s,0,i*2.395,0);
    }
  }
}

// Colored terrazzo courses meet the lantern apron from the two sides of the entrance.
export function atriumInlays(parent){
  const positions=[],colors=[],indices=[],stone=new T.Color();
  for(const side of [-1,1]){
    const path=new T.CubicBezierCurve3(v(side*3.72,0,-.16),v(side*3.73,0,-1.76),
      v(side*1.29,0,-2.42),v(side*1.72,0,-4.76));
    const panelColors=side>0?['#d1b481','#ba92a6']:['#79bdb9','#83abbf'];
    const lanes=[[-.50,-.476,'#ad936a'],[-.476,-.035,panelColors[0]],[-.035,0,'#d4b784'],[0,.36,panelColors[1]],[.36,.388,'#b99b6a']];
    for(const [lo,hi,color] of lanes){
      for(let tile=0;tile<7;tile++){
        const start=positions.length/3;
        for(let i=0;i<=5;i++){
          const t=(tile+.004+.992*i/5)/7,p=path.getPoint(t),d=path.getTangent(t);
          stone.set(color).multiplyScalar(.97+.045*Math.sin(tile*3.24));
          for(const offset of [lo,hi]){
            positions.push(p.x+offset*d.z,.064,p.z-offset*d.x);colors.push(stone.r,stone.g,stone.b);
          }
          if(i){const a=start+i*2;indices.push(a-2,a,a-1,a,a+1,a-1)}
        }
      }
    }
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  const terrazzo=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.44,metalness:.05,clearcoat:.2,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide});
  const floor=new T.Mesh(geometry,terrazzo);floor.receiveShadow=true;parent.add(floor);
}
