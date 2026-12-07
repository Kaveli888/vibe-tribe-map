import {atlasPlot,districtBounds,venueSite} from './neighborhood-atlas.js';
import {atlasOrigin,atlasScale,railRadius,railDepth,railCenterZ,innerRadius,outerRadius,plotLabel,destinations,stations} from './plot-grid.js';
import {atlasLandscape} from './atlas-landscape.js';
import {venueArchitecture} from './district-landscape.js';
import {railPoint} from './district-transit.js';

export const plotState=(plot,built)=>built?'Built':plot?.available?'Available':plot?'Reserved':'Checking';
export const venueStreetLink=id=>'/city.html?view=street&room='+encodeURIComponent(id);

export function mountPlotGrid(terrace,bounds) {
  const cells=new Map();
  Object.assign(bounds,districtBounds);
  const {left,top,right,bottom}=districtBounds;
  const origin={x:atlasOrigin.x-left,y:atlasOrigin.y-top};
  Object.assign(terrace.style,{left:left+'px',top:top+'px',width:right-left+'px',height:bottom-top+'px'});

  terrace.append(atlasLandscape(bounds));
  const track=document.createElement('div');
  track.className='atlas-rail';
  const radius=railRadius*atlasScale;
  Object.assign(track.style,{left:origin.x-radius+'px',top:origin.y+(railCenterZ-railDepth)*atlasScale+'px',width:2*radius+'px',height:2*railDepth*atlasScale+'px',borderRadius:'50%'});
  terrace.append(track);
  const train=document.createElement('span'),position=railPoint(railRadius*.66);
  train.className='atlas-train';train.setAttribute('aria-hidden','true');
  Object.assign(train.style,{left:origin.x+position.x*atlasScale+'px',top:origin.y+position.z*atlasScale+'px',rotate:-position.yaw+'rad'});
  terrace.append(train);

  for(const venue of destinations){
    const site=venueSite(venue),link=document.createElement('a'),name=document.createElement('span');
    const architecture=venueArchitecture[venue.id],model=document.createElement('span');
    link.className='atlas-venue';link.dataset.form=architecture.form;
    link.href=venueStreetLink(venue.id);link.title=venue.description;
    model.className='atlas-venue-mass';model.setAttribute('aria-hidden','true');link.append(model);
    link.style.setProperty('--roof',architecture.roof);link.style.setProperty('--facade',architecture.dark);
    name.className='atlas-venue-name';name.textContent=venue.name;link.append(name);
    link.style.setProperty('--venue',venue.color);
    Object.assign(link.style,{left:site.x-left-site.width/2+'px',top:site.y-top-site.height/2+'px',width:site.width+'px',height:site.height+'px'});
    terrace.append(link);
  }

  for(const station of stations){
    const venue=destinations.find(destination=>destination.id===station.id);
    const marker=document.createElement('span');
    marker.className='atlas-platform';
    marker.textContent='Rail stop';
    marker.title=venue.name+' rail stop';
    Object.assign(marker.style,{left:origin.x+station.x*atlasScale+'px',top:origin.y+station.z*atlasScale+'px'});
    terrace.append(marker);
  }

  for(const [label,offset] of [['INNER RING',innerRadius+14],['OUTER RING',outerRadius+7]]){
    const mark=document.createElement('span');
    mark.className='atlas-district-label';mark.textContent=label;mark.setAttribute('aria-hidden','true');
    Object.assign(mark.style,{left:origin.x+'px',top:origin.y+offset*atlasScale+'px'});
    terrace.append(mark);
  }

  terrace.hidden=false;
  return (plots,built)=>{
    for(const plot of plots){
      const {slot,available}=plot;
      let cell=cells.get(slot);
      if(!cell){
        const site=atlasPlot(slot);
        cell=document.createElement('a');
        cell.className='plot-cell';
        cell.dataset.ring=slot<=20?'inner':'outer';
        Object.assign(cell.style,{left:site.left-left+'px',top:site.top-top+'px',width:site.width+'px',height:site.height+'px'});
        const tag=document.createElement('span');
        tag.className='atlas-plot-address';tag.textContent=plotLabel(slot);cell.append(tag);
        cell.dataset.garden=String(slot%3);
        cells.set(slot,cell);
        terrace.append(cell);
      }
      const status=plotState(plot,built?.has(slot));
      cell.dataset.state=status.toLowerCase();
      cell.href='/city.html?view=street&plot='+slot;
      cell.setAttribute('aria-label','Walk to plot '+plotLabel(slot)+' · '+status);
      cell.classList.toggle('reserved',!available);
    }
  };
}
