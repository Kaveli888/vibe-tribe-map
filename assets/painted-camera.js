import * as T from '/three/three.module.js';
import {paintedProjection,paintedGround} from './plot-grid.js';

// Fit the same square into the available view in both the painting and the
// orthographic camera. All rendering and picking still use the physical city.
export function paintedCamera(){
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,550);
  const center=paintedGround(.5,.5),tilt=paintedProjection.tilt;
  const distance=160;
  camera.position.set(center.x,distance*Math.sin(tilt),center.z+distance*Math.cos(tilt));
  camera.lookAt(center.x,0,center.z);
  camera.updateMatrixWorld();
  let width=0,height=0,lastZoom=0;
  return {camera,fit(w,h,zoom=1){
    if(w===width&&h===height&&zoom===lastZoom)return;
    width=w;height=h;lastZoom=zoom;
    const top=h<460?32:44,bottom=24;
    const size=Math.max(1,Math.min(w-8,h-top-bottom))*zoom;
    const cx=w/2,cy=top+(h-top-bottom)/2,scale=paintedProjection.span/size;
    camera.left=-cx*scale;camera.right=(w-cx)*scale;
    camera.top=cy*scale;camera.bottom=(cy-h)*scale;
    camera.updateProjectionMatrix();
    const style=document.body.style;
    style.setProperty('--painting-size',size+'px');
    style.setProperty('--painting-top',(cy-size/2)+'px');
  }};
}
