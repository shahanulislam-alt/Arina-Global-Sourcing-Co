export const CHANNELS = ['LinkedIn','Facebook','Instagram','Pinterest','YouTube','TikTok'] as const;
export type SocialChannel = typeof CHANNELS[number];
export type SocialProfiles = Partial<Record<SocialChannel,string>>;
export const SOCIAL_PROFILES_KEY = 'marketing:social-profiles:v1';
export const CAMPAIGNS_KEY = 'marketing:scheduled-campaigns:v1';
export const CAMPAIGN_SETTINGS_KEY = 'marketing:settings:v1';
export const CAMPAIGN_CRON = '0 3 * * TUE,FRI';
export type Campaign = {id:string;createdAt:string;market:string;topic:string;content:string;source:'AI'|'Template';status:'Draft'|'Approved'|'Published manually'};
const hosts: Record<SocialChannel,string[]> = {
  LinkedIn:['linkedin.com','www.linkedin.com'],
  Facebook:['facebook.com','www.facebook.com'],
  Instagram:['instagram.com','www.instagram.com'],
  Pinterest:['pinterest.com','www.pinterest.com','uk.pinterest.com','de.pinterest.com','fr.pinterest.com','jp.pinterest.com','kr.pinterest.com'],
  YouTube:['youtube.com','www.youtube.com'],
  TikTok:['tiktok.com','www.tiktok.com'],
};
export function validateProfiles(value:unknown):SocialProfiles {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid social profiles.');
  const source=value as Record<string,unknown>, result:SocialProfiles={};
  for(const channel of CHANNELS){
    const raw=source[channel];
    if(raw===undefined||raw==='')continue;
    if(typeof raw!=='string'||raw.length>300)throw Error('Invalid '+channel+' profile URL.');
    let url:URL;
    try{url=new URL(raw.trim());}catch{throw Error('Enter the full HTTPS '+channel+' profile URL.');}
    if(url.protocol!=='https:'||url.username||url.password||url.port||!hosts[channel].includes(url.hostname)||url.pathname==='/'||url.search||url.hash)throw Error('Enter a direct '+channel+' company profile URL, without tracking parameters.');
    result[channel]=url.href;
  }
  return result;
}
const markets=['UK','USA','EU','Japan','South Korea'];
const topics=['Circular knit and jersey collections','Woven and tailored apparel','Seasonal outerwear and layering','Knitwear and gymwear development','Denim apparel','Caps, towels, bedding and handicrafts','Sampling, FOB costing and production follow-up'];
export function campaignSpec(scheduledTime:number) {
  const date=new Date(scheduledTime);
  const day=date.getUTCDay();
  if(day!==2&&day!==5)return null;
  const weeks=Math.floor(scheduledTime/604800000);
  const n=weeks*2+(day===5?1:0);
  return {id:date.toISOString().slice(0,10),market:markets[((n%markets.length)+markets.length)%markets.length],topic:topics[((weeks+(day===5?2:0))%topics.length+topics.length)%topics.length]};
}
export function campaignTemplate(market:string,topic:string) {
  const intro=topic+' — apparel development and sourcing for fashion brands and retail buyers in '+market+'.';
  const copy='Arina Global Sourcing Co. connects your next collection brief with our Dublin and Dhaka merchandising teams. Discuss fabric options, sampling, FOB costing and production coordination.';
  const link=(platform:string)=>'https://arinaglobalsourcing.com/?utm_source='+platform.toLowerCase()+'&utm_medium=social&utm_campaign=buyer-enquiry#contact';
  const profile='Company profile: https://arinaglobalsourcing.com/company-profile.pdf';
  return 'LINKEDIN\n'+intro+'\n'+copy+'\nRequest a sourcing discussion: '+link('LinkedIn')+'\n'+profile+'\n\nFACEBOOK\n'+intro+'\n'+copy+'\nShare your buyer brief: '+link('Facebook')+'\n'+profile+'\n\nINSTAGRAM\n'+intro+'\n'+copy+'\nVisit the enquiry link in the company bio.\n#ApparelSourcing #FashionBuying #GarmentSourcing\n\nYOUTUBE\nTitle: '+topic+' | Arina Global Sourcing\n30-second video: Open with approved collection imagery, then show fabric and product details, finish with the company contact and enquiry link: '+link('YouTube')+'\n\nTIKTOK\n20-second storyboard: approved garment lookbook, close-up fabrication, then “Share your next sourcing brief.” Use the company bio link.\n\nVisual brief: use approved company product photos only. Review all copy before publishing.';
}
export const LEAD_STAGES=['Received','Under Review','Contacted','Quoted','Order Confirmed','Closed'] as const;
