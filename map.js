import {renderScene} from './assets/room-scene.js';
import {createGrowthMap} from './assets/growth-map.js';
import {businessSummary} from './assets/business-details.js';
import {illustratedCityBounds,illustratedGlobe,illustratedLandmark,illustratedVenue,placeOnIllustration} from './assets/illustrated-city.js';
import {starterRooms,featuredRooms,publishedLayout} from './assets/layout.js';
import {applyCivicEdits} from './assets/civic-edits.js';
import {nicFollowButton} from './assets/featured-follow.js';
import {mountExterior} from './assets/square-design.js';
import {destinations,plotCount,plotLabel} from './assets/plot-grid.js';
import {mountPlotGrid,plotState,venueStreetLink} from './assets/atlas-plots.js';
import {atlasSize,addressRoomSite,atlasPlot} from './assets/neighborhood-atlas.js';

await applyCivicEdits([...starterRooms,...featuredRooms]);

const rooms = [...starterRooms];
const el = id => document.getElementById(id);
const map = el('map'), world = el('world'), profile = el('profile');
const studio=el('studio'), previewId=new URLSearchParams(location.search).get('preview');
let currentScene=null;
const wiring=el('site-wiring'),artwork=el('city-artwork'),landmarks=el('art-landmarks');
const artLinks=new Map();
const artBounds=illustratedCityBounds;
placeOnIllustration(artwork,{left:artBounds.left,top:artBounds.top,width:artBounds.right-artBounds.left,height:artBounds.bottom-artBounds.top});
placeOnIllustration(el('art-globe'),illustratedGlobe);
artwork.src='/assets/vibe-tribe-city-atlas.webp';
const roomById = new Map(rooms.map(room => [room.id, room]));
const controls = new Map();

for(const venue of destinations){
  const site=illustratedVenue(venue.id);
  const link=document.createElement('a'),label=document.createElement('span');
  link.className='art-hotspot civic-hotspot';
  link.href=venueStreetLink(venue.id);
  link.setAttribute('aria-label','Walk to '+venue.name);
  link.title=venue.description;
  label.textContent=venue.name;
  link.append(label);
  placeOnIllustration(link,site);
  landmarks.append(link);
}

const camera = { x: 0, y: 0, scale: 1 };
let active, profileRoom, fitScale = 1, overviewSite=null,showingAddresses=false,fitEntireMap=false;

let mapView='growth',keepCameraFor=null;
function openOnMap(room){
  keepCameraFor=room.id;
  go('inside/'+room.id);
}
const growth=createGrowthMap(el('growth-map'),openOnMap,slot=>{
  selectedPlot=slot;renderSelectedPlot();
  if(!plotDialog.open)plotDialog.showModal();
});
const directoryDialog=el('room-directory');
el('open-directory').onclick=()=>directoryDialog.showModal();
el('close-directory').onclick=()=>directoryDialog.close();
function go(path) {
  if(directoryDialog.open)directoryDialog.close();
  if (location.hash !== '#' + path) location.hash = path;
}
function setColors(node, room) {
  node.style.setProperty('--accent', room.accent);
  node.style.setProperty('--wash', room.wash);
}
function personKey(room){
  if(!room.square && !room.creatorHandle && (!room.owner||room.owner===room.name||room.id==='tribe-center'))return null;
  return room.creatorId||room.id;
}
const displayName=room=>room.profile?.displayName||room.owner||room.creatorHandle;
function listRow(room,name,subtitle,person){
  const row=document.createElement('button');row.className='room-row';setColors(row,room);
  row.innerHTML='<span class="symbol" aria-hidden="true"></span><span><b></b><small></small></span><span class="arrow" aria-hidden="true">↗</span>';
  const symbol=row.querySelector('.symbol');
  symbol.textContent=person?name.replace(/^@/,'').split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase():room.icon;
  if(person){row.classList.add('person-row');if(room.avatarUrl){
    const img=new Image();img.src=room.avatarUrl;img.alt='';img.onerror=()=>img.remove();symbol.append(img);
  }}
  row.querySelector('b').textContent=name;row.querySelector('small').textContent=subtitle;
  row.onclick=()=>person?go('p/'+room.id):enter(room);
  return row;
}
const groups=new Map();
function renderDirectory(){
  groups.clear();el('directory').replaceChildren();el('shared-spaces').replaceChildren();
  for(const room of rooms){
    const key=personKey(room);
    if(!key){
      const row=listRow(room,room.name,room.type,false);el('shared-spaces').append(row);controls.get(room.id).row=row;continue;
    }
    if(!groups.has(key))groups.set(key,[]);groups.get(key).push(room);
  }
  for(const group of groups.values()){
    const r=group.find(room=>room.square)||group[0];
    const row=listRow(r,displayName(r),r.creatorHandle||group.map(place=>place.name).join(' · '),true);
    el('directory').append(row);for(const place of group)controls.get(place.id).row=row;
  }
  el('profile-count').textContent=groups.size;
}
function mountLandmark(room){
  const site=illustratedLandmark(room);
  if(!site)return;
  artLinks.get(room.id)?.remove();
  const button=document.createElement('button'),tag=document.createElement('span');
  button.className='art-hotspot';button.setAttribute('aria-label','Explore '+room.name);
  placeOnIllustration(button,site);
  tag.textContent=room.name;
  button.append(tag);
  button.onclick=()=>openOnMap(room);
  landmarks.append(button);artLinks.set(room.id,button);
}
function mountRoom(room){
  mountLandmark(room);
  controls.get(room.id)?.tile.parentElement.remove();
  const building = document.createElement('div');
  building.className = 'building';
  const site=addressRoomSite(room);
  Object.assign(building.style, {left:site.left+'px',top:site.top+'px',width:site.width+'px',height:site.height+'px'});
  const tile = document.createElement('button');
  tile.className = 'tile';
  tile.setAttribute('aria-label','Explore '+room.name);
  tile.style.clipPath=site.clip||'none';
  if(!site.illustrated){
  const image = document.createElement('img');
  image.src = room.artUrl || 'assets/'+(room.art || room.id)+'.webp';
  image.alt = ''; image.draggable = false;
  tile.append(image);mountExterior(tile,room);
  }
  if (!site.illustrated || room.creatorHandle) {
    const sign = document.createElement('span');
    sign.className = 'building-sign'; sign.textContent = room.signText||room.creatorHandle||room.name; tile.append(sign);
  }
  tile.onclick = () => openOnMap(room);
  const kiosk = document.createElement('button');
  kiosk.className = 'mainframe';
  kiosk.textContent = room.id === 'tribe-center' ? 'Plaza guide ↗' : 'Open profile ↗';
  kiosk.setAttribute('aria-label','Open '+room.name+' profile at the mainframe');
  kiosk.style.left = room.kiosk[0]+'%'; kiosk.style.top = room.kiosk[1]+'%';
  kiosk.hidden = true; kiosk.onclick = () => openOnMap(room);
  building.append(tile,kiosk); wiring.append(building);
  controls.set(room.id,{tile,kiosk});
}
rooms.forEach(mountRoom);
const bounds={left:0,right:atlasSize.width,top:0,bottom:atlasSize.height};
const plotDialog=el('plot-finder'),plotButtons=new Map();
let availablePlots=new Map(),buildingsByPlot=new Map(),selectedPlot=null;
for(const [label,start,end] of [['Inner ring',1,20],['Outer ring',21,plotCount]]){
  const heading=document.createElement('h3'),grid=document.createElement('div');
  heading.textContent=label;grid.className='plot-directory-grid';
  for(let slot=start;slot<=end;slot++){
    const button=document.createElement('button');button.textContent=plotLabel(slot);
    button.onclick=()=>{selectedPlot=slot;renderSelectedPlot()};
    plotButtons.set(slot,button);grid.append(button);
  }
  el('plot-rings').append(heading,grid);
}
function renderSelectedPlot(){
  for(const [slot,button] of plotButtons)button.setAttribute('aria-pressed',String(slot===selectedPlot));
  if(selectedPlot===null)return;
  const room=buildingsByPlot.get(selectedPlot),plot=availablePlots.get(selectedPlot);
  el('plot-selection').hidden=false;
  const state=plotState(plot,false);
  el('plot-selected').textContent=plotLabel(selectedPlot)+' · '+(room?.name??state)
    +(!room&&plot?.available?' · the same square on the neighborhood map and in the city':'');
  el('walk-plot').href='/city.html?view=street&plot='+selectedPlot;
  const link=el('open-plot');
  link.hidden=!room&&!plot?.available;
  if(room){link.href=venueStreetLink(room.id);link.textContent='Visit building'}
  else if(plot?.available){link.href='/registration?plot='+selectedPlot;link.textContent='Claim this plot'}
}
function updatePlotFinder(plots,listedRooms){
  availablePlots=new Map(plots.map(plot=>[plot.slot,plot]));
  buildingsByPlot=new Map(listedRooms.filter(room=>room.slot>0).map(room=>[room.slot,room]));
  for(const [slot,button] of plotButtons){
    const state=plotState(availablePlots.get(slot),buildingsByPlot.has(slot));
    button.dataset.state=state.toLowerCase();
    button.setAttribute('aria-label','Plot '+plotLabel(slot)+' · '+state);
  }
  const free=plots.filter(plot=>plot.available).length;
  el('plot-summary').textContent=free+' of '+plotCount+' plots open. Claim any open square: it is your spot on the neighborhood map and in the 3D city.';
  growth.spots(plots,new Set(buildingsByPlot.keys()));
  if(selectedPlot!==null)renderSelectedPlot();
}
const renderPlots=mountPlotGrid(el('member-terrace'),bounds);
function extendMap(data) {
  const {room}=publishedLayout(data);
  rooms.push(room);roomById.set(room.id,room);mountRoom(room);
  const site=addressRoomSite(room);
  if(!site.illustrated){
    bounds.bottom=Math.max(bounds.bottom,site.top+site.height+52);
    el('member-terrace').hidden=false;
  }
}
featuredRooms.forEach(extendMap);
renderDirectory();
async function loadPublished() {
  try {
    const [res,plots]=await Promise.all([fetch('/api/neighborhood',{cache:'no-store'}),fetch('/api/plots')]);
    const neighborhood=res.ok?await res.json():{rooms:[],votes:{}};
    const incoming=neighborhood.rooms;
    if(!votePending) voteScores=neighborhood.votes;
    if(plots.ok){
      const addresses=await plots.json();
      renderPlots(addresses,new Set(incoming.map(room=>room.slot)));
      updatePlotFinder(addresses,incoming);
    }
    if(!res.ok)return;
    let added=false,updated=false;
    for(const data of incoming){
      if(!roomById.has(data.id)){extendMap(data);roomById.get(data.id).snapshot=JSON.stringify(data);added=true;continue}
      const existing=roomById.get(data.id),snapshot=JSON.stringify(data);
      if(existing.snapshot && existing.snapshot!==snapshot){
        const fresh=publishedLayout(data).room;
        for(const key of ['avatarUrl','bannerUrl','profile','links','media','building','businessDetails','creatorHandle'])delete existing[key];
        Object.assign(existing,fresh);mountRoom(existing);updated=true;
      }
      existing.snapshot=snapshot;
    }
    const firstLayout=!growth.sites.size;
    growth.update(neighborhood.tiles,roomById);
    if(firstLayout&&mapView==='growth')frame(active);
    paintVotes();
    if(added||updated){
      renderDirectory();renderRoute(null,true);
    }
  } catch { /* Keep the current map visible while the server is unavailable. */ }
}
function enter(room) {
  go('inside/'+room.id);
}
function clamp(v,lo,hi) { return Math.max(lo,Math.min(v,hi)); }
function paint() {
  const limits=mapView==='growth'?growth.bounds:showingAddresses?bounds:artBounds;
  const s = camera.scale;
  camera.x = clamp(camera.x, map.clientWidth/2-limits.right*s, map.clientWidth/2-limits.left*s);
  camera.y = clamp(camera.y, map.clientHeight/2-limits.bottom*s, map.clientHeight/2-limits.top*s);
  world.style.transform = 'translate('+camera.x+'px,'+camera.y+'px) scale('+s+')';
  world.style.setProperty('--inv',1/s);
  world.classList.toggle('atlas-distant',s<.26);
}
// The painting is 2508 px across (a 2× AI upscale of the original 1254 px art).
// Past about 2.5× its own size it turns soft, so the illustrated view stops zooming there.
const artMaxScale=2.5*Number(artwork.getAttribute('width'))/(artBounds.right-artBounds.left);
const maxScale=()=>mapView==='art'?Math.max(fitScale,artMaxScale):Math.max(2.5,fitScale*3);
// Fit the whole map into the space between the toolbar and the zoom controls.
function clearArea() {
  const box=map.getBoundingClientRect(),edge=selector=>map.querySelector(selector)?.getBoundingClientRect();
  const toolbar=edge('.map-top'),controls=edge('.map-bottom');
  const top=toolbar?.height?Math.max(0,toolbar.bottom-box.top)+14:52;
  const bottom=controls?.height?Math.max(0,box.bottom-controls.top)+14:52;
  return {top,height:Math.max(80,box.height-top-bottom)};
}
function frame(room) {
  const w = map.clientWidth, h = map.clientHeight, clear=clearArea();
  const limits=mapView==='growth'?growth.bounds:showingAddresses?bounds:artBounds;
  fitScale = Math.max(.045,Math.min((w-28)/(limits.right-limits.left),clear.height/(limits.bottom-limits.top)));
  const site=room?(mapView==='growth'?growth.sites.get(room.id):showingAddresses?addressRoomSite(room):illustratedLandmark(room)):overviewSite;
  const districtScale=showingAddresses&&!fitEntireMap&&w<680
    ?Math.max(fitScale,Math.min(w/1450,(h-105)/2600)):fitScale;
  camera.scale = site ? Math.max(.12,Math.min(w*.86/site.width,(h-105)/site.height,2,maxScale())) : districtScale;
  camera.x = w/2 - (site ? site.left+site.width/2 : (limits.right+limits.left)/2)*camera.scale;
  camera.y = site ? h/2 - (site.top+site.height/2)*camera.scale : clear.top+clear.height/2 - (limits.top+limits.bottom)/2*camera.scale;
  paint();
}
function zoomAt(x,y,factor) {
  const next = clamp(camera.scale*factor,fitScale*.75,maxScale());
  const ratio = next/camera.scale;
  camera.x = x-(x-camera.x)*ratio; camera.y = y-(y-camera.y)*ratio;
  camera.scale = next; paint();
}
function focusMap(site){
  overviewSite=site;
  if(active){
    go('map');
    window.addEventListener('hashchange',()=>frame(null),{once:true});
  }else frame(null);
}
function setView(view){
  mapView=view;el('map-view').value=view;
  const showing=view==='addresses';
  showingAddresses=showing;
  el('growth-map').hidden=view!=='growth';map.dataset.view=view;
  wiring.hidden=!showing;el('city-illustration').hidden=view!=='art';
  world.classList.toggle('show-addresses',showing);
  el('map-legend').hidden=!showing;
  overviewSite=null;fitEntireMap=false;
}
function overview(){fitEntireMap=true;focusMap(null)}
el('back-map').onclick=overview;el('fit').onclick=overview;
el('find-plots').onclick=()=>plotDialog.showModal();
el('map-view').onchange=e=>{setView(e.target.value);if(active)go('map');else frame(null)};
el('close-plots').onclick=()=>plotDialog.close();
el('show-plot').onclick=()=>{
  if(selectedPlot===null)return;
  plotDialog.close();
  const room=buildingsByPlot.get(selectedPlot);
  const square=mapView==='growth'&&(room?growth.sites.get(room.id):growth.spotSite(selectedPlot));
  if(square){focusMap({left:square.left-180,top:square.top-180,width:square.width+360,height:square.height+360});return}
  setView('addresses');
  const site=atlasPlot(selectedPlot);
  focusMap({left:site.left-190,top:site.top-190,width:site.width+380,height:site.height+380});
};
el('plus').onclick = () => zoomAt(map.clientWidth/2,map.clientHeight/2,1.25);
el('minus').onclick = () => zoomAt(map.clientWidth/2,map.clientHeight/2,.8);
let previousSize;
new ResizeObserver(()=>{
  const width=map.clientWidth,height=map.clientHeight;
  if(previousSize){
    camera.x+=(width-previousSize.width)/2;camera.y+=(height-previousSize.height)/2;paint();
  }else frame(active);
  previousSize={width,height};
}).observe(map);

let voteScores={},votePending=false;
function paintVotes(){
  for(const [id,control] of controls){
    const extra=Math.max(0,(voteScores[id]?.tiles??1)-1);
    for(const target of [control.tile.parentNode,artLinks.get(id),growth.buttons.get(id)].filter(Boolean)){
      target.classList.toggle('voted-tower',extra>0);
      target.style.setProperty('--vote-rise',Math.min(140,extra*12)+'px');
    }
  }
  const room=profileRoom;
  el('room-voting').hidden=!room || room.privatePreview || room.id==='tribe-center';
  if(!room)return;
  const {net=0,tiles=1,mine=0}=voteScores[room.id]||{};
  el('vote-model').style.height=Math.min(160,tiles*12)+'px';
  el('vote-model').setAttribute('aria-label','Tower '+tiles+' tiles high');
  el('vote-score').textContent=net+' net votes · '+tiles+(tiles===1?' tile':' tiles')+' high';
  el('upvote').setAttribute('aria-pressed',String(mine===1));
  el('downvote').setAttribute('aria-pressed',String(mine===-1));
}
for(const [button,direction] of [['upvote',1],['downvote',-1]]){
  el(button).onclick=async()=>{
    if(votePending||!profileRoom)return;
    const id=profileRoom.id;
    votePending=true;
    try{
      const value=voteScores[id]?.mine===direction?0:direction;
      const res=await fetch('/api/member/room-votes/'+encodeURIComponent(id),{
        method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({value})
      });
      if(!res.ok){
        if(profileRoom?.id===id)el('vote-signin').hidden=res.status!==401;
        throw new Error(res.status===401?'Sign in with your member account.':'Could not save your vote.');
      }
      voteScores[id]=await res.json();
      if(profileRoom?.id===id)el('vote-notice').textContent='Vote saved.';
      paintVotes();
    }catch(error){if(profileRoom?.id===id)el('vote-notice').textContent=error.message}
    finally{votePending=false}
  };
}
function showPortfolio(room) {
  const changedProfile=profileRoom!==room || !profile.open;
  profileRoom = room;
  if(changedProfile){el('vote-signin').hidden=true;el('vote-notice').textContent=''}
  paintVotes();
  el('profile-context').textContent=room.privatePreview?'Private profile preview':'Vibe Tribe / Public profile';
  for(const id of ['copy','street-entry','neighbor'])el(id).hidden=Boolean(room.privatePreview);
  const follow=el('profile-follow');
  if(changedProfile){
    follow.replaceChildren(...(room.id==='colateral'?nicFollowButton():[]));
    follow.hidden=room.id!=='colateral';
  }
  el('street-entry').textContent='Enter Street Walk →';
  el('street-entry').href=venueStreetLink(room.id);
  setColors(profile,room);
  const group=groups.get(personKey(room));
  const person=group?.find(place=>place.square)||room;
  profile.classList.toggle('person-profile',Boolean(group));
  const links=[...new Set((group||[room]).flatMap(place=>[...(place.links||[]),...(place.business?.url?[place.business.url]:[])]))];
  renderCreatorLinks(el('creator-links'),links,person.media);
  el('profile-name').textContent=group?displayName(person):room.name;
  const photo=el('profile-photo');photo.hidden=!person.avatarUrl;
  if(person.avatarUrl)photo.src=person.avatarUrl;else photo.removeAttribute('src');
  const art=el('profile-art');art.src=person.bannerUrl||room.artUrl||'assets/'+(room.art||room.id)+'.webp';
  art.parentElement.hidden=Boolean(group&&!person.bannerUrl);
  el('category').textContent=group?room.name:room.type.toUpperCase();
  el('byline').textContent=group?[person.creatorHandle,person.profile?.location].filter(Boolean).join(' · '):room.owner;
  el('story').textContent=[...new Set([person.profile?.bio,room.story].filter(Boolean))].join('\n\n');el('work').textContent=room.work;
  el('business-summary').replaceChildren(businessSummary(room.businessDetails));
  el('work-heading').hidden=!room.work;
  const places=el('profile-places');places.hidden=!group;
  const list=places.querySelector('div');list.replaceChildren();
  for(const place of group||[]){
    const a=document.createElement('a');a.href='#room/'+place.id;a.textContent=place.name+' ↗';list.append(a);
  }
  el('work-link').hidden=!room.url && !room.square;
  el('work-link').href = room.square?'/square?room='+encodeURIComponent(room.id)+(room.privatePreview?'&preview=1':''):room.url; el('work-link').textContent = room.square?'Visit square →':room.action;
  el('work-link').target=room.square?'_self':'_blank';
  el('contact').hidden = !room.contact && !room.email;
  if(room.email){el('contact').href='mailto:'+room.email;el('contact').textContent='Business email ↗'}
  if(room.contact) { el('contact').href = room.contact; el('contact').textContent = room.contactText; }
  el('neighbor').textContent = 'Visit '+roomById.get(room.next).name+' →';
  el('neighbor').onclick = () => go('room/'+room.next);
  el('copy-status').textContent='';
  if(!profile.open) profile.showModal();
  if(changedProfile){profile.scrollTop=0;el('close').focus({preventScroll:true})}
}
function closePortfolio() {
  if(previewId)location.replace('#inside/'+profileRoom.id);
  else location.replace('#room/'+profileRoom.id);
}
function leaveStudio(){
  if(previewId){location.assign('/workspace.html'+(new URLSearchParams(location.search).get('review')==='admin'?'#admin':''));return}
  location.replace('#room/'+active.id);
}
el('leave-studio').onclick=leaveStudio;
studio.addEventListener('cancel',event=>{event.preventDefault();leaveStudio()});
el('studio-terminal').onclick=()=>go('p/'+active.id);
el('close').onclick=closePortfolio;
profile.addEventListener('cancel',event=>{event.preventDefault();closePortfolio()});
el('copy').onclick=async()=>{
  const address=location.href;
  try { await navigator.clipboard.writeText(address); el('copy-status').textContent='Profile link copied.'; }
  catch {el('copy-status').textContent=address;}
};
function renderRoute(event,refresh=false) {
  const [,mode,id] = /^#(room|inside|p)\/([a-z0-9-]+)$/.exec(location.hash)||[];
  const room = roomById.get(id);
  const changed = active !== room;
  active = room;
  if(room&&mapView==='art'&&!illustratedLandmark(room))setView('addresses');
  for(const [key,{row,kiosk}] of controls) {
    row.setAttribute('aria-current',String(room && (key===id || (personKey(room) && personKey(roomById.get(key))===personKey(room))) || false));
    kiosk.hidden = key!==id || mode!=='room';
    artLinks.get(key)?.setAttribute('aria-current',String(key===id));
  }
  el('location').textContent=room ? room.name : 'City map';
  el('back-map').hidden=!room;
  el('street-walk').href=room?venueStreetLink(room.id):'/city.html?view=street&arrival=1';
  const backToMap=profile.open && !room && event?.oldURL && new URL(event.oldURL).hash.startsWith('#p/');
  if(!backToMap && (changed || (!room&&!refresh)) && !(mode==='inside' && keepCameraFor===id))frame(room);
  keepCameraFor=null;
  document.title=(room ? room.name : 'Neighborhood')+' · Vibe Tribe';
  if(mode!=='inside' && studio.open){studio.close();el('studio-art').replaceChildren();currentScene=null}
  const closing=profile.open && mode!=='p';
  if(closing)profile.close();
  if(room && mode==='p') {
    showPortfolio(room);
  } else if(room && mode==='inside'){
    el('studio-name').textContent=room.name;el('studio-owner').textContent=room.owner||room.type;
    el('studio-context').textContent=room.privatePreview?'Private room preview':'Inside the room';
    const sceneKey=room.id+'|'+(room.snapshot||'');
    if(currentScene!==sceneKey){renderScene(el('studio-art'),room);currentScene=sceneKey}
    if(!studio.open){studio.showModal();el('studio-terminal').focus({preventScroll:true})}
  } else {
    if(room) (mapView==='growth'?growth.buttons.get(id):showingAddresses?controls.get(id).kiosk:artLinks.get(id))?.focus({preventScroll:true});
    else if(closing || event) map.focus({preventScroll:true});
  }
}
setView('growth');
window.addEventListener('hashchange',renderRoute);
if(previewId){
  try{
    const res=await fetch('/api/member/preview/'+encodeURIComponent(previewId),{cache:'no-store'});
    if(!res.ok)throw new Error();
    const data=await res.json();
    const neighborhood=await fetch('/api/neighborhood',{cache:'no-store'}).then(response=>response.json());
    for(const published of neighborhood.rooms)if(published.id!==data.id)extendMap(published);
    extendMap({...data,privatePreview:true});
    renderDirectory();
    growth.update(neighborhood.tiles,roomById);
    renderRoute();
  }catch{
    const message=document.createElement('p'),back=document.createElement('a');
    message.textContent='This private room preview is unavailable in this session.';
    back.href='/workspace.html';back.textContent='Return to workspace';
    map.replaceChildren(message,back);
  }
}else{
  renderRoute();
  loadPublished();
  setInterval(()=>{if(!document.hidden)loadPublished()},2500);
  window.addEventListener("focus",loadPublished);
}

// Keep native button clicks for taps. Capture a gesture only once it becomes a drag or pinch.
const pointers=new Map();
let grabbed=false, blockClick=false;
function point(event) {const rect=map.getBoundingClientRect();return {x:event.clientX-rect.left,y:event.clientY-rect.top};}
function span(a,b) {return Math.hypot(a.x-b.x,a.y-b.y);}
map.addEventListener('pointerdown',event=>{
  if(event.button!==0 || event.target.closest('.map-top,.map-bottom')) return;
  if(!pointers.size) {grabbed=false;blockClick=false}
  const start=point(event);pointers.set(event.pointerId,{start,at:start});
});
map.addEventListener('pointermove',event=>{
  const record=pointers.get(event.pointerId);if(!record)return;
  const at=point(event),previous=record.at;
  const other=[...pointers.entries()].find(([id])=>id!==event.pointerId)?.[1].at;
  if(!grabbed && !other && span(record.start,at)<5) return;
  grabbed=true;blockClick=true;
  if(!map.hasPointerCapture(event.pointerId)) map.setPointerCapture(event.pointerId);
  if(other) {
    const ratio=span(at,other)/Math.max(1,span(previous,other));
    zoomAt((previous.x+other.x)/2,(previous.y+other.y)/2,ratio);
    camera.x+=(at.x-previous.x)/2;camera.y+=(at.y-previous.y)/2;
  } else {camera.x+=at.x-previous.x;camera.y+=at.y-previous.y;}
  record.at=at;paint();
});
function release(event){pointers.delete(event.pointerId);}
window.addEventListener('pointerup',release);
window.addEventListener('pointercancel',release);
map.addEventListener('click',event=>{if(blockClick && event.detail){event.preventDefault();event.stopImmediatePropagation();blockClick=false}},true);
map.addEventListener('wheel',event=>{event.preventDefault();const at=point(event);zoomAt(at.x,at.y,Math.exp(-event.deltaY*.0017))},{passive:false});
map.addEventListener('keydown',event=>{
  if(event.key==='Escape') {overview();return}
  const offset={ArrowLeft:[45,0],ArrowRight:[-45,0],ArrowUp:[0,45],ArrowDown:[0,-45]}[event.key];
  if(offset){event.preventDefault();camera.x+=offset[0];camera.y+=offset[1];paint()}
});
