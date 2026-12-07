import * as T from '/three/three.module.js';
import {globeRadius,railRadius,railDepth,railCenterZ,showcaseSites} from './plot-grid.js';

// Each voussoir is a separate stone in a single static mesh. Thin open joints
// reveal the paving beneath, and the existing colored paths cross over the bands.
export function courtPaving(){
  const positions=[],colors=[],indices=[];
  const clay=['#ba8f79','#cf9d86','#c3a08b','#d0ac96'];
  const limestone=['#ead2af','#ecd6b9','#ddc8ad','#efdcc1'];
  const bronze=['#9b8064','#b69a76','#aa8e6b'];
  const tone=new T.Color();
  function course(x,z,rx,rz,width,stones,palette,phase=0){
    for(let n=0;n<stones;n++){
      const first=positions.length/3;
      const a=(n+phase+.013)/stones*Math.PI*2,b=(n+phase+.987)/stones*Math.PI*2;
      tone.set(palette[(n*7+Math.floor(n/3))%palette.length]);
      for(const [angle,offset] of [[a,0],[a,width],[b,width],[b,0]]){
        positions.push(x+(rx+offset)*Math.cos(angle),.031,z+(rz+offset)*Math.sin(angle));
        colors.push(tone.r,tone.g,tone.b);
      }
      indices.push(first,first+2,first+1,first,first+3,first+2);
    }
  }
  course(0,0,globeRadius+.10,globeRadius+.10,.20,84,bronze);
  course(0,0,globeRadius+.34,globeRadius+.34,.78,84,clay);
  course(0,0,globeRadius+1.14,globeRadius+1.14,.30,84,limestone,.5);
  // A ring of rose pavers on the ground echoes the elevated line overhead.
  course(0,railCenterZ,railRadius-.78,railDepth-.78,1.30,220,clay);
  course(0,railCenterZ,railRadius+.60,railDepth+.60,.23,220,limestone,.5);
  const market=showcaseSites['district-focus'];
  course(market.x,market.z,market.width*.72,market.depth*.88,.92,110,clay);
  course(market.x,market.z,market.width*.72+1,market.depth*.88+1,.27,112,limestone);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,polygonOffset:true,polygonOffsetFactor:-1});
  const mesh=new T.Mesh(geometry,mat);
  mesh.receiveShadow=true;
  return mesh;
}
