// Normalize any browser-decodable image to a bounded still image for the public banner.
async function resizeImage(file,kind){
  const src=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=src;await img.decode();
    const scale=Math.min(1,(kind==='avatar'?360:1800)/img.naturalWidth,(kind==='avatar'?360:1000)/img.naturalHeight);
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fffcf5';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',.88);
  }finally{URL.revokeObjectURL(src)}
}

export function setupSquareMedia(square,form){
  const el=id=>document.getElementById(id);
  const list=el('media-editor');
  function imageField(kind){
    const preview=el(kind+'-preview'),file=el(kind+'-file'),clear=el('clear-'+kind),status=el(kind+'-status');
    let change,revision=0,processing=false;
    function show(url){
      preview.hidden=!url;clear.hidden=!url;
      if(url)preview.src=url;else preview.removeAttribute('src');
    }
    function set(value){
      revision++;processing=false;change=value;file.value='';show(value);
      status.textContent=value?'Ready to save.':'Save your square to remove the image.';
    }
    show(square?.[kind+'Url']);clear.onclick=()=>set(null);
    file.onchange=async()=>{
      const selected=file.files[0];if(!selected)return;
      const version=++revision;processing=true;status.textContent='Preparing image…';
      try{
        const data=await resizeImage(selected,kind);
        if(version===revision)set(data);
      }catch{
        if(version===revision){file.value='';status.textContent='Your browser could not read this image. Try a PNG or JPEG.'}
      }finally{if(version===revision)processing=false}
    };
    return {set,read(){
      if(processing)throw new Error('Your image is still being prepared. Save again in a moment.');
      return change;
    },saved(value){if(change===value){change=undefined;status.textContent=''}}};
  }
  const avatar=imageField('avatar'),banner=imageField('banner');
  let importing=false;
  el('import-channel').onclick=async()=>{
    const field=form.elements.namedItem('youtube');
    importing=true;el('import-channel').disabled=true;el('channel-status').textContent='Reading the channel…';
    try{
      const res=await fetch('/api/member/square/channel-art',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({channel:field.value.trim()})});
      const result=await res.json();
      if(!res.ok)throw new Error(result.error||'Could not load the channel.');
      field.value=result.url;avatar.set(result.avatar);if(result.banner)banner.set(result.banner);
      el('channel-status').textContent=result.banner?'Channel photo and banner ready to save.':'Photo ready to save. This channel has no public banner.';
    }catch(err){el('channel-status').textContent=err.message}finally{importing=false;el('import-channel').disabled=false}
  };
  function row(item={},focus=false){
    const wrap=document.createElement('div');wrap.className='media-row';
    function field(title,type,value,placeholder,max){
      const label=document.createElement('label');label.textContent=title;
      const input=document.createElement('input');input.type=type;input.value=value||'';input.placeholder=placeholder;input.maxLength=max;
      label.append(input);wrap.append(label);return input;
    }
    const label=field('Link title','text',item.label,'e.g. Studio sessions',80);
    const url=field('Media URL','url',item.url,'https://',2000);url.required=true;
    const remove=document.createElement('button');remove.textContent='Remove link';remove.type='button';
    remove.onclick=()=>{wrap.remove();el('add-media').disabled=false;el('add-media').focus()};
    wrap.append(remove);list.append(wrap);
    el('add-media').disabled=list.children.length>=32;if(focus)label.focus();
  }
  (square?.media||[]).forEach(item=>row(item));el('add-media').onclick=()=>row({},true);
  return {
    saved(sent){avatar.saved(sent.avatar);banner.saved(sent.banner)},
    read(){
      if(importing)throw new Error('Wait for the channel artwork to finish loading.');
      const media=Array.from(list.children,wrap=>{
        const [label,url]=wrap.querySelectorAll('input');
        return {label:label.value.trim(),url:url.value.trim()};
      });
      const profile={};
      for(const key of ['displayName','location','bio','github','discord','youtube'])profile[key]=form.elements.namedItem(key).value.trim();
      if(profile.youtube.startsWith('@'))profile.youtube='https://www.youtube.com/'+profile.youtube;
      return {avatar:avatar.read(),banner:banner.read(),media,profile};
    }
  };
}
