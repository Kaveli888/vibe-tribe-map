const $=id=>document.getElementById(id);
const panel=$('building-management'),select=$('managed-building'),form=$('building-edit'),notice=$('building-notice');
let rooms=[],selected=null,version=0;
async function api(path,body){
  const options=body?{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{};
  const res=await fetch('/api/admin/'+path,options);
  const data=await res.json().catch(()=>({}));
  if(!res.ok)throw new Error(data.error||'Could not save the building.');
  return data;
}
async function refresh(){
  const request=++version;
  try{
    const list=await api('buildings');
    if(request!==version)return;
    rooms=list;
    select.replaceChildren(new Option('Choose a building',''),...rooms.map(room=>new Option(room.name,room.id)));
    if(selected&&rooms.some(room=>room.id===selected.id))select.value=selected.id;
    panel.hidden=false;
  }catch{
    if(request===version){panel.hidden=true;form.hidden=true;selected=null;}
  }
}
select.onchange=async()=>{
  const request=++version;
  const item=rooms.find(room=>room.id===select.value);
  selected=null;form.hidden=true;notice.textContent='';
  if(!item)return;
  try{
    const design=item.square?await api('edit-square/'+encodeURIComponent(item.id)):item;
    if(request!==version)return;
    selected={...item,reviewVersion:design.reviewVersion};
    $('building-name').value=design.business||design.name;
    $('building-description').value=design.description||'';
    $('building-website').value=design.website||'';
    $('building-square-fields').hidden=!item.square;
    $('building-color-field').hidden=!item.square&&Object.hasOwn(item,'slot');
    $('building-color').value=design.building?.color||design.color||'#41c6b3';
    $('managed-preview').hidden=true;
    if(item.square){
      $('building-shape').value=design.building?.shape||'';
      $('building-floors').value=design.building?.floors||3;
      $('building-storefront').value=design.storefront;
      $('building-interior').value=design.interior;
      $('building-exterior').value=design.overviewCode;
      $('building-code').value=design.streetCode;
    }
    form.hidden=false;
  }catch(error){notice.textContent=error.message;form.hidden=false}
};
form.onsubmit=async event=>{
  event.preventDefault();
  if(!selected)return;
  const room=selected,button=form.querySelector('button');
  button.disabled=true;
  try{
    const name=$('building-name').value,description=$('building-description').value,website=$('building-website').value,color=$('building-color').value;
    const shape=$('building-shape').value,id=encodeURIComponent(room.id);
    if(room.square){const updated=await api('edit-square/'+id,{business:name,description,website,reviewVersion:room.reviewVersion,
      building:shape?{shape,color,floors:$('building-floors').valueAsNumber}:null,storefront:$('building-storefront').value,
      interior:$('building-interior').value,overviewCode:$('building-exterior').value,streetCode:$('building-code').value});
      room.reviewVersion=updated.reviewVersion;
    }
    else await api('buildings/'+id,{name,description,website,...(!Object.hasOwn(room,'slot')?{color}:{})});
    if(selected!==room)return;
    notice.textContent=' Published.';
    const preview=$('managed-preview');
    preview.href=room.href||'/city.html?view=street&room='+id;
    preview.hidden=false;
    const option=select.selectedOptions[0];if(option)option.textContent=name;
    window.dispatchEvent(new Event('vibe-building-saved'));
  }catch(error){notice.textContent=error.message}
  finally{button.disabled=false}
};
window.addEventListener('vibe-admin-refresh',refresh);
if(location.hash==='#admin')refresh();
