import {z} from 'zod';
import {destinations} from './assets/plot-grid.js';

import {starterRooms,featuredRooms} from './assets/layout.js';

const landmarks=[
  ...[...starterRooms,...featuredRooms].map(room=>({id:room.id,name:room.name,description:room.story,website:room.url})),
  ...destinations
];
const patch=z.object({
  name:z.string().trim().min(1).max(64),
  description:z.string().trim().max(600),
  website:z.union([z.literal(''),z.url({protocol:/^https?$/}).max(2000)]),
  color:z.string().regex(/^#[a-f0-9]{6}$/i).optional()
}).strict();

export function registerCivic(app,db){
  db.exec('CREATE TABLE IF NOT EXISTS civic_edits(id TEXT PRIMARY KEY, data TEXT NOT NULL)');
  const get=db.prepare('SELECT data FROM civic_edits WHERE id=?');
  const draft=db.prepare('SELECT id,slot,data FROM drafts WHERE id=?');
  app.get('/api/civic',(req,res)=>res.json(Object.fromEntries(db.prepare('SELECT * FROM civic_edits').all().map(row=>[row.id,JSON.parse(row.data)]))));
  app.get('/api/admin/buildings',(req,res)=>{
    const fixed=landmarks.map(site=>({...site,...JSON.parse(get.get(site.id)?.data??'{}')}));
    const rooms=db.prepare('SELECT id,slot,data FROM drafts ORDER BY created DESC').all().map(row=>{
      const room=JSON.parse(row.data);
      return {id:row.id,slot:row.slot,name:room.name,description:room.story,website:room.url,square:room.square};
    });
    res.json([...fixed,...rooms]);
  });
  app.put('/api/admin/buildings/:id',(req,res)=>{
    const fields=patch.safeParse(req.body);
    if(!fields.success)return res.status(400).json({error:'Check the building name, description, website and color.'});
    const {id}=req.params;
    if(landmarks.some(site=>site.id===id)){
      db.prepare('INSERT INTO civic_edits VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data').run(id,JSON.stringify(fields.data));
      return res.json({id});
    }
    const row=draft.get(id);
    if(!row)return res.sendStatus(404);
    const original=JSON.parse(row.data);
    if(original.square)return res.status(400).json({error:'Use the square editor for member buildings.'});
    const {name,description,website}=fields.data;
    db.prepare('UPDATE drafts SET data=? WHERE id=?').run(JSON.stringify({...original,name,story:description,url:website}),id);
    res.json({id});
  });
}
