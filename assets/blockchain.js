const get=id=>document.getElementById(id);
const provider=window.ethereum;
let connected=false;
function address(accounts){
  const value=Array.isArray(accounts)?accounts[0]:null;
  if(!value||!/^0x[0-9a-f]{40}$/i.test(value)){
    disconnect('No wallet account is connected.');
    return false;
  }
  get('wallet-address').textContent=value;
  return true;
}
function chain(value){
  get('wallet-chain').textContent=typeof value==='string'&&/^0x[0-9a-f]+$/i.test(value)?BigInt(value).toString():'Unavailable';
}
function disconnect(message){
  connected=false;
  get('connect').hidden=false;
  get('disconnect').hidden=get('wallet-details').hidden=true;
  get('wallet-address').textContent=get('wallet-chain').textContent='';
  get('wallet-status').textContent=message;
}
get('connect').onclick=async()=>{
  if(typeof provider?.request!=='function'){
    disconnect('Open this hall in a browser with an Ethereum-compatible wallet.');
    return;
  }
  get('connect').disabled=true;
  try{
    const accounts=await provider.request({method:'eth_requestAccounts'});
    const currentChain=await provider.request({method:'eth_chainId'});
    if(!address(accounts))return;
    chain(currentChain);connected=true;
    get('wallet-details').hidden=get('disconnect').hidden=false;
    get('connect').hidden=true;
    get('wallet-status').textContent='Wallet connected for this visit.';
  }catch(error){
    disconnect(error?.code===4001?'Wallet connection declined.':'Could not connect to the wallet.');
  }finally{get('connect').disabled=false}
};
get('disconnect').onclick=()=>disconnect('Wallet disconnected from this hall.');
provider?.on?.('accountsChanged',accounts=>{if(connected)address(accounts)});
provider?.on?.('chainChanged',value=>{if(connected)chain(value)});
provider?.on?.('disconnect',()=>{if(connected)disconnect('The wallet provider disconnected.')});
