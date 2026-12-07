// Stage coordinates follow the original plaza illustration, including its projection.
export const districtGroundBounds={left:-500,right:1500,top:-430,bottom:1090};
export const districtGroundPolygon=[
  [500,-430],[1500,0],[1500,660],[500,1090],[-500,660],[-500,0]
];
export const districtArtwork={x:-520,y:-450,width:2040,height:1582};
export const pavingTexture='/assets/plaza-stone-color.webp';
// Four square slabs span one texture in the material. A slab projects to a
// diamond roughly 78 units wide on the ground in front of the globe.
export const pavingRepeat=9.6;
const ns='http://www.w3.org/2000/svg';
const trails=[
  {d:'M306 477 C278 492 253 509 223 546 C118 670 -15 733 -155 683',color:'#cc4869',light:'#e45b78'},
  {d:'M694 477 C722 492 747 509 777 546 C882 670 1015 733 1155 683',color:'#399f95',light:'#52b7aa'},
  {d:'M223 546 C266 599 284 637 295 698 C317 797 253 879 359 958 Q407 1006 500 997',color:'#d99e42',light:'#efbb63'}
];

function districtSVG(){
  const {x,y,width,height}=districtArtwork;
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('viewBox',[x,y,width,height].join(' '));
  svg.setAttribute('width',width);svg.setAttribute('height',height);
  Object.assign(svg.style,{position:'absolute',left:x+'px',top:y+'px',width:width+'px',height:height+'px',pointerEvents:'none'});
  return svg;
}

export function districtTrailsSVG(forOrbit=false,walking=false){
  const svg=districtSVG();
  // The modeled inlays meet the stone slightly north of their painted junctions.
  const routes=forOrbit?[
    {...trails[0],d:'M295 452 C270 487 253 509 223 546 C105 684 -135 752 -155 666'},
    {...trails[1],d:'M705 452 C730 487 747 509 777 546 C895 684 1135 752 1155 666'},
    {...trails[2],d:'M223 546 C266 599 284 637 295 698 C317 797 253 879 359 958 C407 998 493 1030 500 976'}
  ]:walking?[
    {...trails[0],d:'M306 477 C278 492 253 509 223 546 C135 652 18 719 -85 706 Q-157 702 -155 661'},
    {...trails[1],d:'M694 477 C722 492 747 509 777 546 C865 652 982 719 1085 706 Q1157 702 1155 661'},
    {...trails[2],d:'M223 546 C266 599 284 637 295 698 C317 797 253 879 359 958 C409 1004 500 1020 500 969'}
  ]:trails;
  const gradients=routes.map((t,i)=>`<linearGradient id="plaza-lane-${i}" x2="0.8" y2="1">
    <stop stop-color="${t.light}"/><stop offset=".55" stop-color="${t.color}"/><stop offset="1" stop-color="${t.light}"/></linearGradient>`).join('');
  const lanes=routes.map((t,i)=>`<path d="${t.d}" stroke="url(#plaza-lane-${i})"/>`).join('');
  const outlines=routes.map(t=>`<path d="${t.d}"/>`).join('');
  const blendStarts=(forOrbit?[]:[[306,477],[694,477]]).map(([x,y])=>
    `<circle cx="${x}" cy="${y}" r="22" fill="url(#plaza-join)"/>`).join('');
  svg.innerHTML=`<defs>${gradients}
    <radialGradient id="plaza-join"><stop offset=".48" stop-color="black"/><stop offset="1" stop-color="white"/></radialGradient>
    <mask id="plaza-lane-ends" maskUnits="userSpaceOnUse" x="-520" y="-450" width="2040" height="1582">
      <rect x="-520" y="-450" width="2040" height="1582" fill="white"/>${blendStarts}</mask>
    </defs><g mask="url(#plaza-lane-ends)" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g stroke="#b88248" stroke-width="28">${outlines}</g>
    <g stroke="#ffe1a0" stroke-width="26">${outlines}</g>
    <g stroke-width="22">${lanes}</g></g>`;
  if(walking){
    const defs=svg.querySelector('defs');
    defs.insertAdjacentHTML('beforeend',`<pattern id="inlay-grain" patternUnits="userSpaceOnUse" width="220" height="220">
      <image href="${pavingTexture}" width="220" height="220"/></pattern>`);
    const finish=document.createElementNS(ns,'g');
    finish.setAttribute('fill','none');finish.setAttribute('stroke','url(#inlay-grain)');
    finish.setAttribute('stroke-width','20');finish.setAttribute('opacity','.18');finish.style.mixBlendMode='soft-light';
    finish.innerHTML=outlines;svg.lastElementChild.append(finish);
  }
  return svg;
}

export function mountDistrictGround(stage,outline=districtGroundPolygon){
  const svg=districtSVG();
  const perimeter=outline.map(p=>p.join(',')).join(' ');
  const period=pavingRepeat*23;
  const iso=Math.SQRT1_2,depth=iso*11.2/23;
  // Reuse the photographed stone and its grout at the artwork's tile pitch.
  svg.innerHTML=`<defs>
    <pattern id="district-paving" width="${period}" height="${period}" patternUnits="userSpaceOnUse"
      patternTransform="matrix(${iso} ${depth} ${-iso} ${depth} 512 633)">
      <rect width="${period}" height="${period}" fill="#e4cbbd"/>
      <image href="${pavingTexture}" width="${period}" height="${period}" opacity=".83"/>
    </pattern>
    <linearGradient id="plaza-stone-edge" x2="0" y2="1"><stop stop-color="#d1ae94"/><stop offset="1" stop-color="#a98268"/></linearGradient>
    </defs>
    <polygon points="${perimeter}" transform="translate(0 12)" fill="url(#plaza-stone-edge)"/>
    <polygon points="${perimeter}" fill="url(#district-paving)" stroke="#f1d6bb" stroke-width="2" stroke-linejoin="round"/>`;
  if(outline!==districtGroundPolygon){
    // Shallow limestone terraces tie the paired planters to the paving behind the hall.
    const court=(x,y,mirror)=>`<g transform="translate(${x} ${y}) scale(${mirror} 1)">
      <path d="M-48 1L62 -53Q69 -56 76 -53L116 -34Q122 -30 114 -26L5 29Q-2 32 -10 28L-48 10Z" fill="#b5977e"/>
      <path d="M-48 1L62 -53Q69 -56 76 -53L116 -34Q122 -30 114 -26L5 24Q-2 28 -10 24L-48 6Q-54 3 -48 1Z" fill="url(#district-paving)" stroke="#f2d9b7" stroke-width="2"/>
      <path d="M-40 3L68 -48 109 -29 0 21Z" fill="none" stroke="#b49267" stroke-width="1.5"/>
      </g>`;
    svg.insertAdjacentHTML('beforeend',court(84,88,1)+court(926,88,-1));
    // Cut stone coping and two fine brass inlays follow the walking terrace.
    const ring=(inset)=>outline.map(([x,y])=>[(x-500)*inset+500,(y-420)*inset+420].join(',')).join(' ');
    for(const [scale,ink,width] of [[.986,'#a77f61',1.6],[.981,'#f8e3ba',2],[.959,'#c0a08a',1]]){
      const edge=document.createElementNS(ns,'polygon');
      edge.setAttribute('points',ring(scale));edge.setAttribute('fill','none');
      edge.setAttribute('stroke',ink);edge.setAttribute('stroke-width',width);svg.append(edge);
    }
  }
  stage.prepend(svg);
  stage.querySelector('.plaza-art').after(districtTrailsSVG(false,outline!==districtGroundPolygon));
}
