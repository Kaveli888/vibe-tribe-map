import {businessDetails} from './business-schema.js';
import {createRoomTiles} from './room-tiles.js';
import express from 'express';
import {registerNeighborhood} from './neighborhood.js';
import {registerCivic} from './civic.js';
import {registerAccounts} from './accounts.js';
import {createPlots} from './plots.js';
import {registerSquares} from './squares.js';
import {registerFeed} from './social.js';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';

const root = dirname(fileURLToPath(import.meta.url));
const directory = resolve(process.env.VIBE_DATA || join(root,'.room-data'));
process.umask(0o077);
mkdirSync(directory,{recursive:true,mode:0o700});
const secret = () => randomBytes(32).toString('hex');
const digest = value => createHash('sha256').update(value).digest('hex');
const publicOrigin = process.env.VIBE_PUBLIC_ORIGIN ? new URL(process.env.VIBE_PUBLIC_ORIGIN).origin : null;
if (publicOrigin && !process.env.VIBE_ADMIN_KEY) throw new Error('VIBE_ADMIN_KEY is required for public hosting');
const adminFile = join(directory,'admin.key');
if (!publicOrigin && !existsSync(adminFile)) writeFileSync(adminFile,secret()+'\n',{flag:'wx',mode:0o600});
const adminDigest = digest(publicOrigin ? process.env.VIBE_ADMIN_KEY.trim() : readFileSync(adminFile,'utf8').trim());
if (publicOrigin && process.env.VIBE_ADMIN_KEY.trim().length < 24) throw new Error('VIBE_ADMIN_KEY must contain at least 24 characters');
const artDir = join(directory,'room-art');
mkdirSync(artDir,{recursive:true,mode:0o700});
const db = new DatabaseSync(join(directory,'rooms.sqlite'));
db.exec(`PRAGMA journal_mode=WAL;
  CREATE TABLE IF NOT EXISTS members(id TEXT PRIMARY KEY, agent TEXT UNIQUE, connected TEXT);
  CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, role TEXT NOT NULL, member TEXT, expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS drafts(id TEXT PRIMARY KEY, member TEXT NOT NULL, request TEXT NOT NULL,
    data TEXT NOT NULL, created TEXT NOT NULL, slot INTEGER UNIQUE, UNIQUE(member,request));`);

// Earlier workspaces could issue an agent key only after the simulated listing step in the UI.
db.exec('BEGIN IMMEDIATE');
try {
  if(!db.prepare('PRAGMA table_info(members)').all().some(column=>column.name==='listing_active')){
    db.exec(`ALTER TABLE members ADD COLUMN listing_active INTEGER NOT NULL DEFAULT 0 CHECK(listing_active IN (0,1));
      UPDATE members SET listing_active=1 WHERE agent IS NOT NULL OR connected IS NOT NULL`);
  }
  db.exec('COMMIT');
}catch(error){db.exec('ROLLBACK');throw error}

db.exec('CREATE TABLE IF NOT EXISTS room_feedback(room TEXT PRIMARY KEY,note TEXT NOT NULL)');
db.exec('CREATE TABLE IF NOT EXISTS room_reviews(room TEXT PRIMARY KEY,data TEXT NOT NULL,png BLOB,submitted TEXT NOT NULL); CREATE TABLE IF NOT EXISTS approved_png(room TEXT PRIMARY KEY,png BLOB NOT NULL)');
const roomReview=db.prepare('SELECT data,submitted,png IS NOT NULL AS hasArt FROM room_reviews WHERE room=?');
const feedback=db.prepare('SELECT note FROM room_feedback WHERE room=?');
const text = max => z.string().trim().min(1).max(max);
const creatorLinks = z.array(z.url({protocol:/^https?$/}).max(2000))
  .max(32).optional().describe('Creator profile, code, media, and community links in display order (up to 32 HTTP or HTTPS URLs).');
const creatorHandle = text(100).regex(/^@[^\s@:/\\]+(?:@[^\s@:/\\]+)?$/u)
  .optional().describe('Public @handle displayed on the building. Omit when the owner has not supplied one.');
const fields = {name:text(64),type:text(80),owner:text(100),story:text(1200),work:text(600),
  url:z.url({protocol:/^https?$/}).max(2000), links:creatorLinks, creatorHandle,businessDetails};
const createFields = {...fields, request_id:text(100).describe('A stable identifier for this submission. Reuse it when retrying.')};
const artPath = id => join(artDir, id + '.png');
function payload(row){
  const data=JSON.parse(row.data);
  const hasArt=data.image_hash||existsSync(artPath(row.id));
  return {id:row.id,creatorId:digest('profile:'+row.member).slice(0,24),...data,created:row.created,
    status:row.slot===null?'Private draft':'Published',slot:row.slot,...(hasArt?{artUrl:'/api/room-art/'+row.id}:{})};
}
const results = data => ({content:[{type:'text',text:JSON.stringify(data)}]});
const schema = z.object(createFields).strict();
function profileError(error){
  const field=error.issues[0]?.path[0];
  if(field==='creatorHandle')return 'Use a public @handle of up to 100 characters without spaces or a URL.';
  if(field==='businessDetails')return 'Check the business details. A count needs a unit, a nonnegative whole number and a date.';
  if(field==='links')return 'Supply up to 32 creator links as full HTTP or HTTPS URLs.';
  return 'Provide request_id, name, type, owner, story, work and a valid HTTP or HTTPS URL.';
}
function createDraft(member, input, image) {
  const {request_id,...data}=input;
  if(image) data.image_hash=digest(image);
  const existing=db.prepare('SELECT * FROM drafts WHERE member=? AND request=?').get(member,request_id);
  if(existing && existing.data!==JSON.stringify(data)) throw Object.assign(new Error('This request_id already has different content. Use a new request_id.'),{status:409});
  if(existing) return payload(existing);
  const id='room-'+randomUUID();
  if(image) writeFileSync(artPath(id),image,{flag:'wx',mode:0o600});
  try {
    db.prepare('INSERT INTO drafts(id,member,request,data,created) VALUES(?,?,?,?,?)').run(id,member,request_id,JSON.stringify(data),new Date().toISOString());
  } catch(err) { if(image) unlinkSync(artPath(id)); throw err; }
  return payload(db.prepare('SELECT * FROM drafts WHERE id=?').get(id));
}
// Decode bounded, non-interlaced PNG scanlines so that an alpha channel
// is not mistaken for actual transparency. No image bytes are ever served as HTML.
function transparentPng(value) {
  if(typeof value!=='string' || !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) throw new Error('Choose a transparent PNG image.');
  const bytes=Buffer.from(value.slice(value.indexOf(',')+1),'base64');
  if(bytes.length>4*1024*1024 || bytes.length<45 || !bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) throw new Error('PNG must be under 4 MB.');
  let width,height,color,depth,interlace,offset=8,idat=[],ended=false,paletteAlpha=null;
  while(offset+12<=bytes.length) {
    const len=bytes.readUInt32BE(offset), type=bytes.toString('ascii',offset+4,offset+8), begin=offset+8, end=begin+len;
    if(end+4>bytes.length) throw new Error('The PNG is incomplete.');
    if(type==='IHDR') { if(offset!==8 || len!==13) throw new Error('Invalid PNG header.'); width=bytes.readUInt32BE(begin);height=bytes.readUInt32BE(begin+4);depth=bytes[begin+8];color=bytes[begin+9];interlace=bytes[begin+12]; }
    if(type==='tRNS') paletteAlpha=bytes.subarray(begin,end);
    if(type==='IDAT') idat.push(bytes.subarray(begin,end));
    if(type==='IEND') {ended=true;break}
    offset=end+4;
  }
  const indexed=color===3 && [1,2,4,8].includes(depth) && paletteAlpha?.length;
  const colorKey=depth===8 && ((color===2 && paletteAlpha?.length===6) || (color===0 && paletteAlpha?.length===2));
  const bpp=color===6 && depth===8?4:color===4 && depth===8?2:colorKey?(color===2?3:1):indexed?1:0;
  if(!width || !height || width>2048 || height>2048 || interlace!==0 || !bpp || !ended || !idat.length) throw new Error('Use a non-interlaced PNG with transparency, up to 2048 × 2048 pixels.');
  const stride=indexed?Math.ceil(width*depth/8):width*bpp, expected=(stride+1)*height;
  let raw; try {raw=inflateSync(Buffer.concat(idat),{maxOutputLength:expected+1})} catch {throw new Error('The PNG image could not be decoded.')}
  if(raw.length!==expected) throw new Error('The PNG image is incomplete.');
  let previous=Buffer.alloc(stride), transparent=false;
  for(let y=0;y<height;y++) {
    const filter=raw[y*(stride+1)], row=Buffer.from(raw.subarray(y*(stride+1)+1,(y+1)*(stride+1)));
    if(filter>4) throw new Error('Unsupported PNG filter.');
    for(let x=0;x<stride;x++) {
      const a=x>=bpp?row[x-bpp]:0,b=previous[x],c=x>=bpp?previous[x-bpp]:0;
      const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c),predict=pa<=pb&&pa<=pc?a:pb<=pc?b:c;
      row[x]=(row[x]+(filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):filter===4?predict:0))&255;
    }
    if(indexed) {
      for(let x=0;x<width;x++) {
        const bit=x*depth, index=(row[Math.floor(bit/8)]>>(8-depth-(bit%8)))&((1<<depth)-1);
        if(index<paletteAlpha.length && paletteAlpha[index]<255) transparent=true;
      }
    } else if(colorKey) {
      for(let x=0;x<stride;x+=bpp) {
        if(color===0 && row[x]===paletteAlpha.readUInt16BE(0)) transparent=true;
        if(color===2 && row[x]===paletteAlpha.readUInt16BE(0) && row[x+1]===paletteAlpha.readUInt16BE(2) && row[x+2]===paletteAlpha.readUInt16BE(4)) transparent=true;
      }
    } else for(let x=bpp-1;x<stride;x+=bpp) if(row[x]<255) transparent=true;
    previous=row;
  }
  if(!transparent) throw new Error('The image must contain transparent pixels.');
  return bytes;
}
function makeMcp(member) {
  const server = new McpServer({name:'vibe-tribe',version:'1.0.0'});
  server.registerTool('get_room_template',{description:'Get your member identity and the room specification.'},async()=>results({
    member,art:'Square isometric room with a visible mainframe; consistent 2:1 floor edges, upper-left lighting, and transparent background.',
    pdf:'/api/member/room-brief.pdf',fields:Object.keys(createFields),businessDetails:z.toJSONSchema(businessDetails.unwrap()),publication:'A private draft is visible to its member and the admin. Only admin approval publishes it.'
  }));
  server.registerTool('create_room_draft',{description:'Create a private workshop and profile for the connected member.',inputSchema:createFields},async input=>{
    if(!db.prepare('SELECT connected FROM members WHERE id=?').get(member)?.connected)
      return {isError:true,content:[{type:'text',text:'Initialize the MCP connection before creating a draft.'}]};
    try { return results(createDraft(member,input)); }
    catch(err) {return {isError:true,content:[{type:'text',text:err.message}]}}
  });
  server.registerTool('list_my_rooms',{description:'Review your drafts and publication status.'},async()=>results(myRooms(member)));
  return server;
}
function reviewPayload(row){
  const room=payload(row);
  const revision=room.square?db.prepare('SELECT submitted FROM square_reviews WHERE room=?').get(row.id):roomReview.get(row.id);
  const note=feedback.get(row.id)?.note;
  if(room.square)Object.assign(room,squareService.preview(row.id));
  else if(revision){
    const candidate=payload({...row,data:revision.data});
    if(revision.hasArt)candidate.artUrl='/api/room-art/'+row.id+'?preview=1';
    Object.assign(room,candidate);
  }
  room.reviewVersion=digest(JSON.stringify([room,revision?.submitted,note]));
  if(note)Object.assign(room,{status:'Changes requested',reviewNote:note});
  else if(revision)room.status='Awaiting review';
  if(room.square&&(revision||row.slot===null))
    room.reviewDue=new Date(Date.parse(revision?.submitted||row.created)+86400000).toISOString();
  return room;
}
function myRooms(member){return db.prepare('SELECT * FROM drafts WHERE member=? ORDER BY created DESC').all(member).map(reviewPayload)}
function canPreview(req,row){return row&&(session(req,'member')?.member===row.member||session(req,'admin'))}
const app=express();
app.disable('x-powered-by');
const hosts=new Set(['localhost','127.0.0.1','[::1]',...Object.values(networkInterfaces()).flat().map(addr=>addr.address)]);
if(publicOrigin) hosts.add(new URL(publicOrigin).hostname);
app.use((req,res,next)=>{
  if(!hosts.has(req.hostname)) return res.sendStatus(403);
  const origin=req.get('Origin');
  const allowedOrigin = publicOrigin || 'http://'+req.get('host');
  if(origin && origin!==allowedOrigin) return res.sendStatus(403);
  res.set('X-Content-Type-Options','nosniff');
  if(/^\/(api|mcp)/.test(req.path)) res.set('Cache-Control','no-store');
  next();
});
app.use(express.json({limit:'6mb'}));
const plots=createPlots(db), tiles=createRoomTiles(db);
app.get('/api/plots',(req,res)=>res.json(plots.list()));
const people=new Map();
app.post('/api/presence',(req,res)=>{
  const member=session(req,'member')?.member;
  const handle=member&&db.prepare('SELECT handle FROM accounts WHERE member=?').get(member)?.handle;
  const {x,z}=req.body??{},now=Date.now();
  for(const [id,person] of people)if(now-person.seen>11000)people.delete(id);
  if(handle&&Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=150&&Math.abs(z)<=150){
    people.set(member,{handle,x,z,seen:now});
  }
  res.json([...people.entries()].filter(([id])=>id!==member).slice(0,24).map(([,person])=>({
    handle:person.handle,x:person.x,z:person.z
  })));
});
app.get('/api/rooms',(req,res)=>res.json(db.prepare('SELECT * FROM drafts WHERE slot IS NOT NULL ORDER BY slot').all().map(payload)));
const loopback = req => ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
app.use(['/mcp','/api/member','/api/admin','/api/agent'],(req,res,next)=>publicOrigin || loopback(req)?next():res.status(403).json({error:'Use localhost on the host Mac for the private workspace.'}));
function session(req,role){
  const cookie=req.headers.cookie?.split('; ').find(item=>item.startsWith('vibe_'+role+'='))?.split('=')[1];
  return cookie && db.prepare('SELECT * FROM sessions WHERE token=? AND role=? AND expires>?').get(digest(cookie),role,Date.now());
}
function signIn(res,role,member=null){
  const token=secret(),ttl=role==='admin'?8*3600000:30*86400000;
  db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(digest(token),role,member,Date.now()+ttl);
  res.cookie('vibe_'+role,token,{httpOnly:true,sameSite:'strict',secure:Boolean(publicOrigin && publicOrigin.startsWith('https:')),path:'/api',maxAge:ttl});
}
// Refresh old narrow-path cookies so private artwork can authenticate at /api/room-art.
app.use(['/api/member','/api/admin'],(req,res,next)=>{
  // Express trims the mount prefix in req.path; originalUrl retains it.
  const actualRole=req.originalUrl.startsWith('/api/admin')?'admin':'member';
  const token=req.headers.cookie?.split('; ').find(item=>item.startsWith('vibe_'+actualRole+'='))?.split('=')[1];
  if(token && session(req,actualRole)) {
    res.cookie('vibe_'+actualRole,token,{httpOnly:true,sameSite:'strict',secure:Boolean(publicOrigin && publicOrigin.startsWith('https:')),path:'/api',maxAge:actualRole==='admin'?8*3600000:30*86400000});
    res.clearCookie('vibe_'+actualRole,{path:'/api/'+actualRole});
  }
  next();
});
app.post('/api/member/start',(req,res)=>{
  if(!session(req,'member')){
    const id=randomUUID();db.prepare('INSERT INTO members(id) VALUES(?)').run(id);signIn(res,'member',id);
  }
  res.json({ok:true});
});
app.get('/api/member',(req,res)=>{
  const s=session(req,'member');if(!s)return res.status(401).json({error:'Start a member workspace.'});
  const member=db.prepare(`SELECT m.connected,m.agent IS NOT NULL AS hasKey,m.listing_active,a.handle
    FROM members m LEFT JOIN accounts a ON a.member=m.id WHERE m.id=?`).get(s.member);
  res.json({connected:member.connected,hasKey:Boolean(member.hasKey),handle:member.handle,
    listingActive:Boolean(member.listing_active),rooms:myRooms(s.member)});
});
app.post('/api/member/listing',(req,res)=>{
  const member=session(req,'member')?.member;
  const account=member&&db.prepare('SELECT handle FROM accounts WHERE member=?').get(member);
  if(!account)return res.status(401).json({error:'Sign in to your creator account to save your listing.'});
  if(req.body?.handle!==undefined && req.body.handle!==account.handle)
    return res.status(409).json({error:'The signed-in account changed. Check the handle and try again.'});
  db.prepare('UPDATE members SET listing_active=1 WHERE id=?').run(member);
  res.json({handle:account.handle,listingActive:true});
});
app.post('/api/member/key',(req,res)=>{
  const s=session(req,'member');if(!s)return res.sendStatus(401);
  const token=secret();
  const updated=db.prepare('UPDATE members SET agent=?, connected=NULL WHERE id=? AND listing_active=1').run(digest(token),s.member);
  if(!updated.changes)return res.status(403).json({error:'Activate your simulated listing first.'});
  res.json({token});
});

function bearerMember(req) {
  const auth=req.get('authorization')||'';
  return auth.startsWith('Bearer ') && db.prepare('SELECT id FROM members WHERE agent=?').get(digest(auth.slice(7)));
}
app.get('/api/member/room-brief.pdf',(req,res)=>{
  const member=req.get('authorization')?bearerMember(req)?.id:session(req,'member')?.member;
  if(!member)return res.sendStatus(401);
  if(!db.prepare('SELECT connected FROM members WHERE id=?').get(member)?.connected)
    return res.status(403).json({error:'Connect an MCP agent or API key to unlock the PDF.'});
  res.set('Cache-Control','private, no-store').download(join(root,'resources','room-brief.pdf'));
});
app.get('/api/agent/template',(req,res)=>{
  const member=bearerMember(req);if(!member)return res.status(401).json({error:'A member API key is required.'});
  db.prepare('UPDATE members SET connected=? WHERE id=?').run(new Date().toISOString(),member.id);
  res.json({fields:Object.keys(createFields),businessDetails:z.toJSONSchema(businessDetails.unwrap()),art:'Square isometric room with a visible mainframe; consistent 2:1 floor edges, upper-left lighting, and transparent background.',pdf:'/api/member/room-brief.pdf',create:'/api/agent/rooms'});
});
app.post('/api/agent/rooms',(req,res)=>{
  const member=bearerMember(req);if(!member)return res.status(401).json({error:'A member API key is required.'});
  const parsed=schema.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:profileError(parsed.error)});
  try {
    const draft=createDraft(member.id,parsed.data);
    db.prepare('UPDATE members SET connected=? WHERE id=?').run(new Date().toISOString(),member.id);
    res.json(draft);
  } catch(err){res.status(err.status||500).json({error:err.status?err.message:'Could not create draft.'})}
});
app.post(['/api/member/upload','/api/member/drafts'],(req,res)=>{
  const s=session(req,'member');if(!s)return res.status(401).json({error:'Start a member workspace.'});
  if(!db.prepare('SELECT connected FROM members WHERE id=?').get(s.member)?.connected)return res.status(403).json({error:'Connect an MCP agent or API key first.'});
  const {png,...input}=req.body||{};
  const parsed=schema.safeParse(input);if(!parsed.success)return res.status(400).json({error:profileError(parsed.error)});
  let image;
  if(req.path.endsWith('/upload')) {
    try { image=transparentPng(png); }
    catch(err) { return res.status(400).json({error:err.message}); }
  }
  try {res.json(createDraft(s.member,parsed.data,image))} catch(err){res.status(err.status||500).json({error:err.status?err.message:'Could not create draft.'})}
});
app.get('/api/room-art/:id',(req,res)=>{
  const id=req.params.id;
  if(!/^room-[0-9a-f-]{36}$/.test(id))return res.sendStatus(404);
  const row=db.prepare('SELECT member,slot FROM drafts WHERE id=?').get(id);
  const preview=req.query.preview==='1';
  if(!row || ((preview||row.slot===null)&&!canPreview(req,row)))return res.sendStatus(404);
  const staged=preview&&db.prepare('SELECT png FROM room_reviews WHERE room=?').get(id);
  const image=staged?.png??db.prepare('SELECT png FROM approved_png WHERE room=?').get(id)?.png;
  res.type('png').set('Cache-Control','private, no-store');
  if(image)return res.send(Buffer.from(image));
  if(!existsSync(artPath(id)))return res.sendStatus(404);
  res.sendFile(artPath(id));
});
app.get('/api/member/preview/:id',(req,res)=>{
  const row=db.prepare('SELECT * FROM drafts WHERE id=?').get(req.params.id);
  if(!canPreview(req,row))return res.sendStatus(404);
  res.json(reviewPayload(row));
});
app.post('/mcp',async(req,res)=>{
  const member=bearerMember(req);
  if(!member)return res.status(401).set('WWW-Authenticate','Bearer').json({error:'A member agent key is required.'});
  const server=makeMcp(member.id);
  const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
  if(req.body?.method==='initialize'){
    const send=transport.send.bind(transport);
    transport.send=(message,options)=>{
      if(message.id===req.body.id && message.result?.protocolVersion)
        db.prepare('UPDATE members SET connected=? WHERE id=? AND agent=?').run(new Date().toISOString(),member.id,digest(req.get('authorization').slice(7)));
      return send(message,options);
    };
  }
  res.once('close',()=>{server.close().catch(()=>{})});
  await server.connect(transport);
  await transport.handleRequest(req,res,req.body);
});
app.all('/mcp',(req,res)=>res.set('Allow','POST').sendStatus(405));
app.post('/api/admin/login',(req,res)=>{
  if(typeof req.body?.key!=='string' || digest(req.body.key.trim())!==adminDigest)return res.status(401).json({error:'Incorrect admin key.'});
  signIn(res,'admin');res.json({ok:true});
});
app.use('/api/admin',(req,res,next)=>session(req,'admin')?next():res.status(401).json({error:'Admin sign-in required.'}));
app.get('/api/admin/queue',(req,res)=>res.json(db.prepare(`
  SELECT d.* FROM drafts d LEFT JOIN square_reviews s ON s.room=d.id LEFT JOIN room_reviews r ON r.room=d.id
  WHERE (d.slot IS NULL OR s.room IS NOT NULL OR r.room IS NOT NULL) AND NOT EXISTS (SELECT 1 FROM room_feedback WHERE room=d.id)
  ORDER BY COALESCE(r.submitted,s.submitted,d.created)
`).all().map(reviewPayload)));
app.use(['/api/admin/approve/:id','/api/admin/return/:id'],(req,res,next)=>{
  if(req.body?.reviewVersion){
    const row=db.prepare('SELECT * FROM drafts WHERE id=?').get(req.params.id);
    if(!row||reviewPayload(row).reviewVersion!==req.body.reviewVersion)return res.status(409).json({error:'The creator updated this room. Review the latest preview.'});
  }
  next();
});
app.post('/api/admin/return/:id',(req,res)=>{
  const id=req.params.id, note=text(1200).safeParse(req.body?.note);
  if(!note.success)return res.status(400).json({error:'Write a review note of up to 1,200 characters.'});
  const pending=db.prepare('SELECT 1 FROM drafts WHERE id=? AND (slot IS NULL OR EXISTS(SELECT 1 FROM square_reviews WHERE room=id) OR EXISTS(SELECT 1 FROM room_reviews WHERE room=id))').get(id);
  if(!pending || feedback.get(id))return res.status(409).json({error:'This room is no longer awaiting review.'});
  db.prepare('INSERT INTO room_feedback VALUES(?,?)').run(id,note.data);
  res.json({ok:true});
});
app.post('/api/member/resubmit/:id',(req,res)=>{
  const owner=session(req,'member')?.member;
  if(!owner)return res.sendStatus(401);
  const row=db.prepare('SELECT * FROM drafts WHERE id=? AND member=?').get(req.params.id,owner);
  if(!row)return res.sendStatus(404);
  if(JSON.parse(row.data).square)return res.status(409).json({error:'This room cannot be revised here.'});
  const {png,...input}=req.body||{};
  const parsed=z.object(fields).strict().safeParse(input);
  if(!parsed.success)return res.status(400).json({error:profileError(parsed.error)});
  const data=parsed.data;
  let image=null;
  if(png!==undefined){
    try{image=transparentPng(png)}catch(err){return res.status(400).json({error:err.message})}
    data.image_hash=digest(image);
  }else{
    const previous=roomReview.get(row.id);
    const hash=JSON.parse(previous?.data??row.data).image_hash;
    if(hash)data.image_hash=hash;
  }
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`INSERT INTO room_reviews VALUES(?,?,?,?) ON CONFLICT(room) DO UPDATE SET
      data=excluded.data, png=COALESCE(excluded.png,room_reviews.png), submitted=excluded.submitted`).run(row.id,JSON.stringify(data),image,new Date().toISOString());
    db.prepare('DELETE FROM room_feedback WHERE room=?').run(row.id);
    db.exec('COMMIT');
  } catch(err){db.exec('ROLLBACK');throw err}
  res.json({id:row.id,name:data.name});
});
app.post('/api/admin/approve/:id',(req,res)=>{
  if(feedback.get(req.params.id))return res.status(409).json({error:'Waiting for the creator to resubmit.'});
  db.exec('BEGIN IMMEDIATE');
  let row;
  try {
    row=db.prepare('SELECT * FROM drafts WHERE id=?').get(req.params.id);
    if(row?.slot===null){
      const isSquare=Boolean(db.prepare('SELECT 1 FROM squares WHERE room=?').get(row.id));
      tiles.attach(row.id);
      row.slot=plots.approvalSlot(row.id,isSquare);
      db.prepare('UPDATE drafts SET slot=? WHERE id=?').run(row.slot,row.id);
    }
    if(row){
      if(JSON.parse(row.data).square && db.prepare('SELECT 1 FROM square_reviews WHERE room=?').get(row.id))squareService.approve(row.id);
      const revision=db.prepare('SELECT data,png FROM room_reviews WHERE room=?').get(row.id);
      if(revision){
        db.prepare('UPDATE drafts SET data=? WHERE id=?').run(revision.data,row.id);
        if(revision.png)db.prepare('INSERT OR REPLACE INTO approved_png VALUES(?,?)').run(row.id,revision.png);
        db.prepare('DELETE FROM room_reviews WHERE room=?').run(row.id);
      }
      row=db.prepare('SELECT * FROM drafts WHERE id=?').get(row.id);
    }
    db.exec('COMMIT');
  }catch(error){db.exec('ROLLBACK');throw error}
  if(!row)return res.sendStatus(404);
  res.json(payload(row));
});
app.post('/api/admin/logout',(req,res)=>{
  db.prepare('DELETE FROM sessions WHERE token=?').run(session(req,'admin').token);
  res.clearCookie('vibe_admin',{path:'/api'}).json({ok:true});
});
registerFeed(app,db,session);
registerAccounts(app,db,session,signIn);
const squareService=registerSquares(app,db,session,plots,tiles);
registerCivic(app,db);
registerNeighborhood(app,db,plots,session,payload,tiles);
app.get('/blockchain',(req,res)=>res.sendFile(join(root,'blockchain.html')));
app.get('/registration',(req,res)=>res.sendFile(join(root,'registration.html')));
app.get(['/meetings','/exchange'],(req,res)=>{
  res.redirect('/feed?venue='+(req.path==='/meetings'?'meetings':'exchange'));
});
app.get('/square',(req,res)=>res.sendFile(join(root,'square.html')));
app.get('/feed',(req,res)=>res.sendFile(join(root,'feed.html')));
app.use('/three',express.static(join(root,'node_modules/three/build'),{index:false}));
app.use('/assets',express.static(join(root,'assets'),{index:false}));
for(const file of ['index.html','styles.css','map.js','workspace.html','workspace.js','city.html','city.js','city.css','city-art.js'])
  app.get('/'+file,(req,res)=>res.sendFile(join(root,file)));
app.get('/',(req,res)=>res.sendFile(join(root,'index.html')));
app.use((err,req,res,next)=>{if(res.headersSent)return next(err);res.status(err.status||500).json({error:err.status===400?'Invalid request.':'Request could not be completed.'})});
const listener=app.listen(Number(process.env.PORT||4173),process.env.VIBE_BIND||'0.0.0.0',()=>console.log('Vibe Tribe listening on port '+listener.address().port));
