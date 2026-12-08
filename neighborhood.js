import {starterRooms, featuredRooms} from './assets/layout.js';

// The organizer's starter projects live independently of members' submissions.
const projects = [
  ['breezedeploy','breezedeploy','App hosting','Deploy a web app from a chat command.','https://breezedeploy.dev/','jade-workshop'],
  ['vital','VITAL','Health and fitness','Track workouts, food and water together.','https://vital-web-sigma.vercel.app/','skylight-gallery'],
  ['dollarvibeclub','DollarVibeClub','Builder community','Meet other builders in the Vibe Club virtual square.','https://dollarvibeclub.com/','coral-studio'],
  ['novafront','NovaFront','Freelancer portfolios','Create a portfolio site and take bookings for freelance work.','https://novafront.cc/','jade-workshop'],
  ['vestige','Vestige','History and myth','Read or listen to stories of history and myth.','https://learnvestige.app/','skylight-gallery'],
  ['b2g-pomodoro','B2G Pomodoro','Focus timer','Run a focus session in painted scenery.','https://b2gpomodoro.me/','district-focus']
];

export function registerNeighborhood(app,db,plots,session,payload,tiles) {
  const demos=[];
  db.exec('BEGIN IMMEDIATE');
  try {
    for(const [id,name,type,story,url,storefront] of projects) {
      if(db.prepare("SELECT 1 FROM drafts WHERE slot IS NOT NULL AND json_extract(data,'$.name')=? COLLATE NOCASE").get(name)) continue;
      let slot=plots.claimFor(id);
      if(slot===null) {
        const available=plots.list().reverse().find(plot=>plot.available);
        if(available) slot=plots.reserve(id,available.slot);
        else {
          const taken=new Set(db.prepare('SELECT slot FROM plot_claims UNION SELECT slot FROM drafts WHERE slot IS NOT NULL').all().map(row=>row.slot));
          slot=41;
          while(taken.has(slot))slot++;
          db.prepare('INSERT INTO plot_claims VALUES(?,?)').run(slot,id);
        }
      }
      demos.push({id,slot,name,type,owner:name,story,work:story,url,storefront,action:'Visit '+name+' ↗'});
    }
    for(const room of [...starterRooms,...featuredRooms,...demos])tiles.attach(room.id);
    // Published rooms sit on their address's map square, which also moves rooms placed before addresses had squares.
    for(const {id,slot} of db.prepare('SELECT id,slot FROM drafts WHERE slot IS NOT NULL ORDER BY slot').all())tiles.place(id,slot);
    db.exec('COMMIT');
  } catch(error) {db.exec('ROLLBACK');throw error;}
  const fixed=new Set([...starterRooms,...featuredRooms,...demos].filter(room=>room.id!=='tribe-center').map(room=>room.id));
  db.exec('CREATE TABLE IF NOT EXISTS room_votes(room TEXT NOT NULL, member TEXT NOT NULL, value INTEGER NOT NULL CHECK(value IN (-1,1)), PRIMARY KEY(room,member))');
  const totals=db.prepare('SELECT room,SUM(value) AS net FROM room_votes GROUP BY room');
  const mine=db.prepare('SELECT room,value FROM room_votes WHERE member=?');
  function scores(req) {
    const member=session(req,'member')?.member ?? '';
    const votes=new Map(mine.all(member).map(row=>[row.room,row.value]));
    return Object.fromEntries(totals.all().map(({room,net})=>[room,{net,tiles:1+Math.max(0,Math.floor(net/10)),mine:votes.get(room)??0}]));
  }
  app.get('/api/neighborhood',(req,res)=>res.json({
    rooms:[...demos,...db.prepare('SELECT * FROM drafts WHERE slot IS NOT NULL ORDER BY slot').all().map(payload)],
    tiles:tiles.list(),votes:scores(req)
  }));
  app.put('/api/member/room-votes/:id',(req,res)=>{
    const member=session(req,'member')?.member, id=req.params.id, value=req.body?.value;
    if(!member || !db.prepare('SELECT 1 FROM accounts WHERE member=?').get(member))return res.status(401).json({error:'Sign in at Registration Hall to vote.'});
    if(!fixed.has(id)&&!db.prepare('SELECT 1 FROM drafts WHERE id=? AND slot IS NOT NULL').get(id))return res.sendStatus(404);
    if(![-1,0,1].includes(value))return res.sendStatus(400);
    if(value===0)db.prepare('DELETE FROM room_votes WHERE room=? AND member=?').run(id,member);
    else db.prepare('INSERT INTO room_votes VALUES(?,?,?) ON CONFLICT(room,member) DO UPDATE SET value=excluded.value').run(id,member,value);
    res.json(scores(req)[id]??{net:0,tiles:1,mine:0});
  });
}
