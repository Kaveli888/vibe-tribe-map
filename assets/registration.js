import {plotLabel,plotCount} from './plot-grid.js';

const form=document.querySelector('#account');
const status=document.querySelector('#registration-status');
const build=document.querySelector('#build');
const value=Number(new URLSearchParams(location.search).get('plot'));
const plot=Number.isInteger(value)&&value>=1&&value<=plotCount?value:null;
if(plot){
  document.querySelector('#chosen').textContent='Selected plot '+plotLabel(plot);
  build.href='/square?plot='+plot;
  build.textContent='Apply for plot '+plotLabel(plot)+' ↗';
}
function signedIn(handle,created=false){
  if(new URLSearchParams(location.search).get('from')==='workspace'){location.replace('/workspace.html');return}
  form.hidden=true;
  status.textContent=created?'Account created. Step out of the globe to meet the neighborhood, or start your application.':'Signed in as @'+handle+'.';
  document.querySelector('#account-actions').hidden=false;
}
form.onsubmit=async event=>{
  event.preventDefault();
  const {handle,passphrase}=Object.fromEntries(new FormData(form)),mode=event.submitter.value;
  const buttons=form.querySelectorAll('button');buttons.forEach(button=>button.disabled=true);
  try{
    const response=await fetch('/api/member/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({handle,passphrase,mode})});
    const result=await response.json();
    if(!response.ok)throw new Error(result.error);
    form.reset();signedIn(result.handle,mode==='create');
  }catch(error){status.textContent=error.message}
  finally{buttons.forEach(button=>button.disabled=false)}
};
fetch('/api/member/account').then(async response=>{
  const account=await response.json();
  if(!response.ok)throw new Error(account.error);
  if(account.handle)signedIn(account.handle);
  else if(account.existingHandle)form.elements.handle.value=account.existingHandle;
}).catch(error=>{status.textContent=error.message});

document.querySelector('#sign-out').onclick=async()=>{
  try{
    const response=await fetch('/api/member/account',{method:'DELETE'});
    if(!response.ok)throw new Error('Sign-out could not be completed.');
    form.hidden=false;document.querySelector('#account-actions').hidden=true;
    status.textContent='Signed out.';
  }catch(error){status.textContent=error.message}
};
