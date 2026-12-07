import * as T from '/three/three.module.js';

const textile=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide});
const selvedge=new T.MeshStandardMaterial({color:'#f4d4a3',roughness:.82,side:T.DoubleSide});

// Continuous sewn canvas: a sprung shoulder at the roller meets the sloping
// canopy, a round front rail and a loose scalloped valance.
export function cafeAwning({x,face,width,box,shape,beam}){
  const widthOfCloth=Math.min(8.1,width*.47),stripes=15,w=widthOfCloth/stripes;
  const pos=[],color=[],indices=[];
  const oxblood=new T.Color('#a82f44'),linen=new T.Color('#f7e5bd');
  const front=2.10;
  function profile(u){
    if(u<=.80){
      const t=u/.80;
      return [4.35-.12*t-.49*t*t,.16+1.89*t];
    }
    const a=(u-.80)/.20*Math.PI/2;
    return [3.74-.10*(1-Math.cos(a)),2.05+.05*Math.sin(a)];
  }
  // Give each stripe its own vertices along the seams to keep the woven colors crisp.
  for(let stripe=0;stripe<stripes;stripe++){
    const dye=stripe%2?linen:oxblood;
    const start=pos.length/3,cols=8,rows=14;
    for(let row=0;row<=rows+2;row++)for(let col=0;col<=cols;col++){
      const s=col/cols,u=Math.min(1,row/rows),scallop=Math.sin(Math.PI*s);
      const cx=(stripe+s)*w-widthOfCloth/2;
      const [y,z]=profile(u);
      const dip=.018*scallop*Math.sin(u*Math.PI);
      const hem=row>rows?(row-rows)*.5:0;
      pos.push(cx,y-dip-hem*(.15+.115*scallop),z+.018*scallop*hem);
      const shade=.97+.03*scallop-.08*hem;
      color.push(dye.r*shade,dye.g*shade,dye.b*shade);
      if(row&&col){
        const b=start+row*(cols+1)+col,a=b-cols-1;
        indices.push(a-1,b-1,b,a-1,b,a);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(indices);g.computeVertexNormals();
  shape(g,textile,x,0,face,1,1,1);
  // A bound hem gives the scallops a light-catching edge visible from the path.
  const edge=new T.CurvePath();
  for(let j=0;j<stripes;j++){
    const left=-widthOfCloth/2+w*j;
    edge.add(new T.CubicBezierCurve3(new T.Vector3(left,3.49,front),new T.Vector3(left+w*.29,3.336,front+.025),
      new T.Vector3(left+w*.71,3.336,front+.025),new T.Vector3(left+w,3.49,front)));
  }
  shape(new T.TubeGeometry(edge,stripes*12,.014,6,false),selvedge,x,0,face,1,1,1);
  const tube=new T.CylinderGeometry(1,1,1,32);
  shape(tube,'#635242',x,4.34,face+.16,.095,widthOfCloth+.25,.095,0,0,Math.PI/2);
  for(const side of [-1,1]){
    const px=x+side*(widthOfCloth/2-.14);
    box('#725f47',px,3.45,face+.13,.14,.62,.13);
    beam(new T.Vector3(px,3.25,face+.18),new T.Vector3(px,3.67,face+front-.08),.048);
    beam(new T.Vector3(px,4.24,face+.15),new T.Vector3(px,3.67,face+front-.08),.047);
  }
}
