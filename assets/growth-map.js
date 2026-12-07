import {mountExterior} from './square-design.js';

export function createGrowthMap(container,onOpen) {
  const size=180, sites=new Map(), buttons=new Map();
  const bounds={left:-size,right:3*size,top:-size,bottom:3*size};
  function update(tiles,rooms){
    for(const {room:id,x,y} of tiles){
      const room=rooms.get(id);
      if(!room)continue;
      const width=size*(id==='tribe-center'?2:1);
      const site={left:x*size,top:y*size,width,height:width};
      sites.set(id,site);
      const previous=buttons.get(id);
      if(previous&&previous.dataset.snapshot===(room.snapshot||''))continue;
      const button=document.createElement('button'),art=new Image(),name=document.createElement('span');
      button.className='growth-room';button.dataset.room=id;button.dataset.snapshot=room.snapshot||'';
      button.setAttribute('aria-label','Enter '+room.name);
      button.style.setProperty('--floor',room.wash);button.style.color=room.accent;
      Object.assign(button.style,{left:site.left+'px',top:site.top+'px',width:width+'px',height:width+'px'});
      art.src=room.artUrl||'/assets/'+(room.art||id)+'.webp';art.alt='';art.draggable=false;
      name.textContent=room.signText||room.name;button.append(art,name);mountExterior(button,room);
      button.onclick=()=>onOpen(room);
      if(previous)previous.replaceWith(button);else container.append(button);
      buttons.set(id,button);
      bounds.left=Math.min(bounds.left,site.left-35);bounds.top=Math.min(bounds.top,site.top-35);
      bounds.right=Math.max(bounds.right,site.left+width+35);bounds.bottom=Math.max(bounds.bottom,site.top+width+35);
    }
  }
  return {update,bounds,sites,buttons};
}
