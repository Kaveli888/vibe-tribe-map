import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {plotTile} from './assets/plot-grid.js';

test('MCP member drafts stay private until an authenticated, idempotent approval', async()=>{
  const dir=await mkdtemp(join(tmpdir(),'vibe-rooms-'));
  const server=spawn(process.execPath,['server.js'],{env:{...process.env,VIBE_DATA:dir,VIBE_BIND:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
  const client=new Client({name:'member-client',version:'1.0.0'});
  try{
    const [line]=await once(server.stdout,'data');
    const base='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1];
    const api=(path,cookie='',body)=>fetch(base+path,{method:body===undefined?'GET':'POST',headers:{cookie,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
    const cookie=async(path,body)=>{const r=await api(path,'',body);assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0]};
    const member=await cookie('/api/member/account',{mode:'create',handle:'studio',passphrase:'demo-passphrase'});
    assert.ok((await api('/api/member/listing',member,{})).ok);
    const other=await cookie('/api/member/start',{});
    const {token}=await (await api('/api/member/key',member,{})).json();
    await client.connect(new StreamableHTTPClientTransport(new URL(base+'/mcp'),{requestInit:{headers:{Authorization:'Bearer '+token}}}));
    assert.ok((await client.listTools()).tools.some(t=>t.name==='create_room_draft'));
    assert.ok((await (await api('/api/member',member)).json()).connected);
    assert.equal((await api('/api/member/room-brief.pdf',member)).status,200);
    const args={request_id:'first-room',name:'Studio',type:'Design',owner:'Member',story:'Design work.',work:'Portfolio.',url:'https://example.org/'};
    const create=async args=>JSON.parse((await client.callTool({name:'create_room_draft',arguments:args})).content[0].text);
    const draft=await create(args);
    assert.equal((await create(args)).id,draft.id);
    assert.equal((await (await api('/api/member',member)).json()).rooms.length,1);
    assert.deepEqual((await (await api('/api/member',other)).json()).rooms,[]);
    assert.deepEqual(await (await api('/api/rooms')).json(),[]);
    assert.equal((await api('/api/admin/queue',member)).status,401);
    const approve='/api/admin/approve/'+draft.id;
    assert.equal((await api(approve,member,{})).status,401);
    const admin=await cookie('/api/admin/login',{key:(await readFile(join(dir,'admin.key'),'utf8')).trim()});
    assert.equal((await (await api('/api/admin/queue',admin)).json())[0].id,draft.id);
    const creatorProfile={creatorHandle:'@studio',links:['https://github.com/example/studio','https://www.youtube.com/@studio']};
    const second=await create({...args,...creatorProfile,request_id:'second-room'});
    assert.equal(second.creatorHandle,creatorProfile.creatorHandle);
    assert.deepEqual(second.links,creatorProfile.links);
    await Promise.all([draft.id,draft.id,second.id].map(id=>api('/api/admin/approve/'+id,admin,{})));
    const published=await (await api('/api/rooms')).json();
    // Agent rooms take the open addresses nearest the plaza, and each sits on its address's map square.
    assert.deepEqual(published.map(r=>r.slot),[3,4]);assert.equal(published[0].status,'Published');
    const tiles=(await (await api('/api/neighborhood')).json()).tiles;
    for(const room of published)assert.deepEqual(tiles.find(tile=>tile.room===room.id),{room:room.id,...plotTile(room.slot)});
    const studio=published.find(room=>room.id===second.id);
    assert.equal(studio.creatorHandle,creatorProfile.creatorHandle);
    assert.deepEqual(studio.links,creatorProfile.links);
    assert.equal(published.find(room=>room.id===draft.id).creatorHandle,undefined);
    assert.equal((await api('/.room-data/admin.key')).status,404);
  } finally {
    await client.close();server.kill();await once(server,'exit');await rm(dir,{recursive:true,force:true});
  }
});
