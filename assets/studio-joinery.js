import * as T from '/three/three.module.js';
import {shelfBacking} from './workshop-finishes.js';

export function fitStudioWall({parent,kind,half,back,height,block,piece,material,teak,gold,light,cylinder,barrier}){
  const box=(...args)=>block(parent,...args),dark=material('#262934');
  const lacquer=material(kind==='studio'?'#502335':'#23454a');
  const backing=kind==='workshop'?shelfBacking():null;
  const backFace=backing?new T.PlaneGeometry(1,1):null;
  // The workshop's cabinets and fins are quarter-sawn oak. Turn the same
  // fine grain along shelf lengths and leave it upright on the narrow stiles.
  const stile=backing?new T.MeshStandardMaterial({map:backing.map,color:'#b69a7d',roughness:.53}):teak;
  const shelf=backing?stile.clone():teak;
  if(backing){
    shelf.map=backing.map.clone();shelf.map.center.set(.5,.5);
    shelf.map.rotation=Math.PI/2;shelf.map.needsUpdate=true;
  }
  const books=['#434e6e','#bb7570','#c59c64','#656b80','#e5c79e','#355f62'].map(material);
  box(lacquer,0,height/2,back,half*2,height-.08,.18);
  box(shelf,0,.48,back+.17,half*2,.93,.33);
  for(let side of [-1,1]){
    const width=half*.48,center=side*(half-width/2-.16),depth=.58;
    for(let post of [-1,1])box(stile,center+post*width/2,2.61,back+.35,.13,3.35,depth);
    for(let j=0;j<4;j++){
      const y=1.06+j*1.06;
      box(shelf,center,y,back+.38,width,.10,depth);
      box(light,center,y-.065,back+.57,width-.17,.025,.035);
      if(j===3)continue;
      if(backing){
        piece(parent,backFace,backing,center,y+.53,back+.105,width-.12,.97,1);
        box(gold,center,y+1.01,back+.64,width-.17,.074,.063);
      }
      const count=Math.floor(width/.45);
      for(let i=0;i<count;i++){
        const x=center-width/2+.31+i*.31;
        const h=.38+((i*7+j*2+3)%5)*.074;
        if(j===1&&i%3===0){
          box(dark,x,y+.21,back+.37,.27,.31,.32);
          piece(parent,cylinder,gold,x,y+.22,back+.545,.09,.025,.09,Math.PI/2);
        }else{
          box(books[(i+j+(side<0?3:0))%books.length],x,y+.055+h/2,back+.40,.20,h,.29);
          box(gold,x,y+.055+h*.71,back+.55,.12,.027,.014);
        }
      }
    }
    if(backing){
      // The recessed upper panel catches the shelf light on its timber fins.
      // A bronze lip shields the source from someone standing in the doorway.
      const sill=4.33,top=height-.22;
      piece(parent,backFace,backing,center,(top+sill)/2,back+.106,width-.14,top-sill,1);
      for(const edge of [-1,1])box(stile,center+edge*width/2,(sill+top)/2,back+.30,.13,top-sill,.49);
      for(let i=1;i<14;i++){
        const x=center+(i/14-.5)*width;
        box(stile,x,(sill+top)/2,back+.195,.042,top-sill-.08,.15);
      }
      box(dark,center,top-.02,back+.40,width,.13,.54);
      box(light,center,top-.095,back+.47,width-.21,.035,.13);
      box(gold,center,top-.065,back+.64,width-.06,.09,.055);
    }
    barrier(parent,new T.Vector3(center-width/2,0,back+.67),new T.Vector3(center+width/2,0,back+.67));
  }
  const span=half*1.01;
  for(let i=0;i<29;i++)box(stile,(i/28-.5)*span,height*.69,back+.19,.055,height*.58,.20);
  for(const y of [1.02,height-.25])box(gold,0,y,back+.23,half*2,.055,.14);
  // The recording console carries its own pair of nearfield monitors.
  if(kind==='studio')return;
  for(const side of [-1,1]){
    const x=side*span*.36;
    box(dark,x,1.83,back+.99,.49,.81,.44);
    for(const y of [1.68,2.03]){
      piece(parent,cylinder,gold,x,y,back+1.236,.166,.04,.166,Math.PI/2);
      piece(parent,cylinder,dark,x,y,back+1.269,.127,.037,.127,Math.PI/2);
    }
  }
}
