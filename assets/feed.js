'use strict';
const byId = id => document.getElementById(id);
const memberFeed = '/api/member/feed';
const venue = new URLSearchParams(location.search).get('venue');
const lobbies = {
  arena:['App Arena','Share an app demo or competition entry and give other builders feedback.','Share a demo or entry'],
  meetings:['Meeting Tower','Post a meeting time and an optional call link. Coordinate in the replies.','Host a meeting'],
  exchange:['Business Exchange','Share business milestones or optional revenue, profit, and margin updates.','Share a business update']
};
const lobby=Object.hasOwn(lobbies,venue)?lobbies[venue]:null;
if(lobby){
  document.title=lobby[0]+' · Vibe Tribe';
  document.querySelector('main h1').textContent=lobby[0];
  document.querySelector('main > p').textContent=lobby[1];
  document.querySelector('label[for=update]').textContent=lobby[2];
}
let view = 'everyone', handle = null, cursor = null, generation = 0;

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}
async function request(path, method = 'GET', data) {
  const response = await fetch(path, {method, headers:data && {'Content-Type':'application/json'}, body:JSON.stringify(data)});
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'That action could not be completed. Please try again.');
  return result;
}
async function run(button, work) {
  if (button.disabled) return;
  button.disabled = true;
  byId('status').textContent = '';
  try { await work(); }
  catch (error) { byId('status').textContent = error.message; }
  finally { button.disabled = false; }
}
function requireHandle() {
  if (handle) return true;
  byId('handle').focus();
  byId('status').textContent = 'Choose a handle to participate.';
  return false;
}
function author(item) {
  const line = node('div', undefined, 'byline');
  line.append(node('strong','@' + item.handle));
  const stamp = node('time',new Date(item.created).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}));
  stamp.dateTime = item.created;
  line.append(stamp);
  if (item.room) {
    const link = node('a','View profile');
    link.href = '/#p/' + encodeURIComponent(item.room);
    line.append(link);
  }
  if (handle !== item.handle) {
    const follow = node('button',item.following ? 'Unfollow' : 'Follow');
    follow.dataset.creator = item.handle;
    follow.setAttribute('aria-label',follow.textContent + ' @' + item.handle);
    follow.onclick = () => run(follow,async () => {
      if (!requireHandle()) return;
      const next = follow.textContent === 'Follow';
      await request(memberFeed + '/follows/' + encodeURIComponent(item.handle),'PUT',{following:next});
      for (const other of document.querySelectorAll('button[data-creator]')) {
        if (other.dataset.creator !== item.handle) continue;
        other.textContent = next ? 'Unfollow' : 'Follow';
        other.setAttribute('aria-label',other.textContent + ' @' + item.handle);
      }
      if (view === 'following' && !next) await load();
    });
    line.append(follow);
  }
  return line;
}
function article(item) {
  const card = node('article');
  const toggle = node('button');
  let count = item.replies;
  const updateCount = () => { toggle.textContent = count === 0 ? 'Reply' : count + (count === 1 ? ' reply' : ' replies'); };
  updateCount();
  const thread = node('div',undefined,'thread');
  thread.hidden = true;
  thread.id = 'thread-' + item.id;
  toggle.setAttribute('aria-controls',thread.id);
  toggle.setAttribute('aria-expanded','false');
  const list = node('div'), more = node('button','More replies');
  let after = 0;
  async function readThread(reset) {
    const data = await request('/api/feed/' + item.id + '/replies?after=' + (reset ? 0 : after));
    if (reset) list.replaceChildren();
    for (const reply of data.items) {
      const row = node('div',undefined,'reply');
      row.append(author(reply),node('p',reply.body,'body'));
      list.append(row);
      after = reply.id;
    }
    more.hidden = !data.more;
  }
  more.onclick = () => run(more,() => readThread(false));
  const form = node('form'), label = node('label','Your reply'), input = node('textarea'), send = node('button','Send reply');
  input.id = 'reply-' + item.id;
  label.htmlFor = input.id;
  input.rows = 2; input.maxLength = 1200; input.required = true;
  form.append(label,input,send);
  form.onsubmit = event => {
    event.preventDefault();
    run(send,async () => {
      if (!requireHandle()) return;
      await request(memberFeed + '/updates/' + item.id + '/replies','POST',{body:input.value});
      input.value = ''; count++; updateCount();
      byId('status').textContent = 'Reply added.';
      await readThread(true);
    });
  };
  thread.append(list,more,form);
  toggle.onclick = () => run(toggle,async () => {
    if (thread.hidden) await readThread(true);
    thread.hidden = !thread.hidden;
    toggle.setAttribute('aria-expanded',String(!thread.hidden));
  });
  const body=node('p',undefined,'body');
  for(const piece of item.body.split(/(https?:\/\/[^\s]+)/g)){
    if(/^https?:\/\//.test(piece)&&URL.canParse(piece)){
      const link=node('a',piece);link.href=piece;link.rel='noopener noreferrer';link.target='_blank';body.append(link);
    }else body.append(document.createTextNode(piece));
  }
  card.append(author(item),body,toggle,thread);
  if(item.venue==='arena'){
    card.id='entry-'+item.id;
    const score=node('small',item.votes+' votes');
    card.append(score);
    if(item.handle!==handle){
      let voted=Boolean(item.voted);
      const vote=node('button',voted?'Remove vote':'Vote');
      vote.setAttribute('aria-pressed',String(voted));
      vote.onclick=()=>run(vote,async()=>{
        if(!requireHandle())return;
        const result=await request(memberFeed+'/updates/'+item.id+'/vote','PUT',{vote:!voted});
        voted=!voted;
        vote.setAttribute('aria-pressed',String(voted));
        vote.textContent=voted?'Remove vote':'Vote';
        score.textContent=result.votes+' votes';
        if(byId('arena-results').open)await rankings();
      });
      card.append(vote);
    }
  }
  return card;
}
async function load(append = false) {
  const version = ++generation;
  const params = new URLSearchParams({view,...(lobby?{venue}:{})});
  if (append && cursor) params.set('before',cursor);
  const data = await request('/api/feed?' + params);
  if (version !== generation) return;
  handle = data.handle;
  byId('join').hidden = Boolean(handle);
  byId('compose').hidden = !handle;
  byId('identity').textContent = handle ? 'Posting as @' + handle : '';
  const list = byId('updates');
  if (!append) list.replaceChildren();
  for (const item of data.items) list.append(article(item));
  if (!append && !data.items.length) list.append(node('p',view === 'everyone' ? 'No build updates yet. Share what you’re working on.' : 'Updates from the creators you follow will appear here.'));
  cursor = data.items.at(-1)?.id;
  byId('older').hidden = !data.more;
}
function submit(id, action) {
  const form = byId(id);
  form.onsubmit = event => { event.preventDefault(); run(form.querySelector('button'),action); };
}
submit('join', async () => {
  await request('/api/member/start','POST',{});
  await request(memberFeed+'/join','POST',{handle:byId('handle').value});
  await load();
  byId('update').focus();
});
function selectView(selected) {
  view = selected;
  for (const name of ['everyone','following']) byId(name).setAttribute('aria-pressed',String(name === view));
}
submit('compose', async () => {
  await request(memberFeed+'/updates','POST',{body:byId('update').value,venue});
  byId('update').value = '';
  selectView('everyone');
  await load();
  byId('status').textContent = 'Update posted.';
});
for (const name of ['everyone','following']) byId(name).onclick = () => run(byId(name),async () => { selectView(name); await load(); });
byId('older').onclick = () => run(byId('older'),() => load(true));
byId('refresh').onclick = () => run(byId('refresh'),() => load());
async function rankings(){
  const rows=await request('/api/arena/results');
  byId('rankings').replaceChildren(...rows.map(row=>node('li','@'+row.handle+' · '+row.votes+' votes')));
}
if(venue==='arena'){
  byId('arena-results').hidden=false;
  byId('arena-results').addEventListener('toggle',()=>{
    if(byId('arena-results').open)rankings().catch(error=>{byId('status').textContent=error.message});
  });
}
load().catch(error => { byId('status').textContent = error.message; });
