import {businessEditor,businessSummary} from '/assets/business-details.js';
import {buildingShapes,buildingPreview,defaultBuilding} from './building-mass.js';
import {plotLabel} from './plot-grid.js';
import {setupSquareMedia} from './square-media.js';
import {storefronts,interiors,entryLabels,designFrame} from './square-design.js';
const $=id=>document.getElementById(id);
const form=$('design'), fields=form.elements, roomId=new URLSearchParams(location.search).get('room');
const privatePreview=new URLSearchParams(location.search).get('preview')==='1';
const embedded=Boolean(roomId && window.parent!==window && new URLSearchParams(location.search).get('embed')==='1');
if(embedded)document.body.classList.add('embedded');
const notice=message=>{$('notice').textContent=message};
async function api(path,method='GET',data){
  const res=await fetch('/api/'+path,{method,cache:'no-store',...(data?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
  const value=await res.json().catch(()=>({}));
  if(!res.ok)throw new Error(value.error||(res.status===404?'This square is private or unavailable.':'Could not complete that request.'));
  return value;
}
function image(file,alt){
  const img=new Image();img.src='/assets/'+file+'.webp';img.alt=alt;return img;
}
function interior(target,template,code){
  target.replaceChildren(code?designFrame(code,true,'Interactive room'):image('plaza-interior-'+template,interiors[template]+' interior'));
  target.firstChild.classList.add('inner');
}
function streetLink(id,slot){
  $('street').hidden=slot==null;
  $('street').href='/city.html?view=street&room='+encodeURIComponent(id);
}
function link(label,url){
  const a=document.createElement('a');a.textContent=label;a.href=url;a.className='quiet';return a;
}
const requestedPlot=Number(new URLSearchParams(location.search).get('plot'));
let previewInside=false,heldPlot=null;
const building=()=>fields.buildMode.value==='custom'?{shape:fields.shape.value,floors:fields.floors.valueAsNumber||1,color:fields.color.value}:null;
async function choosePlot(preferred){
  const picker=$('plot');
  const plots=await api('plots');
  picker.replaceChildren(new Option('Choose an open square',''));
  for(const {slot,available} of plots)if(available)picker.add(new Option('Plot '+plotLabel(slot),slot));
  const wanted=plots.find(p=>p.slot===preferred);
  if(wanted?.available)picker.value=preferred;
  else if(wanted)notice('Plot '+plotLabel(preferred)+' is already reserved. Choose another square.');
  else if(!plots.some(p=>p.available))notice('Every plot is reserved right now. Check back after the next approvals.');
}

function preview(){
  const target=$('preview'), model=building();
  $('building-controls').hidden=!model;fields.floors.disabled=!model;
  $('storefront-picker').hidden=Boolean(model);
  $('outside').setAttribute('aria-pressed',String(!previewInside));$('inside').setAttribute('aria-pressed',String(previewInside));
  if(previewInside)return interior(target,fields.interior.value,fields.streetCode.value);
  target.replaceChildren(fields.overviewCode.value?designFrame(fields.overviewCode.value,false,'Overview design'):model?buildingPreview(model):image(fields.storefront.value,'Overview storefront'));
  const sign=document.createElement('b');sign.textContent=fields.sign.value==='handle'?'@'+(fields.handle.value||'yourname'):fields.business.value||'Studio name';target.append(sign);
}
async function editor(){
  for(const [key,choices] of Object.entries({storefront:storefronts,interior:interiors,access:entryLabels,shape:buildingShapes})){
    for(const [value,title] of Object.entries(choices))fields[key].add(new Option(title,value));
  }
  const account=await api('member/account');
  if(!account.handle&&!account.existingHandle){
    location.replace('/registration'+(Number.isSafeInteger(requestedPlot)&&requestedPlot>0?'?plot='+requestedPlot:''));
    return;
  }
  const {handle,square}=await api('member/square');
  fields.buildMode.value=square&&!square.building?'starter':'custom';
  for(const [key,value] of Object.entries(square?.building||defaultBuilding))fields[key].value=value;
  heldPlot=square?.plot??null;
  if(heldPlot===null)await choosePlot(requestedPlot);
  if(handle){fields.handle.value=handle;fields.handle.readOnly=true}
  if(square){
    for(const key of Object.keys(square))if(key!=='plot'&&fields.namedItem(key))fields[key].value=key==='invites'?square.invites.map(h=>'@'+h).join(', '):square[key];
    for(const [key,value] of Object.entries(square.profile||{}))fields.namedItem(key).value=value;
    saved(square.id,square.slot,square.plot,square.reviewDue);
    if(square.reviewNote){
      notice('Changes requested: '+square.reviewNote);
      $('save').textContent='Resubmit square';
      $('terms').prepend('Awaiting your changes · ');
    }
  }
  const business=businessEditor($('business-fields'));business.fill(square?.businessDetails);
  const mediaEditor=setupSquareMedia(square,form);
  $('editor').hidden=false;
  $('inside').onclick=()=>{previewInside=true;preview()};$('outside').onclick=()=>{previewInside=false;preview()};
  $('refresh-preview').onclick=preview;
  form.oninput=e=>{if(['handle','business','storefront','sign','interior','buildMode','shape','floors','color'].includes(e.target.name))preview()};
  form.onsubmit=async e=>{
    e.preventDefault();$('save').disabled=true;
    try{
      const extras=mediaEditor.read();
      if(!fields.handle.readOnly){
        const identity=await api('member/feed/join','POST',{handle:fields.handle.value.trim()});
        fields.handle.value=identity.handle;fields.handle.readOnly=true;
      }
      const d=Object.fromEntries(new FormData(form));delete d.handle;
      for(const key of Object.keys(extras.profile))delete d[key];
      for(const key of ['buildMode','shape','floors','color'])delete d[key];
      d.building=building();d.businessDetails=business.read();
      if(heldPlot===null)d.plot=Number($('plot').value);
      Object.assign(d,extras);
      d.invites=d.invites.split(/[,\s]+/).filter(Boolean).map(h=>h.replace(/^@/,''));
      d.website=d.website.trim();
      const {id,slot,plot,reviewDue}=await api('member/square','PUT',d);mediaEditor.saved(extras);saved(id,slot,plot,reviewDue);preview();
      notice(reviewDue?'Saved. Your building is in the review queue.':'Square updated.');
    }catch(err){
      if(heldPlot===null && /taken|reserved/.test(err.message))await choosePlot(null).catch(()=>{});
      notice(err.message);
    }finally{$('save').disabled=false}
  };
  preview();
}
function saved(id,slot,plot,reviewDue){
  if(plot!==null){
    heldPlot=plot;
    $('plot-picker').hidden=true;$('plot').disabled=true;
    $('plot-address').hidden=false;$('plot-address').textContent='Plot '+plotLabel(plot);
  }
  $('save').textContent='Save square';streetLink(id,slot);
  $('terms').textContent=reviewDue?'Review '+(Date.parse(reviewDue)<Date.now()?'overdue · Target was ':'target · ')+new Date(reviewDue).toLocaleString():'Published · Plot '+plotLabel(plot);
  $('terms').append(' ',link('Preview room privately','/?preview='+id+'#inside/'+id));
  if(slot!==null)$('terms').append(' ',link('Visit live door','/square?room='+encodeURIComponent(id)));
}
async function visitor(){
  const r=await api('squares/'+encodeURIComponent(roomId)+(privatePreview?'?preview=1':''));
  $('title').textContent=r.signText;document.title=r.name+' · Vibe Tribe';
  $('intro').textContent=[r.name===r.signText?null:r.name,'Hosted by @'+r.handle].filter(Boolean).join(' · ');
  $('visitor').hidden=false;streetLink(roomId,privatePreview?null:r.slot);
  if(privatePreview)$('intro').prepend('Private preview · ');
  $('door').replaceChildren();$('actions').replaceChildren();$('room-content').replaceChildren();$('room-content').className='';
  const p=document.createElement('p');p.textContent=r.story;
  const rule=document.createElement('strong');rule.textContent='Door policy · '+entryLabels[r.access];
  const banner=$('door-banner');banner.hidden=!r.bannerUrl;if(r.bannerUrl)banner.src=r.bannerUrl;else banner.removeAttribute('src');
  const avatar=$('door-avatar');avatar.hidden=!r.avatarUrl;if(r.avatarUrl)avatar.src=r.avatarUrl;else avatar.removeAttribute('src');
  const person=r.profile||{},door=$('door');
  if(person.displayName||person.bio||person.location){
    const name=document.createElement('h2');name.textContent=person.displayName||'@'+r.handle;door.append(name);
    for(const text of [person.location,person.bio])if(text){const line=document.createElement('p');line.textContent=text;door.append(line)}
  }
  if(r.story)door.append(p);
  if(r.work){const work=document.createElement('p');work.textContent='Featured work · '+r.work;door.append(work)}
  door.append(businessSummary(r.businessDetails));
  const media=document.createElement('div');media.className='profile-links';
  const items=[...(person.youtube?[{label:'YouTube',url:person.youtube}]:[]),...(person.discord?[{label:'Discord',url:person.discord}]:[]),...(person.github?[{label:'GitHub',url:person.github}]:[]),...(r.media||[])];
  for(const item of items){
    const a=link(item.label||new URL(item.url).hostname,item.url);a.target='_blank';a.rel='noopener noreferrer';media.append(a);
  }
  if(items.length)door.append(media);
  door.append(rule);
  if(r.url){const a=link('Visit website ↗',r.url);a.target='_blank';a.rel='noopener noreferrer';$('actions').append(a)}
  if(r.slot!==null)door.append(document.createTextNode(' · Plot '+plotLabel(r.slot)));
  if(r.own){const edit=link('Edit square','/square');if(embedded)edit.target='_top';$('actions').append(edit)}
  if(r.allowed){
    const enter=document.createElement('button');enter.className='primary';enter.textContent='Enter square';
    enter.onclick=async()=>{try{
      const now=await api('squares/'+encodeURIComponent(roomId)+(privatePreview?'?preview=1':''));
      if(!now.allowed){await visitor();return}
      $('room-content').className='active';interior($('room-content'),now.interior,now.streetCode);enter.hidden=true;
      $('room-content').scrollIntoView({block:'nearest'});
    }catch(err){notice(err.message)}};
    $('actions').prepend(enter);
  }else{
    const msg=document.createElement('p');msg.textContent=({followers:'Follow this creator to enter.',friends:'You can enter once you follow each other or the owner invites you.',invited:'The owner can invite you using your neighborhood handle.'})[r.access];$('door').append(msg);
  }
  if(!r.own&&!privatePreview){
    const f=document.createElement('form');
    const username=document.createElement('input');
    if(!r.viewerHandle){username.required=true;username.pattern='[A-Za-z0-9_]{2,24}';username.placeholder='Your neighborhood handle';username.setAttribute('aria-label',username.placeholder);f.append(username)}
    const follow=document.createElement('button');follow.textContent=r.following?'Unfollow @'+r.handle:'Follow @'+r.handle;f.append(follow);$('actions').append(f);
    f.onsubmit=async e=>{e.preventDefault();follow.disabled=true;
      try{
        if(!r.viewerHandle){await api('member/start','POST',{});await api('member/feed/join','POST',{handle:username.value})}
        await api('member/feed/follows/'+encodeURIComponent(r.handle),'PUT',{following:!r.following});
        await visitor();notice('');
      }catch(err){notice(err.message)}finally{follow.disabled=false}
    };
  }
}
(roomId?visitor():editor()).catch(err=>notice(err.message));
