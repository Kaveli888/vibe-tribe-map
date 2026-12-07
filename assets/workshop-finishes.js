import * as T from '/three/three.module.js';

export function limestoneFloor(){
  const tile=document.createElement('canvas');tile.width=tile.height=512;
  const c=tile.getContext('2d');
  c.fillStyle='#a99c8b';c.fillRect(0,0,512,512);
  // Four limestone slabs per repeat. The narrow joints stay at the same scale
  // across the floor and the staggered courses meet at the texture boundary.
  const stone=['#d3c7b7','#d8cdbd','#d7cabb','#d4c9bc'];
  for(let row=0;row<2;row++)for(let col=-1;col<2;col++){
    c.fillStyle=stone[row*2+(col+2)%2];
    c.fillRect(col*256+row*128+1,row*256+1,255,255);
  }
  let seed=20391;
  function sample(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<9400;i++){
    const x=sample()*512,y=sample()*512,r=sample();
    c.fillStyle=r<.52?'rgba(108,95,85,.14)':'rgba(255,248,225,.22)';
    c.fillRect(x,y,.5+r*1.9,.45+sample()*1.1);
  }
  const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(5,2.5);map.anisotropy=4;
  return new T.MeshPhysicalMaterial({map,roughness:.49,metalness:.025,clearcoat:.18,clearcoatRoughness:.39});
}

export function shelfBacking(){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=64;
  const ctx=canvas.getContext('2d'),wash=ctx.createLinearGradient(0,0,0,64);
  // Irradiance from the concealed strip above each bay falls off down its back.
  wash.addColorStop(0,'#eab87b');wash.addColorStop(.16,'#bb885a');
  wash.addColorStop(.62,'#715b44');wash.addColorStop(1,'#493e34');
  ctx.fillStyle=wash;ctx.fillRect(0,0,128,64);
  const edges=ctx.createLinearGradient(0,0,128,0);
  edges.addColorStop(0,'rgba(43,32,25,.48)');edges.addColorStop(.14,'transparent');
  edges.addColorStop(.86,'transparent');edges.addColorStop(1,'rgba(43,32,25,.48)');
  ctx.fillStyle=edges;ctx.fillRect(0,0,128,64);
  const washMap=new T.CanvasTexture(canvas);
  washMap.colorSpace=T.SRGBColorSpace;washMap.channel=0;
  const veneer=document.createElement('canvas');veneer.width=256;veneer.height=128;
  const wood=veneer.getContext('2d');
  wood.fillStyle='#a78565';wood.fillRect(0,0,256,128);
  for(let i=0;i<120;i++){
    const x=(i*97)%256,bow=2.6*Math.sin(i*1.71);
    wood.beginPath();wood.moveTo(x,0);wood.bezierCurveTo(x+bow,38,x-bow,83,x+bow*.3,128);
    wood.lineWidth=i%6===0 ? .9 : .42;wood.strokeStyle=i%4===0?'#b99876':'#96775f';wood.stroke();
  }
  const grain=new T.CanvasTexture(veneer);grain.colorSpace=T.SRGBColorSpace;grain.anisotropy=4;
  return new T.MeshStandardMaterial({map:grain,roughness:.66,lightMap:washMap,lightMapIntensity:2.6});
}
