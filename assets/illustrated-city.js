import {districtBounds} from './neighborhood-atlas.js';

// Art coordinates are normalized to the image. Claim addresses stay in the site plan.
const positions={
  'tribe-center':[.503,.327,.236,.142],
  tommyyipxyz:[.147,.215,.246,.188],
  colateral:[.865,.202,.246,.181],
  'hey-quad':[.123,.727,.231,.193],
  yiplabs:[.873,.719,.237,.191],
  'district-focus':[.489,.842,.254,.184]
};
const civicPositions={
  registration:[.503,.086,.337,.157],
  arena:[.752,.405,.207,.119],
  meetings:[.503,.610,.158,.130],
  cafe:[.270,.411,.187,.115],
  exchange:[.268,.546,.197,.134],
  blockchain:[.729,.544,.191,.134]
};
const globe=[.496,.473,.159,.140];

function placed([x,y,w,h]){
  const spanX=districtBounds.right-districtBounds.left,spanY=districtBounds.bottom-districtBounds.top;
  return {
    left:districtBounds.left+(x-w/2)*spanX,top:districtBounds.top+(y-h/2)*spanY,
    width:w*spanX,height:h*spanY
  };
}

export const illustratedCityBounds=districtBounds;
export const illustratedGlobe=placed(globe);
export function illustratedLandmark(room){
  const key=room.art==='district-focus'&&!room.square?'district-focus':room.id;
  return Object.hasOwn(positions,key)?placed(positions[key]):null;
}

export function illustratedVenue(id){
  return Object.hasOwn(civicPositions,id)?placed(civicPositions[id]):null;
}

export function placeOnIllustration(element,site){
  for(const [prop,value] of Object.entries(site))element.style[prop]=value+'px';
}
