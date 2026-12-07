import * as T from '/three/three.module.js';
import {marquee} from './studio-signage.js';
import {mountArenaTransom} from './arena-transom.js';

// The section of each entrance follows the business behind it. Coordinates run
// from the outer foot to the crown, as fractions of half-span and total height.
const entries={
  cafe:{tint:'#3d7657',span:.78,height:7.55,depth:1.12,side:[[1,0],[.98,.51],[.93,.77],[.77,.90],[.43,.95],[0,1]]},
  arena:{tint:'#b6295e',span:.90,height:8.65,depth:1.58,side:[[1,0],[.91,.37],[.81,.69],[.65,.81],[.34,.96],[0,1]]},
  meetings:{tint:'#69539c',span:.77,height:8.50,depth:1.34,side:[[1,0],[.99,.49],[.89,.63],[.82,.81],[.50,.86],[0,1]]},
  exchange:{tint:'#166588',span:.87,height:8.05,depth:1.38,side:[[1,0],[.97,.39],[.90,.66],[.79,.86],[.54,.96],[0,1]]}
};
const champagne=new T.MeshStandardMaterial({color:'#f4ce91',metalness:.71,roughness:.26});
const diffuser=new T.MeshStandardMaterial({color:'#fff1c9',emissive:'#ffbe73',emissiveIntensity:1.12,roughness:.34});
const reveals=new T.MeshStandardMaterial({color:'#303846',metalness:.64,roughness:.3});

export function civicPortal({venue,scene,obstacles}){
  const style=entries[venue.id],span=venue.width*style.span/2,height=style.height;
  const root=new T.Group();
  root.position.set(venue.x,0,venue.z+venue.depth*.46);
  scene.add(root);
  const paint=new T.MeshPhysicalMaterial({color:style.tint,clearcoat:.85,clearcoatRoughness:.17,metalness:.46,roughness:.27});
  const side=style.side.map(([x,y])=>new T.Vector3(x*span,y*height,0));
  // Sweep a closed cross-section around the entire opening. The sill flares
  // into projecting piers, while the rolled nose and soffit catch different light.
  const path=new T.CatmullRomCurve3([...side,...side.slice(0,-1).reverse().map(p=>new T.Vector3(-p.x,p.y,0))],false,'centripetal');
  const sections=80,positions=[],indices=[];
  const profile=[[0,-.23],[.72,-.23],[.87,-.04],[.94,.71],[.90,.89],[.82,.98],[.65,1],[.58,1.005],[.52,.994],[.12,.95],[.02,.85],[0,.67]];
  const finishes=[reveals,paint,paint,paint,champagne,champagne,diffuser,champagne,paint,paint,champagne,reveals];
  const geometry=new T.BufferGeometry();
  for(let j=0;j<profile.length;j++){
    const start=indices.length;
    for(let i=0;i<=sections;i++){
      const t=i/sections,p=path.getPoint(t),d=path.getTangent(t);
      const crown=Math.sin(t*Math.PI),band=.88+.40*crown;
      const offset=positions.length/3;
      for(const [inset,depth] of [profile[j],profile[(j+1)%profile.length]]){
        positions.push(p.x+inset*band*d.y,p.y-inset*band*d.x,
          depth*style.depth+.23*crown);
      }
      if(i)indices.push(offset-2,offset,offset-1,offset,offset+1,offset-1);
    }
    geometry.addGroup(start,indices.length-start,j);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const arch=new T.Mesh(geometry,finishes);arch.castShadow=true;arch.receiveShadow=true;root.add(arch);
  for(const sign of [-1,1]){
    const x=root.position.x+span*sign,front=root.position.z;
    obstacles.push([x+(sign<0?-.94:.0)*.90,x+(sign>0?.94:.0)*.90,front-.23,front+style.depth]);
  }
  if(venue.id==='arena')mountArenaTransom(root,venue);
  marquee(root,{name:venue.name,width:Math.min(span*1.45,Math.max(7,venue.name.length*.66)),
    height:1.38,y:height-.80,z:style.depth+.30,tint:style.tint,rise:.32});
}
