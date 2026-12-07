export const starterRooms = [
  {
    id: 'tribe-center', name: 'Vibe Tribe Center', type: 'Community plaza', icon: '∩',
    accent: '#815816', wash: '#f6eacb', x: 270, y: -5, size: 460, kiosk: [50,73],
    business: {name:'Dollar Vibe Club',url:'https://dollarvibeclub.com/',action:'Join Dollar Vibe Club'},
    owner: 'Vibe Tribe', story: 'The neighborhood starts under the gold arch. From the plaza, follow the coral path to the recording studio or the teal path to the software workshop.',
    work: 'Meet the builders at DollarVibeClub, the community behind the neighborhood.',
    url: 'https://dollarvibeclub.com/', action: 'Visit the community ↗', next: 'tommyyipxyz'
  },
  {
    id: 'tommyyipxyz', name: 'TOMMYYIPXYZ', type: 'Tommy’s livestream studio', icon: '▷',
    accent: '#a3384c', wash: '#fae3df', x: 27, y: 145, size: 375, kiosk: [73,72],
    business: {name:'Dollar Vibe Club',url:'https://dollarvibeclub.com/',action:'Join Dollar Vibe Club'},
    businessDetails:{audience:'People building their first apps with AI',location:'Belgium',metric:{kind:'subscribers',count:305000,asOf:'2026-12-03'}},
    followName:'Tommy', owner: 'Tommy · Belgium', creatorHandle:'@TOMMYYIPXYZ', story: 'Tommy builds apps with AI live on YouTube. From the first prompt to a working app, viewers see the fixes, experiments, and decisions along the way.',
    work: 'Watch a live build or choose a replay to follow a project from idea to demo.',
    url: 'https://www.youtube.com/@TOMMYYIPXYZ/streams', action: 'Watch the builds ↗',
    links: ['https://www.youtube.com/@TOMMYYIPXYZ', 'https://dollarvibeclub.com/', 'https://github.com/Tommyyipxyz', 'https://www.fiverr.com/tommyyipxyz', 'https://x.com/tommyyipxyz'],
    contact: 'https://www.youtube.com/@TOMMYYIPXYZ/about', contactText: 'Channel & contact ↗', next: 'colateral'
  },
  {
    id: 'colateral', name: 'CoLateral', type: 'AI tools workshop', icon: '⌘',
    accent: '#1a725d', wash: '#dcefe5', x: 602, y: 145, size: 375, kiosk: [65,75],
    business: {name:'CoLateral',url:'https://colateralai.com/',action:'Explore CoLateral'},
    businessDetails:{audience:'Builders using AI tools',problem:'Project notes, files and chats get scattered across tools.',location:'Ontario, Canada',price:'CA$139 one-time license',metric:{kind:'sales',count:10,asOf:'2026-12-03'}},
    followName:'Nic', owner: 'Nic Vandewetering · Ontario, Canada', creatorHandle:'@nicvandewetering', story: 'Nic builds a shared canvas for AI-built tools. He develops it live with viewers at the workbench, bringing ideas, files, and experiments into one workspace.',
    work: 'Explore the CoLateral marketplace to see the tools available for the canvas.',
    url: 'https://colateralai.com/marketplace', action: 'Explore the tools ↗',
    links: ['https://www.youtube.com/@nicvandewetering', 'https://colateralai.com/', 'https://colateralai.com/download', 'https://www.instagram.com/nic_vandewetering/', 'https://x.com/nvandewetering', 'https://www.threads.net/@nic_vandewetering', 'https://www.tiktok.com/@nicvandewetering', 'https://discord.gg/xT5BcZCzr', 'https://www.linkedin.com/in/nic-vandewetering-55358a1a5'],
    contact: 'https://colateralai.com/about', contactText: 'Meet Nic ↗', next: 'tommyyipxyz'
  }
];
export function publishedLayout(data) {
  // Plots 1 and 2 are reserved for the source-defined creator rooms. The
  // existing published slot 0 keeps its address; later slots skip them.
  let ring=1, step=data.featuredPlot ?? (data.slot>=1?data.slot+2:data.slot);
  while(step>=8*ring){step-=8*ring;ring++}
  // Place the creator studios on opposite sides of the first plaza.
  if(ring===1){if(step===1)step=7;else if(step===7)step=1}
  let gx=0,gz=ring;
  for(const [dx,dz,length] of [[1,0,ring],[0,-1,2*ring],[-1,0,2*ring],[0,1,2*ring],[1,0,ring]]){
    const advance=Math.min(step,length);gx+=dx*advance;gz+=dz*advance;step-=advance;
  }
  let cx=500+gx*550,cy=320+gz*485;
  if(data.featuredPlot===1){cx=-155;cy=500}
  if(data.featuredPlot===2){cx=1155;cy=500}
  const parentX=cx-Math.sign(gx)*550,parentY=cy-Math.sign(gz)*485;
  const isStudio = data.featuredPlot != null || (!data.square && data.name === 'B2G Pomodoro');
  const size = isStudio ? 390 : 280;
  const studioArt = { 'yiplabs':'district-web', 'hey-quad':'district-voice' };
  const room={...data,x:cx-size/2,y:cy-size/2,size,plotX:gx*32,plotZ:gz*34,kiosk:[78,73],art:data.storefront || studioArt[data.id] || (data.name==='B2G Pomodoro'?'district-focus':'workshop'),
    accent:'#454776',wash:'#e9e8fa',icon:'⌂',next:'tribe-center',action:data.action||'View featured work ↗'};
  return {room,path:isStudio ? null : 'M '+parentX+' '+parentY+' L '+cx+' '+cy};
}
// An editorial room for the creator, not a claimed member account.
export const featuredRooms = [{
  id:'hey-quad',featuredPlot:1,name:'Hey Quad',type:'Business phones and AI receptionist',
  business:{name:'Hey Quad',url:'https://heyquad.com/',action:'Visit Hey Quad'},
  followName:'Quad',owner:'Quad H',creatorHandle:'@HardHeadHackerHead',story:'Quad H builds and shares projects in public. Hey Quad is his business for business phones with an AI receptionist.',
  work:'Explore Hey Quad’s business phones and AI receptionist. Find Quad’s project builds at Quad’s Lab below.',
  url:'https://heyquad.com/',action:'Visit Hey Quad ↗',
  links:['https://www.youtube.com/@HardHeadHackerHead','https://quadslab.io/','https://github.com/HardHeadHackerHead','https://discord.gg/FRAmBMjyr4']
},{
  id:'yiplabs',featuredPlot:2,name:'YipLabs.be',type:'Custom WordPress websites',
  business:{name:'YipLabs.be',url:'https://yiplabs.be/',action:'Visit YipLabs.be'},
  followName:'Hunter',owner:'Hunter',creatorHandle:'@HUNTERYIPLABS',story:'Hunter builds websites for clients and shares his freelance web business and AI-assisted projects in public.',
  work:'Explore Hunter’s custom WordPress work at YipLabs.be. His Fiverr profile is also linked below.',
  url:'https://yiplabs.be/',action:'Visit YipLabs.be ↗',
  email:'mail.yiplabs@gmail.com',
  links:['https://www.youtube.com/@HUNTERYIPLABS','https://www.youtube.com/@HUNTERYIPLABS/shorts','https://www.fiverr.com/hunteryip','https://dollarvibeclub.com/']
}];

// Artwork from the creators' public YouTube channels, separate from building art.
const channelCreators=[
  ['tommyyipxyz','tommy','Tommy','Belgium','Tommy shares his live builds on YouTube and brings builders together through Dollar Vibe Club.'],
  ['colateral','nic','Nic Vandewetering','Ontario, Canada','Nic builds CoLateral in public. On his channel he shares product decisions, mistakes, and how he works with AI coding agents.'],
  ['hey-quad','quad','Quad H','','Quad shares live coding sessions and automation projects in Quad’s Lab, including what worked and what went wrong.'],
  ['yiplabs','hunter','Hunter','Belgium','Hunter builds websites for freelance clients and documents how he finds projects, works with AI tools, and grows his business.']
];
for(const [id,asset,displayName,location,bio] of channelCreators){
  const room=[...starterRooms,...featuredRooms].find(r=>r.id===id);
  Object.assign(room,{creatorId:'featured-'+asset,profile:{displayName,location,bio},
    avatarUrl:'/assets/'+asset+'-channel-avatar.webp',bannerUrl:'/assets/'+asset+'-channel-banner.webp'});
}
