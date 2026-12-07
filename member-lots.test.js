import test from 'node:test';
import assert from 'node:assert/strict';
import {CatmullRomCurve3,Vector3} from 'three';
import {courtSite} from './assets/street-court.js';
import {atlasPlot,districtBounds,atlasBlocked,addressRoomSite,addressSpawn} from './assets/neighborhood-atlas.js';
import {atlasOrigin,atlasScale,plotCount,plotWidth,stations,destinations,showcaseSites,innerRadius,streetBuildingFootprint,worldToAtlas,atlasToWorld,streetSpawn,venueApproach,worldToPainting,courtBounds,globeRadius} from './assets/plot-grid.js';
import {railStop,railPoint,railLength} from './assets/district-transit.js';
import {memberLot} from './assets/member-lots.js';
import {civicPromenades} from './assets/district-paths.js';
import {waterGardens} from './assets/district-landscape.js';

test('both plaza rings share 40 aligned plots and clear public entrances',()=>{
  const lots=Array.from({length:plotCount},(_,i)=>memberLot({slot:i+1}));
  assert.equal(new Set(lots.map(({center})=>center.x+','+center.z)).size,40);
  for(const [i,lot] of lots.entries()){
    const site=atlasPlot(i+1),{x,z}=lot.center;
    assert.equal(site.left+site.width/2,atlasOrigin.x+x*atlasScale);
    assert.equal(site.top+site.height/2,atlasOrigin.y+z*atlasScale);
    assert.ok(!atlasBlocked(atlasOrigin.x+lot.entrance.x*atlasScale,atlasOrigin.y+lot.entrance.z*atlasScale,[],true));
    for(const other of lots)if(lot!==other){
      assert.ok(Math.abs(x-other.center.x)>plotWidth||Math.abs(z-other.center.z)>plotWidth);
    }
  }
  assert.equal(districtBounds.left+districtBounds.right,2*atlasOrigin.x);
  assert.equal(districtBounds.top+districtBounds.bottom,2*atlasOrigin.y);
});

test('the train loops through every station and returns to the first track point',()=>{
  for(const station of stations){
    const point=railPoint(railStop(station.id));
    assert.equal(point.x,station.x);
    assert.equal(point.z,station.z);
  }
  assert.deepEqual(railPoint(0),railPoint(railLength));
});

test('creator paths approach the painted studio footprints at their front doors',()=>{
  const shops=[{id:'hey-quad'},{id:'yiplabs'},{art:'district-focus'}].map(courtSite);
  for(const shop of shops){
    const door=shop.trail.at(-1);
    assert.equal(door[0],shop.x);
    assert.ok(Math.abs(door[1]-(shop.z-shop.depth/2-.05))<1e-8);
    const path=new CatmullRomCurve3(shop.trail.map(([x,z])=>new Vector3(x,0,z)));
    for(const {x,z} of path.getSpacedPoints(180)){
      assert.ok(shops.every(s=>Math.abs(x-s.x)>=s.width/2||Math.abs(z-s.z)>=s.depth/2),'path enters a shop footprint');
    }
  }
  const first=memberLot({slot:0,plotX:0,plotZ:34});
  assert.ok(Math.max(Math.abs(first.center.x-shops[2].x),Math.abs(first.center.z-shops[2].z))>plotWidth,
    'the legacy plot is separate from the outer café');
});

test('civic facades leave a ten-metre gap between neighbours and around the fountain',()=>{
  const blocks=destinations.map(venue=>({...venue,...courtBounds(venue)}));
  function gap(a,b){
    const dx=Math.max(0,Math.abs(a.x-b.x)-(a.width+b.width)/2);
    const dz=Math.max(0,Math.abs(a.z-b.z)-(a.depth+b.depth)/2);
    return Math.hypot(dx,dz);
  }
  for(const [i,block] of blocks.entries()){
    const fromCenter=gap(block,{x:0,z:0,width:0,depth:0});
    assert.ok(fromCenter-globeRadius>=10,block.name+' crowds the fountain');
    for(const other of blocks.slice(i+1)){
      assert.ok(gap(block,other)>=10,block.name+' crowds '+other.name);
    }
  }
});

test('landmark doors and elevated rail line up with measured features on the painted atlas',()=>{
  // Independent observations in pixels on a 700px rendering of the source.
  const floors={
    registration:[350,105],cafe:[184,317],arena:[522,322],meetings:[351,466],
    exchange:[187,422],blockchain:[517,426],'tribe-center':[349,279],
    tommyyipxyz:[104,207],colateral:[603,209],'hey-quad':[86,565],
    yiplabs:[620,566],'district-focus':[347,640]
  };
  function compare(id,x,z,height,expected,tolerance){
    const {u,v}=worldToPainting(x,z,height);
    assert.ok(Math.hypot(700*u-expected[0],700*v-expected[1])<=tolerance,id);
  }
  for(const venue of destinations){
    compare(venue.id,venue.x,venue.z+venue.depth/2,0,floors[venue.id],2);
    assert.ok(Math.max(Math.abs(venue.x)+venue.width/2,Math.abs(venue.z)+venue.depth/2)<innerRadius-plotWidth/2);
  }
  for(const id of Object.keys(showcaseSites)){
    const {door,approach}=streetBuildingFootprint({id});
    // The painting shows the original south elevations of the three south-bank shops.
    const paintedZ=showcaseSites[id].frontAngle===undefined?showcaseSites[id].z+showcaseSites[id].depth/2:door.z;
    compare(id,door.x,paintedZ,0,floors[id],2);
    const site=addressRoomSite({id});
    assert.deepEqual({x:site.x,y:site.y},worldToAtlas(approach.x,approach.z));
  }
  const railAnchors=[[348,157],[642,322],[348,485],[55,322]];
  for(const [i,stop] of stations.entries())compare(stop.id,stop.x,stop.z,9.4,railAnchors[i],4);
});

test('district footprints, exterior approaches, and the spawn align with street coordinates',()=>{
  const rooms=['tribe-center','tommyyipxyz','colateral','hey-quad','yiplabs'].map(id=>({id}));
  rooms.push({id:'clock',art:'district-focus'},{id:'studio',slot:0},{id:'square',square:true,slot:17},
    {id:'overflow',slot:51});
  const sites=rooms.map(addressRoomSite);
  const blocked=(x,y)=>atlasBlocked(x,y,sites,true);
  assert.equal(blocked(addressSpawn.x,addressSpawn.y),false);
  assert.deepEqual(addressSpawn,worldToAtlas(streetSpawn.x,streetSpawn.z));
  for(const [i,room] of rooms.entries()){
    const {x,z,angle,width,depth,door,approach}=streetBuildingFootprint(room);
    const center=worldToAtlas(x,z),site=sites[i];
    assert.ok(blocked(center.x,center.y),room.id+' footprint blocks walking');
    assert.equal(blocked(site.x,site.y),false,room.id+' approach is reachable outside the footprint');
    const actual=atlasToWorld(site.x,site.y);
    assert.ok(Math.hypot(actual.x-approach.x,actual.z-approach.z)<1e-9);
    assert.ok(Math.abs((door.x-x)*Math.sin(angle)+(door.z-z)*Math.cos(angle)-depth/2)<1e-9);
    for(const [px,py] of site.polygon){
      const corner=atlasToWorld(px,py);
      assert.ok(Math.abs(Math.hypot(corner.x-x,corner.z-z)-Math.hypot(width,depth)/2)<1e-9);
    }
  }
  for(const venue of destinations){
    const door=venueApproach(venue),point=worldToAtlas(door.x,door.z);
    assert.equal(blocked(point.x,point.y),false,venue.id);
  }
});

test('street routes clear door jambs and plot obstacles over both rings',async()=>{
  const {indexStreetObstacles,streetRoute}=await import('./assets/street-navigation.js');
  const obstacles=[];
  const bounds={left:-139,right:139,back:-139,front:139};
  // A west-facing retail block with one narrow entrance, across the plaza from the start.
  const target={x:119,z:-52};
  obstacles.push([117,126,-58,-57],[125,126,-58,-46],[117,126,-47,-46],
    [117,118,-58,-53.2],[117,118,-50.8,-46]);
  for(let x=-80;x<100;x+=20)obstacles.push([x-3,x+3,-40,25]);
  const blocked=indexStreetObstacles(obstacles);
  const start={x:-121,z:55},path=streetRoute(start,target,bounds,blocked);
  assert.deepEqual(path.at(-1),target);
  let previous=start;
  for(const corner of path){
    assert.ok(blocked.clear(previous,corner));
    for(let i=0;i<=100;i++){
      const t=i/100;
      assert.ok(!blocked(previous.x+(corner.x-previous.x)*t,previous.z+(corner.z-previous.z)*t));
    }
    previous=corner;
  }
  assert.deepEqual(streetRoute(start,{x:117.5,z:-57},bounds,blocked),[]);
  assert.equal(blocked.clear({x:-8,z:0},{x:8,z:0}),false);
  // A segment that barely clips a padded corner must still be rejected between frames.
  assert.equal(blocked.clear({x:116.6,z:-57},{x:116.7,z:-58.36}),false);
});

test('every colored district walk joins the public door without crossing another building',()=>{
  const occupiedLots=Array.from({length:plotCount+1},(_,slot)=>addressRoomSite({square:true,slot}));
  const landmarks=Object.keys(showcaseSites).map(id=>addressRoomSite({id,art:id}));
  const sites=[...occupiedLots,...landmarks];
  for(const venue of destinations){
    const route=civicPromenades.find(walk=>walk.id===venue.id);
    assert.deepEqual(route.path.at(-1),venueApproach(venue));
    for(let i=1;i<route.path.length;i++){
      const a=route.path[i-1],b=route.path[i];
      const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*4));
      for(let n=0;n<=steps;n++){
        const t=n/steps,p=worldToAtlas(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t);
        assert.equal(atlasBlocked(p.x,p.y,sites,true),false,venue.name+' path at '+JSON.stringify(p));
      }
    }
  }
});

test('the address plan leaves a continuous bridge through both painted water gardens',()=>{
  for(const {x,z,rz,rx} of waterGardens){
    for(let dz=-rz-1;dz<rz+1;dz+=.1){
      const p=worldToAtlas(x,z+dz);
      assert.equal(atlasBlocked(p.x,p.y,[],true),false);
    }
    for(const side of [-1,1]){
      const bank=worldToAtlas(x+side*rx/2,z);
      assert.equal(atlasBlocked(bank.x,bank.y,[],true),true);
    }
  }
});

test('public entrances face the fountain and the signed walks end on the plaza side',()=>{
  for(const venue of destinations){
    const front=venueApproach(venue);
    const towardGlobe=-venue.x*Math.sin(venue.angle)-venue.z*Math.cos(venue.angle);
    assert.ok(towardGlobe>0,venue.name);
    assert.ok(Math.hypot(front.x,front.z)<Math.hypot(venue.x,venue.z),venue.name);
  }
  for(const id of Object.keys(showcaseSites)){
    const {angle,x,z}=streetBuildingFootprint({id});
    assert.ok(-x*Math.sin(angle)-z*Math.cos(angle)>0,id);
  }
});
