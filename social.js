import {z} from 'zod';

export function registerFeed(app, db, session) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS feed_creators (
      member TEXT PRIMARY KEY, handle TEXT NOT NULL UNIQUE COLLATE NOCASE
    );
    CREATE TABLE IF NOT EXISTS feed_updates (
      id INTEGER PRIMARY KEY, author TEXT NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS feed_replies (
      id INTEGER PRIMARY KEY, post INTEGER NOT NULL, author TEXT NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS feed_thread ON feed_replies(post,id);
    CREATE TABLE IF NOT EXISTS feed_follows (
      follower TEXT NOT NULL, creator TEXT NOT NULL, PRIMARY KEY(follower,creator)
    );
  `);
  if(!db.prepare('PRAGMA table_info(feed_updates)').all().some(column=>column.name==='venue'))
    db.exec("ALTER TABLE feed_updates ADD COLUMN venue TEXT NOT NULL DEFAULT 'community'");
  db.exec('CREATE TABLE IF NOT EXISTS arena_votes(post INTEGER NOT NULL, member TEXT NOT NULL, PRIMARY KEY(post,member))');
  const venueKey=value=>['arena','meetings','exchange'].includes(value)?value:'community';
  const getCreator = db.prepare('SELECT member,handle FROM feed_creators WHERE member=?');
  const byHandle = db.prepare('SELECT member,handle FROM feed_creators WHERE handle=?');
  const viewer = req => session(req,'member')?.member ?? '';
  const prefix = '/api/member/feed';
  const bodySchema = z.string().trim().min(1).max(1200);
  const room = '(SELECT id FROM drafts WHERE member=c.member AND slot IS NOT NULL ORDER BY slot LIMIT 1) AS room';
  const following = 'EXISTS(SELECT 1 FROM feed_follows f WHERE f.creator=c.member AND f.follower=?) AS following';
  const posts = db.prepare(`SELECT p.id,p.body,p.created,p.venue,c.handle,${following},${room},
    (SELECT count(*) FROM feed_replies r WHERE r.post=p.id) AS replies,
    (SELECT count(*) FROM arena_votes v WHERE v.post=p.id) AS votes,
    EXISTS(SELECT 1 FROM arena_votes v WHERE v.post=p.id AND v.member=?) AS voted
    FROM feed_updates p JOIN feed_creators c ON c.member=p.author
    WHERE p.venue=? AND p.id < ? AND (?=0 OR EXISTS(SELECT 1 FROM feed_follows f WHERE f.creator=p.author AND f.follower=?))
    ORDER BY p.id DESC LIMIT 31`);
  const replies = db.prepare(`SELECT r.id,r.body,r.created,c.handle,${following},${room}
    FROM feed_replies r JOIN feed_creators c ON c.member=r.author
    WHERE r.post=? AND r.id>? ORDER BY r.id LIMIT 31`);
  const hasPost = db.prepare('SELECT 1 FROM feed_updates WHERE id=?');
  function sendPage(res, rows, extra={}) {
    res.json({...extra,items:rows.slice(0,30),more:rows.length>30});
  }
  app.get('/api/feed',(req,res)=>{
    const member=viewer(req);
    sendPage(res,posts.all(member,member,venueKey(req.query.venue),Number(req.query.before)||Number.MAX_SAFE_INTEGER,
      Number(req.query.view==='following'),member),{handle:getCreator.get(member)?.handle ?? null});
  });
  app.get('/api/arena/results',(req,res)=>res.json(db.prepare(`
    SELECT p.id,p.body,c.handle,count(v.member) AS votes FROM feed_updates p
    JOIN feed_creators c ON c.member=p.author LEFT JOIN arena_votes v ON v.post=p.id
    WHERE p.venue='arena' GROUP BY p.id ORDER BY votes DESC,p.id DESC LIMIT 10
  `).all()));
  app.get('/api/feed/:id/replies',(req,res)=>{
    if(!hasPost.get(req.params.id)) return res.sendStatus(404);
    sendPage(res,replies.all(viewer(req),req.params.id,Number(req.query.after)||0));
  });
  app.use(prefix,(req,res,next)=>{
    res.locals.member=viewer(req);
    if(!res.locals.member) return res.status(401).json({error:'Start a member session to participate.'});
    next();
  });
  app.post(prefix+'/join',(req,res)=>{
    const member=res.locals.member;
    if(getCreator.get(member)) return res.json({handle:getCreator.get(member).handle});
    const handle=String(req.body?.handle??'').trim();
    if(!/^[A-Za-z0-9_]{2,24}$/.test(handle)) return res.status(400).json({error:'Use 2–24 letters, numbers, or underscores.'});
    if(byHandle.get(handle)) return res.status(409).json({error:'That handle is taken. Choose another.'});
    db.prepare('INSERT INTO feed_creators(member,handle) VALUES(?,?)').run(member,handle);
    res.status(201).json({handle});
  });
  // Featured builders have editorial identities independent of self-chosen member handles.
  const nicFollow='/api/member/featured/featured-nic/follow';
  const isFollowingNic=db.prepare("SELECT 1 FROM feed_follows WHERE follower=? AND creator='featured-nic'");
  app.get(nicFollow,(req,res)=>res.json({following:Boolean(isFollowingNic.get(viewer(req)))}));
  app.put(nicFollow,(req,res)=>{
    const member=viewer(req);
    if(!member)return res.status(401).json({error:'Start a member session to follow Nic.'});
    if(typeof req.body?.following!=='boolean')return res.sendStatus(400);
    if(req.body.following)db.prepare('INSERT OR IGNORE INTO feed_follows VALUES(?,?)').run(member,'featured-nic');
    else db.prepare('DELETE FROM feed_follows WHERE follower=? AND creator=?').run(member,'featured-nic');
    res.json({following:Boolean(isFollowingNic.get(member))});
  });
  app.use(prefix,(req,res,next)=>{
    if(!getCreator.get(res.locals.member)) return res.status(403).json({error:'Choose your creator handle first.'});
    next();
  });
  function writeUpdate(req,res) {
    const parsed=bodySchema.safeParse(req.body?.body);
    if(!parsed.success) return res.status(400).json({error:'Write between 1 and 1,200 characters.'});
    const values=[res.locals.member,parsed.data,new Date().toISOString()];
    let result;
    if(req.params.id) {
      if(!hasPost.get(req.params.id)) return res.sendStatus(404);
      result=db.prepare('INSERT INTO feed_replies(post,author,body,created) VALUES(?,?,?,?)').run(req.params.id,...values);
    } else {
      result=db.prepare('INSERT INTO feed_updates(author,body,created,venue) VALUES(?,?,?,?)').run(...values,venueKey(req.body?.venue));
    }
    res.status(201).json({id:Number(result.lastInsertRowid)});
  }
  app.put(prefix+'/updates/:id/vote',(req,res)=>{
    const entry=db.prepare("SELECT author FROM feed_updates WHERE id=? AND venue='arena'").get(req.params.id);
    if(!entry)return res.sendStatus(404);
    if(entry.author===res.locals.member||typeof req.body?.vote!=='boolean')
      return res.status(400).json({error:'Vote for another builder’s entry.'});
    if(req.body.vote)db.prepare('INSERT OR IGNORE INTO arena_votes VALUES(?,?)').run(req.params.id,res.locals.member);
    else db.prepare('DELETE FROM arena_votes WHERE post=? AND member=?').run(req.params.id,res.locals.member);
    res.json({votes:db.prepare('SELECT count(*) AS votes FROM arena_votes WHERE post=?').get(req.params.id).votes});
  });
  app.post(prefix+'/updates',writeUpdate);
  app.post(prefix+'/updates/:id/replies',writeUpdate);
  app.put(prefix+'/follows/:handle',(req,res)=>{
    const creator=byHandle.get(req.params.handle);
    const member=res.locals.member;
    if(!creator) return res.sendStatus(404);
    if(creator.member===member || typeof req.body?.following!=='boolean') return res.sendStatus(400);
    if(req.body.following) db.prepare('INSERT OR IGNORE INTO feed_follows VALUES(?,?)').run(member,creator.member);
    else db.prepare('DELETE FROM feed_follows WHERE follower=? AND creator=?').run(member,creator.member);
    res.json({following:req.body.following});
  });
}
