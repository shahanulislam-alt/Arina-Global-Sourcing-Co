// Gmail send-only pilot. No Google refresh token or password is retained.
// OAuth state and access tokens are authenticated-encrypted, short-lived, host-only cookies.
const enc=new TextEncoder(),dec=new TextDecoder();
// Reject redirects without relying on runtime support for redirect:"error".
async function googleFetch(url,options){const r=await fetch(url,{...options,redirect:'manual'});if(r.status>=300&&r.status<400)throw new Error('Unexpected Google redirect');return r}

const scope='https://www.googleapis.com/auth/gmail.send',readScope='https://www.googleapis.com/auth/gmail.readonly';
const reply=(v,status=200,headers={})=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)};
const url64=bytes=>b64(bytes).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),x=>x.charCodeAt(0));
const random=()=>url64(crypto.getRandomValues(new Uint8Array(32)));
const configured=e=>typeof e.GMAIL_CLIENT_ID==='string'&&e.GMAIL_CLIENT_ID.endsWith('.apps.googleusercontent.com')&&typeof e.GMAIL_CLIENT_SECRET==='string'&&e.GMAIL_CLIENT_SECRET.length>10&&typeof e.GMAIL_SESSION_KEY==='string'&&e.GMAIL_SESSION_KEY.length>=32;
const cookie=(name,value,max)=>name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+max;
const getCookie=(req,name)=>(req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1);
async function key(e){return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode(e.GMAIL_SESSION_KEY)),{name:'AES-GCM'},false,['encrypt','decrypt'])}
async function seal(value,e,purpose){const iv=crypto.getRandomValues(new Uint8Array(12));const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(purpose)},await key(e),enc.encode(JSON.stringify(value))));const bytes=new Uint8Array(iv.length+encrypted.length);bytes.set(iv);bytes.set(encrypted,iv.length);return url64(bytes)}
async function open(value,e,purpose){try{if(!value||value.length>3900)return null;const b=un64(value);return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:enc.encode(purpose)},await key(e),b.slice(12))))}catch{return null}}
import {validAddress,addressList,filesForMail} from './compose.mjs';
export function buildMime({sender,recipient,subject,body,cc='',bcc='',attachments='[]'}){
 if(!validAddress(sender)||!validAddress(recipient)||typeof subject!=='string'||/[\r\n]/.test(subject)||subject.length>300||typeof body!=='string'||body.length>50000)throw Error('Invalid email fields');
 // RFC 2047 encoded words folded at safe UTF-8 character boundaries.
 let words=[],chunk='',length=0;for(const char of subject){const n=enc.encode(char).length;if(length+n>42){words.push('=?UTF-8?B?'+b64(enc.encode(chunk))+'?=');chunk='';length=0}chunk+=char;length+=n}if(chunk)words.push('=?UTF-8?B?'+b64(enc.encode(chunk))+'?=');
 const body64=b64(enc.encode(body.replace(/\r?\n/g,'\r\n'))).match(/.{1,76}/g)?.join('\r\n')||'';
 const copy=addressList(cc),blind=addressList(bcc),files=filesForMail(typeof attachments==='string'?JSON.parse(attachments):attachments);
 const headers=['From: '+sender,'To: '+recipient,...(copy?['Cc: '+copy]:[]),...(blind?['Bcc: '+blind]:[]),'Subject: '+words.join('\r\n '),'Date: '+new Date().toUTCString(),'MIME-Version: 1.0'];
 const plain=['Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',body64];
 if(!files.length)return url64(enc.encode([...headers,...plain].join('\r\n')));
 const boundary='arina-'+random();const parts=[...headers,'Content-Type: multipart/mixed; boundary="'+boundary+'"','','--'+boundary,...plain];
 for(const a of files){const name=a.name.replace(/[^A-Za-z0-9._ -]/g,'_');const utf=encodeURIComponent(a.name).replace(/['()*]/g,x=>'%'+x.charCodeAt(0).toString(16).toUpperCase());parts.push('--'+boundary,'Content-Type: '+a.type,'Content-Transfer-Encoding: base64','Content-Disposition: attachment; filename="'+name+'"; filename*=UTF-8\'\''+utf,'',a.data.match(/.{1,76}/g).join('\r\n'))}
 parts.push('--'+boundary+'--','');return url64(enc.encode(parts.join('\r\n')));
}
const STATE='__Host-arina-gmail-state',SESSION='__Host-arina-gmail-session';
function callbackResponse(result,sessionCookie){const h=new Headers({'Location':'/?gmail='+result,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});h.append('Set-Cookie',cookie(STATE,'',0));if(sessionCookie)h.append('Set-Cookie',sessionCookie);return new Response(null,{status:303,headers:h})}
async function session(req,e,user,login){if(!configured(e))return null;const s=await open(getCookie(req,SESSION),e,'gmail-session');return s&&s.exp>Date.now()&&s.mailbox===user.address&&s.email===login&&typeof s.token==='string'?s:null}
// Read-only, on-demand inbox: never store provider messages or HTML in D1.
const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(id);
const mailHeader=(m,name)=>String((m.payload?.headers||[]).find(x=>String(x.name).toLowerCase()===name)?.value||'').slice(0,1500);
function bareAddress(s){const m=s.match(/<([^<>]+)>\s*$/);const a=(m?m[1]:s).trim();return validAddress(a)?a:''}
export function previewMessage(m,full=false){
 const sender=mailHeader(m,'from'),replyAddress=bareAddress(mailHeader(m,'reply-to'))||bareAddress(sender),snippet=String(m.snippet||'').slice(0,1200);
 let text='',hasAttachments=false;
 if(full){const walk=(part,depth=0)=>{if(!part||depth>8)return;if(part.filename||part.body?.attachmentId){hasAttachments=true;return}if(part.mimeType==='text/plain'&&typeof part.body?.data==='string'&&part.body.data.length<=200000&&text.length<50000){try{text+=(text?'\n':'')+dec.decode(un64(part.body.data))}catch{}}for(const child of (part.parts||[]).slice(0,30))walk(child,depth+1)};walk(m.payload)}
 return {id:m.id,sender,replyAddress,recipient:mailHeader(m,'to'),subject:mailHeader(m,'subject'),date:mailHeader(m,'date'),snippet,...(full?{body:text.slice(0,50000),previewOnly:!text,hasAttachments}:{})}
}
async function gmailRead(s,path){const r=await googleFetch('https://gmail.googleapis.com/gmail/v1/users/me/'+path,{headers:{Authorization:'Bearer '+s.token}});if(!r.ok)throw Error(r.status===401?'Gmail session expired. Reconnect Gmail with inbox access.':'Gmail inbox unavailable. Verify read-only permission or try again.');return r.json()}

export async function gmailRoute(req,e,user,login,smallJson){
 const u=new URL(req.url),p=u.pathname,m=req.method;
 if(!p.startsWith('/api/gmail/')&&p!=='/oauth/google/callback')return null;
 const ready=configured(e);
 if(p==='/api/gmail/status'&&m==='GET'){const s=await session(req,e,user,login);return reply({configured:ready,connected:!!s,email:s?.email||null,mode:s?.read?'send-and-read':'send-only',domainReceiving:false,login,readConnected:!!s?.read})}
 if(p==='/api/gmail/disconnect'&&m==='POST')return reply({ok:true},200,{'Set-Cookie':cookie(SESSION,'',0)});
 if(!ready)return reply({error:'Gmail OAuth is not configured. Administrator setup required.'},503);
 const redirect='https://'+e.MAIL_HOST+'/oauth/google/callback';
 if(p==='/api/gmail/connect'&&m==='POST'){
  let requested;try{requested=await smallJson(req)}catch{return reply({error:'Invalid request'},400)}const readInbox=requested?.readInbox===true;
  const state=random(),verifier=random(),challenge=url64(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(verifier))));
  const params=new URLSearchParams({client_id:e.GMAIL_CLIENT_ID.trim(),redirect_uri:redirect,response_type:'code',scope:'openid email '+scope+(readInbox?' '+readScope:''),state,code_challenge:challenge,code_challenge_method:'S256',access_type:'online',prompt:'select_account consent',login_hint:login});
  return reply({url:'https://accounts.google.com/o/oauth2/v2/auth?'+params},200,{'Set-Cookie':cookie(STATE,await seal({state,verifier,login,readInbox,mailbox:user.address,exp:Date.now()+600000},e,'gmail-state'),600)});
 }
 if(p==='/oauth/google/callback'&&m==='GET'){
  const state=await open(getCookie(req,STATE),e,'gmail-state');
  if(!state||state.exp<=Date.now()||state.state!==u.searchParams.get('state'))return callbackResponse('state_expired');
  if(state.login!==login||state.mailbox!==user.address)return callbackResponse('identity_mismatch');
  if(u.searchParams.has('error'))return callbackResponse('cancelled');
  const code=u.searchParams.get('code');if(!code)return callbackResponse('code_missing');
  let stage='token_network';
  try{
   const r=await googleFetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code,client_id:e.GMAIL_CLIENT_ID.trim(),client_secret:e.GMAIL_CLIENT_SECRET.trim(),redirect_uri:redirect,grant_type:'authorization_code',code_verifier:state.verifier}).toString()});
   stage='token_response';const t=await r.json();if(!r.ok){return callbackResponse(t.error==='invalid_client'?'client_secret_invalid':t.error==='invalid_grant'?'grant_invalid':t.error==='redirect_uri_mismatch'?'redirect_mismatch':'token_exchange_failed')}
   if(typeof t.access_token!=='string'||!Number.isFinite(t.expires_in)||t.expires_in<=60)return callbackResponse('token_invalid');
   const granted=String(t.scope||'').split(/\s+/);if(!granted.includes(scope))return callbackResponse('scope_missing');if(state.readInbox&&!granted.includes(readScope))return callbackResponse('read_scope_missing');
   stage='profile_network';const profile=await googleFetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+t.access_token}});stage='profile_response';const g=await profile.json();if(!profile.ok||g.email_verified!==true||typeof g.email!=='string')return callbackResponse('profile_unverified');if(g.email.trim().toLowerCase()!==login)return callbackResponse('identity_mismatch');
   stage='session_create';const ttl=Math.min(3500,Math.floor(t.expires_in)-30);const sealed=await seal({email:login,mailbox:user.address,token:t.access_token,read:!!state.readInbox&&granted.includes(readScope),exp:Date.now()+ttl*1000},e,'gmail-session');if(sealed.length>3800)return callbackResponse('session_too_large');
   return callbackResponse('connected',cookie(SESSION,sealed,ttl));
  }catch{return callbackResponse(stage)}
 }
 if((p==='/api/gmail/inbox'||p.startsWith('/api/gmail/inbox/'))&&m==='GET'){
  const s=await session(req,e,user,login);if(!s?.read)return reply({error:'Connect Gmail with inbox access first.'},403);
  try{if(p==='/api/gmail/inbox'){
   const q=new URLSearchParams({labelIds:'INBOX',maxResults:'10'});const page=u.searchParams.get('page');if(page&&page.length<=500)q.set('pageToken',page);
   const data=await gmailRead(s,'messages?'+q);const rows=await Promise.all((data.messages||[]).slice(0,10).filter(x=>validId(x.id)).map(x=>gmailRead(s,'messages/'+encodeURIComponent(x.id)+'?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject&metadataHeaders=Date').then(m=>previewMessage(m))));
   return reply({messages:rows,nextPage:typeof data.nextPageToken==='string'?data.nextPageToken:null});
  }
  const id=p.slice('/api/gmail/inbox/'.length);if(!validId(id))return reply({error:'Invalid message ID'},400);
  const info=await gmailRead(s,'messages/'+encodeURIComponent(id)+'?format=metadata&fields=id,sizeEstimate,payload(headers),snippet');
  if(Number(info.sizeEstimate)>500000)return reply({...previewMessage(info,true),previewOnly:true,hasAttachments:true});
  return reply(previewMessage(await gmailRead(s,'messages/'+encodeURIComponent(id)+'?format=full'),true));
  }catch(e){return reply({error:'Gmail inbox request failed. Reconnect with read access or open Gmail directly.'},502)}
 }
 if(p==='/api/gmail/send'&&m==='POST'){
  const s=await session(req,e,user,login);if(!s)return reply({error:'Connect Gmail before sending.'},401);
  let b;try{b=await smallJson(req)}catch{return reply({error:'Invalid request'},400)}
  if(typeof b?.id!=='string'||!/^[a-f0-9-]{36}$/.test(b.id))return reply({error:'Invalid draft ID'},400);
  const row=await e.DB.prepare("SELECT id,recipient,subject,body,cc,bcc,attachments FROM messages WHERE id=? AND mailbox=? AND folder='drafts'").bind(b.id,user.address).first();if(!row)return reply({error:'Draft not found'},404);
  let raw;try{raw=buildMime({...row,sender:s.email})}catch{return reply({error:'Invalid recipient, subject or message'},400)}
  const now=new Date().toISOString();
  const claim=await e.DB.prepare("INSERT OR IGNORE INTO gmail_send_attempts(message_id,mailbox,status,created_at) SELECT id,mailbox,'sending',? FROM messages WHERE id=? AND mailbox=? AND folder='drafts' AND recipient=? AND subject=? AND body=? AND cc=? AND bcc=? AND attachments=?").bind(now,b.id,user.address,row.recipient,row.subject,row.body,row.cc,row.bcc,row.attachments).run();
  if(!claim.meta.changes)return reply({error:'Draft was changed or already submitted. Check Gmail Sent before retrying.'},409);
  let result;
  try{
   const r=await googleFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',{method:'POST',headers:{Authorization:'Bearer '+s.token,'Content-Type':'application/json'},body:JSON.stringify({raw})});
   if(!r.ok){
    if([400,401,403,429].includes(r.status)){await e.DB.prepare('DELETE FROM gmail_send_attempts WHERE message_id=? AND mailbox=?').bind(b.id,user.address).run();return reply({error:r.status===401?'Gmail session expired. Reconnect Gmail.':'Gmail rejected this message. Check recipient, permissions or sending limits.'},r.status===401?401:422)}
    throw Error('Delivery uncertain');
   }
   result=await r.json();if(typeof result.id!=='string'||!result.id)throw Error('Delivery uncertain');
  }catch{
   await e.DB.prepare("UPDATE gmail_send_attempts SET status='unknown' WHERE message_id=? AND mailbox=?").bind(b.id,user.address).run();
   return reply({error:'Delivery outcome is uncertain. Check Gmail Sent before creating another draft. Automatic retry is disabled.'},502)
  }
  try{await e.DB.batch([e.DB.prepare("UPDATE gmail_send_attempts SET status='sent',provider_id=? WHERE message_id=? AND mailbox=?").bind(result.id,b.id,user.address),e.DB.prepare("UPDATE messages SET folder='sent',sender=?,updated_at=? WHERE id=? AND mailbox=? AND folder='drafts'").bind(s.email,new Date().toISOString(),b.id,user.address)])}catch{return reply({error:'Gmail accepted the message, but the local Sent folder could not update. Check Gmail Sent; do not resend.'},502)}
  return reply({ok:true,providerId:result.id,sender:s.email});
 }
 return reply({error:'Not found'},404);
}
