import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {plotTile} from './assets/plot-grid.js';

test('a member keeps one square across edits and only eligible visitors receive its interior',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'vibe-squares-'));
  const child=spawn(process.execPath,['server.js'],{env:{...process.env,VIBE_DATA:dir,VIBE_BIND:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
  try{
    const [line]=await once(child.stdout,'data'), base='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1];
    const call=(path,cookie='',method='GET',data)=>fetch(base+'/api/'+path,{method,headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(data)});
    async function joinFeed(handle){
      const session=await call('member/start','','POST',{}),cookie=session.headers.get('set-cookie').split(';')[0];
      assert.equal((await call('member/feed/join',cookie,'POST',{handle})).status,201);return cookie;
    }
    const owner=await joinFeed('owner'),visitor=await joinFeed('visitor'),corner=await joinFeed('corner');
    const d={business:'Ruby',sign:'business',storefront:'skylight-gallery',interior:'studio',access:'invited',description:'A studio',website:'',invites:[],overviewCode:'Storefront',streetCode:'Private interior'};
    const save=async()=>{const response=await call('member/square',owner,'PUT',d);assert.ok(response.ok);return response.json()};
    const initial=await (await call('plots')).json();
    assert.deepEqual(initial.find(p=>p.slot===1),{slot:1,available:true});
    // Any free address can be claimed, even a corner square that touches no room yet.
    const cornerClaim=await call('member/square',corner,'PUT',{...d,plot:1});
    assert.equal(cornerClaim.status,200);assert.equal((await cornerClaim.json()).plot,1);
    assert.equal((await call('member/square',owner,'PUT',{...d,plot:1})).status,409);
    const building={shape:'setback',floors:18,color:'#38647b'};
    const [first,competing]=await Promise.all([
      call('member/square',owner,'PUT',{...d,plot:7,building}),
      call('member/square',visitor,'PUT',{...d,plot:7})
    ]);
    assert.deepEqual([first.status,competing.status].sort(),[200,409]);
    const [winner,loser]=first.ok?[owner,visitor]:[visitor,owner];
    const initialClaim=await (first.ok?first:competing).json();
    assert.equal(initialClaim.plot,7);
    assert.equal((await (await call('member/square',loser)).json()).square,null);
    assert.equal((await (await call('member/square',winner)).json()).square.plot,7);
    assert.equal((await (await call('plots')).json()).find(p=>p.slot===7).available,false);
    assert.equal((await call('member/square',winner,'PUT',{...d,plot:8})).status,409);
    const {id}=await save(),door=c=>call('squares/'+id,c);
    const profile={displayName:'River',bio:'I make ceramics.',location:'Portland',github:'https://github.com/river'};
    const media=[{label:'Kiln sessions',url:'https://media.example.org/live/river'}];
    // Browser uploads are normalized to JPEG; the byte fixture exercises storage and response handling.
    const jpeg=Buffer.from([255,216,255,224,0,2,255,217]);
    const banner='data:image/jpeg;base64,'+jpeg.toString('base64');
    assert.ok((await call('member/square',owner,'PUT',{...d,profile,media,banner})).ok);
    const bannerPath='squares/'+id+'/banner';
    assert.equal((await call(bannerPath,visitor)).status,404);
    assert.deepEqual(Buffer.from(await (await call(bannerPath,owner)).arrayBuffer()),jpeg);
    assert.equal((await call('member/square',owner,'PUT',{...d,banner:'data:text/html,example'})).status,400);
    assert.equal((await call('member/square',owner,'PUT',{...d,media:[{label:'Bad',url:'javascript:void(0)'}]})).status,400);
    assert.equal((await call('member/square',owner,'PUT',{...d,profile:{...profile,github:'invalid'}})).status,400);
    assert.equal((await save()).id,id);
    assert.equal((await door(visitor)).status,404);
    assert.equal((await call('squares/'+id+'/exterior',visitor)).status,404);
    assert.equal((await (await door(owner)).json()).streetCode,d.streetCode);
    const key=(await readFile(join(dir,'admin.key'),'utf8')).trim();
    const admin=(await call('admin/login','','POST',{key})).headers.get('set-cookie').split(';')[0];
    const approved=await (await call('admin/approve/'+id,admin,'POST',{})).json();
    assert.equal(approved.slot,winner===owner?7:3);
    const placed=(await (await call('neighborhood')).json()).tiles.find(tile=>tile.room===id);
    assert.deepEqual(placed,{room:id,...plotTile(approved.slot)});
    if(winner===owner)assert.deepEqual(approved.building,building);
    const publicDoor=await (await door('')).json();
    assert.deepEqual(publicDoor.profile,profile);assert.deepEqual(publicDoor.media,media);
    assert.deepEqual(publicDoor.links,[profile.github,media[0].url]);
    assert.equal((await call(bannerPath)).headers.get('content-type'),'image/jpeg');
    assert.ok((await call('member/square',owner,'PUT',{...d,media:[],banner:null})).ok);
    const approveRevision=async()=>assert.ok((await call('admin/approve/'+id,admin,'POST',{})).ok);
    assert.equal((await call(bannerPath)).status,200);
    assert.deepEqual((await (await door('')).json()).media,media);
    const previewPath='squares/'+id+'?preview=1';
    assert.equal((await call(previewPath,visitor)).status,404);
    assert.deepEqual((await (await call(previewPath,owner)).json()).media,[]);
    assert.equal((await call(bannerPath+'?preview=1',owner)).status,404);
    await approveRevision();
    assert.equal((await call(bannerPath)).status,404);
    assert.deepEqual((await (await door('')).json()).media,[]);
    assert.equal((await (await call('rooms')).json())[0].signText,'Ruby');
    assert.ok(!(await (await call('rooms')).text()).includes(d.streetCode));
    async function allowed(cookie,expected){
      const data=await (await door(cookie)).json();assert.equal(data.allowed,expected);assert.equal(Object.hasOwn(data,'streetCode'),expected);
    }
    await allowed(visitor,false);
    d.invites=['VISITOR'];await save();await approveRevision();await allowed(visitor,true);
    d.invites=[];d.access='followers';await save();await approveRevision();await allowed(visitor,false);
    await call('member/feed/follows/owner',visitor,'PUT',{following:true});await allowed(visitor,true);
    d.access='friends';await save();await approveRevision();await allowed(visitor,false);
    await call('member/feed/follows/visitor',owner,'PUT',{following:true});await allowed(visitor,true);
    d.access='public';await save();await approveRevision();await allowed('',true);
    const other=await (await call('member/square',visitor,'PUT',{...d,business:'Other'})).json();
    assert.notEqual(other.id,id);assert.equal((await (await door(owner)).json()).name,'Ruby');
    assert.equal((await save()).slot,approved.slot);
    const replacement=Buffer.from([255,216,255,225,0,2,255,217]);
    const revision={...d,banner:'data:image/jpeg;base64,'+replacement.toString('base64'),description:'Revised public story',streetCode:'<p>Pending revision</p>',building:{shape:'spire',floors:80,color:'#17ab95'}};
    const submitted=await (await call('member/square',owner,'PUT',revision)).json();
    assert.equal(submitted.plot,approved.slot);
    assert.ok(Date.parse(submitted.reviewDue)-Date.now()>86390000);
    assert.equal((await (await door('')).json()).streetCode,d.streetCode);
    assert.equal((await call('admin/square-review/'+id,visitor)).status,401);
    assert.equal((await (await call('admin/square-review/'+id,admin)).json()).streetCode,revision.streetCode);
    assert.equal((await (await door('')).json()).story,d.description);
    const privateDoor=await (await call(previewPath,admin)).json();
    assert.equal(privateDoor.story,revision.description);
    assert.equal(privateDoor.streetCode,revision.streetCode);
    assert.equal((await call(bannerPath)).status,404);
    assert.deepEqual(Buffer.from(await (await call(bannerPath+'?preview=1',admin)).arrayBuffer()),replacement);
    assert.equal((await call(bannerPath+'?preview=1',visitor)).status,404);
    const editor=await (await call('admin/edit-square/'+id,admin)).json();
    const update=await call('admin/edit-square/'+id,admin,'PUT',{...editor,business:'Edited by admin'});
    assert.ok(update.ok);
    assert.equal((await update.json()).slot,approved.slot);
    const publishedEdit=await (await door('')).json();
    assert.deepEqual(Buffer.from(await (await call(bannerPath)).arrayBuffer()),replacement);
    assert.equal(publishedEdit.name,'Edited by admin');
    assert.equal(publishedEdit.streetCode,revision.streetCode);
    assert.equal(publishedEdit.building.floors,80);
    assert.ok(!(await (await call('admin/queue',admin)).json()).some(room=>room.id===id));
    const credentials={mode:'create',handle:'owner',passphrase:'isolated test passphrase'};
    assert.ok((await call('member/account',owner,'POST',credentials)).ok);
    const signIn=await call('member/account','','POST',{...credentials,mode:'sign-in'});
    assert.ok(signIn.ok);
    const newSession=signIn.headers.get('set-cookie').split(';')[0];
    assert.equal((await (await call('member/square',newSession)).json()).square.id,id);
    assert.equal((await call('admin/buildings/registration',visitor,'PUT',{})).status,401);
    const civic=await call('admin/buildings/registration',admin,'PUT',{name:'City Hall',description:'Start here',website:'',color:'#62bbd5'});
    assert.ok(civic.ok);
    assert.equal((await (await call('civic')).json()).registration.name,'City Hall');

  }finally{
    const exited=once(child,'exit');child.kill();await exited;await rm(dir,{recursive:true,force:true});
  }
});
