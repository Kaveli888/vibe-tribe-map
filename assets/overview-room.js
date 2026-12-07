import {businessSummary} from './business-details.js';
import {nicFollowButton} from './featured-follow.js';
// Room doors in the illustrated walk and 3D district share the public room record.
const interiors = {
  'tribe-center': '/assets/plaza-interior-hall.webp',
  tommyyipxyz: '/assets/plaza-interior-studio.webp',
  colateral: '/assets/plaza-interior-workshop.webp'
};

const platforms = {
  'github.com': ['GitHub', 'Code'], 'gitlab.com': ['GitLab', 'Code'], 'codepen.io': ['CodePen', 'Code'],
  'youtube.com': ['YouTube', 'Media & community'], 'youtu.be': ['YouTube', 'Media & community'],
  'twitch.tv': ['Twitch', 'Media & community'], 'instagram.com': ['Instagram', 'Media & community'],
  'twitter.com': ['X', 'Media & community'], 'x.com': ['X', 'Media & community'],
  'threads.net': ['Threads', 'Media & community'], 'threads.com': ['Threads', 'Media & community'],
  'discord.com': ['Discord', 'Media & community'], 'discord.gg': ['Discord', 'Media & community'],
  'bsky.app': ['Bluesky', 'Media & community'], 'tiktok.com': ['TikTok', 'Media & community'],
  'spotify.com': ['Spotify', 'Media & community'], 'soundcloud.com': ['SoundCloud', 'Media & community'],
  'substack.com': ['Substack', 'Media & community'], 'linkedin.com': ['LinkedIn', 'Business & websites'],
  'fiverr.com': ['Fiverr', 'Business & websites'], 'dollarvibeclub.com': ['Dollar Vibe Club', 'Media & community']
};

function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}

function destination(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  let url;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.replace(/^www\./, '');
  const domain = Object.keys(platforms).find(key => host === key || host.endsWith('.' + key));
  const [brand, group] = platforms[domain] || [host, 'Business & websites'];
  const path = url.pathname.replace(/\/$/, '');
  let label = brand;
  if (group === 'Code' && path) label = brand + ' · ' + path.slice(1);
  else if (brand === 'YouTube' && path.endsWith('/shorts')) label = 'YouTube Shorts';
  else if (brand === 'YouTube' && path.endsWith('/streams')) label = 'YouTube livestreams';
  else if (!domain && path) label = host + path;
  return { href: url.href, brand, label, group };
}

function roomDestinations(room) {
  const entries = new Map();
  function add(value, overrides) {
    const item = destination(value);
    if (!item) return null;
    const entry = entries.get(item.href) || item;
    Object.assign(entry, overrides);
    entries.set(entry.href, entry);
    return entry;
  }
  for (const url of Array.isArray(room.links) ? room.links : []) add(url);
  if(room.profile?.github)add(room.profile.github,{group:'Code',label:'GitHub'});
  for(const item of room.media||[])add(item.url,{group:'Media & community',label:item.label||new URL(item.url).hostname});
  const featured = add(room.url);
  add(room.contact, {group: 'Contact', label: room.contactText?.replace(/\s*↗\s*$/, '') || 'Contact'});
  const business = room.business && add(room.business.url, {group: 'Business & websites', label: room.business.name});
  const all = [...entries.values()];
  const channel = all.find(item => item.brand === 'YouTube');
  return {all, business, channel, featured};
}

/** Compact, public destinations for the selected building. */
export function getRoomHighlights(room) {
  const {all, business, featured, channel} = roomDestinations(room);
  const code = all.find(item => item.brand === 'GitHub') || all.find(item => item.group === 'Code');
  const picks = [business || featured, code, channel, ...all];
  const seen = new Set();
  const highlights = [];
  for (const item of picks) {
    if (!item || seen.has(item.href)) continue;
    seen.add(item.href);
    const label = item === business ? business.label : item === featured && item.group === 'Business & websites' ? 'Website' : item.label;
    highlights.push({label, href: item.href});
    if (highlights.length === 3) break;
  }
  return highlights;
}

function link(label, href, className = 'room-link') {
  const a = node('a', className, label.replace(/\s*↗\s*$/, '') + ' ↗');
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.title = href;
  return a;
}

function button(label, className, action) {
  const element = node('button', className, label);
  element.type = 'button';
  element.onclick = action;
  return element;
}

function hero(room,inside) {
  const art = node('div', 'room-hero');
  const img = node('img');
  img.alt = '';
  const nic=room.id==='colateral';
  if(nic && inside)img.src=interiors.colateral;
  else if(room.bannerUrl){
    img.src=room.bannerUrl;
    if(nic){art.classList.add('room-channel-header');img.alt='Nic Vandewetering’s YouTube banner'}
  }
  else if (interiors[room.id]) img.src = interiors[room.id];
  else {
    art.classList.add('room-hero-building');
    img.src = room.artUrl || '/assets/' + (room.art || 'workshop') + '.webp';
  }
  const caption = node('div', 'room-hero-caption');
  if(room.avatarUrl && !(nic&&inside)){
    const portrait=node('img','room-portrait');portrait.src=room.avatarUrl;portrait.alt=nic?'Nic Vandewetering':'';caption.append(portrait);
  }
  if (room.type) caption.append(node('span', 'room-eyebrow', room.profile?.displayName?room.name:room.type));
  caption.append(node('h2', 'room-title', (nic&&inside)?room.name:room.profile?.displayName||room.name));
  const byline = [room.profile?.displayName?room.profile.location:room.owner, room.creatorHandle !== room.owner && room.creatorHandle].filter(Boolean).join(' · ');
  if (byline) caption.append(node('p', 'room-owner', byline));
  art.append(img, caption);
  return art;
}

function chrome(dialog, label) {
  const bar = node('div', 'room-top');
  const close = button('×', 'room-close', () => dialog.close());
  close.setAttribute('aria-label', 'Close room');
  bar.append(node('span', 'room-eyebrow', label), close);
  return bar;
}

function roomDetails(room, destinations, shown) {
  const wall = node('div', 'room-wall');
  if (room.work) {
    const card = node('section', 'room-card room-feature');
    card.append(node('h3', '', 'Featured work'), node('p', '', room.work));
    const feature = destinations.featured;
    if (feature && !shown.has(feature.href)) {
      const featureLabel = feature.group === 'Code' ? feature.label : (room.action || 'Explore featured work');
      card.append(link(featureLabel, feature.href, 'room-card-link'));
      shown.add(feature.href);
    }
    wall.append(card);
  }
  const groups = new Map();
  function add(group, anchor) {
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(anchor);
  }
  for (const item of destinations.all) {
    if (!shown.has(item.href)) add(item.group, link(item.label, item.href, 'room-card-link'));
  }
  if (typeof room.email === 'string' && /^[^\s@?&#]+@[^\s@?&#]+\.[a-z]{2,}$/i.test(room.email)) {
    const email = node('a', 'room-card-link', 'Business email');
    email.href = 'mailto:' + room.email;
    add('Contact', email);
  }
  for (const title of ['Business & websites', 'Code', 'Media & community', 'Contact']) {
    const anchors = groups.get(title);
    if (!anchors) continue;
    const card = node('section', 'room-card');
    const list = node('div', 'room-link-list');
    list.append(...anchors);
    card.append(node('h3', '', title), list);
    wall.append(card);
  }
  return wall;
}

function renderRoom(dialog, room, destinations, actionsForRoom, inside) {
  const nic=room.id==='colateral';
  dialog.setAttribute('aria-label',nic&&!inside?'Nic Vandewetering’s profile':room.name+' room');
  dialog.replaceChildren(chrome(dialog, inside ? 'Inside the room' : nic?'Builder profile':'Building profile'), hero(room,inside));
  const body = node('div', 'room-content');

  if(room.profile?.bio)body.append(node('p','room-story',room.profile.bio));
  if (room.story && (!nic||!room.profile?.bio)) body.append(node('p', 'room-story', room.story));
  const actions = node('div', 'room-actions');
  const shown = new Set();
  function action(item, label) {
    if (!item || shown.has(item.href)) return;
    actions.append(link(label, item.href));
    shown.add(item.href);
  }
  if (!inside) {
    if(nic){
      const [follow,status]=nicFollowButton();
      actions.append(follow);
      action(destinations.all.find(item=>item.brand==='Discord'),'Open Discord');
      actions.append(button(actionsForRoom.enterStreet?'Visit CoLateral in Street Walk →':'Go inside CoLateral →','room-enter',()=>{
        if(actionsForRoom.enterStreet && actionsForRoom.enterStreet(room)){dialog.close();return}
        renderRoom(dialog,room,destinations,actionsForRoom,true);
      }),status);
    }
    if (!nic && actionsForRoom.enterStreet) actions.append(button('Enter Street Walk →', 'room-enter', () => { dialog.close(); actionsForRoom.enterStreet(room); }));
    if (room.id === 'tribe-center') {
      const signup = node('a', 'room-enter', 'Sign up for the neighborhood');
      signup.href = '/workspace.html#member';
      actions.append(signup);
      const square=node('a','room-link','Get your square');square.href='/square';actions.append(square);
    }
    if (!nic && destinations.channel) action(destinations.channel, room.followName ? 'Follow ' + room.followName + ' on YouTube' : destinations.channel.label);
    if (!nic && destinations.business) action(destinations.business, room.business.action || destinations.business.label);
    else if (!room.work) action(destinations.featured, room.action || 'Visit website');
    if(room.square){
      actions.append(button('Visit square →','room-enter',()=>{
        const frame=node('iframe','square-door');frame.title=room.name+' entrance';
        frame.src='/square?embed=1&room='+encodeURIComponent(room.id);
        dialog.replaceChildren(chrome(dialog,room.name),frame);
        dialog.addEventListener('close',()=>frame.remove(),{once:true});
        dialog.querySelector('.room-close').focus();
      }));
    }else if(!nic) actions.append(button('Enter room →', 'room-enter', () => renderRoom(dialog, room, destinations, actionsForRoom, true)));
    if (!room.square && actionsForRoom.showWall) actions.append(button('Explore portfolio wall', 'room-link', () => { dialog.close(); actionsForRoom.showWall(room); }));
    if(room.id!=='tribe-center'){
      const vote=node('a','room-link','Vote on this tower');
      vote.href='/#p/'+encodeURIComponent(room.id);
      actions.append(vote);
    }
    body.append(actions);
  }
  body.append(businessSummary(room.businessDetails));
  body.append(roomDetails(room, destinations, shown));
  if (inside) body.append(button('← Back to exploring', 'room-back', () => dialog.close()));
  dialog.append(body);
  dialog.scrollTop = 0;
  if (dialog.open) dialog.querySelector('.room-close').focus({preventScroll: true});
}

let dialog;
export function openOverviewRoom(room, actionsForRoom = {}) {
  if (!room) return;
  if (!dialog) {
    dialog = node('dialog', 'overview-room');
    document.body.append(dialog);
  }
  dialog.setAttribute('aria-label', room.name + ' room');
  renderRoom(dialog, room, roomDestinations(room), actionsForRoom, false);
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('.room-close').focus({preventScroll: true});
}
