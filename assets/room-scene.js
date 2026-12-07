import {designFrame} from './square-design.js';

const interiors={tommyyipxyz:'studio',colateral:'workshop','tribe-center':'hall'};
export async function renderScene(container,room){
  // Each visit owns its stage. A slow square request cannot replace a later room.
  const stage=document.createElement('div');
  stage.className='studio-stage';
  container.replaceChildren(stage);
  const art=new Image();art.alt=room.name+' room artwork';
  art.src=room.artUrl||'/assets/'+(room.art||room.id)+'.webp';
  stage.append(art);
  function interior(kind){
    stage.style.backgroundImage='url("/assets/plaza-interior-'+kind+'.webp")';
    art.className='studio-inset';
  }
  if(!room.square){
    if(!room.artUrl)interior(interiors[room.id]||'workshop');
    return;
  }
  try{
    const res=await fetch('/api/squares/'+encodeURIComponent(room.id)+(room.privatePreview?'?preview=1':''),{cache:'no-store'});
    if(!res.ok)return;
    const square=await res.json();
    if(square.allowed && square.streetCode)stage.replaceChildren(designFrame(square.streetCode,true,room.name+' interior'));
    else if(square.allowed)interior(square.interior);
  }catch{ /* The public entrance and its mainframe remain usable. */ }
}
