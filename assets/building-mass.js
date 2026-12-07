export const buildingShapes = {block:'Straight tower',setback:'Stepped tower',spire:'Spire'};
export const defaultBuilding = {shape:'block',floors:3,color:'#367365'};

export function floorWidth(shape,floor,floors) {
  if(shape==='block')return 1;
  if(shape==='setback')return 1-.19*Math.floor(3*floor/floors);
  return 1-.56*floor/floors;
}

export function buildingPreview(building) {
  const model=document.createElement('span');
  model.className='plot-model';
  model.setAttribute('aria-hidden','true');
  model.style.setProperty('--facade',building.color);
  const tiers=Math.min(64,building.floors);
  const floorHeight=Math.min(18,67/tiers);
  for(let i=0;i<tiers;i++){
    const floor=document.createElement('i');
    const width=floorWidth(building.shape,i,tiers);
    floor.style.width=52*width+'%';
    floor.style.height=floorHeight+'%';
    floor.style.bottom=14+i*floorHeight+'%';
    floor.style.zIndex=tiers-i;
    if(i===tiers-1)floor.className='roof-floor';
    model.append(floor);
  }
  if(building.shape==='spire'){
    const mast=document.createElement('span');
    mast.className='plot-mast';
    mast.style.bottom=(14+tiers*floorHeight)+'%';
    model.append(mast);
  }
  return model;
}
