import {starterRooms,featuredRooms,publishedLayout} from './assets/layout.js';
import {applyCivicEdits} from './assets/civic-edits.js';
import {destinations,stations,plotLabel,plotCount,courtPoint,worldToAtlas,venueApproach,worldToPainting,streetBuildingFootprint} from './assets/plot-grid.js';
import {mountPlotGrid} from './assets/atlas-plots.js';
import {mountExterior} from './assets/square-design.js';
import * as T from '/three/three.module.js';
import {avatar} from './city-art.js';
import {plazaWorld} from './assets/plaza-world.js';
import {atlasSize,addressRoomSite,atlasGlobe,addressSpawn,addressCollision} from './assets/neighborhood-atlas.js';
import {openOverviewRoom} from './assets/overview-room.js';

import {mountStreetLocator} from './assets/street-locator.js';
import {memberLot} from './assets/member-lots.js';
import {addressRoute} from './assets/address-route.js';

await applyCivicEdits([...starterRooms,...featuredRooms]);

const $=id=>document.getElementById(id);
const venueById=new Map(destinations.map(venue=>[venue.id,venue]));
const locator=mountStreetLocator($('street-locator'));
const civicOptions=document.createElement('optgroup');
civicOptions.label='Civic venues';
for(const venue of destinations)civicOptions.append(new Option(venue.name,venue.id));
$('walk-destination').append(civicOptions);
const buildingOptions=document.createElement('optgroup');
buildingOptions.label='Buildings and studios';
$('walk-destination').append(buildingOptions);
let streetLink=null,currentVenue,currentPlot=null,currentStreetId=null;
let previousRoute=null,mapLanding=null;
const featuredPlaces = $('featured-places');
const shortcutPreferences=new Map();
const featuredVenues = ['arena', 'cafe', 'meetings', 'exchange'].map(id => venueById.get(id));
const venueShortcuts = new Map(featuredVenues.map(venue => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = venue.name;
  button.style.setProperty('--venue-color', venue.color);
  button.addEventListener('click', () => openVenueStreet(venue));
  featuredPlaces.append(button);
  return [venue.id, button];
}));
$('places-toggle').addEventListener('click', event => {
  featuredPlaces.hidden = !featuredPlaces.hidden;
  shortcutPreferences.set(mode,!featuredPlaces.hidden);
  event.currentTarget.setAttribute('aria-expanded', String(!featuredPlaces.hidden));
});

const cityHud = document.querySelector('.city-hud');
const locationCard=document.querySelector('.city-place');
new ResizeObserver(()=>{
  document.body.style.setProperty('--place-card-height',locationCard.offsetHeight+'px');
}).observe(locationCard);
const lensStops=[.82,1,1.2,1.45,1.75];
let streetLens=1,atlasLens=1;
function updateLensButtons(index){
  $('street-zoom-in').disabled=index===lensStops.length-1;
  $('street-zoom-out').disabled=index===0;
}
function moveLens(step){
  const atlas=document.body.classList.contains('atlas-framed');
  const index=Math.max(0,Math.min(lensStops.length-1,(atlas?atlasLens:streetLens)+step));
  if(atlas){atlasLens=index;world?.setAtlasZoom(lensStops[index])}
  else{streetLens=index;world?.setStreetZoom(lensStops[index])}
  updateLensButtons(index);
}
$('street-zoom-in').onclick=()=>moveLens(1);
$('street-zoom-out').onclick=()=>moveLens(-1);
const dock=document.querySelector('.city-dock'),routeTools=document.querySelector('.route-tools');
const dockHome=document.createComment('city controls'),routesHome=document.createComment('route controls');
dock.before(dockHome);routeTools.before(routesHome);
const exploreControls=$('explore-controls');
const locatorHome=document.createComment('address locator');
$('street-locator').before(locatorHome);
exploreControls.addEventListener('click',event=>{
  if(event.target.closest('button')&&$('travel').open)$('travel').close();
},true);
new ResizeObserver(() => {
  document.body.style.setProperty('--city-hud-clearance', `${cityHud.offsetHeight + 8}px`);
}).observe(cityHud);

function showText(id,value){
  const node=$(id);
  if(node.textContent!==value)node.textContent=value;
}
function setPlace(name, detail, venueId) {
  if ($('place').textContent !== name) $('place').textContent = name;
  const description = $('place-detail');
  if (description.textContent !== detail) description.textContent = detail;
  if (description.hidden !== !detail) description.hidden = !detail;
  if (currentVenue === venueId) return;
  venueShortcuts.get(currentVenue)?.removeAttribute('aria-current');
  venueShortcuts.get(venueId)?.setAttribute('aria-current', 'location');
  currentVenue = venueId;
}
function mapDoorway(place,position,angle){
  const {u,v}=worldToPainting(position.x,position.z,5.6);
  const layer=$('map-doorways');
  layer.querySelector('[data-place="'+CSS.escape(place.id)+'"]')?.remove();
  if(u<0||u>1||v<0||v>1)return;
  const button=document.createElement('button');
  button.type='button';button.dataset.place=place.id;button.textContent=place.name;
  button.classList.toggle('map-caption',Math.cos(angle)<.4);
  button.setAttribute('aria-label','Walk into '+place.name);
  button.style.left=(100*u)+'%';button.style.top=(100*v)+'%';
  button.style.setProperty('--address-color',place.color||place.accent||'#c9c698');
  button.onclick=()=>openMapDoor(place);
  layer.append(button);
}
for(const venue of destinations)mapDoorway(venue,courtPoint(venue,0,venue.depth/2),venue.angle);
function rideOptions(){
  const rail=$('ride-kind').value==='rail';
  const list=rail?stations.map(stop=>venueById.get(stop.id)):destinations;
  $('ride-destination').replaceChildren(...list.map(venue=>new Option(venue.name+(rail?' Station':''),venue.id)));
}
$('ride-kind').onchange=rideOptions;
rideOptions();
$('transit-open').onclick=()=>$('transit').showModal();
$('transit-form').onsubmit=event=>{
  event.preventDefault();
  $('transit').close();
  if(mode!=='walk')setMode('walk');
  keys.clear();stick.x=stick.y=lift=0;
  if(world?.startRide($('ride-kind').value,$('ride-destination').value)){
    $('status').textContent='';view.focus({preventScroll:true});
  }else $('status').textContent='Could not find a boarding route from here.';
};
$('news-open').onclick=async()=>{
  $('news').showModal();
  const board=$('city-news');board.textContent='Loading city news…';
  try{
    const [buildings,updates]=await Promise.all(['/api/rooms','/api/feed'].map(path=>fetch(path).then(res=>res.json())));
    board.replaceChildren();
    for(const room of buildings.slice().sort((a,b)=>b.created.localeCompare(a.created)).slice(0,3)){
      const link=document.createElement('a');link.href='/city.html?view=street&room='+encodeURIComponent(room.id);
      link.textContent='Visit '+room.name;const item=document.createElement('p');item.append(link);board.append(item);
    }
    for(const update of updates.items.slice(0,4)){
      const item=document.createElement('p');item.textContent='@'+update.handle+' · '+update.body;board.append(item);
    }
    if(!board.firstChild)board.textContent='New buildings and community updates will appear here.';
  }catch{board.textContent='City news is temporarily unavailable.'}
};

const view=$('view'), stage=$('stage'), actor=$('traveler'), canvas=$('character');
const roomVersions=new Map();
const rooms=new Map(), keys=new Set(), stick={x:0,y:0};
let streetRoom=null,wallOpen=false;
const entryParams=new URLSearchParams(location.search);
// Old bookmarks land at the same creator in Street Walk.
const initialView=entryParams.get('view')==='map3d'?'street':entryParams.get('view');
let pendingRoom=['street','plaza'].includes(initialView)?entryParams.get('room'):null;
const sites=new Map(),lots=[];
let ground=addressCollision(lots);
const bounds={left:0,top:0,right:atlasSize.width,bottom:atlasSize.height};
const renderPlots=mountPlotGrid($('member-terrace'),bounds);
let cityPlots=[];
let mode='overview', x=addressSpawn.x, y=addressSpawn.y, altitude=0, lift=0, target=null, picked=null;
const arrived=new Set();
const globe=atlasGlobe;
let steps=[],destination=null,wholeCity=false,walkingClose=false;
function stopWalk(){
  steps=[];target=null;destination=null;
  $('walk-route').hidden=true;$('cancel-walk').hidden=true;$('walk-destination').value='';
}
function walkTo(point,room=null){
  stopWalk();
  leaveMappedInterior();
  const path=addressRoute({x,y},point,bounds,ground);
  if(!path.length){$('status').textContent='Choose a spot on the paving.';return}
  keys.clear();stick.x=stick.y=0;
  const line=$('walk-route');
  line.querySelector('path').setAttribute('d','M'+[ {x,y},...path ].map(p=>p.x+' '+p.y).join(' L'));
  line.querySelector('ellipse').setAttribute('cx',point.x);
  line.querySelector('ellipse').setAttribute('cy',point.y);
  line.hidden=false;
  destination=room;steps=path;target=steps.shift();$('status').textContent='';
  $('cancel-walk').hidden=false;
  if(room){arrived.delete(room.id);$('walk-destination').value=room.id}
  wholeCity=false;walkingClose=true;
  view.focus({preventScroll:true});
}
function leaveMappedInterior(){
  if(!mapLanding)return;
  if(blocked(x,y)){x=mapLanding.x;y=mapLanding.y}
  mapLanding=null;
}
function walkToRoom(room){
  if(!room)return;
  const door=entry(room);
  if(Math.hypot(x-door.x,y-door.y)<24)showEntrance(room);
  else walkTo(door,room);
}
const jumpDuration=.68;
let jumpTime=jumpDuration;
let cx=500,cy=340,zoom=1,manualZoom=1,panX=0,panY=0;
let style={name:'Visitor',jacket:'#e9755b',skin:'#c6845a',gear:'headphones',hairStyle:'short',outfit:'jacket'};
try{Object.assign(style,JSON.parse(localStorage.getItem('vibe-avatar')||'{}'))}catch{}
const scene=new T.Scene(), camera=new T.OrthographicCamera(-1.23,1.23,1.64,-1.64,.1,20);
camera.position.set(1.7,3.3,7);camera.lookAt(0,1.42,0);
scene.add(new T.HemisphereLight('#fff7eb','#898975',2.1));
const light=new T.DirectionalLight('#ffeacc',2.4);light.position.set(-3,6,4);scene.add(light);
const player=avatar(scene);let renderer,world,worldUnavailable=false,routeRunning=false;
try{
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setSize(288,384,false);renderer.setClearColor(0x000000,0);
}catch{canvas.classList.add('fallback')}
function applyStyle(s){player.apply(s);world?.apply(s);canvas.style.setProperty('--skin',s.skin);canvas.style.setProperty('--jacket',s.jacket)}
applyStyle(style);

function entry(room){
  if(venueById.has(room.id)){const door=venueApproach(room);return worldToAtlas(door.x,door.z)}
  return sites.get(room.id);
}
function showEntrance(room){
  if(!room)return;
  if(venueById.has(room.id)){openVenueStreet(room);return}
  const p=entry(room);
  if(Math.hypot(x-p.x,y-p.y)<75)arrived.add(room.id);
  keys.clear();stick.x=stick.y=lift=0;target=null;
  $('stick').firstElementChild.style.transform='';
  stopWalk();
  openOverviewRoom(room,{enterStreet});
}
function openMapDoor(place){
  if(!place)return;
  raised=true;world?.setRaised(true);
  if(venueById.has(place.id))openVenueStreet(place);else enterStreet(place);
}
function enterStreet(room){
  if(!room)return;
  setMode('walk');
  if(mode!=='walk'||!world)return false;
  pendingRoom=null;world.enterBuildingStreet(room.id);updateStreetAddress(room.id);
  const door=entry(room);x=door.x;y=door.y;
  setPlace(room.name, room.creatorHandle ? 'By ' + room.creatorHandle : 'Creator space');
  view.focus({preventScroll:true});
  return true;
}
function openVenueStreet(venue){
  $('status').textContent='';
  if(mode!=='walk'&&!worldUnavailable)setMode('walk');
  if(!world){
    focusAddress(entry(venue));
    setPlace(venue.name,venue.description,venue.id);
    return;
  }
  pendingRoom=null;world.teleport(venue.id);
  updateStreetAddress(venue.id);
  setPlace(venue.name, venue.description, venue.id);
  view.focus({preventScroll:true});
}
for(const venue of destinations){
  const stop=document.createElement('button');
  const name = document.createElement('strong');
  const description = document.createElement('small');
  name.textContent = venue.name;
  description.textContent = venue.description;
  stop.append(name, description);
  stop.dataset.search = venue.name.toLowerCase();
  stop.onclick=()=>{$('travel').close();openVenueStreet(venue)};
  $('stops').append(stop);
}
function focusAddress(point){
  stopWalk();
  x=point.x;y=point.y;mapLanding=null;wholeCity=false;
  panX=x-globe.x;panY=y-globe.y;
}
function teleport(room){
  if(mode==='overview'){focusAddress(entry(room));setPlace(room.name, 'Select the building to see its profile.');return}
  enterStreet(room);
}
function addRoom(room){
  const previous=rooms.get(room.id);
  if(previous){
    const site=sites.get(room.id),i=lots.indexOf(site);
    if(i>=0)lots.splice(i,1);
    stage.querySelector('[data-room="'+CSS.escape(room.id)+'"]')?.remove();
    $('walk-destination').querySelector('option[value="'+CSS.escape(room.id)+'"]')?.remove();
    $('stops').querySelector('[data-room="'+CSS.escape(room.id)+'"]')?.remove();
  }
  buildingOptions.append(new Option(room.name,room.id));
  rooms.set(room.id,room);
  if(previous)world?.refreshRoom(room);else world?.addRoom(room);
  const site=addressRoomSite(room);
  const footprint=streetBuildingFootprint(room);
  mapDoorway(room,footprint.door,footprint.angle);
  sites.set(room.id,site);lots.push(site);ground=addressCollision(lots);locator.setRoom(room.id,site);
  const tile=document.createElement('button');tile.className='atlas-building';
  tile.setAttribute('aria-label','Visit '+room.name+(room.creatorHandle?' · '+room.creatorHandle:''));
  Object.assign(tile.style,{left:site.left+'px',top:site.top+'px',width:site.width+'px',height:site.height+'px',
    clipPath:site.clip||'none',zIndex:Math.max(2,Math.round(site.y-bounds.top)+2)});
  tile.dataset.room=room.id;
  if(!site.illustrated){
    const art=new Image();art.alt='';art.src=room.artUrl||'/assets/'+(room.art||room.id)+'.webp';tile.append(art);mountExterior(tile,room);
    $('member-terrace').hidden=false;
  }
  if(room.creatorHandle||!site.illustrated){
    const label=document.createElement('span');label.className='atlas-plaque';
    label.textContent=room.signText||room.creatorHandle||room.name;tile.append(label);
  }
  tile.onclick=()=>showEntrance(room);stage.append(tile);
  const stop=document.createElement('button');stop.dataset.room=room.id;stop.textContent=[room.name,room.creatorHandle].filter(Boolean).join(' · ')+' ↗';stop.dataset.search=[room.name,room.owner,room.creatorHandle].filter(Boolean).join(' ').toLowerCase();stop.onclick=()=>{teleport(room);$('travel').close()};$('stops').append(stop);
  if(!site.illustrated)bounds.bottom=Math.max(bounds.bottom,site.top+site.height+52);
  if(pendingRoom===room.id){
    if(mode==='walk')enterStreet(room);
    else if(worldUnavailable){pendingRoom=null;teleport(room)}
  }
}
starterRooms.forEach(addRoom);
function addPerimeterRoom(data){
  const {room,path:route}=publishedLayout(data);
  if(!route){addRoom(room);return}
  room.mapConnection=route;
  addRoom(room);
}
featuredRooms.forEach(addPerimeterRoom);
let cityVotes={};
async function sync(){
  try{
    const [res,plots]=await Promise.all([fetch('/api/neighborhood'),fetch('/api/plots')]);
    const neighborhood=res.ok?await res.json():{rooms:[],votes:{}};
    const listing=neighborhood.rooms;
    cityVotes=neighborhood.votes;
    if(plots.ok){
      const built=new Set(listing.map(room=>room.slot));
      cityPlots=(await plots.json()).map(plot=>({...plot,built:built.has(plot.slot)}));
      renderPlots(cityPlots,built);
      world?.addPlots(cityPlots);
    }
    if(!res.ok)return;
    for(const r of listing){
      const signature=JSON.stringify(r);
      if(roomVersions.get(r.id)===signature)continue;
      roomVersions.set(r.id,signature);
      addPerimeterRoom(r);
    }
    world?.setVoteTowers(cityVotes);
    if ($('travel').open) searchStops();
    if(pendingRoom&&mode==='walk'){
      pendingRoom=null;updateStreetAddress();
      $('status').textContent='This building is unavailable. Choose a building in Find a place.';
    }
  }catch{/* Continue exploring the rooms already loaded. */}
}
sync();setInterval(()=>{if(!document.hidden)sync()},3000);
function updateStreetAddress(selected='',plot=null){
  const url=new URL(location.href);
  if(mode==='walk')url.searchParams.set('view',raised?'plaza':'street');
  else if(mode==='fly')url.searchParams.set('view','fly');
  else url.searchParams.set('view','addresses');
  if(mode==='walk'&&selected)url.searchParams.set('room',selected);else url.searchParams.delete('room');
  url.searchParams.delete('arrival');
  if(mode==='walk'&&plot&&!selected)url.searchParams.set('plot',plot);else url.searchParams.delete('plot');
  if(url.href!==location.href)history.replaceState(history.state,'',url);
}
function setMode(next){
  if(wallOpen)closeStreetWall();
  streetRoom=null;currentStreetId=null;currentPlot=null;previousRoute=null;
  $('step-inside').hidden=true;
  if(next!=='walk')pendingRoom=null;
  stopWalk();
  jumpTime=jumpDuration;
  if(next!=='overview' && !world && !worldUnavailable){
    try{
      $('scene-loading').hidden=false;
      world=plazaWorld($('plaza-world'),()=>{$('scene-loading').hidden=true});
      world.apply(style);world.setRaised(raised);
      world.addPlots(cityPlots);
      rooms.forEach(room=>world.addRoom(room));
      world.setVoteTowers(cityVotes);
    }catch(error){
      $('scene-loading').hidden=true;console.warn('Perspective renderer unavailable',error);worldUnavailable=true;world=null;
    }
  }
  const fallback=next!=='overview'&&!world;
  if(fallback)next='overview';
  const returningToMap=world&&next==='overview'&&mode!=='overview';
  if(returningToMap){
    const position=world.overviewPosition();
    x=position.x;y=position.y;
    const place=rooms.get(position.near)||venueById.get(position.near);
    mapLanding=place?entry(place):null;
  }
  if(world&&mode==='overview'&&next!=='overview')world.setOverviewPosition(x,y);
  world?.setMode(next);
  routeRunning=false;
  const immersive=!!world&&next!=='overview';
  $('plaza-world').hidden=!immersive;stage.hidden=immersive;
  $('camera-view').hidden=!immersive;
  setAtlasControls(next==='fly');
  $('journey').hidden=worldUnavailable;
  $('journey').textContent='Walk to Tommy’s studio →';
  if(next==='overview'&&mode!=='overview'){
    for(const room of rooms.values()){const p=entry(room);if(Math.hypot(x-p.x,y-p.y)<75)arrived.add(room.id)}
  }
  keys.clear();stick.x=stick.y=lift=0;
  $('status').textContent='';
  $('walk-picker').hidden=next==='fly';
  $('street-locator').hidden=!immersive;
  $('street-lens').hidden=!immersive;
  updateLensButtons(next==='fly'?atlasLens:streetLens);
  if(next==='overview')$('journey').hidden=true;
  mode=next;wholeCity=next==='overview'&&!returningToMap;walkingClose=false;manualZoom=1;target=null;picked=null;
  panX=(returningToMap?x:(bounds.left+bounds.right)/2)-globe.x;
  panY=(returningToMap?y:(bounds.top+bounds.bottom)/2)-globe.y;
  document.body.dataset.view=next;
  if(immersive)exploreControls.append(dock,routeTools,$('street-locator'));
  else{dockHome.after(dock);routesHome.after(routeTools);locatorHome.after($('street-locator'))}
  const streetActions=$('street-actions');
  streetActions.hidden=next!=='walk';
  if(next==='walk')streetActions.append($('walk-picker'),$('camera-view'));
  else{
    routeTools.prepend($('walk-picker'));
    routeTools.insertBefore($('camera-view'),$('overview'));
  }
  const shortcutsOpen=shortcutPreferences.get(next)??next==='overview';
  featuredPlaces.hidden=!shortcutsOpen;
  $('places-toggle').setAttribute('aria-expanded',String(shortcutsOpen));
  updateStreetAddress(pendingRoom);
  if(next==='fly')altitude=Math.max(altitude,12);else altitude=0;
  $('walk').setAttribute('aria-pressed',String(next==='walk'));
  $('fly').setAttribute('aria-pressed','false');
  $('city-map').setAttribute('aria-pressed',String(next==='fly'||next==='overview'));
  document.querySelector('.vertical').hidden=next!=='fly';
  document.querySelector('.map-controls').hidden=next!=='overview';
  $('help').textContent=next==='overview'?'WASD or click to walk · Drag to pan · Scroll to zoom':next==='walk'?'WASD to walk · Click the ground to move':'WASD to fly · E / Q for altitude';
  if(immersive)$('help').textContent='WASD to move · Drag to look'+(next==='fly'?' · E / Q for altitude':'');
  if(next==='overview')$('help').textContent='Select a building to enter Street Walk · WASD to walk the map';
  if(next==='walk')$('help').textContent+=' · Space to jump';
  if(fallback)$('status').textContent='3D is unavailable on this device. Explore the address map.';
  setPlace(
    next === 'overview' ? 'Vibe City' : next === 'walk' ? 'Street Walk' : 'Above Vibe City',
    next === 'overview' ? 'Explore the city and discover its creators.' : ''
  );
}
$('overview').onclick=()=>setMode('overview');
$('city-map').onclick=()=>{
  if(mode!=='fly')setMode('fly');
  if(world){world.setFramed(true);setAtlasControls(true)}
};
$('walk').onclick=()=>{if(mode!=='walk')setMode('walk')};
$('fly').onclick=()=>{
  if(mode!=='fly')setMode('fly');
  if(world){world.setFramed(false);setAtlasControls(false)}
};
$('street-locator').onclick=()=>setMode('overview');
function showStreetProfile(room){
  keys.clear();stick.x=stick.y=lift=0;world.cancel();
  openOverviewRoom(room,{showWall:r=>{
    suppress=false;wallOpen=world.showPortfolioWall(r.id);
    document.body.classList.toggle('reading-wall',wallOpen);
    if(wallOpen){$('wall-back').hidden=false;$('wall-back').focus()}
  }});
}
function closeStreetWall(){
  world.hidePortfolioWall();wallOpen=false;
  document.body.classList.remove('reading-wall');$('wall-back').hidden=true;
  view.focus({preventScroll:true});
}
$('wall-back').onclick=closeStreetWall;
$('map-fit').onclick=()=>{
  wholeCity=true;manualZoom=1;panX=(bounds.left+bounds.right)/2-globe.x;panY=(bounds.top+bounds.bottom)/2-globe.y;
};
function zoomMap(delta){
  manualZoom=T.MathUtils.clamp(manualZoom*Math.exp(-delta*.0015),.55,4);
}
$('map-zoom-in').onclick=()=>zoomMap(-240);
$('map-zoom-out').onclick=()=>zoomMap(240);
$('map-reset').onclick=()=>{wholeCity=false;walkingClose=false;manualZoom=1;panX=0;panY=0};
let raised=entryParams.get('view')==='plaza';
function setAtlasControls(framed){
  document.body.classList.toggle('atlas-framed',framed);
  $('street-lens').hidden=!framed&&mode!=='walk';
  updateLensButtons(framed?atlasLens:streetLens);
  $('compare-painting').hidden=!framed;
  $('map-doorways').hidden=!framed;
  $('overview').hidden=!framed;
  $('city-map').setAttribute('aria-pressed',String(framed));
  $('fly').setAttribute('aria-pressed',String(!framed&&mode==='fly'));
  if(!framed){
    $('painted-comparison').hidden=true;
    $('compare-painting').setAttribute('aria-pressed','false');
    showText('compare-painting','Compare painting');
  }
}
$('compare-painting').onclick=()=>{
  const image=$('painted-comparison');
  image.hidden=!image.hidden;
  $('compare-painting').setAttribute('aria-pressed',String(!image.hidden));
  showText('compare-painting',image.hidden?'Compare painting':'Back to 3D');
};
$('camera-view').textContent=raised?'Street view':'Plaza view';
$('camera-view').onclick=()=>{
  if($('travel').open)$('travel').close();
  if(mode==='fly'){
    const enable=!document.body.classList.contains('atlas-framed');
    world.setFramed(enable);setAtlasControls(enable);return;
  }
  raised=!raised;world?.setRaised(raised);updateStreetAddress(currentStreetId,currentPlot);$('camera-view').textContent=raised?'Street view':'Plaza view';
};
document.querySelector('.globe-entry').onclick=e=>{e.preventDefault();setMode('walk');if(mode==='walk')world.teleport('tribe-center')};
setMode(['street','plaza'].includes(initialView)?'walk':initialView==='addresses'?'overview':'fly');
if(entryParams.has('arrival')&&world)world.teleport('tribe-center');
const arrivalPlot=Number(entryParams.get('plot'));
if(mode==='walk'&&Number.isInteger(arrivalPlot)&&arrivalPlot>=1&&arrivalPlot<=plotCount)world?.goToPlot(arrivalPlot);
if(mode==='walk'&&rooms.has(pendingRoom))enterStreet(rooms.get(pendingRoom));
if(venueById.has(pendingRoom)){
  const venue=venueById.get(pendingRoom);
  pendingRoom=null;openVenueStreet(venue);
}else if(worldUnavailable&&rooms.has(pendingRoom)){
  teleport(rooms.get(pendingRoom));pendingRoom=null;
}else if(worldUnavailable&&Number.isInteger(arrivalPlot)&&arrivalPlot>=1&&arrivalPlot<=plotCount){
  const door=memberLot({slot:arrivalPlot}).entrance;
  focusAddress(worldToAtlas(door.x,door.z));setPlace('Plot '+plotLabel(arrivalPlot),'');
}
$('walk-destination').onchange=e=>{
  const place=venueById.get(e.target.value)||rooms.get(e.target.value);
  if(!place)return;
  if($('travel').open)$('travel').close();
  if(mode==='overview'){walkToRoom(place);return}
  keys.clear();stick.x=stick.y=0;
  if(world.walkToVenue(place.id)){
    $('status').textContent='';view.focus({preventScroll:true});
  }else{
    e.target.value='';$('status').textContent='No walking route to '+place.name+' from here.';
  }
};
$('cancel-walk').onclick=()=>{stopWalk();view.focus()};
$('journey').onclick=()=>{
  if(routeRunning){world.stopRide();world.cancel();routeRunning=false;return}
  const returning=$('journey').dataset.leg==='back'&&mode!=='overview';
  setMode(returning?'fly':'walk');
  if(!world)return;
  routeRunning=world.startTrip(returning?'back':'out');
  $('status').textContent=routeRunning?'':'Could not find a route to the studio entrance.';
};
function modal(dialog){stopWalk();keys.clear();stick.x=stick.y=lift=0;target=null;dialog.showModal()}
function searchStops() {
  const query = $('stop-search').value.trim().toLowerCase();
  let hasMatch = false;
  for (const stop of $('stops').children) {
    stop.hidden = !stop.dataset.search.includes(query);
    hasMatch ||= !stop.hidden;
  }
  $('stops-empty').hidden = hasMatch;
}
$('stop-search').oninput=searchStops;
$('street-explore').onclick=$('portals').onclick=()=>{$('stop-search').value='';searchStops();modal($('travel'));$('stop-search').focus()};
let editorFacing=0;
$('avatar-open').onclick=()=>{
  editorFacing=player.root.rotation.y;player.root.rotation.y=0;
  $('player-name').value=style.name;$('skin').value=style.skin;$('jacket').value=style.jacket;$('gear').value=style.gear;$('hair-style').value=style.hairStyle;$('outfit').value=style.outfit;
  $('avatar-preview').append(canvas);modal($('editor'));
};
function formStyle(){return {name:$('player-name').value.trim()||'Visitor',skin:$('skin').value,jacket:$('jacket').value,gear:$('gear').value,hairStyle:$('hair-style').value,outfit:$('outfit').value}}
$('avatar-form').oninput=()=>applyStyle(formStyle());
$('avatar-form').onsubmit=e=>{e.preventDefault();style=formStyle();try{localStorage.setItem('vibe-avatar',JSON.stringify(style))}catch{}$('editor').close()};
$('editor').addEventListener('close',()=>{actor.append(canvas);player.root.rotation.y=editorFacing;applyStyle(style)});
document.querySelectorAll('.dismiss').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
const supported=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','q','e']);
window.addEventListener('keydown',e=>{
  const key=e.key.toLowerCase();
  if(mode==='overview'&&key==='enter'&&picked&&!document.querySelector('dialog[open]')&&
    (document.activeElement===document.body||document.activeElement===view)){
    e.preventDefault();showEntrance(picked);return;
  }
  if(document.querySelector('dialog[open]'))return;
  if(wallOpen){if(key==='escape'){e.preventDefault();closeStreetWall()}return}
  if(e.code==='Space' && mode!=='fly'){
    if(e.target.closest?.('input,textarea,select,[contenteditable=true],a,button:not(#walk):not(#overview)'))return;
    e.preventDefault();
    if(!e.repeat && jumpTime===jumpDuration)jumpTime=0;
    return;
  }
  if(!supported.has(key)||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
  e.preventDefault();keys.add(key);
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();stick.x=stick.y=lift=0});
const pad=$('stick');
function steer(e){const b=pad.getBoundingClientRect(),dx=(e.clientX-b.left-b.width/2)/26,dy=(e.clientY-b.top-b.height/2)/26,n=Math.max(1,Math.hypot(dx,dy));stick.x=dx/n;stick.y=dy/n;pad.firstElementChild.style.transform='translate('+stick.x*19+'px,'+stick.y*19+'px)'}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);steer(e)};
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))steer(e)};
pad.onlostpointercapture=()=>{stick.x=stick.y=0;pad.firstElementChild.style.transform=''};
for(const [id,dir] of [['rise',1],['fall',-1]]){
  $(id).onpointerdown=e=>{$(id).setPointerCapture(e.pointerId);lift=dir};
  $(id).onlostpointercapture=()=>lift=0;
}
let drag=null,suppress=false;
view.onpointerdown=e=>{if(e.button!==0||wallOpen)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};suppress=false};
view.onpointermove=e=>{
  if(wallOpen&&!drag){
    view.classList.toggle('over-wall-link',!!world.pickWallLink(e.clientX,e.clientY));
    return;
  }
  if(drag?.id!==e.pointerId || (mode!=='overview'&&!world))return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!suppress && Math.hypot(dx,dy)<4)return;
  suppress=true;view.setPointerCapture(e.pointerId);if(world&&mode!=='overview')world.look(dx,dy);else{panX-=dx/zoom;panY-=dy/zoom}drag.x=e.clientX;drag.y=e.clientY;
};
window.addEventListener('pointerup',()=>drag=null);window.addEventListener('pointercancel',()=>drag=null);
view.addEventListener('click',e=>{
  if(suppress && e.detail){e.preventDefault();e.stopImmediatePropagation();return}
  if(e.target.closest('button, a'))return;
  if(wallOpen){
    const link=world.pickWallLink(e.clientX,e.clientY);
    if(link)window.open(link.href,'_blank','noopener,noreferrer');
    return;
  }
  if(world && mode!=='overview'){
    const interaction=world.click(e.clientX,e.clientY);
    if(interaction?.destination){
      const venue=venueById.get(interaction.destination);
      const place=venue||rooms.get(interaction.destination);
      if(document.body.classList.contains('atlas-framed'))openMapDoor(place);
      else if(venue)openVenueStreet(venue);else enterStreet(place);
    }else if(interaction?.landing){
      setMode('walk');world.setOverviewPosition(interaction.landing.x,interaction.landing.y);
    }
    if(interaction?.news)$('news-open').click();
    if(interaction?.href)location.assign(interaction.href);
    return;
  }
  const point={x:cx+(e.clientX-innerWidth/2)/zoom,y:cy+(e.clientY-innerHeight/2)/zoom};
  if(point.x>=bounds.left && point.x<=bounds.right && point.y>=bounds.top && point.y<=bounds.bottom){
    if(blocked(point.x,point.y))$('status').textContent='That spot is blocked. Choose an open path.';
    else if(mode==='overview')walkTo(point);
    else{stopWalk();target=point;$('status').textContent=''}
  }
},true);
view.onwheel=e=>{if(mode!=='overview')return;e.preventDefault();manualZoom=T.MathUtils.clamp(manualZoom*Math.exp(-e.deltaY*.0015),.55,2.8)};
function blocked(px,py){
  return ground.blocked(px,py);
}
function remainingDistance(position,points){
  let distance=0,from=position;
  for(const to of points){distance+=Math.hypot(to.x-from.x,to.z-from.z);from=to}
  return Math.ceil(distance);
}
const plotLandings=Array.from({length:plotCount},(_,i)=>memberLot({slot:i+1}).entrance);
function nearbyPlot(pos){
  if(mode!=='walk'||routeRunning)return null;
  const index=plotLandings.findIndex(p=>Math.abs(pos.x-p.x)<4&&Math.hypot(pos.x-p.x,pos.z-p.z)<4);
  return index<0?null:index+1;
}
let clock=0,last=performance.now(),first=true;
function tick(now){
  const dt=T.MathUtils.clamp((now-last)/1000,0,.08);last=now;clock+=dt;
  const paused=!!document.querySelector('dialog[open]');
  if(!paused)jumpTime=Math.min(jumpDuration,jumpTime+dt);
  const phase=jumpTime/jumpDuration;
  const jumpHeight=4*.9*phase*(1-phase);
  if(world && mode!=='overview'){
    const state=world.update(paused?0:dt,clock,{
      jumpHeight,
      dx:Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))+stick.x,
      dy:Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'))+stick.y,
      lift:lift+Number(keys.has('e'))-Number(keys.has('q'))
    });
    if(Boolean(state.framed)!==document.body.classList.contains('atlas-framed'))setAtlasControls(!!state.framed);
    showText('camera-view',mode==='fly'?(state.framed?'Free flight':'Frame city'):(raised?'Street view':'Plaza view'));
    if(state.finished==='back')setMode('walk');
    if(state.finished==='hover'||state.finished==='rail')$('status').textContent=state.finished==='rail'?'Arrived at the station. Choose a walking destination to continue.':'Arrived at the venue entrance.';
    routeRunning=!!(state.trip||state.walkDestination);
    const pos=world.location();
    locator.update(clock,pos,state);
    if(previousRoute!==state.walkDestination){
      if(previousRoute&&state.near===previousRoute&&!state.walkDestination){
        const arrivedAt=venueById.get(previousRoute)||rooms.get(previousRoute);
        if(arrivedAt)showText('status','Arrived at '+arrivedAt.name+'.');
      }
      $('walk-destination').value=state.walkDestination||'';
      previousRoute=state.walkDestination;
    }
    const room=rooms.get(state.near),venue=venueById.get(state.near);
    streetLink=venue?.href??(state.activePlot?'/registration?plot='+state.activePlot:null);
    const station=venueById.get(state.stationId);
    const routeTarget=venueById.get(state.walkDestination)||rooms.get(state.walkDestination);
    const plot=state.activePlot||nearbyPlot(pos);
    const returning=state.near==='tommyyipxyz';
    $('walk-picker').hidden=mode==='fly'||routeRunning;
    $('journey').hidden=!!state.framed||!(mode==='fly'||returning||routeRunning);
    $('journey').dataset.leg=returning?'back':'out';
    showText('journey',state.rideTo?'Get off at destination':state.trip==='back'?'Stop flight':routeRunning?'Stop walking':returning?'Fly back to Vibe Tribe Center ↗':'Walk to Tommy’s studio →');
    showText('height',Math.round(state.height)+' m');
    const travelStatus = state.boarding ? 'Walking to the rail station'
      : routeTarget ? 'Walking to '+routeTarget.name
      : state.rideTo ? 'Riding to ' + state.rideTo+(state.trip==='rail'?' Station':'')
      : state.trip === 'back' ? 'Flying to Vibe Tribe Center'
      : state.trip === 'out' ? 'Walking to Tommy’s studio' : '';
    const place = travelStatus || room?.name || venue?.name || state.placeName
      || (station ? station.name+' Station' : plot ? 'Plot '+plotLabel(plot) : mode === 'fly' ? 'Above Vibe City' : Math.hypot(pos.x,pos.z)<17 ? 'Globe Plaza' : 'Street Walk');
    const detail = routeTarget&&state.routePoints?.length ? remainingDistance(pos,state.routePoints)+' m to the entrance'
      : travelStatus ? '' : station&&!venue&&!room ? 'Elevated rail · Choose a destination to walk from here.' : venue?.description
      || (room?.creatorHandle ? 'By ' + room.creatorHandle : '');
    setPlace(place, detail, travelStatus ? undefined : venue?.id);
    streetRoom=room;
    const id=venue?.id||room?.id||null;
    if(mode==='walk'&&!pendingRoom&&(id!==currentStreetId||plot!==currentPlot)){
      currentStreetId=id;currentPlot=plot;updateStreetAddress(id,plot);
    }
    $('step-inside').hidden=(!venue&&!state.showcaseDoor)||!!state.insideVenue||routeRunning||wallOpen;
    $('visit').hidden=mode!=='walk'||(!room&&!streetLink)||routeRunning||wallOpen;
    if(streetLink){$('visit').href=streetLink;$('visit').textContent=venue?'Open '+venue.name+' page':'Claim plot '+plotLabel(state.activePlot)}
    else if(room){$('visit').href='#profile';$('visit').textContent='View '+(room.signText||room.creatorHandle||room.name)+' profile'}
    if($('editor').open)renderer?.render(scene,camera);
    requestAnimationFrame(tick);return;
  }
  let dx=0,dy=0;
  if(!document.querySelector('dialog[open]')){
    dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))+stick.x;
    dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'))+stick.y;
    if(dx||dy){leaveMappedInterior();wholeCity=false;walkingClose=true;if(target)stopWalk();$('status').textContent=''}
    if(target){dx=target.x-x;dy=target.y-y;const distance=Math.hypot(dx,dy);if(distance<.5){
      target=steps.shift()||null;dx=dy=0;
      if(!target){if(destination)showEntrance(destination);else stopWalk()}
    }else{dx/=distance;dy/=distance}}
    const stride=(mode==='fly'?185:95)*dt;
    const speed=target?Math.min(stride,Math.hypot(target.x-x,target.y-y)):stride/Math.max(1,Math.hypot(dx,dy));
    const oldX=x,oldY=y;
    const nx=x+dx*speed,ny=y+dy*speed;
    if(mode==='fly'||ground.clear({x,y},{x:nx,y:ny})){
      x=nx;y=ny;
    }else if(!target){
      if(ground.clear({x,y},{x:nx,y}))x=nx;
      if(ground.clear({x,y},{x,y:ny}))y=ny;
    }
    x=T.MathUtils.clamp(x,bounds.left,bounds.right);y=T.MathUtils.clamp(y,bounds.top,bounds.bottom);
    if(target && (dx||dy) && Math.hypot(x-oldX,y-oldY)<.001){stopWalk();target=null;dx=dy=0;$('status').textContent='That path is blocked. Try walking around.'}
    if(mode==='fly')altitude=T.MathUtils.clamp(altitude+(lift+Number(keys.has('e'))-Number(keys.has('q')))*dt*9,2,40);
  }
  if(dx||dy)player.root.rotation.y=Math.atan2(dx,dy);
  player.animate(clock,!!(dx||dy),mode==='fly');
  const fit=Math.min((innerWidth-20)/(bounds.right-bounds.left),(innerHeight-120)/(bounds.bottom-bounds.top));
  // Fit the full tiled district about the globe, including rooms added outside it.
  const cityScale=Math.min((innerWidth-24)/(bounds.right-bounds.left),Math.max(90,innerHeight-144)/(bounds.bottom-bounds.top));
  const walkScale=Math.max(cityScale,Math.min((innerWidth-24)/950,(innerHeight-100)/700,1.3));
  const onFootScale=walkingClose?Math.max(walkScale,Math.min((innerWidth-32)/880,(innerHeight-120)/560,1.25)):walkScale;
  const desiredZoom=manualZoom*(mode==='overview'?(wholeCity?cityScale:onFootScale):mode==='walk'?Math.min(innerWidth/315,innerHeight/320,2.25):Math.max(fit*.85,Math.min(innerWidth/380,1.75)/(1+altitude/15)));
  if(mode==='overview'&&!wholeCity&&(dx||dy)){
    // Keep a margin around the walker, while allowing free panning when stationary.
    const edgeX=innerWidth*.19/desiredZoom,edgeY=innerHeight*.15/desiredZoom;
    panX=T.MathUtils.clamp(panX,x-globe.x-edgeX,x-globe.x+edgeX);
    panY=T.MathUtils.clamp(panY,y-globe.y-edgeY,y-globe.y+edgeY);
  }
  const midX=mode==='overview'?globe.x+panX:x;
  const midY=mode==='overview'?globe.y+panY:y-68-altitude*.65;
  const smooth=first?1:1-Math.exp(-dt*10);first=false;
  cx+=(midX-cx)*smooth;cy+=(midY-cy)*smooth;zoom+=(desiredZoom-zoom)*smooth;
  stage.style.transform='translate('+(innerWidth/2-cx*zoom)+'px,'+(innerHeight/2-cy*zoom)+'px) scale('+zoom+')';
  stage.classList.toggle('atlas-distant',zoom<.26);
  stage.style.setProperty('--inv',1/zoom);
  stage.style.setProperty('--label-scale',String(Math.min(2.5,1/zoom)));
  const rise=altitude*2.1+jumpHeight*24;
  actor.style.transform='translate('+(x-21.5)+'px,'+(y-53-rise)+'px)';
  actor.style.zIndex=mode==='fly'?100000:Math.round(y-bounds.top)+4;
  $('shadow').style.transform='translate('+(x-8)+'px,'+(y-4)+'px)';$('shadow').style.zIndex=Math.round(y-bounds.top)+3;
  $('height').textContent=Math.round(altitude)+' m';
  let closest=null,best=54;
  if(mode==='walk'||mode==='overview')for(const r of rooms.values()){const p=entry(r),d=Math.hypot(x-p.x,y-p.y);if(d<best){closest=r;best=d}}
  if(picked!==closest||$('visit').hidden===!!closest){
    picked=closest;$('visit').hidden=!closest;
    if(closest){$('visit').href=mode==='overview'?'#':'/#p/'+closest.id;$('visit').textContent=mode==='overview'?'Enter '+closest.name:'Open '+closest.name+' profile'}
  }
  if(mode==='overview'){
    for(const id of arrived){const r=rooms.get(id);if(!r){arrived.delete(id);continue}const p=entry(r);if(Math.hypot(x-p.x,y-p.y)>75)arrived.delete(id)}
    if(closest&&(!destination||destination===closest)&&best<(closest.id==='tribe-center'?17:26)&&!arrived.has(closest.id)&&!document.querySelector('dialog[open]'))showEntrance(closest);
  }
  renderer?.render(scene,camera);requestAnimationFrame(tick);
}
$('step-inside').addEventListener('click',()=>{
  if(mode!=='walk')return;
  if(world?.walkIntoVenue(currentStreetId)){showText('status','');view.focus({preventScroll:true})}
  else showText('status','Could not reach this entrance from here.');
});
$('visit').addEventListener('click',e=>{e.preventDefault();if(mode==='overview'&&picked)showEntrance(picked);else if(mode==='walk'&&streetLink)location.assign(streetLink);else if(mode==='walk'&&streetRoom)showStreetProfile(streetRoom)});
requestAnimationFrame(tick);

let updatingPresence=false;
setInterval(async()=>{
  if(updatingPresence||document.hidden||!world||mode!=='walk')return;
  updatingPresence=true;
  try{
    const response=await fetch('/api/presence',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(world.location())});
    if(response.ok)world.syncVisitors(await response.json());
  }catch{/* Street Walk still works offline. */}
  finally{updatingPresence=false}
},1600);
