import * as T from '/three/three.module.js';

const lamps=new Map();
function lamp(color){
  if(!lamps.has(color))lamps.set(color,new T.MeshStandardMaterial({
    color,emissive:color,emissiveIntensity:.85,roughness:.34,metalness:.15
  }));
  return lamps.get(color);
}
const pendantGlass=new T.MeshPhysicalMaterial({color:'#f5dfb0',emissive:'#ffcd87',emissiveIntensity:.65,
  roughness:.26,metalness:.03,clearcoat:.42});
const pendantCase=new T.MeshStandardMaterial({color:'#514537',roughness:.34,metalness:.57});
const pill=new T.SphereGeometry(1,16,10),poolPlane=new T.PlaneGeometry(1,1);
let tableGlow;
function warmPool(){
  if(tableGlow)return tableGlow;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d'),spot=ctx.createRadialGradient(48,48,0,48,48,48);
  spot.addColorStop(0,'rgba(255,197,123,.42)');spot.addColorStop(.56,'rgba(255,190,112,.23)');
  spot.addColorStop(1,'rgba(255,184,94,0)');ctx.fillStyle=spot;ctx.fillRect(0,0,96,96);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  tableGlow=new T.MeshBasicMaterial({map,transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false});
  return tableGlow;
}
const gold=lamp('#ffc56d'),ice=lamp('#51dedb'),orchid=lamp('#e680ed');

export function dressCivicLighting({venue,box,cyl,shape,obstacles}){
  const {id,x,z,width,depth}=venue,front=z+depth*.46;
  const conference=id==='meetings'||id==='exchange';
  if(conference){
    const halfWidth=width*.46,rear=z-depth*.46;
    for(const side of [-1,1]){
      const cx=x+side*halfWidth*.55;
      const tableZ=z-1;
      // A dark ceiling recess holds the suspension hardware clear of the view through the clerestory.
      box(pendantCase,cx,6.84,tableZ,.42,.14,3.50);
      for(const end of [-1,1]){
        cyl(pendantCase,cx,5.72,tableZ+end*1.37,.018,2.20);
        cyl(gold,cx,4.61,tableZ+end*1.37,.060,.08);
      }
      box(pendantCase,cx,4.53,tableZ,.115,.12,3.33);
      for(const row of [-1,0,1]){
        const pz=tableZ+row*1.28;
        cyl(pendantCase,cx,4.35,pz,.048,.36);
        cyl(gold,cx,4.16,pz,.14,.076);
        shape(pill,pendantGlass,cx,3.95,pz,.232,.248,.232);
        shape(poolPlane,warmPool(),cx,.916,pz,1.22,1.78,1,-Math.PI/2);
      }
      const shelfX=x+side*(halfWidth-1.2);
      for(let shelf=0;shelf<3;shelf++)box(gold,shelfX,1.05+shelf*.51,rear+.81,.96,.026,.062);
    }
  }else{
    // Side reveals and clerestory lights carry the front glazing after dark.
    for(const side of [-1,1]){
      const cx=x+side*width*.225;
      box(gold,cx,5.13,front-.1,width*.16,.055,.15);
      for(const direction of [-1,1]){
        const px=cx+direction*width*.077;
        box('#805d44',px,2.62,front-.16,.14,4.44,.17);
        box(gold,px,2.76,front-.06,.034,3.95,.035);
      }
    }
  }
  if(id==='meetings'){
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6;
      cyl(orchid,x+width*.164*Math.cos(t),10.28,z+depth*.165*Math.sin(t),.093,1.26);
    }
    return;
  }
  if(id!=='exchange')return;
  // Sculptures are suspended inside display windows. Visitors can walk behind them.
  const cx=x+width*.228,cz=front-.68,y=2.9;
  // A plinth defines the exhibit footprint below the suspended fixture.
  box('#b69576',cx,.19,cz-.18,3.10,.34,.68);
  obstacles.push([cx-1.55,cx+1.55,cz-.52,cz+.16]);
  box('#283942',cx,y,cz-.38,3.03,2.39,.13);
  box('#17647b',cx,y,cz-.26,2.79,2.16,.11);
  for(let i=0;i<6;i++){
    const h=.36+i*.20+.29*Math.sin(i*2);
    box(ice,cx-1.08+i*.405,y-.81+h/2,cz,.22,h,.12);
  }
}
