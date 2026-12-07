import {atlasOrigin,atlasScale,cityRadius} from './plot-grid.js';
import {gardens,gardenTrees,waterGardens} from './district-landscape.js';
import {promenades,corePromenade,civicPromenades} from './district-paths.js';

function drawTrees(ctx,trees){
  for(const {x,z,flower} of trees){
    ctx.fillStyle='#213e3940';
    ctx.beginPath();ctx.ellipse(x+1,z+1.3,2.1,1.5,.4,0,2*Math.PI);ctx.fill();
    for(const [dx,dz,size] of [[0,0,1.55],[-.85,.22,.92],[.62,-.78,1.07]]){
      ctx.fillStyle=flower?(dx<0?'#efb4ad':'#d9778c'):(dx<0?'#b2c77d':'#64936e');
      ctx.beginPath();ctx.arc(x+dx,z+dz,size,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle=flower?'#ffe2cd':'#c5d796';
    ctx.beginPath();ctx.arc(x-.48,z-.7,.42,0,Math.PI*2);ctx.fill();
  }
}

export function atlasLandscape(bounds){
  const canvas=document.createElement('canvas');
  canvas.className='atlas-landscape';
  canvas.setAttribute('aria-hidden','true');
  const size=1640,scale=size/(cityRadius*2);
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  const ox=(atlasOrigin.x-bounds.left)/atlasScale,oz=(atlasOrigin.y-bounds.top)/atlasScale;
  ctx.scale(scale,scale);ctx.translate(ox,oz);
  const r=cityRadius;
  const soil=ctx.createLinearGradient(-r,-r,r,r);
  soil.addColorStop(0,'#cfd79a');soil.addColorStop(.45,'#e7d5ad');soil.addColorStop(1,'#91ac78');
  ctx.fillStyle=soil;ctx.fillRect(-r,-r,2*r,2*r);
  for(let x=-r;x<r;x+=3.5)for(let z=-r;z<r;z+=3.5){
    ctx.fillStyle=Math.sin(x*12.97+z*7.33)>.12?'#fcf6e624':'#5664490d';
    ctx.fillRect(x,z,1.9,1.9);
  }
  ctx.lineCap='round';ctx.lineJoin='round';
  function stroke(path,width,color){
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath();
    path.forEach(({x,z},i)=>i?ctx.lineTo(x,z):ctx.moveTo(x,z));ctx.stroke();
  }
  for(const path of [...promenades,corePromenade])stroke(path,8,'#7782607a');
  for(const path of [...promenades,corePromenade])stroke(path,6.8,'#fcdfb2');
  for(const path of promenades)stroke(path,1.3,'#d79d80');
  for(const {path,color} of civicPromenades){
    stroke(path,1.8,'#efe1c2');stroke(path,1.2,color);
  }
  for(const garden of gardens){
    const {x,z,width,depth}=garden;
    ctx.beginPath();ctx.roundRect(x-width/2,z-depth/2,width,depth,2);
    ctx.fillStyle='#719d6a';ctx.fill();
    ctx.lineWidth=.45;ctx.strokeStyle='#eadeb6';ctx.stroke();
    drawTrees(ctx,gardenTrees(garden));
  }
  for(const {x,z,rx,rz,bridgeWidth} of waterGardens){
    ctx.beginPath();ctx.ellipse(x,z,rx,rz,0,0,Math.PI*2);
    ctx.fillStyle='#57abad';ctx.fill();ctx.strokeStyle='#e3d2a4';ctx.lineWidth=.46;ctx.stroke();
    ctx.fillStyle='#9c7959';ctx.fillRect(x-bridgeWidth/2,z-rz-.6,bridgeWidth,rz*2+1.2);
    for(const side of [-1,1]){
      const bx=x+side*bridgeWidth/2;
      stroke([{x:bx,z:z-rz-.6},{x:bx,z:z+rz+.6}],.14,'#e8d3a1');
    }
  }
  return canvas;
}
