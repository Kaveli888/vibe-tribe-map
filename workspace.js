import {businessEditor,businessSummary} from '/assets/business-details.js';

const $ = id=>document.getElementById(id);
let admin=false, generation=0, memberConnected=false;
const message=text=>{$('notice').textContent=text};
async function request(path,body) {
  const opts=body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)};
  const res=await fetch('/api/'+path,opts);
  const data=await res.json().catch(()=>({}));
  if(!res.ok) throw Object.assign(new Error(data.error || 'Request failed ('+res.status+').'),{status:res.status});
  return data;
}
function element(tag,text) {const node=document.createElement(tag);node.textContent=text;return node}
let listingActive=false, accountHandle=null, savingListing=false;
function hasLegacyListing(){
  try{return localStorage.getItem('vibe-demo-listing')==='active'}catch{return false}
}
function updateListing(){
  const legacy=hasLegacyListing();
  $('join').hidden=!accountHandle;
  $('join').disabled=listingActive||savingListing;
  $('listing-signin').hidden=Boolean(accountHandle);
  if(!accountHandle){
    $('listing-status').textContent=listingActive?'Your workspace listing is active. Create an account for this workspace to use it in another browser.':
      legacy?'This browser has a previous demo listing. Sign in to save it to your account.':'Sign in to use your listing across browsers.';
    return;
  }
  const owner='@'+accountHandle;
  if(listingActive){
    $('join').textContent='Demo listing active';
    $('listing-status').textContent='The simulated $10 listing is active for '+owner+'.';
  }else{
    $('join').textContent=legacy?'Save existing listing to '+owner:'Activate demo listing';
    $('listing-status').textContent='Signed in as '+owner+'.';
  }
}
const business=businessEditor($('business-fields'));
let revisionRoom=null;
function reviseRoom(room){
  const form=$('room-form');
  form.reset();
  revisionRoom=room.id;business.fill(room.businessDetails);
  for(const key of ['name','type','owner','url','story','work','creatorHandle'])form.elements[key].value=room[key]||'';
  form.elements.links.value=(room.links||[]).join('\n');
  $('revision-note').textContent=room.reviewNote?'Reviewer feedback: '+room.reviewNote:'Edit this room and send the changes for review.';
  $('cancel-revision').hidden=false;
  form.querySelector('[type=submit]').textContent='Send changes for review';
  form.elements.name.focus();
}
function endRevision(){
  const form=$('room-form');
  revisionRoom=null;form.reset();
  $('revision-note').textContent='';
  $('cancel-revision').hidden=true;
  form.querySelector('[type=submit]').textContent='Create private draft';
}
$('cancel-revision').onclick=endRevision;
function showList(container,rooms,canApprove) {
  const focused=document.activeElement?.dataset.approve;
  const signature=JSON.stringify(rooms);
  if(container.dataset.snapshot===signature)return;
  container.dataset.snapshot=signature;container.replaceChildren();
  if(!rooms.length){container.append(element('p',canApprove?'The review queue is empty.':'Your agent-created rooms will appear here.'));return}
  for(const room of rooms) {
    const card=element('section','');card.className='draft-card';
    const img=new Image();img.src=room.artUrl || '/assets/workshop.webp';img.alt='Room artwork preview';
    img.onerror=()=>{img.onerror=null;img.src='/assets/workshop.webp'};
    const details=element('div','');
    details.append(element('small',room.status),element('h3',room.name),element('p',[room.type,room.owner,room.creatorHandle].filter(Boolean).join(' · ')),element('p',room.story),element('strong','Featured work'),element('p',room.work));
    details.append(businessSummary(room.businessDetails));
    if(room.url){
      const link=element('a',room.url);link.href=room.url;link.target='_blank';link.rel='noopener noreferrer';details.append(link);
    }
    const preview=element('a','Preview room privately →');
    preview.href='/?preview='+encodeURIComponent(room.id)+(canApprove?'&review=admin':'')+'#inside/'+room.id;
    details.append(element('p',''),preview);
    if(room.square){
      const door=element('a','View square entrance →');door.href='/square?preview=1&room='+encodeURIComponent(room.id);details.append(door);
      img.src='/assets/'+room.storefront+'.webp';
      if(canApprove){
        const due=room.reviewDue;
        if(due)details.append(element('p',(Date.parse(due)<Date.now()?'Overdue · Target was ':'Review target · ')+new Date(due).toLocaleString()));
        const source=element('details',''),summary=element('summary','Review building and code');
        source.append(summary);
        source.addEventListener('toggle',async()=>{
          if(!source.open||source.dataset.loaded)return;
          try{
            const data=await request('admin/square-review/'+encodeURIComponent(room.id));
            if(data.building)source.append(element('p',data.building.floors+' floors · '+data.building.shape+' · '+data.building.color));
            for(const [label,key] of [['Exterior HTML/CSS','overviewCode'],['Interior HTML/CSS/JS','streetCode']]){
              source.append(element('strong',label),element('pre',data[key]||'Uses starter design'));
            }
            source.dataset.loaded='1';
          }catch(err){message(err.message)}
        });
        details.append(source);
      }

    }
    const links=document.createElement('nav');
    links.setAttribute('aria-label','Creator links');
    renderCreatorLinks(links, room.links);
    details.append(links);
    if(canApprove){
      const approve=element('button','Approve and publish');approve.className='action';approve.dataset.approve=room.id;
      approve.onclick=async()=>{approve.disabled=true;try{
        await request('admin/approve/'+room.id,{reviewVersion:room.reviewVersion});
        message(room.name+' is published. ');const view=element('a','Visit in Street Walk →');view.href='/city.html?view=street&room='+encodeURIComponent(room.id);$('notice').append(view);await refresh();
      }catch(e){message(e.message);approve.disabled=false}};
      const feedback=element('textarea','');feedback.maxLength=1200;feedback.rows=2;
      const label=element('label','Changes needed');label.append(feedback);
      const sendBack=element('button','Send back with note');
      sendBack.onclick=async()=>{
        if(!feedback.value.trim()){message('Write a note telling the creator what to change.');feedback.focus();return}
        sendBack.disabled=approve.disabled=true;
        try{
          await request('admin/return/'+room.id,{note:feedback.value,reviewVersion:room.reviewVersion});
          message(room.name+' was sent back for changes.');await refresh();
        }catch(err){message(err.message);sendBack.disabled=approve.disabled=false}
      };
      const actions=element('p','');actions.append(approve);details.append(actions,label,sendBack);
    }else{
      if(room.reviewNote)details.append(element('p','Reviewer feedback: '+room.reviewNote));
      if(room.square){
        const fix=element('a','Revise my square');fix.href='/square';details.append(fix);
      }else{
        const fix=element('button','Edit room');fix.onclick=()=>reviseRoom(room);details.append(fix);
      }
    }
    if(!canApprove && room.slot!=null){
      const actions=element('p','');actions.className='button-row';
      const building=element('a','Visit in Street Walk →');building.href='/city.html?view=street&room='+encodeURIComponent(room.id);
      const profile=element('a','Open public profile →');profile.href='/#p/'+room.id;
      actions.append(building,profile);details.append(actions);
    }
    card.append(img,details);container.append(card);
  }
  if(focused) container.querySelector('[data-approve="'+CSS.escape(focused)+'"]')?.focus();
}
async function refresh() {
  const version=++generation;
  if(admin){
    window.dispatchEvent(new Event('vibe-admin-refresh'));
    try{
      const rows=await request('admin/queue');if(version!==generation)return;
      $('login').hidden=true;$('review').hidden=false;showList($('queue'),rows,true);
    }catch(e){
      if(version!==generation)return;if(e.status!==401)throw e;
      $('queue').replaceChildren();delete $('queue').dataset.snapshot;$('review').hidden=true;$('login').hidden=false;
    }
  }else{
    let member;
    try{member=await request('member')}catch(error){
      if(error.status!==401)throw error;
      member={handle:null,listingActive:false,connected:null,hasKey:false,rooms:[]};
    }
    if(version!==generation)return;
    if(accountHandle!==member.handle && revisionRoom)endRevision();
    if(accountHandle!==member.handle || !member.hasKey){$('agent-key').value='';$('credentials').hidden=true}
    accountHandle=member.handle;listingActive=member.listingActive;updateListing();
    memberConnected=Boolean(member.connected);
    $('room-pdf').hidden=!memberConnected;$('pdf-locked').hidden=memberConnected;
    $('connection').textContent=member.connected?'Agent connected · '+new Date(member.connected).toLocaleString():'Waiting for an authenticated MCP or API connection.';
    $('generate').textContent=member.hasKey?'Replace agent key':'Generate agent key';
    showList($('my-list'),member.rooms,false);
  }
}
async function switchTab(toAdmin){
  admin=toAdmin;generation++;message('');$('member').hidden=admin;$('admin').hidden=!admin;
  $('admin-tab').setAttribute('aria-pressed',String(admin));$('member-tab').setAttribute('aria-pressed',String(!admin));
  try{if(!admin)await request('member/start',{});await refresh()}catch(e){message(e.message)}
}
$('endpoint').value=location.origin+'/mcp';
$('api-endpoint').value=location.origin+'/api/agent/rooms';
$('command').textContent='codex mcp add vibe-tribe --url '+$('endpoint').value+' --bearer-token-env-var VIBE_TRIBE_TOKEN';
$('command-claude').textContent='claude mcp add --transport http vibe-tribe '+$('endpoint').value+' --header "Authorization: Bearer $VIBE_TRIBE_TOKEN"';
$('command-gemini').textContent='gemini mcp add --transport http vibe-tribe '+$('endpoint').value+' --header "Authorization: Bearer $VIBE_TRIBE_TOKEN"';
$('api-example').textContent='curl -X POST '+$('api-endpoint').value+' \\\n  -H "Authorization: Bearer $VIBE_TRIBE_TOKEN" \\\n  -H "Content-Type: application/json" \\\n  -d '+JSON.stringify(JSON.stringify({request_id:'unique-request-id',name:'My Studio',type:'Creative studio',owner:'Alex',creatorHandle:'@alex',story:'We make useful things.',work:'Explore our latest project.',url:'https://example.com',links:['https://github.com/example']}));
$('join').onclick=async()=>{
  if(!accountHandle||savingListing)return;
  savingListing=true;updateListing();
  try{
    await request('member/listing',{handle:accountHandle});
    try{localStorage.removeItem('vibe-demo-listing')}catch{ /* The account record is sufficient. */ }
    await refresh();
    message('Demo listing saved to your account.');
  }catch(error){message(error.message)}
  finally{savingListing=false;updateListing()}
};
$('generate').onclick=async()=>{
  if(!listingActive){message('Activate your demo listing first.');return}
  if($('generate').textContent==='Replace agent key' && !confirm('Replace the key? Agents using the current key will need the new one.'))return;
  try{const {token}=await request('member/key',{});memberConnected=false;$('room-pdf').hidden=true;$('pdf-locked').hidden=false;$('agent-key').value=token;$('credentials').hidden=false;
    message('Copy this key into your agent’s bearer-token setting.');await refresh();
  }catch(e){message(e.message)}
};
$('copy-key').onclick=async()=>{try{await navigator.clipboard.writeText($('agent-key').value);message('Token copied.')}catch{$('agent-key').type='text';$('agent-key').select();message('Copy the selected token.')}};
$('show-key').onclick=()=>{const input=$('agent-key');input.type=input.type==='password'?'text':'password';$('show-key').textContent=input.type==='password'?'Show token':'Hide token'};
$('test-api').onclick=async()=>{try{
  const res=await fetch('/api/agent/template',{headers:{Authorization:'Bearer '+$('agent-key').value},cache:'no-store'});
  const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||'API connection failed.');
  message('API key connected. You can now create a draft.');await refresh();
}catch(e){message(e.message)}};
$('room-form').onsubmit=async event=>{
  event.preventDefault();
  const formElement=event.currentTarget;
  if(!revisionRoom && !listingActive){message('Activate the demo listing first.');return}
  if(!revisionRoom && !memberConnected){message('Connect your agent by MCP or use “Connect using API key” before creating a room.');return}
  const file=$('artwork').files[0];if(file && file.type!=='image/png'){message('Choose a transparent PNG image.');return}
  const submit=event.submitter;submit.disabled=true;
  try{
    const links=[...new Set($('creator-urls').value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean))];
    if(links.length>32) throw new Error('Choose up to 32 creator links.');
    for(const link of links) {
      if(!URL.canParse(link) || !['http:','https:'].includes(new URL(link).protocol) || link.length>2000)
        throw new Error('Use a full http or https address for each creator link.');
    }
    const png=file ? await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Could not read the artwork.'));reader.readAsDataURL(file)}) : undefined;
    const form=new FormData(formElement);const data={request_id:crypto.randomUUID(),name:form.get('name'),type:form.get('type'),owner:form.get('owner'),url:form.get('url'),story:form.get('story'),work:form.get('work'),links,png};
    data.businessDetails=business.read();
    const handle=form.get('creatorHandle').trim();
    if(handle)data.creatorHandle=handle.startsWith('@')?handle:'@'+handle;
    const revising=Boolean(revisionRoom);
    if(revising)delete data.request_id;
    const path=revising?'member/resubmit/'+revisionRoom:(file?'member/upload':'member/drafts');
    const room=await request(path,data);endRevision();
    message(room.name+(revising?' was resubmitted for review.':' is saved as a private draft.'));await refresh();$('my-list').scrollIntoView({behavior:'smooth',block:'start'});
  }catch(e){message(e.message)}finally{submit.disabled=false}
};
$('login').onsubmit=async e=>{e.preventDefault();try{await request('admin/login',{key:$('admin-key').value});$('admin-key').value='';message('');await refresh()}catch(err){message(err.message)}};
$('logout').onclick=async()=>{try{await request('admin/logout',{});message('');await refresh()}catch(e){message(e.message)}};
$('member-tab').onclick=()=>{location.hash='member'};$('admin-tab').onclick=()=>{location.hash='admin'};
window.addEventListener('hashchange',()=>switchTab(location.hash==='#admin'));
switchTab(location.hash==='#admin');
setInterval(()=>{if(!document.hidden)refresh().catch(e=>message(e.message))},3500);

window.addEventListener('vibe-building-saved',()=>{if(admin)refresh().catch(e=>message(e.message))});
