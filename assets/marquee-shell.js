import * as T from '/three/three.module.js';

// Molded enamel has a convex shoulder and a shallow central crown. The narrow
// brass bezel follows the same plan as the front, including both rounded ends.
export function marqueeShell(parent,width,height,rise,bow,enamel,metal,light){
  const segments=56,cornerSteps=10;
  const xs=Array.from({length:segments+1},(_,i)=>-width/2+i*width/segments);
  const radius=Math.min(.38,height*.25);
  for(const side of [-1,1])for(let i=1;i<cornerSteps;i++){
    xs.push(side*(width/2-radius+radius*Math.sin(Math.PI*i/(2*cornerSteps))));
  }
  xs.sort((a,b)=>a-b);
  const outline=xs.map(x=>{
    const inset=Math.max(0,Math.abs(x)-width/2+radius);
    return {x,half:height/2-radius+Math.sqrt(Math.max(0,radius*radius-inset*inset))};
  });
  const vertices=[],indices=[],geometry=new T.BufferGeometry();
  function point(x,y,z){
    const arch=1-(2*x/width)**2;
    vertices.push(x,y+rise*arch,z+bow*arch);
    return vertices.length/3-1;
  }
  // Columns continue across the entire face so the sign bends under every letter.
  const rows=10;
  for(const [i,{x,half}] of outline.entries()){
    for(let j=0;j<=rows;j++){
      const t=j/rows*2-1;
      const z=.185+.046*(1-t*t)*(1-(x*2/width)**8);
      const b=point(x*.989,t*half*.88,z);
      if(i&&j)indices.push(b-rows-2,b-1,b,b-rows-2,b,b-rows-1);
    }
  }
  geometry.addGroup(0,indices.length,0);
  const loop=[...outline.map(({x,half})=>[x,-half]),...outline.toReversed().map(({x,half})=>[x,half])];
  const profile=[
    [.989,.88,.185,0],[.996,.955,.16,0],[.999,.99,.11,0],
    [1,1,.074,1],[1,1,.031,1],[1,.995,-.138,0],[.992,.94,-.23,0]
  ];
  let previous;
  for(const [sx,sy,z,material] of profile){
    const ring=loop.map(([x,y])=>point(x*sx,y*sy,z));
    if(previous){
      const start=indices.length;
      for(let i=0;i<ring.length;i++){
        const k=(i+1)%ring.length;
        indices.push(previous[i],ring[i],ring[k],previous[i],ring[k],previous[k]);
      }
      geometry.addGroup(start,indices.length-start,material);
    }
    previous=ring;
  }
  const backStart=indices.length;
  for(let i=0;i<outline.length-1;i++){
    const j=loop.length-i-1;
    indices.push(previous[i],previous[j],previous[i+1],previous[j],previous[j-1],previous[i+1]);
  }
  geometry.addGroup(backStart,indices.length-backStart,0);
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  const body=new T.Mesh(geometry,[enamel,metal]);body.receiveShadow=body.castShadow=true;parent.add(body);
  // A recessed slim diffuser follows the lower enamel lip and stops before its corners.
  const points=outline.filter(({x})=>Math.abs(x)<width*.47).map(({x,half})=>{
    const a=1-(2*x/width)**2;
    return new T.Vector3(x,-half*.924+rise*a,.187+bow*a);
  });
  const strip=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),48,.022,6,false),light);
  parent.add(strip);
}

export function letterHalo(mask){
  const canvas=document.createElement('canvas');canvas.width=mask.width;canvas.height=mask.height;
  const ctx=canvas.getContext('2d');
  ctx.shadowColor='#ffb45d';ctx.shadowBlur=canvas.height*.113;
  ctx.drawImage(mask,0,0);
  ctx.shadowBlur=0;ctx.globalCompositeOperation='destination-out';
  ctx.drawImage(mask,0,0);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map,blending:T.AdditiveBlending,transparent:true,
    opacity:.52,depthWrite:false,toneMapped:false});
}
