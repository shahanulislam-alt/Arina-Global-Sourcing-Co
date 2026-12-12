import React,{useEffect,useState} from 'react';
const primary=['Facebook','LinkedIn','Instagram','Pinterest'] as const;
const optional=['YouTube','TikTok'] as const;
const channels=[...primary,...optional];
type Channel=typeof channels[number];
const hosts:Record<Channel,string[]>={LinkedIn:['linkedin.com','www.linkedin.com'],Facebook:['facebook.com','www.facebook.com'],Instagram:['instagram.com','www.instagram.com'],Pinterest:['pinterest.com','www.pinterest.com','uk.pinterest.com','de.pinterest.com','fr.pinterest.com','jp.pinterest.com','kr.pinterest.com'],YouTube:['youtube.com','www.youtube.com'],TikTok:['tiktok.com','www.tiktok.com']};
const colors:Record<Channel,string>={Facebook:'#1877F2',LinkedIn:'#0A66C2',Instagram:'#C13584',Pinterest:'#E60023',YouTube:'#FF0000',TikTok:'#161823'};
function SocialIcon({channel,small=false}:{channel:Channel;small?:boolean}){
 return <span className={(small?"h-8 w-8":"h-10 w-10")+" flex shrink-0 items-center justify-center rounded-full text-white"} style={{backgroundColor:colors[channel]}} aria-hidden="true">
 <svg width={small?18:22} height={small?18:22} viewBox="0 0 24 24" fill="currentColor" focusable="false">
 {channel==='Facebook'&&<path d="M14 21v-8h2.7l.4-3H14V8c0-.9.3-1.5 1.6-1.5H17V3.8c-.7-.1-1.6-.2-2.5-.2-2.6 0-4.4 1.6-4.4 4.5V10H7.5v3h2.6v8z"/>}
 {channel==='LinkedIn'&&<><circle cx="5" cy="5" r="2"/><path d="M3 9h4v12H3zM10 9h3.8v1.6h.1c.7-1.2 2-1.9 3.5-1.9 3.7 0 4.6 2.4 4.6 5.5V21h-4v-6c0-1.5-.3-2.8-2-2.8s-2 1.3-2 2.8v6h-4z"/></>}
 {channel==='Instagram'&&<><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="17.5" cy="6.6" r="1.2"/></>}
 {channel==='Pinterest'&&<path d="M12 2C6.5 2 2 6.1 2 11.8c0 4.1 2.3 7.3 5.6 8.7-.1-.7-.2-1.9 0-2.7l1.2-5.1s-.3-.7-.3-1.7c0-1.7.9-3 2.1-3 1 0 1.5.7 1.5 1.6 0 1-.6 2.5-1 3.8-.3 1.1.6 2 1.7 2 2 0 3.4-2.5 3.4-5.3 0-2.1-1.4-3.7-4-3.7-2.9 0-4.7 2.2-4.7 4.6 0 .8.2 1.5.6 2 .2.2.2.4.1.6l-.2.9c-.1.3-.3.4-.6.3-1.5-.6-2.2-2.3-2.2-4 0-3 2.6-6.6 7.5-6.6 4 0 6.5 2.9 6.5 6 0 4.1-2.3 7.2-5.7 7.2-1.1 0-2.2-.6-2.6-1.3l-.7 2.7c-.2.9-.7 1.8-1.1 2.5.9.3 1.9.5 2.9.5 5.5 0 10-4.4 10-10S17.5 2 12 2z"/>}
 {channel==='YouTube'&&<><rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 6 3-6 3z" fill="#FF0000"/></>}
 {channel==='TikTok'&&<path d="M15 2h3c.2 2.4 1.6 4 4 4.5v3.1c-1.5-.1-2.9-.6-4-1.5v7.5a6 6 0 1 1-6.7-6v3.2a2.9 2.9 0 1 0 3.7 2.8z"/>}
 </svg></span>;
}
export function PublicSocialLinks({compact=false}:{compact?:boolean}){
 const [profiles,setProfiles]=useState<Record<string,string>>({});
 useEffect(()=>{const c=new AbortController();fetch('/api/marketing/social-profiles',{signal:c.signal,cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{if(d?.profiles)setProfiles(d.profiles);}).catch(()=>{});return()=>c.abort();},[]);
 function linkFor(channel:Channel){try{const u=new URL(profiles[channel]);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts[channel].includes(u.hostname)&&u.pathname!=='/'&&!u.search&&!u.hash?u.href:undefined;}catch{return undefined;}}
 const links=channels.map(channel=>({channel,url:linkFor(channel)})).filter(x=>x.url||primary.some(c=>c===x.channel));
 if(compact)return <section aria-label="Social media quick links" className="border-t border-[#dce3db] bg-[#e8ede3]/70">
 <div className="mx-auto flex w-[min(1200px,calc(100%-32px))] flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1.5 sm:justify-end">
 <span className="text-[11px] font-semibold text-[#52615a] sm:mr-2">Follow us</span>
 <nav aria-label="Social media profiles" className="flex flex-wrap items-center gap-2">
 {links.map(({channel,url})=>url?<a key={channel} href={url} target="_blank" rel="noopener noreferrer" aria-label={'Follow Arina Global Sourcing on '+channel} title={channel} className="inline-flex rounded-full transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#163b30]"><SocialIcon channel={channel} small/></a>:<span key={channel} role="img" aria-label={channel+' — coming soon'} title={channel+' — coming soon'} className="inline-flex rounded-full"><SocialIcon channel={channel} small/></span>)}
 </nav></div></section>;
 const cls="flex min-w-[144px] items-center gap-3 rounded-2xl border border-[#cbd6ca] bg-white px-4 py-3 text-[#163b30]";
 return <section aria-label="Follow Arina Global Sourcing" className="border-t border-[#d0d8ce] bg-[#e8ede3] px-5 py-8"><div className="mx-auto max-w-[1200px]"><h2 className="font-serif text-2xl text-[#163b30]">Connect with Arina Global Sourcing</h2><p className="mt-2 text-sm text-[#52615a]">Follow our apparel collections, fashion inspiration and international sourcing updates.</p><nav aria-label="Company social media" className="mt-5 grid grid-cols-2 gap-3 md:flex md:flex-wrap">{links.map(({channel,url})=>url?<a key={channel} href={url} target="_blank" rel="noopener noreferrer" className={cls+" transition-colors hover:border-[#668046] hover:bg-[#f6f7f1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#163b30]"} aria-label={'Follow Arina Global Sourcing on '+channel}><SocialIcon channel={channel}/><span className="text-sm font-bold">{channel}</span></a>:<span key={channel} className={cls}><SocialIcon channel={channel}/><span><span className="block text-sm font-bold">{channel}</span><span className="block text-[11px] text-[#52615a]">Coming soon</span></span></span>)}</nav></div></section>;
}
