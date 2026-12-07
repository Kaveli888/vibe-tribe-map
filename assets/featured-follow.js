// Read on arrival; create a member session only when the visitor chooses to follow.
export function nicFollowButton(){
  const control=document.createElement('button');
  const status=document.createElement('span');
  control.type='button';control.className='room-link';
  status.setAttribute('role','status');status.className='room-follow-status';
  const endpoint='/api/member/featured/featured-nic/follow';
  let following;
  function render(value){
    following=value;
    control.textContent=value?'Following Nic':'Follow Nic';
    control.title=value?'Unfollow Nic on Vibe Tribe':'Follow Nic on Vibe Tribe';
    control.setAttribute('aria-pressed',String(value));
  }
  async function read(){
    const response=await fetch(endpoint,{cache:'no-store'});
    if(!response.ok)throw new Error();
    const data=await response.json();render(data.following);
  }
  async function load(){
    control.disabled=true;
    try{await read();status.textContent=''}
    catch{control.textContent='Retry follow status';status.textContent='Could not load follow status.'}
    finally{control.disabled=false}
  }
  control.textContent='Follow Nic';
  control.onclick=async()=>{
    if(following===undefined){await load();return}
    control.disabled=true;status.textContent='';
    try{
      const session=await fetch('/api/member/start',{method:'POST'});
      if(!session.ok)throw new Error();
      const response=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({following:!following})});
      if(!response.ok)throw new Error();
      render((await response.json()).following);
    }catch{status.textContent='Could not save your follow. Try again.'}
    finally{control.disabled=false}
  };
  load();
  return [control,status];
}
