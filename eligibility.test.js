import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// Construct a real PNG in memory: a 2x2 RGBA image with transparent pixels.
function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const label = Buffer.from(type), size = Buffer.alloc(4), sum = Buffer.alloc(4);
  size.writeUInt32BE(data.length); sum.writeUInt32BE(crc32(Buffer.concat([label, data])));
  return Buffer.concat([size, label, data, sum]);
}
function png(alpha = 0) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(2, 0); header.writeUInt32BE(2, 4); header[8] = 8; header[9] = 6;
  const row = Buffer.from([0, 255, 0, 0, alpha, 0, 0, 255, 255]);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(Buffer.concat([row, row]))), pngChunk('IEND', Buffer.alloc(0))
  ]);
}
function indexedPng() {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(2, 0); header.writeUInt32BE(2, 4); header[8] = 8; header[9] = 3;
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), pngChunk('IHDR', header),
    pngChunk('PLTE', Buffer.from([255, 0, 0, 0, 0, 255])), pngChunk('tRNS', Buffer.from([0, 255])),
    pngChunk('IDAT', deflateSync(Buffer.from([0, 0, 1, 0, 1, 0]))), pngChunk('IEND', Buffer.alloc(0))
  ]);
}

test('API key and transparent PNG create isolated private drafts, approved artwork becomes public, and PDF downloads', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'vibe-eligibility-'));
  const child = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, VIBE_DATA: directory, VIBE_BIND: '127.0.0.1', PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit']
  });
  try {
    const [line] = await once(child.stdout, 'data');
    const base = 'http://127.0.0.1:' + String(line).match(/port (\d+)/)[1];
    const request = (path, { cookie, token, body, ...options } = {}) => fetch(base + path, {
      ...options,
      method: body === undefined ? 'GET' : 'POST',
      headers: { ...(cookie && { cookie }), ...(token && { Authorization: 'Bearer ' + token }),
        ...(body !== undefined && { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    async function newMember() {
      const response = await request('/api/member/start', { body: {} });
      assert.equal(response.status, 200);
      return response.headers.get('set-cookie').split(';')[0];
    }
    const guest = await newMember(), other = await newMember();
    assert.equal((await request('/api/member/listing',{body:{}})).status,401);
    assert.equal((await request('/api/member/listing',{cookie:guest,body:{}})).status,401);
    const credentials={handle:'designer',passphrase:'local design passphrase'};
    const auth=async(mode,credentials,cookie)=>{
      const result=await request('/api/member/account',{cookie,body:{mode,...credentials}});
      assert.ok(result.ok);
      return result.headers.getSetCookie().filter(c=>c.startsWith('vibe_member=')&&c.includes('Path=/api;')).at(-1).split(';')[0];
    };
    const member=await auth('create',credentials,guest);
    assert.equal((await request('/api/member/key',{cookie:member,body:{}})).status,403);
    const activate=()=>request('/api/member/listing',{cookie:member,body:{handle:'designer'}});
    const activations=await Promise.all([activate(),activate()]);
    assert.ok(activations.every(response=>response.ok));
    const secondBrowser=await auth('sign-in',credentials);
    assert.equal((await (await request('/api/member',{cookie:secondBrowser})).json()).listingActive,true);
    const secondCreator=await auth('create',{...credentials,handle:'second_creator'},other);
    assert.equal((await (await request('/api/member',{cookie:secondCreator})).json()).listingActive,false);
    assert.equal((await request('/api/member/listing',{cookie:secondCreator,body:{handle:'designer'}})).status,409);
    const keyResponse = await request('/api/member/key', { cookie: member, body: {} });
    assert.equal(keyResponse.status, 200);
    const { token } = await keyResponse.json();
    const info = { name: 'Test Studio', type: 'Design', owner: 'A maker', story: 'A studio for design.',
      work: 'A portfolio.', url: 'https://example.org/' };
    const dataUrl = 'data:image/png;base64,' + png().toString('base64');
    assert.equal((await request('/api/member/upload', { cookie: member,
      body: { ...info, request_id: 'unconnected', png: dataUrl } })).status, 403,
      'upload requires a real MCP or API connection');

    assert.equal((await request('/api/agent/rooms', { token: 'invalid', body: { ...info, request_id: 'bad' } })).status, 401);
    const pdfPath='/api/member/room-brief.pdf';
    assert.equal((await request(pdfPath)).status,401);
    assert.equal((await request(pdfPath,{cookie:member})).status,403);
    assert.equal((await request(pdfPath,{token})).status,403);
    assert.equal((await request('/assets/room-brief.pdf')).status,404);
    const template = await request('/api/agent/template', { token });
    assert.equal(template.status, 200, 'API-key connection must work');
    const apiResponse = await request('/api/agent/rooms', { token, body: { ...info, request_id: 'api-draft' } });
    assert.ok(apiResponse.ok, `API draft creation returned ${apiResponse.status}`);
    const apiDraft = await apiResponse.json();
    assert.equal(apiDraft.status, 'Private draft');
    assert.equal((await (await request('/api/agent/rooms', { token,
      body: { ...info, request_id: 'api-draft' } })).json()).id, apiDraft.id, 'retry does not duplicate draft');

    assert.equal((await template.json()).pdf,pdfPath);
    assert.equal((await request(pdfPath,{cookie:other})).status,403);
    assert.equal((await request(pdfPath,{token})).status,200);
    const pdf = await request(pdfPath,{cookie:member});
    assert.match(pdf.headers.get('cache-control'),/no-store/);
    assert.equal(pdf.status, 200);
    assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0, 5).toString(), '%PDF-');

    const image = png();
    const opaqueUrl = 'data:image/png;base64,' + png(255).toString('base64');
    assert.equal((await request('/api/member/upload', { cookie: member,
      body: { ...info, request_id: 'opaque', png: opaqueUrl } })).status, 400,
      'PNG with no transparent pixels is rejected');
    const indexedUrl = 'data:image/png;base64,' + indexedPng().toString('base64');
    assert.ok((await request('/api/member/upload', { cookie: member,
      body: { ...info, request_id: 'indexed', png: indexedUrl } })).ok,
      'a palette PNG with tRNS transparency is accepted');
    const creator = { creatorHandle: '@maker', links: ['https://github.com/example/studio', 'https://example.org/videos'] };
    const upload = await request('/api/member/upload', { cookie: member, body: { ...info, ...creator, request_id: 'image-draft', png: dataUrl } });
    const badHandle = await request('/api/agent/rooms', { token, body: { ...info, request_id: 'bad-handle', creatorHandle: 'https://example.org/' } });
    assert.equal(badHandle.status, 400);
    assert.match((await badHandle.json()).error, /@handle/);
    assert.ok(upload.ok, `PNG upload returned ${upload.status}`);
    const imageDraft = await upload.json();
    assert.equal(imageDraft.status, 'Private draft');
    assert.ok(imageDraft.artUrl, 'uploaded draft exposes an artwork URL');
    const privateImage = await request(imageDraft.artUrl, { cookie: member });
    assert.equal(privateImage.status, 200);
    assert.deepEqual(Buffer.from(await privateImage.arrayBuffer()), image);
    assert.notEqual((await request(imageDraft.artUrl)).status, 200, 'anonymous users cannot view private artwork');
    assert.notEqual((await request(imageDraft.artUrl, { cookie: other })).status, 200, 'another member cannot view private artwork');
    assert.deepEqual(await (await request('/api/rooms')).json(), []);
    assert.deepEqual((await (await request('/api/member', { cookie: other })).json()).rooms, []);

    const adminResponse = await request('/api/admin/login', { body: { key: (await readFile(join(directory, 'admin.key'), 'utf8')).trim() } });
    assert.equal(adminResponse.status, 200);
    const admin = adminResponse.headers.get('set-cookie').split(';')[0];
    assert.equal((await request('/api/admin/approve/' + imageDraft.id, { cookie: admin, body: {} })).status, 200);
    const publicRooms = await (await request('/api/rooms')).json();
    const publicRoom = publicRooms.find(room => room.id === imageDraft.id);
    assert.equal(publicRoom.artUrl, imageDraft.artUrl);
    assert.equal(publicRoom.creatorHandle, creator.creatorHandle);
    assert.deepEqual(publicRoom.links, creator.links);
    await request('/api/member/key',{cookie:member,body:{}});
    assert.equal((await request(pdfPath,{token})).status,401);
    assert.equal((await request(pdfPath,{cookie:member})).status,403);
    const publicImage = await request(imageDraft.artUrl);
    assert.equal(publicImage.status, 200);
    assert.deepEqual(Buffer.from(await publicImage.arrayBuffer()), image);
    const preview='/api/member/preview/'+imageDraft.id,revise='/api/member/resubmit/'+imageDraft.id;
    const approve='/api/admin/approve/'+imageDraft.id;
    assert.ok((await request(revise,{cookie:member,body:{...info,story:'First revision',png:indexedUrl}})).ok);
    assert.equal((await request(preview,{cookie:other})).status,404);
    const staged=await (await request(preview,{cookie:admin})).json();
    assert.equal(staged.story,'First revision');
    assert.equal((await request(staged.artUrl)).status,404);
    assert.deepEqual(Buffer.from(await (await request(staged.artUrl,{cookie:member})).arrayBuffer()),indexedPng());
    assert.deepEqual(Buffer.from(await (await request(publicRoom.artUrl)).arrayBuffer()),image);
    assert.ok((await request('/api/admin/return/'+imageDraft.id,{cookie:admin,body:{note:'Add materials',reviewVersion:staged.reviewVersion}})).ok);
    assert.equal((await request(approve,{cookie:admin,body:{}})).status,409);
    assert.ok((await request(revise,{cookie:member,body:{...info,story:'Final revision'}})).ok);
    assert.equal((await request(approve,{cookie:admin,body:{reviewVersion:staged.reviewVersion}})).status,409);
    assert.equal((await (await request('/api/rooms')).json())[0].story,info.story);
    const latest=await (await request(preview,{cookie:admin})).json();
    assert.ok((await request(approve,{cookie:admin,body:{reviewVersion:latest.reviewVersion}})).ok);
    const live=(await (await request('/api/rooms')).json())[0];
    assert.equal(live.story,'Final revision');assert.equal(live.id,imageDraft.id);assert.equal(live.slot,publicRoom.slot);
    assert.deepEqual(Buffer.from(await (await request(live.artUrl)).arrayBuffer()),indexedPng());
  } finally {
    child.kill(); await once(child, 'exit'); await rm(directory, { recursive: true, force: true });
  }
});

test('configured public HTTPS origin supports member sessions and rejects cross-origin requests', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'vibe-origin-'));
  const child = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, VIBE_DATA: directory, VIBE_BIND: '127.0.0.1', PORT: '0',
      VIBE_PUBLIC_ORIGIN: 'https://vibe.example.test', VIBE_ADMIN_KEY: 'test-admin-key-at-least-24-characters' },
    stdio: ['ignore', 'pipe', 'inherit']
  });
  try {
    const [line] = await once(child.stdout, 'data');
    const base = 'http://127.0.0.1:' + String(line).match(/port (\d+)/)[1];
    const headers = { Host: 'vibe.example.test', Origin: 'https://vibe.example.test', 'Content-Type': 'application/json' };
    const response = await fetch(base + '/api/member/start', { method: 'POST', headers, body: '{}' });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('set-cookie'), /(?:^|;)\s*Secure(?:;|$)/i);
    const rejected = await fetch(base + '/api/member/start', { method: 'POST',
      headers: { ...headers, Origin: 'https://attacker.example.test' }, body: '{}' });
    assert.equal(rejected.status, 403);
  } finally {
    child.kill(); await once(child, 'exit'); await rm(directory, { recursive: true, force: true });
  }
});
