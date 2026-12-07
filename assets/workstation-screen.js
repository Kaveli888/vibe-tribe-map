import * as T from '/three/three.module.js';
import {streetBuildingFootprint,worldToAtlas} from './plot-grid.js';

// Content of the monitor in the media studio and the software workshop.
export function workstationScreen(view){
  const media=view==='studio';
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=media?512:480;
  const g=canvas.getContext('2d');
  const fill=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  const label=(value,x,y,size=16,color='#c4d7e2')=>{
    g.font='500 '+size+'px system-ui';g.fillStyle=color;g.fillText(value,x,y);
  };
  if(media){
    fill('#182336',0,0,1024,512);fill('#243149',0,0,1024,48);
    label('Studio edit',22,31,23,'#edf5fd');
    for(let i=0;i<3;i++)fill(['#49d6d0','#c184da','#e9af62'][i],922+i*26,19,11,11);
    const light=g.createLinearGradient(105,60,715,307);
    light.addColorStop(0,'#7345b7');light.addColorStop(.54,'#c65a9f');light.addColorStop(1,'#226ca4');
    fill(light,20,62,734,236);
    g.beginPath();g.moveTo(345,105);g.lineTo(345,252);g.lineTo(462,178);g.closePath();g.fillStyle='#ffe9d0';g.fill();
    fill('#0d1726',769,62,236,236);label('Audio',788,95);
    for(let i=0;i<18;i++){
      const h=28+Math.abs(Math.sin(i*.42)*Math.cos(i*.19))*144;
      fill(i>13?'#e9bd67':'#59d2bd',787+i*11,277-h,6,h);
    }
    label('Timeline',23,335);fill('#31445a',22,347,980,2);
    for(let track=0;track<3;track++){
      let x=23;
      for(let j=0;x<997;j++){
        const w=Math.min(997-x,69+((j*41+track*81)%133)),y=360+track*44;
        fill(['#738ec9','#ad73ac','#4c9d99'][track],x,y,w,31);
        fill('#e3dce0',x+4,y+4,Math.max(1,w*.34),2);x+=w+4;
      }
    }
    fill('#ffc976',462,342,3,147);
  }else{
    const {door}=streetBuildingFootprint({id:'colateral'});
    const atlas=worldToAtlas(door.x,door.z);
    if(view==='code'){
      fill('#182337',0,0,1024,480);fill('#253752',0,0,1024,65);
      fill('#9283c5',0,61,1024,4);label('plot-grid.js',31,44,32,'#efebf8');
      fill('#273148',0,65,66,350);
      const lines=[
        ['export const ','worldToAtlas',' ='],
        ['  ','(x, z)',' => ({'],
        ['    x: ','atlasOrigin.x',' + x * atlasScale,'],
        ['    y: ','atlasOrigin.y',' + z * atlasScale'],
        ['  ','})','']
      ];
      for(const [i,tokens] of lines.entries()){
        const y=119+i*52;let x=91;
        g.font='400 29px monospace';g.fillStyle='#9da9bc';g.fillText(String(i+1),23,y);
        for(const [j,token] of tokens.entries()){
          g.fillStyle=['#dfa8e1','#a3e4d4','#e5dda7'][j];g.fillText(token,x,y);x+=g.measureText(token).width;
        }
      }
      fill('#24404b',0,414,1024,66);
      label('Atlas position',33,459,29,'#a3dfd9');label(Math.round(atlas.x)+'  /  '+Math.round(atlas.y),266,459,30,'#ffe2ae');
    }else{
      fill('#19323d',0,0,1024,480);
      for(let x=13;x<1024;x+=23)for(let y=82;y<480;y+=23)fill('#36515a',x,y,2,2);
      fill('#25444d',0,0,1024,65);fill('#c8a579',0,61,1024,4);
      label('CoLateral  /  Door coordinates',31,44,32,'#eef3e8');
      g.lineWidth=5;g.strokeStyle='#8edcc9';g.beginPath();g.moveTo(305,263);g.lineTo(415,263);
      g.bezierCurveTo(491,263,463,168,547,168);g.lineTo(620,168);
      g.moveTo(415,263);g.bezierCurveTo(491,263,463,360,547,360);g.lineTo(620,360);g.stroke();
      function node(x,y,w,name,detail,ink){
        g.fillStyle='#25414c';g.strokeStyle=ink;g.lineWidth=4;g.beginPath();
        g.roundRect(x,y,w,99,16);g.fill();g.stroke();label(name,x+22,y+43,33,ink);
        label(detail,x+22,y+78,25,'#e1eae9');
      }
      node(71,213,235,'Door','CoLateral','#f0d0a0');
      node(616,118,333,'Street','x  '+door.x.toFixed(1)+'    z  '+door.z.toFixed(1),'#a0e7d5');
      node(616,311,333,'Atlas','x  '+Math.round(atlas.x)+'    y  '+Math.round(atlas.y),'#b4c6eb');
    }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshBasicMaterial({map});
}
