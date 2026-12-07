import {promisify} from 'node:util';
import {randomBytes,randomUUID,scrypt,timingSafeEqual} from 'node:crypto';

const derive=promisify(scrypt);
const handlePattern=/^[a-z0-9_]{2,24}$/;
export function registerAccounts(app,db,session,signIn){
  db.exec('CREATE TABLE IF NOT EXISTS accounts(handle TEXT PRIMARY KEY, member TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, verifier TEXT NOT NULL)');
  const account=db.prepare('SELECT * FROM accounts WHERE handle=?');
  const byMember=db.prepare('SELECT handle FROM accounts WHERE member=?');
  const feedHandle=db.prepare('SELECT handle FROM feed_creators WHERE member=?');
  const limit=new Map();
  app.get('/api/member/account',(req,res)=>{
    const member=session(req,'member')?.member;
    if(!member)return res.json({handle:null});
    res.json({handle:byMember.get(member)?.handle??null,existingHandle:feedHandle.get(member)?.handle??null});
  });
  app.delete('/api/member/account',(req,res)=>{
    const current=session(req,'member');
    if(current)db.prepare('DELETE FROM sessions WHERE token=?').run(current.token);
    res.clearCookie('vibe_member',{path:'/api'}).json({ok:true});
  });
  app.post('/api/member/account',(req,res,next)=>{
    void authenticate(req,res).catch(next);
  });
  async function authenticate(req,res){
    const {mode,passphrase}=req.body??{},handle=String(req.body?.handle??'').trim().toLowerCase();
    if(!['create','sign-in'].includes(mode)||!handlePattern.test(handle)||typeof passphrase!=='string'||passphrase.length<10||passphrase.length>128)
      return res.status(400).json({error:'Use a neighborhood handle and a passphrase of 10 to 128 characters.'});
    const now=Date.now();
    for(const [ip,bucket] of limit)if(bucket.end<=now)limit.delete(ip);
    const bucket=limit.get(req.ip)??{attempts:0,end:now+60000};
    if(++bucket.attempts>18)return res.status(429).json({error:'Wait a minute before trying again.'});
    limit.set(req.ip,bucket);
    const existing=account.get(handle),salt=existing?.salt??randomBytes(24).toString('hex');
    const verifier=await derive(passphrase,salt,64);
    if(mode==='sign-in'){
      if(!existing||!timingSafeEqual(verifier,Buffer.from(existing.verifier,'hex')))
        return res.status(401).json({error:'That handle and passphrase did not match.'});
      signIn(res,'member',existing.member);
      return res.json({handle});
    }
    const current=session(req,'member')?.member;
    db.exec('BEGIN IMMEDIATE');
    try{
      const profile=current?feedHandle.get(current):undefined;
      if(account.get(handle)||(current&&byMember.get(current))||(profile&&profile.handle.toLowerCase()!==handle)||
          db.prepare('SELECT 1 FROM feed_creators WHERE handle=? AND member<>?').get(handle,current??'')){
        db.exec('ROLLBACK');
        return res.status(409).json({error:'That handle belongs to an existing profile. Use your current handle or sign in.'});
      }
      const member=current??randomUUID();
      if(!current)db.prepare('INSERT INTO members(id) VALUES(?)').run(member);
      if(!profile)db.prepare('INSERT INTO feed_creators(member,handle) VALUES(?,?)').run(member,handle);
      db.prepare('INSERT INTO accounts VALUES(?,?,?,?)').run(handle,member,salt,verifier.toString('hex'));
      signIn(res,'member',member);
      db.exec('COMMIT');
      res.json({handle});
    }catch(error){db.exec('ROLLBACK');throw error}
  }
}
