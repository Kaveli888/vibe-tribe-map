import {buildingPreview} from './building-mass.js';
export const storefronts={'jade-workshop':'Jade workshop','skylight-gallery':'Skylight gallery','coral-studio':'Coral studio'};
export const interiors={workshop:'Workshop',studio:'Recording studio',hall:'Community hall'};
export const entryLabels={invited:'Invitation only',friends:'Mutual friends',followers:'Followers',public:'Everyone'};

export function designFrame(html,interactive,label){
  const frame=document.createElement('iframe');
  frame.title=label;
  frame.setAttribute('sandbox',interactive?'allow-scripts':'');
  frame.referrerPolicy='no-referrer';
  const csp="default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; form-action 'none'; base-uri 'none'; script-src "+(interactive?"'unsafe-inline'":"'none'");
  frame.srcdoc='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><style>*{box-sizing:border-box}body{margin:0;font:16px system-ui}img{max-width:100%}</style>'+html;
  return frame;
}
export function mountExterior(tile,room){
  if(room.square)tile.classList.add('member-square');
  if(room.building){tile.querySelector('img')?.remove();tile.prepend(buildingPreview(room.building))}
  if(!room.customExterior)return;
  fetch('/api/squares/'+encodeURIComponent(room.id)+'/exterior'+(room.privatePreview?'?preview=1':'')).then(async response=>{
    if(!response.ok)return;
    const {html}=await response.json();
    if(!html)return;
    const frame=designFrame(html,false,room.name+' storefront');
    frame.className='square-exterior';frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');frame.inert=true;
    tile.prepend(frame);
    const fallback=tile.querySelector('img,.plot-model');fallback?.remove();
  }).catch(()=>{});
}
