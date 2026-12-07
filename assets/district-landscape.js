import {paintedGround} from './plot-grid.js';

export const waterGardens=[.060,.938].map(u=>({...paintedGround(u,.915),rx:6.9,rz:5.2,bridgeWidth:2.25}));

// Each bank is sliced along its elliptical edge. Leave the full deck width
// open between railings so both map and street can cross from either end.
export function waterBanks({x,z,rx,rz,bridgeWidth}){
  const banks=[],edge=bridgeWidth/2+.09;
  for(let i=0;i<8;i++){
    const z0=rz*(-1+i*.25),z1=z0+rz*.25;
    const width=rx*Math.sqrt(1-((z0+z1)/(2*rz))**2);
    if(width>edge)banks.push([x-width,x-edge,z+z0,z+z1],[x+edge,x+width,z+z0,z+z1]);
  }
  return banks;
}

// Beds frame the painted landmark groups while leaving the fountain paths,
// station landings, and doors open at walking height.
export const gardens=[
  {x:-19,z:-45,width:7,depth:4,style:'flowers'},
  {x:20,z:-45,width:7,depth:4,style:'flowers'},
  {x:-9,z:-31,width:8,depth:3,style:'orchard'},
  {x:10,z:-32,width:8,depth:3,style:'flowers'},
  {x:-34,z:-2,width:3,depth:6,style:'flowers'},
  {x:34,z:-2,width:3,depth:6,style:'orchard'},
  {x:-24,z:24,width:7,depth:4,style:'flowers'},
  {x:25,z:25,width:7,depth:4,style:'orchard'},
  {x:-14,z:39,width:7,depth:4,style:'flowers'},
  {x:15,z:39,width:7,depth:4,style:'flowers'},
  {x:-19,z:53,width:5,depth:7,style:'orchard'},
  {x:20,z:55,width:5,depth:7,style:'flowers'},
  {x:-57,z:-50,width:12,depth:6,style:'orchard'},
  {x:59,z:-49,width:12,depth:6,style:'flowers'},
  {x:-58,z:42,width:11,depth:5,style:'flowers'},
  {x:58,z:42,width:11,depth:5,style:'orchard'},
  ...[-1,1].flatMap(side=>[
    {x:side*59,z:-65,width:13,depth:9,style:'flowers'},
    {x:side*64,z:-34,width:12,depth:14,style:'orchard'},
    {x:side*56,z:-19,width:9,depth:13,style:'flowers'},
    {x:side*65,z:-10,width:8,depth:9,style:'orchard'},
    {x:side*57,z:12,width:12,depth:8,style:'orchard'},
    {x:side*65,z:26,width:8,depth:11,style:'flowers'},
    {x:side*61,z:59,width:12,depth:10,style:'flowers'}
  ])
];

export function gardenTrees({x,z,width,depth,style}){
  const horizontal=width>depth;
  const count=Math.max(2,Math.floor(Math.max(width,depth)/5));
  return Array.from({length:count},(_,index)=>{
    const offset=(index/(count-1)-.5)*(Math.max(width,depth)-4);
    return {x:x+(horizontal?offset:0),z:z+(horizontal?0:offset),flower:style==='flowers'&&index%2===0};
  });
}

export const venueArchitecture={
  registration:{form:'arches',roof:'#67cbbe',dark:'#235b61'},
  arena:{form:'arena',roof:'#d96980',dark:'#7d324d'},
  meetings:{form:'tower',roof:'#a9a5e0',dark:'#454b81'},
  cafe:{form:'glasshouse',roof:'#dfaa63',dark:'#745439'},
  blockchain:{form:'rotunda',roof:'#58ae91',dark:'#286158'},
  exchange:{form:'terrace',roof:'#6facd1',dark:'#3b6387'}
};
