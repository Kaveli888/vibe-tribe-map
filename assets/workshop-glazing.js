import * as T from '/three/three.module.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const outward=(a,b)=>v(a.z-b.z,0,b.x-a.x).normalize();

function facadeGlass(reflection,upper){
  const pane=new T.MeshPhysicalMaterial({
    color:upper?'#5abdc6':'#77cdd2',metalness:.31,roughness:.085,
    envMap:reflection,envMapIntensity:1.65,clearcoat:1,clearcoatRoughness:.085,
    transparent:true,depthWrite:false,opacity:upper ? .31 : .20
  });
  // Clear views through the centre, with stronger reflections at a grazing
  // angle. The same shader serves the outside face and the inward-facing lite.
  pane.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float grazing = 1.0 - saturate(dot(normal, geometryViewDir));
      diffuseColor.a = mix(diffuseColor.a, 0.80, grazing * grazing);
      #include <opaque_fragment>`);
  };
  return pane;
}

export function workshopGlazing({reflection,block,barrier,porcelain}){
  const clear=facadeGlass(reflection,false),tinted=facadeGlass(reflection,true);
  const seal=new T.MeshStandardMaterial({color:'#274149',roughness:.56});
  const spacer=new T.MeshPhysicalMaterial({color:'#4caba4',metalness:.46,roughness:.22});
  const cap=new T.MeshPhysicalMaterial({color:'#cdb89e',metalness:.75,roughness:.24});
  return function curtainWall(parent,points,bottom,top,street,entry){
    const front=points[0].z,low=bottom+(street ? .22 : .08),high=top-.13;
    const verts=[],normals=[],indices=[];
    const faceNormals=points.map((a,i)=>outward(a,points[(i+1)%points.length]));
    const cornerNormals=faceNormals.map((n,i)=>n.clone().add(faceNormals[(i+points.length-1)%points.length]).normalize());
    function sheet(a,b,na,nb,inset,inside){
      const first=verts.length/3,direction=inside?-1:1;
      for(const [point,n,y] of [[a,na,low],[b,nb,low],[b,nb,high],[a,na,high]]){
        verts.push(point.x-n.x*inset,y,point.z-n.z*inset);
        normals.push(direction*n.x,0,direction*n.z);
      }
      if(inside)indices.push(first,first+2,first+1,first,first+3,first+2);
      else indices.push(first,first+1,first+2,first,first+2,first+3);
    }
    function mullion(at,n){
      const yaw=Math.atan2(n.x,n.z),y=(low+high)/2,height=high-low;
      block(parent,seal,at.x-n.x*.062,y,at.z-n.z*.062,.070,height,.15,0,yaw);
      block(parent,cap,at.x+n.x*.029,y,at.z+n.z*.029,.039,height,.036,0,yaw);
    }
    function rail(a,b,y,width,depth,finish,inset=0){
      const n=outward(a,b);
      const start=v(a.x-n.x*inset,y,a.z-n.z*inset),end=v(b.x-n.x*inset,y,b.z-n.z*inset);
      // Keep the rectangular sill level as it rounds each corner.
      const mid=start.clone().lerp(end,.5);
      block(parent,finish,mid.x,y,mid.z,start.distanceTo(end)+.004,width,depth,0,Math.atan2(n.x,n.z));
    }
    function bay(a,b,na,nb,straight,jambAtEnd=false){
      const length=a.distanceTo(b);
      if(length<.01)return;
      sheet(a,b,na,nb,0,false);sheet(a,b,na,nb,.066,true);
      rail(a,b,low+.03,.056,.077,spacer,.031);
      rail(a,b,high-.028,.052,.077,spacer,.031);
      rail(a,b,bottom+(low-bottom)/2,low-bottom,.18,street?porcelain:seal,.045);
      rail(a,b,high+.065,.13,.18,seal,.045);
      if(straight){
        const bays=Math.ceil(length/(street?2.32:2.03));
        for(let i=0;i<bays;i++)mullion(a.clone().lerp(b,i/bays),na);
        mullion(b,nb);
        if(jambAtEnd){
          // A polished glass edge is visible down the full height of the opening.
          const end=b.clone().addScaledVector(nb,-.034);
          block(parent,spacer,end.x,(low+high)/2,end.z,.037,high-low,.085,0,Math.atan2(nb.x,nb.z));
        }
      }
      if(street)barrier(parent,a,b);
    }
    for(let i=0;i<points.length;i++){
      const j=(i+1)%points.length,a=points[i],b=points[j],n=faceNormals[i];
      if(street&&Math.abs(a.z-front)<.001&&Math.abs(b.z-front)<.001){
        bay(a,v(-entry,0,front),n,n,true,true);
        bay(v(entry,0,front),b,n,n,true);
      }else{
        const straight=a.distanceTo(b)>.65;
        bay(a,b,straight?n:cornerNormals[i],straight?n:cornerNormals[j],straight);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setIndex(indices);
    const panes=new T.Mesh(geo,street?clear:tinted);parent.add(panes);
  };
}

// A rolled porcelain portal carries the fascia above the opening. Through its
// glazed sides the bench and workshop can be seen from either end of the street.
export function workshopPortal(parent,porcelain,brass){
  const shape=new T.Shape();
  shape.moveTo(-6.13,.04);shape.lineTo(-6.13,5.43);
  shape.quadraticCurveTo(-6.13,6.67,-4.91,6.67);shape.lineTo(4.91,6.67);
  shape.quadraticCurveTo(6.13,6.67,6.13,5.43);shape.lineTo(6.13,.04);
  shape.lineTo(5.81,.04);shape.lineTo(5.81,5.42);
  shape.quadraticCurveTo(5.81,6.27,4.91,6.27);shape.lineTo(-4.91,6.27);
  shape.quadraticCurveTo(-5.81,6.27,-5.81,5.42);shape.lineTo(-5.81,.04);shape.closePath();
  const frame=new T.ExtrudeGeometry(shape,{depth:.38,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:3,curveSegments:20});
  const body=new T.Mesh(frame,porcelain);body.position.z=-.12;body.castShadow=body.receiveShadow=true;parent.add(body);
  for(const side of [-1,1]){
    const curve=new T.CurvePath();
    curve.add(new T.LineCurve3(v(side*5.98,.07,.308),v(side*5.98,5.43,.308)));
    curve.add(new T.QuadraticBezierCurve3(v(side*5.98,5.43,.308),v(side*5.98,6.48,.308),v(side*4.91,6.48,.308)));
    const trim=new T.Mesh(new T.TubeGeometry(curve,36,.032,8,false),brass);parent.add(trim);
  }
}
