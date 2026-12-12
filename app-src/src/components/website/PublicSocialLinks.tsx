import React,{useEffect,useState} from 'react';
const channels=['LinkedIn','Facebook','Instagram','YouTube','TikTok'];
const hosts:Record<string,string[]>={LinkedIn:['linkedin.com','www.linkedin.com'],Facebook:['facebook.com','www.facebook.com'],Instagram:['instagram.com','www.instagram.com'],YouTube:['youtube.com','www.youtube.com'],TikTok:['tiktok.com','www.tiktok.com']};
export function PublicSocialLinks(){
 const [profiles,setProfiles]=useState<Record<string,string>>({});
 useEffect(()=>{const c=new AbortController();fetch('/api/marketing/social-profiles',{signal:c.signal}).then(r=>r.ok?r.json():null).then(d=>{if(d?.profiles)setProfiles(d.profiles);}).catch(()=>{});return()=>c.abort();},[]);
 const links=channels.flatMap(channel=>{try{const url=new URL(profiles[channel]);return url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&hosts[channel].includes(url.hostname)?[{channel,url:url.href}]:[];}catch{return[];}});
 if(!links.length)return null;
 return <section aria-label="Follow Arina Global Sourcing" className="border-t border-[#d0d8ce] bg-[#e8ede3] px-5 py-8"><div className="mx-auto max-w-[1200px]"><h2 className="font-serif text-2xl text-[#163b30]">Follow our apparel collections</h2><p className="mt-2 text-sm text-[#52615a]">Connect with Arina Global Sourcing Co. for seasonal collection updates and sourcing discussions.</p><nav className="mt-4 flex flex-wrap gap-2">{links.map(({channel,url})=><a key={channel} href={url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-[#aebbb1] bg-white px-4 py-2 text-sm font-semibold text-[#163b30] hover:bg-[#dce6d7]">{channel}</a>)}</nav></div></section>;
}
