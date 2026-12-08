import {businessDetails} from './business-schema.js';
import {isDeepStrictEqual} from 'node:util';
import {createHash,randomUUID} from 'node:crypto';
import {channelPath,channelArt,isChannelImage} from './channel-art.js';
import {z} from 'zod';

const webUrl=z.url({protocol:/^https?$/}).max(2000);
const github=z.union([z.literal(''),webUrl.refine(value=>{
  if(!URL.canParse(value))return false;
  const url=new URL(value);
  return ['github.com','www.github.com'].includes(url.hostname) && url.pathname.split('/').some(Boolean) && !url.username && !url.password;
})]);
const personal=z.object({
  displayName:z.string().trim().max(100),bio:z.string().trim().max(1200),
  location:z.string().trim().max(100),github,discord:z.union([z.literal(''),webUrl]).optional(),youtube:z.union([z.literal(''),webUrl.refine(value=>Boolean(channelPath(value)))]).optional()
}).strict();
const design = z.object({
  businessDetails,featuredWork:z.string().trim().max(600).optional(),
  plot:z.number().int().positive().optional(),
  building:z.object({shape:z.enum(['block','setback','spire']),floors:z.number().int().min(1),color:z.string().regex(/^#[a-f0-9]{6}$/i)}).strict().nullable().optional(),
  profile:personal.optional(),
  media:z.array(z.object({label:z.string().trim().max(80),url:webUrl}).strict()).max(32).optional(),
  avatar:z.string().max(4000000).nullable().optional(),
  banner:z.string().max(4000000).nullable().optional(),
  business:z.string().trim().min(1).max(64), sign:z.enum(['handle','business']),
  storefront:z.enum(['jade-workshop','skylight-gallery','coral-studio']),
  interior:z.enum(['workshop','studio','hall']), access:z.enum(['public','followers','friends','invited']),
  overviewCode:z.string().max(32000), streetCode:z.string().max(64000),
  description:z.string().trim().max(600), website:z.union([z.literal(''),z.url({protocol:/^https?$/}).max(2000)]),
  invites:z.array(z.string().regex(/^[a-z0-9_]{2,24}$/i)).max(100)
}).strict();

export function registerSquares(app,db,session,plots,tiles) {
  db.exec('CREATE TABLE IF NOT EXISTS squares(member TEXT PRIMARY KEY, room TEXT NOT NULL UNIQUE, design TEXT NOT NULL)');
  db.exec('CREATE TABLE IF NOT EXISTS square_banners(room TEXT PRIMARY KEY, jpeg BLOB NOT NULL)');
  db.exec('CREATE TABLE IF NOT EXISTS square_avatars(room TEXT PRIMARY KEY, jpeg BLOB NOT NULL)');
  db.exec('CREATE TABLE IF NOT EXISTS square_reviews(room TEXT PRIMARY KEY, design TEXT NOT NULL, submitted TEXT NOT NULL)');
  db.exec('CREATE TABLE IF NOT EXISTS square_review_images(room TEXT NOT NULL, kind TEXT NOT NULL, jpeg BLOB NOT NULL, PRIMARY KEY(room,kind))');
  const pending=db.prepare('SELECT design,submitted FROM square_reviews WHERE room=?');
  const writeReview=db.prepare('INSERT INTO square_reviews VALUES(?,?,?) ON CONFLICT(room) DO UPDATE SET design=excluded.design,submitted=excluded.submitted');
  const reviewKeys=['building','storefront','overviewCode','streetCode','interior'];
  const reviewFields=d=>Object.fromEntries(reviewKeys.map(key=>[key,d[key]]));
  const reviewDue=date=>new Date(Date.parse(date)+86400000).toISOString();
  const images={banner:'square_banners',avatar:'square_avatars'};
  const byRoom=db.prepare('SELECT s.*,d.slot,d.created,c.handle FROM squares s JOIN drafts d ON d.id=s.room JOIN feed_creators c ON c.member=s.member WHERE s.room=?');
  const mine=db.prepare('SELECT room FROM squares WHERE member=?');
  const creator=db.prepare('SELECT handle FROM feed_creators WHERE member=?');
  const follows=db.prepare('SELECT 1 FROM feed_follows WHERE follower=? AND creator=?');
  const member=req=>session(req,'member')?.member||'';
  const card=(row,d)=>({
    name:d.business,type:'Member square',owner:d.profile?.displayName||'@'+row.handle,creatorHandle:'@'+row.handle,
    story:d.description,work:d.featuredWork||'',businessDetails:d.businessDetails,url:d.website, square:true, signText:d.sign==='business'?d.business:'@'+row.handle,
    profile:d.profile, media:d.media||[], bannerUrl:d.bannerUrl,avatarUrl:d.avatarUrl,
    links:[...new Set([d.profile?.youtube,d.profile?.discord,d.profile?.github,...(d.media||[]).map(item=>item.url)].filter(Boolean))],
    storefront:d.storefront, building:d.building||undefined, customExterior:Boolean(d.overviewCode), access:d.access
  });
  function candidate(row) {
    const revision=pending.get(row.room);
    return {...JSON.parse(row.design),...(revision?JSON.parse(revision.design):{})};
  }
  function previewDesign(row) {
    const d=candidate(row);
    for(const kind of Object.keys(images)){
      const key=kind+'Url';
      if(d[key]?.startsWith('/api/squares/'))d[key]+=(d[key].includes('?')?'&':'?')+'preview=1';
    }
    return d;
  }
  const version=d=>createHash('sha256').update(JSON.stringify(d)).digest('hex');
  function publish(row,d) {
    for(const [kind,table] of Object.entries(images)){
      const image=db.prepare('SELECT jpeg FROM square_review_images WHERE room=? AND kind=?').get(row.room,kind);
      if(image)db.prepare('INSERT OR REPLACE INTO '+table+' VALUES(?,?)').run(row.room,image.jpeg);
      else if(!d[kind+'Url']?.startsWith('/api/squares/'))db.prepare('DELETE FROM '+table+' WHERE room=?').run(row.room);
    }
    db.prepare('UPDATE squares SET design=? WHERE room=?').run(JSON.stringify(d),row.room);
    db.prepare('UPDATE drafts SET data=? WHERE id=?').run(JSON.stringify(card(row,d)),row.room);
    db.prepare('DELETE FROM square_review_images WHERE room=?').run(row.room);
    db.prepare('DELETE FROM square_reviews WHERE room=?').run(row.room);
  }
  function readable(req) {
    const row=byRoom.get(req.params.id);
    if(row && (row.slot===null || req.query.preview==='1') && member(req)!==row.member && !session(req,'admin'))return null;
    return row;
  }
  app.get('/api/member/square',(req,res)=>{
    const owner=member(req);
    if(!owner)return res.sendStatus(401);
    const row=byRoom.get(mine.get(owner)?.room||'');
    const review=row&&pending.get(row.room);
    res.json({handle:creator.get(owner)?.handle, square:row?{
      reviewNote:db.prepare('SELECT note FROM room_feedback WHERE room=?').get(row.room)?.note,id:row.room,slot:row.slot,plot:row.slot??plots.claimFor(row.room),...previewDesign(row),reviewDue:review||row.slot===null?reviewDue(review?.submitted??row.created):null
    }:null});
  });
  app.post('/api/member/square/channel-art',async(req,res)=>{
    if(!member(req))return res.sendStatus(401);
    const path=channelPath(req.body?.channel);
    if(!path)return res.status(400).json({error:'Use a YouTube @handle or channel URL.'});
    try{res.json(await channelArt(path))}catch{res.status(502).json({error:'YouTube could not supply the channel artwork. Try again or upload your images.'})}
  });
  app.put('/api/member/square',(req,res)=>{
    const owner=member(req);
    if(!owner)return res.sendStatus(401);
    const handle=creator.get(owner)?.handle;
    if(!handle)return res.status(403).json({error:'Choose your neighborhood handle first.'});
    const parsed=design.safeParse(req.body);
    if(!parsed.success){
      const key=parsed.error.issues[0]?.path[0];
      const errors={profile:'Check your profile fields and use a GitHub profile or repository URL.',media:'Add up to 32 media links using full HTTP or HTTPS addresses.',banner:'Choose a smaller banner image.'};
      return res.status(400).json({error:errors[key]||'Check the design fields, website address and invited handles.'});
    }
    const {banner,avatar,plot,...d}=parsed.data;
    const uploads={banner,avatar};
    for(const [kind,value] of Object.entries(uploads)){
      if(typeof value!=='string'||isChannelImage(value))continue;
      if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value))return res.status(400).json({error:'Choose the '+kind+' image again.'});
      const bytes=Buffer.from(value.slice(23),'base64');
      if(bytes.length<4 || bytes.readUIntBE(0,3)!==0xffd8ff || bytes.readUInt16BE(bytes.length-2)!==0xffd9)
        return res.status(400).json({error:'The '+kind+' image could not be read.'});
      uploads[kind]=bytes;
    }
    d.invites=[...new Set(d.invites.map(h=>h.toLowerCase()))];
    for(const h of d.invites){
      if(!db.prepare('SELECT 1 FROM feed_creators WHERE handle=?').get(h))return res.status(400).json({error:'No neighborhood member has the handle @'+h+'.'});
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      const existing=mine.get(owner),id=existing?.room||'room-'+randomUUID();
      const row=existing?byRoom.get(id):null;
      const prior=row?JSON.parse(row.design):{};
      const review=existing&&pending.get(id);
      const currentDesign=review?{...prior,...JSON.parse(review.design)}:prior;
      const held=row?.slot??plots.claimFor(id);
      const address=held??plots.claim(id,plot);
      if(address===null || (held!==null && plot!==undefined && plot!==held)){
        db.exec('ROLLBACK');
        return res.status(409).json({error:held!==null?'This square already has a fixed address.':
          plot===undefined?'Every plot is reserved right now. Check back after the next approvals.':
          'That plot is already taken. Choose another open square.'});
      }
      if(d.building===undefined)d.building=currentDesign.building;
      d.businessDetails??=currentDesign.businessDetails;
      d.featuredWork??=currentDesign.featuredWork;
      d.media??=currentDesign.media||[];
      d.profile??=currentDesign.profile;
      for(const [kind,value] of Object.entries(uploads)){
        const column=kind+'Url',table=images[kind];
        d[column]=currentDesign[column];
        if(value===undefined)continue;
        const staged=row?.slot!=null;
        db.prepare('DELETE FROM square_review_images WHERE room=? AND kind=?').run(id,kind);
        if(Buffer.isBuffer(value)){
          if(staged)db.prepare('INSERT INTO square_review_images VALUES(?,?,?)').run(id,kind,value);
          else db.prepare('INSERT OR REPLACE INTO '+table+' VALUES(?,?)').run(id,value);
          const hash=createHash('sha256').update(value).digest('hex');
          d[column]='/api/squares/'+id+'/'+kind+'?v='+hash;
        }else{
          if(!staged)db.prepare('DELETE FROM '+table+' WHERE room=?').run(id);
          d[column]=value;
        }
      }
      const serialized=JSON.stringify(d);
      if(row?.slot!=null){
        if(!isDeepStrictEqual(JSON.parse(serialized),prior))writeReview.run(id,serialized,new Date().toISOString());
        else {
          db.prepare('DELETE FROM square_reviews WHERE room=?').run(id);
          db.prepare('DELETE FROM square_review_images WHERE room=?').run(id);
        }
      }else{
        const publicCard=JSON.stringify(card({handle},d));
        if(!row){
          db.prepare('INSERT INTO drafts(id,member,request,data,created) VALUES(?,?,?,?,?)').run(id,owner,'square-'+id,publicCard,new Date().toISOString());
          db.prepare('INSERT INTO squares VALUES(?,?,?)').run(owner,id,serialized);
        }else{
          db.prepare('UPDATE squares SET design=? WHERE member=?').run(serialized,owner);
          db.prepare('UPDATE drafts SET data=? WHERE id=?').run(publicCard,id);
        }
      }
      db.prepare('DELETE FROM room_feedback WHERE room=?').run(id);
      db.exec('COMMIT');
      const updated=byRoom.get(id),due=pending.get(id)?.submitted??(updated.slot===null?updated.created:null);
      res.json({id,slot:updated.slot,plot:address,reviewDue:due?reviewDue(due):null});
    }catch(error){db.exec('ROLLBACK');throw error}
  });
  app.get('/api/admin/edit-square/:id',(req,res)=>{
    const row=byRoom.get(req.params.id);if(!row)return res.sendStatus(404);
    const draft=candidate(row);
    const {business,description,website,building,storefront,interior,overviewCode,streetCode}=draft;
    res.json({business,description,website,building,storefront,interior,overviewCode,streetCode,reviewVersion:version(draft)});
  });
  app.put('/api/admin/edit-square/:id',(req,res)=>{
    const row=byRoom.get(req.params.id);if(!row)return res.sendStatus(404);
    const prior=candidate(row);
    if(req.body?.reviewVersion && req.body.reviewVersion!==version(prior))return res.status(409).json({error:'This square has changed. Select it again to review the latest version.'});
    const {business,description,website,building,storefront,interior,overviewCode,streetCode}=req.body??{};
    const {bannerUrl,avatarUrl,...saved}=prior;
    const edit=design.safeParse({...saved,business,description,website,building,storefront,interior,overviewCode,streetCode});
    if(!edit.success)return res.status(400).json({error:'Check the building details and code lengths.'});
    const next={...prior,...edit.data};
    db.exec('BEGIN IMMEDIATE');
    try{
      const slot=row.slot??plots.approvalSlot(row.room);
      tiles.place(row.room,slot);
      publish(row,next);
      db.prepare('UPDATE drafts SET slot=? WHERE id=?').run(slot,row.room);
      db.prepare('DELETE FROM room_feedback WHERE room=?').run(row.room);
      db.exec('COMMIT');
      res.json({id:row.room,slot,reviewVersion:version(next)});
    }catch(error){db.exec('ROLLBACK');throw error}
  });
  app.get('/api/admin/square-review/:id',(req,res)=>{
    const row=byRoom.get(req.params.id);if(!row)return res.sendStatus(404);
    const review=pending.get(row.room);
    res.json(reviewFields(review?JSON.parse(review.design):JSON.parse(row.design)));
  });
  app.get('/api/squares/:id',(req,res)=>{
    const row=readable(req), viewer=member(req);
    if(!row)return res.sendStatus(404);
    const preview=req.query.preview==='1';
    const d=preview?previewDesign(row):JSON.parse(row.design), own=viewer===row.member, handle=creator.get(viewer)?.handle;
    const following=Boolean(follows.get(viewer,row.member));
    const allowed=preview || own || d.access==='public' || d.invites.includes(handle?.toLowerCase()) ||
      (following && (d.access==='followers' || (d.access==='friends' && Boolean(follows.get(row.member,viewer)))));
    res.json({...card(row,d),handle:row.handle, viewerHandle:handle||null,own,following,allowed,slot:row.slot,
      ...(allowed?{interior:d.interior,streetCode:d.streetCode}:{})});
  });
  for(const [kind,table] of Object.entries(images))app.get('/api/squares/:id/'+kind,(req,res)=>{
    const row=readable(req);
    if(!row)return res.sendStatus(404);
    const preview=req.query.preview==='1';
    if(preview&&!candidate(row)[kind+'Url']?.startsWith('/api/squares/'))return res.sendStatus(404);
    const staged=preview&&db.prepare('SELECT jpeg FROM square_review_images WHERE room=? AND kind=?').get(row.room,kind);
    const banner=staged||db.prepare('SELECT jpeg FROM '+table+' WHERE room=?').get(row.room);
    if(!banner)return res.sendStatus(404);
    res.set('Content-Security-Policy',"default-src 'none'; sandbox").type('image/jpeg').send(Buffer.from(banner.jpeg));
  });
  app.get('/api/squares/:id/exterior',(req,res)=>{
    const row=readable(req);
    if(!row)return res.sendStatus(404);
    res.json({html:(req.query.preview==='1'?candidate(row):JSON.parse(row.design)).overviewCode});
  });
  return {
    preview(id){
      const row=byRoom.get(id), d=previewDesign(row);
      return {...card(row,d),designVersion:version(d)};
    },
    approve(id){const row=byRoom.get(id);publish(row,candidate(row))}
  };
}
