import * as T from '/three/three.module.js';

const steel=new T.MeshStandardMaterial({color:'#dae1d9',metalness:.78,roughness:.23});
const copper=new T.MeshStandardMaterial({color:'#cc9060',metalness:.55,roughness:.30});
const ruby=new T.MeshPhysicalMaterial({color:'#9b3538',metalness:.24,roughness:.22,clearcoat:.8});
const china=new T.MeshPhysicalMaterial({color:'#f7e6c6',roughness:.24,clearcoat:.6});
const light=new T.MeshStandardMaterial({color:'#fff0ce',emissive:'#ffcf86',emissiveIntensity:.85});
const glass=new T.MeshPhysicalMaterial({color:'#cee7dc',roughness:.12,metalness:.10,transparent:true,opacity:.20,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
const handle=new T.TorusGeometry(1,.22,6,18);
const hopper=new T.CylinderGeometry(.25,.13,.36,24);
const croissant=new T.TorusGeometry(.18,.084,7,18,Math.PI*1.35);
const cupBody=new T.LatheGeometry([[.065,0],[.083,.018],[.112,.175],[.104,.187],[.094,.175],[.083,.11]].map(([r,h])=>new T.Vector2(r,h)),24);

function slab(outline,height,bevel){
  const g=new T.ExtrudeGeometry(outline,{depth:height,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:12});
  return g.rotateX(-Math.PI/2);
}
function counterPlan(width,depth){
  const p=new T.Shape(),w=width/2,d=depth/2;
  p.moveTo(-w+.20,d);p.lineTo(w-.20,d);p.quadraticCurveTo(w,d,w,d-.20);
  p.lineTo(w,-d+.29);p.quadraticCurveTo(w,-d+.14,w-.26,-d+.12);
  p.bezierCurveTo(w*.48,-d-.025,-w*.48,-d-.025,-w+.26,-d+.12);
  p.quadraticCurveTo(-w,-d+.14,-w,-d+.29);p.lineTo(-w,d-.20);
  p.quadraticCurveTo(-w,d,-w+.20,d);return p;
}
function terrazzo(stone){
  // Aggregate is sampled in model-space metres through the extruded slab's UVs.
  const tile=document.createElement('canvas');tile.width=tile.height=128;
  const c=tile.getContext('2d');c.fillStyle='#e4cfb8';c.fillRect(0,0,128,128);
  let seed=83;
  const sample=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const colors=['#f6e6d1','#bd9a80','#c5ac94','#f1dfca'];
  for(let i=0;i<185;i++){
    const x=sample()*128,y=sample()*128,r=.42+sample()*1.5;
    c.fillStyle=colors[i%colors.length];c.beginPath();c.moveTo(x-r,y);
    c.lineTo(x+r*.45,y-r*.62);c.lineTo(x+r,y+r*.41);c.lineTo(x,y+r);c.closePath();c.fill();
  }
  const map=new T.CanvasTexture(tile);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const finish=stone.clone();finish.map=map;finish.color.set('#fff8eb');finish.roughness=.38;return finish;
}

function glazedTiles(){
  const tile=document.createElement('canvas');tile.width=128;tile.height=80;
  const ctx=tile.getContext('2d');ctx.fillStyle='#80877b';ctx.fillRect(0,0,128,80);
  for(let row=0;row<2;row++)for(let col=-1;col<2;col++){
    const x=col*128+row*64,y=row*40,glaze=ctx.createLinearGradient(0,y,0,y+40);
    glaze.addColorStop(0,'#739787');glaze.addColorStop(.10,'#476c5c');glaze.addColorStop(.86,'#315b4d');glaze.addColorStop(1,'#27493e');
    ctx.fillStyle=glaze;ctx.fillRect(x+1,y+1,126,38);
  }
  const map=new T.CanvasTexture(tile);map.wrapS=map.wrapT=T.RepeatWrapping;
  map.colorSpace=T.SRGBColorSpace;map.repeat.set(1.65,2.06);
  return new T.MeshPhysicalMaterial({map,metalness:.08,roughness:.33,clearcoat:.63,side:T.DoubleSide});
}

export function buildCafeBar({x,rear,counterZ,counterWidth,box,cyl,shape,material,stone,teak,collide}){
  const dark=material('#342c29'),green=glazedTiles(),coffee=material('#523526');
  const castStone=terrazzo(stone);
  shape(slab(counterPlan(counterWidth-.18,.79),.34,.02),teak,x,.11,counterZ,1,1,1);
  shape(slab(counterPlan(counterWidth-.12,.82),.59,.025),castStone,x,.47,counterZ,1,1,1);
  shape(slab(counterPlan(counterWidth+.08,.95),.14,.025),castStone,x,1.07,counterZ,1,1,1);
  for(let i=-21;i<=21;i++){
    const t=i/22;
    box(teak,x+t*(counterWidth/2-.15),.278,counterZ+.405-.09*t*t,.054,.30,.054);
  }
  collide(x,counterZ,counterWidth,1.01);
  const counterTop=1.235;
  function cup(px,y,pz,s=1){
    shape(cupBody,china,px,y,pz,s,s,s);
    cyl(coffee,px,y+.152*s,pz,.089*s,.011*s);
    shape(handle,china,px+.116*s,y+.109*s,pz,.046*s,.054*s,.046*s);
  }

  // Three recessed, round-headed bays have deep timber jambs, lit shelves and a
  // continuous green tile back. The clerestory remains open above the arches.
  const nWidth=Math.min(2.55,counterWidth*.208),r=nWidth/2,spring=1.13;
  const profile=new T.Shape();
  profile.moveTo(-r,0);profile.lineTo(-r,spring);
  profile.absarc(0,spring,r,Math.PI,0,true);profile.lineTo(r,0);profile.lineTo(r-.14,0);
  profile.lineTo(r-.14,spring);profile.absarc(0,spring,r-.14,0,Math.PI,false);
  profile.lineTo(-r+.14,0);profile.closePath();
  const arch=new T.ExtrudeGeometry(profile,{depth:.37,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,curveSegments:18,bevelSegments:2});
  const back=new T.Shape();back.moveTo(-r,0);back.lineTo(-r,spring);back.absarc(0,spring,r,Math.PI,0,true);back.lineTo(r,0);back.closePath();
  const tiledBack=new T.ShapeGeometry(back,20);
  for(let bay=-1;bay<=1;bay++){
    const cx=x+bay*(nWidth+.28),bottom=1.29;
    shape(tiledBack,green,cx,bottom,rear+.165,1,1,1);
    shape(arch,copper,cx,bottom,rear+.19,1,1,1);
    for(let row=0;row<2;row++){
      const y=bottom+.22+row*.70;
      box(teak,cx,y,rear+.40,nWidth-.22,.088,.46);
      box(light,cx,y-.055,rear+.57,nWidth-.37,.024,.032);
      for(let j=-1;j<=1;j++){
        const px=cx+j*.47;
        if(row===0)cup(px,y+.044,rear+.44,1);
        else{
          const radius=.103+.022*((bay+j+3)%2);
          cyl(j===0?copper:china,px,y+.235,rear+.40,radius,.38);
          cyl(teak,px,y+.446,rear+.40,radius+.012,.042);
        }
      }
    }
  }

  // The boiler housing bridges two end cheeks, leaving room below for group
  // heads, portafilters and cups on a stainless drip tray.
  const mx=x-counterWidth*.108,mz=counterZ-.05;
  const machine=(mat,dx,y,dz,w,h,d,...a)=>box(mat,mx+dx,counterTop+y,mz+dz,w,h,d,...a);
  machine(dark,0,.065,0,1.95,.13,.70);
  machine(steel,0,.14,.16,1.88,.09,.48);
  for(let i=-5;i<=5;i++)machine(dark,i*.15,.192,.22,.033,.013,.24);
  for(const side of [-1,1])machine(ruby,side*.88,.50,-.03,.18,.76,.64);
  shape(slab(counterPlan(1.93,.63),.22,.085),ruby,mx,counterTop+.77,mz-.025,1,1,1);
  machine(ruby,0,.73,-.10,1.84,.30,.53);
  machine(steel,0,.736,.265,1.61,.217,.045);
  for(const dx of [-.46,.17]){
    cyl(steel,mx+dx,counterTop+.551,mz+.13,.14,.16);
    machine(dark,dx+.105,.493,.267,.082,.077,.44,.04,-.56);
    cup(mx+dx,counterTop+.198,mz+.18,.88);
  }
  for(const dx of [-.57,.46]){
    shape(handle,steel,mx+dx,counterTop+.75,mz+.296,.080,.080,.05);
    machine(china,dx,.75,.30,.093,.093,.023);
    machine(dark,dx,.76,.32,.014,.063,.012,0,0,-.54);
  }
  machine(steel,.68,.413,.25,.033,.35,.033,-.25);
  machine(steel,0,1.05,-.025,1.45,.05,.38);
  for(const dx of [-.5,-.15,.20,.55])cup(mx+dx,counterTop+1.08,mz-.03,.80);

  const gx=mx-1.51;
  cyl(dark,gx,counterTop+.072,counterZ,.31,.14);
  cyl(ruby,gx,counterTop+.365,counterZ-.05,.215,.47);
  shape(hopper,coffee,gx,counterTop+.79,counterZ-.05,.87,.83,.87);
  shape(hopper,glass,gx,counterTop+.82,counterZ-.05,1,1,1);
  cyl(copper,gx,counterTop+1.025,counterZ-.05,.26,.05);
  box(steel,gx,counterTop+.45,counterZ+.168,.12,.14,.20);

  const vx=x+counterWidth*.25;
  box(teak,vx,counterTop+.075,counterZ,2.28,.15,.81);
  box(steel,vx,counterTop+.16,counterZ,2.13,.037,.71);
  for(const side of [-1,1]){
    for(const dz of [-.34,.34])box(copper,vx+side*1.07,counterTop+.48,counterZ+dz,.04,.64,.04);
    box(glass,vx+side*1.08,counterTop+.50,counterZ,.024,.64,.66);
  }
  box(glass,vx,counterTop+.50,counterZ+.345,2.16,.64,.022);
  box(glass,vx,counterTop+.83,counterZ,2.23,.032,.75);
  box(light,vx,counterTop+.80,counterZ-.32,2.11,.025,.032);
  for(let i=-2;i<=2;i++){
    shape(croissant,material('#b57535'),vx+i*.39,counterTop+.26,counterZ,.83,.83,.89,Math.PI/2,0,.27*i);
  }
}
