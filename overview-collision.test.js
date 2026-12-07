import test from 'node:test';
import assert from 'node:assert/strict';
import {starterRooms,featuredRooms,publishedLayout} from './assets/layout.js';
import {overviewCollision,overviewEntrance,overviewEntrances} from './assets/overview-collision.js';

import {destinations} from './assets/plot-grid.js';
import {illustratedVenue,illustratedLandmark,illustratedGlobe,illustratedCityBounds} from './assets/illustrated-city.js';

test('the overview stops at buildings and landscaping while leaving paths and entrances open',()=>{
  for(const point of Object.values(overviewEntrances))assert.equal(overviewCollision(point.x,point.y),null);
  assert.equal(overviewCollision(500,379),null);
  assert.equal(overviewCollision(350,480),null);
  assert.deepEqual(overviewCollision(180,350),{type:'building',id:'tommyyipxyz'});
  assert.deepEqual(overviewCollision(820,350),{type:'building',id:'colateral'});
  assert.deepEqual(overviewCollision(500,150),{type:'building',id:'tribe-center'});
  assert.deepEqual(overviewCollision(500,330),{type:'obstacle',id:'globe'});
  assert.deepEqual(overviewCollision(500,592),{type:'obstacle',id:'planter'});
  assert.equal(overviewCollision(50,650),null);
  assert.deepEqual(overviewCollision(-600,650),{type:'edge'});
});

test('all three core entrances can be reached from the starting position',()=>{
  // Search a five-pixel grid so an entrance that is open but surrounded by
  // colliders cannot pass as reachable.
  const queue=[[100,76]],visited=new Set(['100,76']);
  for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i];
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx,ny=y+dy,key=nx+','+ny;
      if(nx<0||nx>200||ny<0||ny>134||visited.has(key)||overviewCollision(nx*5,ny*5))continue;
      visited.add(key);queue.push([nx,ny]);
    }
  }
  for(const point of Object.values(overviewEntrances))assert.ok(visited.has(Math.round(point.x/5)+','+Math.round(point.y/5)));
});

test('published plots and connecting roads remain walkable without walking through their buildings',()=>{
  const room={id:'workshop',art:'workshop',x:360,y:665,size:280,plotX:0,plotZ:34};
  assert.equal(overviewCollision(overviewEntrance(room).x,overviewEntrance(room).y,[room]),null);
  assert.equal(overviewCollision(500,690,[room]),null);
  assert.equal(overviewCollision(500,931,[room]),null);
  assert.deepEqual(overviewCollision(500,861,[room]),{type:'building',id:'workshop'});
  assert.equal(overviewCollision(700,700,[room]),null);
  assert.deepEqual(overviewCollision(-600,700,[room]),{type:'edge'});
});

test('creator rooms do not overlap published plots and remain reachable',()=>{
  const [quad,hunter]=featuredRooms.map(room=>publishedLayout(room).room);
  const published=Array.from({length:100},(_,slot)=>publishedLayout({id:String(slot),slot}).room);
  const positions=[quad,hunter,...published].map(room=>`${room.x},${room.y}`);
  assert.equal(new Set(positions).size,positions.length);
  assert.equal(`${published[0].x},${published[0].y}`,'360,665');
  const rooms=[quad,hunter,published[0]];
  const queue=[[100,76]],visited=new Set(['100,76']);
  for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i];
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx,ny=y+dy,key=nx+','+ny;
      if(nx< -90||nx>300||ny<0||ny>240||visited.has(key)||overviewCollision(nx*5,ny*5,rooms))continue;
      visited.add(key);queue.push([nx,ny]);
    }
  }
  for(const room of [quad,hunter]){
    const entrance=overviewEntrance(room);
    assert.ok(visited.has(`${Math.round(entrance.x/5)},${Math.round(entrance.y/5)}`),`${room.name} entrance is reachable`);
  }
});

test('overview routes from the globe and between studios reach the selected doorway',async()=>{
  const {walkingRoute,clearWalk}=await import('./assets/overview-walk.js');
  const rooms=[...starterRooms,...featuredRooms.map(room=>publishedLayout(room).room),
    publishedLayout({id:'clock',name:'B2G Pomodoro',slot:0}).room];
  const blocked=(x,y)=>!!overviewCollision(x,y,rooms);
  const doors=rooms.map(overviewEntrance);
  for(const start of [{x:500,y:379},...doors])for(const end of doors){
    const route=walkingRoute(start,end,blocked,true);
    assert.deepEqual(route.at(-1),end);
    let last=start;
    for(const point of route){assert.ok(clearWalk(last,point,blocked));last=point}
  }
  assert.deepEqual(walkingRoute(doors[0],{x:500,y:330},blocked),[]);
});

test('the illustrated atlas places all six entrances on reachable pavement',async()=>{
  const {atlasSite,atlasSpawn,atlasBlocked,promenadeRoute}=await import('./assets/neighborhood-atlas.js');
  const {walkingRoute,clearWalk}=await import('./assets/overview-walk.js');
  const ids=['tribe-center','tommyyipxyz','colateral','hey-quad','yiplabs'];
  const sites=[...ids.map(id=>atlasSite({id})),atlasSite({id:'clock',art:'district-focus'})];
  const blocked=(x,y)=>atlasBlocked(x,y,sites);
  for(const start of [atlasSpawn,...sites])for(const {x,y} of sites){
    const door={x,y};
    assert.equal(blocked(door.x,door.y),false);
    const path=promenadeRoute(start,door,blocked)||walkingRoute(start,door,blocked);
    assert.deepEqual(path.at(-1),door);
    let last=start;
    for(const next of path){assert.ok(clearWalk(last,next,blocked));last=next}
  }
  for(const [x,y] of [[768,469],[800,150],[519,376],[1100,397],[240,655],[1350,642],[780,798],[0,0]])assert.ok(blocked(x,y));
});

test('the civic venues, showcase buildings, and globe have distinct illustrated click targets',()=>{
  const showcase=[...starterRooms,...featuredRooms,publishedLayout({id:'clock',name:'B2G Pomodoro',slot:0}).room];
  const targets=[
    ...showcase.map(room=>({name:room.name,site:illustratedLandmark(room)})),
    ...destinations.map(venue=>({name:venue.name,site:illustratedVenue(venue.id)})),
    {name:'Globe',site:illustratedGlobe}
  ];
  assert.equal(targets.length,13);
  const center=illustratedLandmark(starterRooms.find(room=>room.id==='tribe-center'));
  const registration=illustratedVenue('registration');
  assert.ok(registration.top+registration.height<center.top,'Registration Hall sits beyond the inner plaza');
  assert.ok(center.top+center.height<illustratedGlobe.top,'Vibe Tribe Center opens onto the globe plaza');
  for(const [index,{name,site:a}] of targets.entries()){
    assert.ok(a,name);
    assert.ok(a.left>=illustratedCityBounds.left&&a.top>=illustratedCityBounds.top,name);
    assert.ok(a.left+a.width<=illustratedCityBounds.right&&a.top+a.height<=illustratedCityBounds.bottom,name);
    for(const {name:other,site:b} of targets.slice(index+1)){
      const separated=a.left+a.width<=b.left||b.left+b.width<=a.left||a.top+a.height<=b.top||b.top+b.height<=a.top;
      assert.ok(separated,name+' and '+other+' have separate click targets');
    }
  }
});

test('walking the address map reaches every venue and studio across both rings',async()=>{
  const {addressCollision,addressRoomSite,addressSpawn,districtBounds}=await import('./assets/neighborhood-atlas.js');
  const {worldToAtlas,venueApproach}=await import('./assets/plot-grid.js');
  const {addressRoute}=await import('./assets/address-route.js');
  const rooms=[...starterRooms,...featuredRooms,{id:'clock',art:'district-focus'}];
  const sites=rooms.map(addressRoomSite),ground=addressCollision(sites);
  const doors=[...sites,...destinations.map(venue=>{
    const {x,z}=venueApproach(venue);
    return worldToAtlas(x,z);
  })];
  for(const start of [addressSpawn,...doors])for(const end of doors){
    if(start===end)continue;
    const route=addressRoute(start,end,districtBounds,ground);
    assert.ok(route.length);
    assert.ok(Math.hypot(route.at(-1).x-end.x,route.at(-1).y-end.y)<1e-8);
    let previous=start;
    for(const point of route){
      assert.ok(ground.clear(previous,point));
      assert.ok(clearSegment(previous,point), 'each walking step clears the footprint');
      previous=point;
    }
  }
  function clearSegment(from,to){
    const steps=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)));
    for(let i=1;i<=steps;i++){
      if(ground.blocked(from.x+(to.x-from.x)*i/steps,from.y+(to.y-from.y)*i/steps))return false;
    }
    return true;
  }
});
