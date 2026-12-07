import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

test('demo addresses, member vote thresholds and private review round trip',async()=>{
  const directory=await mkdtemp(join(tmpdir(),'tribe-neighborhood-'));
  const child=spawn(process.execPath,['server.js'],{env:{...process.env,VIBE_DATA:directory,VIBE_BIND:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
  try{
    const [line]=await once(child.stdout,'data');
    const base='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/api/';
    function call(path,method='GET',cookie='',body){
      return fetch(base+path,{method,headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)});
    }
    async function cookie(path,body){
      const res=await call(path,'POST','',body);
      assert.ok(res.ok);return res.headers.get('set-cookie').split(';')[0];
    }
    const admin=await cookie('admin/login',{key:(await readFile(join(directory,'admin.key'),'utf8')).trim()});
    const neighborhood=await (await call('neighborhood')).json();
    assert.deepEqual(neighborhood.rooms.map(r=>r.id).sort(),['b2g-pomodoro','breezedeploy','dollarvibeclub','novafront','vestige','vital']);
    assert.equal(new Set(neighborhood.rooms.map(r=>r.slot)).size,6);
    function checkEdges(tiles){
      const cells=new Set(['0,0','1,0','0,1','1,1']);
      assert.equal(tiles[0].room,'tribe-center');
      for(const {x,y} of tiles.slice(1)){
        assert.ok(!cells.has(x+','+y));
        assert.ok([[x-1,y],[x+1,y],[x,y-1],[x,y+1]].some(p=>cells.has(p.join(','))));
        cells.add(x+','+y);
      }
    }
    assert.equal(neighborhood.tiles.length,11);
    checkEdges(neighborhood.tiles);
    const voters=[];
    for(let i=0;i<10;i++)voters.push(await cookie('member/account',{mode:'create',handle:'tester'+i,passphrase:'local-test-passphrase'}));
    const vote=(user,value)=>call('member/room-votes/vital','PUT',user,{value});
    assert.equal((await vote('',1)).status,401);
    for(let i=0;i<10;i++){
      const score=await (await vote(voters[i],1)).json();assert.equal(score.tiles,i===9?2:1);
    }
    assert.equal((await (await vote(voters[9],1)).json()).net,10);
    assert.deepEqual(await (await vote(voters[9],0)).json(),{net:9,mine:0,tiles:1});
    assert.deepEqual(await (await vote(voters[0],-1)).json(),{net:7,mine:-1,tiles:1});
    const shape={name:'Studio',type:'Art',owner:'Maker',url:'https://example.org',story:'My studio',work:'Portfolio'};
    const owner=voters[0];
    assert.ok((await call('member/listing','POST',owner,{})).ok);
    const key=await (await call('member/key','POST',owner,{})).json();
    const draft=await (await fetch(base+'agent/rooms',{method:'POST',headers:{authorization:'Bearer '+key.token,'Content-Type':'application/json'},body:JSON.stringify({...shape,request_id:'review'})})).json();
    const path='admin/return/'+draft.id,note='Describe your featured work.';
    assert.equal((await call(path,'POST',owner,{note})).status,401);
    assert.ok((await call(path,'POST',admin,{note})).ok);
    assert.deepEqual(await (await call('admin/queue','GET',admin)).json(),[]);
    assert.equal((await call('admin/approve/'+draft.id,'POST',admin,{})).status,409);
    assert.equal((await (await call('member','GET',owner)).json()).rooms[0].reviewNote,note);
    const details={location:'Austin',audience:'Designers',problem:'Finding original prints',price:'$10 per print',contact:'studio@example.org',metric:{kind:'sales',count:0,asOf:'2026-12-03'}};
    const revision={...shape,work:'Original prints',businessDetails:details};
    const tiles=async()=>(await (await call('neighborhood')).json()).tiles;
    assert.deepEqual(await tiles(),neighborhood.tiles);
    assert.equal((await call('member/resubmit/'+draft.id,'POST',owner,{...revision,businessDetails:{metric:{kind:'sales',count:0}}})).status,400);
    assert.equal((await call('member/resubmit/'+draft.id,'POST',voters[1],revision)).status,404);
    assert.ok((await call('member/resubmit/'+draft.id,'POST',owner,revision)).ok);
    assert.equal((await (await call('admin/queue','GET',admin)).json())[0].work,revision.work);
    assert.ok((await call('admin/approve/'+draft.id,'POST',admin,{})).ok);
    assert.equal((await (await call('rooms')).json())[0].work,revision.work);
    const published=await tiles();checkEdges(published);
    assert.equal(published.at(-1).room,draft.id);
    assert.deepEqual(published.slice(0,-1),neighborhood.tiles);
    assert.deepEqual((await (await call('rooms')).json())[0].businessDetails,details);
    const design={featuredWork:'Exhibition',businessDetails:details,business:'Studio',sign:'business',storefront:'jade-workshop',interior:'workshop',access:'public',description:'Art',website:'',invites:[],overviewCode:'Old exterior',streetCode:''};
    const square=await (await call('member/square','PUT',owner,design)).json();
    assert.ok((await call('admin/approve/'+square.id,'POST',admin,{})).ok);
    const placed=await tiles();checkEdges(placed);
    assert.equal(placed.at(-1).room,square.id);
    const door=await (await call('squares/'+square.id)).json();
    assert.deepEqual(door.businessDetails,details);assert.equal(door.work,'Exhibition');
    await call('member/square','PUT',owner,{...design,overviewCode:'Pending exterior'});
    assert.ok((await call('admin/return/'+square.id,'POST',admin,{note})).ok);
    assert.equal((await (await call('member/square','GET',owner)).json()).square.reviewNote,note);
    assert.ok((await call('member/square','PUT',owner,{...design,overviewCode:'Corrected exterior'})).ok);
    assert.equal((await (await call('admin/queue','GET',admin)).json())[0].id,square.id);
  }finally{
    child.kill();await once(child,'exit');await rm(directory,{recursive:true,force:true});
  }
});
