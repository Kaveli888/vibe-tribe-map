// Channel artwork comes from the public YouTube profile header.
export function channelPath(value){
  if(typeof value!=='string'||value.length>2000)return null;
  let path=value.trim();
  if(path.startsWith('https://')){
    const url=URL.parse(path);
    if(!url || !['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname))return null;
    try{path=decodeURIComponent(url.pathname)}catch{return null}
  }
  const match=path.match(/^\/?(@[\p{L}\p{N}_.·-]+|channel\/UC[A-Za-z0-9_-]{22})(?:\/(?:shorts|videos|about|streams)?)?$/u);
  return match?.[1]||null;
}
export function isChannelImage(value){
  if(typeof value!=='string'||value.length>4096)return false;
  const url=URL.parse(value);
  return url?.protocol==='https:' && ['yt3.googleusercontent.com','yt3.ggpht.com'].includes(url.hostname) && !url.username&&!url.password&&!url.port;
}
export async function channelArt(path){
  const response=await fetch('https://www.youtube.com/'+path,{headers:{'User-Agent':'Mozilla/5.0','Accept-Language':'en'},signal:AbortSignal.timeout(10000),redirect:'error'});
  if(!response.ok)throw new Error();
  const html=await response.text();
  const match=html.match(/var ytInitialData\s*=\s*([\s\S]*?);\s*<\/script>/);
  const data=JSON.parse(match[1]);
  const meta=data.metadata.channelMetadataRenderer;
  const header=data.header?.pageHeaderRenderer?.content?.pageHeaderViewModel;
  const sources=header?.banner?.imageBannerViewModel?.image?.sources||[];
  const banner=sources.find(item=>item.width>=1060)||sources.at(-1);
  const avatar=meta.avatar?.thumbnails?.at(-1)?.url;
  if(!isChannelImage(avatar))throw new Error();
  return {url:'https://www.youtube.com/'+path,avatar,banner:isChannelImage(banner?.url)?banner.url:null};
}
