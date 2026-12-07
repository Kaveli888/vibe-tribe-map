import {atlasToWorld,courtBounds,courtPoint,globeRadius,destinations,plotCount,plotPoint,plotWidth,stations} from './plot-grid.js';
import {corePromenade,promenades,civicPromenades} from './district-paths.js';
import {railLoop} from './district-transit.js';
import {gardens} from './district-landscape.js';

const ns='http://www.w3.org/2000/svg';
function element(tag,attributes,parent){
  const node=document.createElementNS(ns,tag);
  for(const [name,value] of Object.entries(attributes))node.setAttribute(name,value);
  parent.append(node);
  return node;
}
const points=list=>list.map(p=>p.x.toFixed(2)+','+p.z.toFixed(2)).join(' ');

// This drawing uses street metres directly. The visitor stays at its centre and north stays up.
export function mountStreetLocator(button){
  const svg=button.querySelector('svg');
  const map=element('g',{},svg);
  function block(x,z,width,depth,fill){
    return element('rect',{x:x-width/2,y:z-depth/2,width,height:depth,rx:.8,fill},map);
  }
  for(const garden of gardens)block(garden.x,garden.z,garden.width,garden.depth,'#425d4b');
  for(const path of [corePromenade,...promenades]){
    element('polyline',{points:points(path),fill:'none',stroke:'#66736b','stroke-width':3},map);
  }
  element('polygon',{points:points(railLoop),fill:'none',stroke:'#8daeb0','stroke-width':1,'stroke-dasharray':'2 1.2'},map);
  for(const stop of stations)block(stop.x,stop.z,4,4,'#c0dfdc');
  for(let slot=1;slot<=plotCount;slot++){
    const p=plotPoint(slot);block(p.x,p.z,plotWidth,plotWidth,'#3b4942');
  }
  for(const venue of destinations){
    const bounds=courtBounds(venue),door=courtPoint(venue,0,venue.depth/2);
    block(venue.x,venue.z,bounds.width,bounds.depth,'#65746a');
    block(door.x,door.z,2,2,venue.color);
  }
  for(const {path,color} of civicPromenades){
    element('polyline',{points:points(path),fill:'none',stroke:color,'stroke-width':1.1,opacity:.7},map);
  }
  element('circle',{cx:0,cy:0,r:globeRadius,fill:'#84aeba',stroke:'#d0dad1','stroke-width':.8},map);
  const buildings=element('g',{fill:'#718074'},map);
  const route=element('polyline',{fill:'none',stroke:'#e1f69a','stroke-width':1.7,'stroke-linejoin':'round','stroke-linecap':'round'},map);
  const marker=element('g',{},svg);
  element('circle',{r:4.6,fill:'#dbefa3',opacity:.18},marker);
  element('path',{d:'M0 -4.3 3.3 3.2 0 2.1 -3.3 3.2Z',fill:'#ecffb5',stroke:'#18271e','stroke-width':.8},marker);
  const label=button.querySelector('.locator-bearing');
  let nextPaint=0;
  return {
    setRoom(id,site){
      buildings.querySelector('[data-room="'+CSS.escape(id)+'"]')?.remove();
      const outline=site.polygon.map(([x,y])=>atlasToWorld(x,y));
      element('polygon',{'data-room':id,points:points(outline)},buildings);
    },
    update(time,position,state){
      if(time<nextPaint)return;
      nextPaint=time+.1;
      const {x,z}=position,angle=state.heading||0;
      map.setAttribute('transform','translate('+(-x).toFixed(2)+' '+(-z).toFixed(2)+')');
      marker.setAttribute('transform','rotate('+(-angle*180/Math.PI).toFixed(1)+')');
      route.setAttribute('points',state.routePoints?.length?points([position,...state.routePoints]):'');
      const degrees=((Math.round(-angle*180/Math.PI)%360)+360)%360;
      const bearing=['N','NE','E','SE','S','SW','W','NW'][Math.round(degrees/45)%8];
      const value=bearing+' · '+String(degrees).padStart(3,'0')+'°';
      if(label.textContent!==value)label.textContent=value;
    }
  };
}
