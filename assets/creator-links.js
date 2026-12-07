'use strict';

const creatorPlatforms = {
  'github.com': 'GitHub', 'gitlab.com': 'GitLab', 'codepen.io': 'CodePen',
  'kick.com': 'Kick', 'twitch.tv': 'Twitch', 'snapchat.com': 'Snapchat',
  'youtube.com': 'YouTube', 'youtu.be': 'YouTube', 'instagram.com': 'Instagram',
  'x.com': 'X', 'twitter.com': 'X', 'tiktok.com': 'TikTok',
  'linkedin.com': 'LinkedIn', 'rumble.com': 'Rumble', 'bsky.app': 'Bluesky',
  'threads.com': 'Threads', 'threads.net': 'Threads', 'facebook.com': 'Facebook',
  'discord.gg': 'Discord', 'discord.com': 'Discord', 'substack.com': 'Substack',
  'behance.net': 'Behance', 'dribbble.com': 'Dribbble', 'itch.io': 'itch.io',
  'patreon.com': 'Patreon', 'spotify.com': 'Spotify', 'soundcloud.com': 'SoundCloud'
};

function renderCreatorLinks(container, links = [], media = []) {
  container.replaceChildren();
  container.classList.add('creator-links');
  for (const link of links) {
    const url = new URL(link);
    const platform = Object.keys(creatorPlatforms).find(domain =>
      url.hostname === domain || url.hostname.endsWith('.' + domain));
    const anchor = document.createElement('a');
    anchor.href = url.href;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.textContent = media.find(item=>item.url===link)?.label || (platform ? creatorPlatforms[platform] : url.hostname);
    if(!media.some(item=>item.url===link&&item.label)){
      if(platform==='youtube.com' && url.pathname.endsWith('/shorts'))anchor.textContent='YouTube Shorts';
      if(platform==='youtube.com' && url.pathname.endsWith('/streams'))anchor.textContent='YouTube livestreams';
      if(!platform && url.pathname!=='/')anchor.textContent=url.hostname+url.pathname;
    }
    anchor.title = url.href;
    container.append(anchor);
  }
  container.hidden = !container.childElementCount;
}
