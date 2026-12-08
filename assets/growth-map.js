import {mountExterior} from './square-design.js';
import {plotLabel,plotTile} from './plot-grid.js';

export function createGrowthMap(container,onOpen,onSpot=()=>{}) {
  const size=180, sites=new Map(), buttons=new Map(), spotButtons=new Map();
  const bounds={left:-size,right:3*size,top:-size,bottom:3*size};
  const grow=(site,width)=>{
    bounds.left=Math.min(bounds.left,site.left-35);bounds.top=Math.min(bounds.top,site.top-35);
    bounds.right=Math.max(bounds.right,site.left+width+35);bounds.bottom=Math.max(bounds.bottom,site.top+width+35);
  };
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
      grow(site,width);
    }
  }
  // Every city plot owns one neighborhood square. Free plots show as claimable
  // squares anywhere on the map; held plots stay marked until built.
  function spots(plots,built){
    for(const plot of plots){
      const {slot}=plot,tile=plotTile(slot);
      const state=!tile||built.has(slot)?null:plot.available?'open':'reserved';
      let button=spotButtons.get(slot);
      if(!state){button?.remove();spotButtons.delete(slot);continue}
      if(!button){
        const site=spotSite(slot);
        button=document.createElement('button');button.className='growth-spot';
        Object.assign(button.style,{left:site.left+'px',top:site.top+'px',width:site.width+'px',height:site.height+'px'});
        button.onclick=()=>onSpot(slot);
        container.append(button);spotButtons.set(slot,button);grow(site,size);
      }
      if(button.dataset.state===state)continue;
      button.dataset.state=state;
      const mark=document.createElement('b'),name=document.createElement('span');
      mark.setAttribute('aria-hidden','true');mark.textContent=state==='open'?'+':'';
      name.textContent=state==='open'?'Claim '+plotLabel(slot):plotLabel(slot)+' · Reserved';
      button.replaceChildren(mark,name);
      button.setAttribute('aria-label',state==='open'?'Open square '+plotLabel(slot)+' · claim it for your building':'Square '+plotLabel(slot)+' · reserved for a building in review');
    }
  }
  function spotSite(slot){
    const tile=plotTile(slot);
    return tile&&{left:tile.x*size,top:tile.y*size,width:size,height:size};
  }
  return {update,spots,spotSite,bounds,sites,buttons};
}
