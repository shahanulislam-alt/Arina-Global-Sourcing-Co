import React, { useEffect, useState } from 'react';
type Member = { email: string; active: boolean; approvedAt: string; approvedBy: string };
export function UserAccessManager() {
  const [admins,setAdmins] = useState<string[]>([]);
  const [members,setMembers] = useState<Member[]>([]);
  const [email,setEmail] = useState('');
  const [busy,setBusy] = useState(true);
  const [notice,setNotice] = useState('');
  async function load() {
    setBusy(true);setNotice('');
    try {const res=await fetch('/api/access-members',{cache:'no-store'});if(!res.ok)throw new Error('Unable to load access permissions.');const data=await res.json();setAdmins(data.admins);setMembers(data.members);}
    catch(e){setNotice(e instanceof Error?e.message:'Request failed.');}finally{setBusy(false);}
  }
  useEffect(()=>{void load();},[]);
  async function change(address:string,active:boolean) {
    if(!address.trim()||!window.confirm((active?'Approve ':'Revoke ')+address+' for GarmentFlow AI?'))return;
    setBusy(true);setNotice('');
    try{const res=await fetch('/api/access-members',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:address,active})});const data=await res.json();if(!res.ok)throw new Error(data.error||'Permission update failed.');setMembers(data.members);setAdmins(data.admins);setEmail('');setNotice(active?'App approval saved. The email must also be admitted by the dedicated Cloudflare Access policy.':'App permission revoked. Remove the email from the Cloudflare policy and revoke its active session too.');}
    catch(e){setNotice(e instanceof Error?e.message:'Request failed.');}finally{setBusy(false);}
  }
  return <section className="mx-auto max-w-5xl space-y-5">
    <div className="rounded-2xl bg-[#163b30] p-6 text-white"><p className="text-xs font-bold uppercase tracking-widest text-teal-200">Administrator only</p><h1 className="mt-2 text-2xl font-bold">GarmentFlow AI — User Access Manager</h1><p className="mt-2 text-sm">Approve or revoke a user's application access. Members use separate server workspaces. Website publishing, administrator records and credential settings remain restricted.</p></div>
    <div className="rounded-xl border bg-white p-5"><h2 className="font-bold">Company administrators</h2>{admins.map(a=><p key={a} className="mt-2 text-sm break-all">{a}</p>)}</div>
    <form className="rounded-xl border bg-white p-5 space-y-3" onSubmit={e=>{e.preventDefault();void change(email,true);}}><h2 className="font-bold">Approve an email address</h2><p className="text-xs text-slate-600">Only invite trusted staff. A separate browser profile is required for each member. Member accounts can incur AI provider charges.</p><input aria-label="Member email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="employee@company.com" className="w-full rounded-lg border p-3"/><button disabled={busy} className="rounded-lg bg-[#163b30] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Approve access</button></form>
    <p role="status" className="text-sm text-slate-700">{notice}</p>
    <div className="rounded-xl border bg-white p-5"><h2 className="font-bold">Approved and revoked members</h2><p className="mt-2 text-xs text-slate-600">App approval is only one layer. Add approved emails to the Arina Global Sourcing Cloudflare Access application's policy. Do not use an Everyone policy. Revocation can take time to propagate in KV.</p><a href="https://one.dash.cloudflare.com/" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs font-bold text-teal-800 underline">Manage Cloudflare Access policy</a>{members.length===0&&<p className="mt-4 text-sm text-slate-500">No member accounts configured.</p>}{members.map(m=><div key={m.email} className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3"><div><p className="break-all text-sm font-semibold">{m.email}</p><p className="text-xs text-slate-500">{m.active?'App approved':'Revoked'} · {m.approvedBy} · {m.approvedAt}</p></div><button disabled={busy} onClick={()=>void change(m.email,!m.active)} className="rounded-lg border px-3 py-2 text-xs font-bold">{m.active?'Revoke access':'Approve again'}</button></div>)}</div>
  </section>;
}
