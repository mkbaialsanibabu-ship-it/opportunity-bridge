"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Opportunity = {
  id:string; title:string; category:string; country:string|null; location:string|null;
  description:string; eligibility:string|null; requirements:string|null; benefit:string|null;
  source_name:string; source_url:string; application_url:string; deadline_at:string|null;
  status:string; verification_evidence:string|null; last_checked_at:string|null; created_at:string;
};
type Story = {id:string;display_name:string;outcome:string;story:string;status:string;created_at:string};

export default function AdminPage(){
 const [allowed,setAllowed]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const [rows,setRows]=useState<Opportunity[]>([]),[stories,setStories]=useState<Story[]>([]),[userCount,setUserCount]=useState<number|null>(null),[userCountError,setUserCountError]=useState("");
 const [busy,setBusy]=useState(""),[tab,setTab]=useState<"opportunities"|"stories">("opportunities"),[filter,setFilter]=useState("pending_review"),[query,setQuery]=useState("");
 const [editingId,setEditingId]=useState<string|null>(null);
 const [draft,setDraft]=useState<Record<string,string>>({});
 const load=useCallback(async()=>{
  setLoading(true);setError("");
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user){setError("Sign in with the administrator Google account to continue.");setLoading(false);return;}
  const {data:admin,error:adminError}=await supabase.from("admin_users").select("user_id,email").eq("user_id",user.id).maybeSingle();
  if(adminError||!admin){setError("Access denied. This account is not authorised as an administrator.");setLoading(false);return;}
  setAllowed(true);
  const {data:{session}}=await supabase.auth.getSession();
  if(session?.access_token){
   const countResponse=await fetch("/api/admin/user-count",{headers:{Authorization:`Bearer ${session.access_token}`},cache:"no-store"});
   const countResult=await countResponse.json().catch(()=>({}));
   if(countResponse.ok&&typeof countResult.count==="number"){setUserCount(countResult.count);setUserCountError("");}
   else {setUserCount(null);setUserCountError(countResult.error||"Unable to load user count.");}
  }
  const [o,s]=await Promise.all([
   supabase.from("opportunities").select("*").order("created_at",{ascending:false}).limit(500),
   supabase.from("success_stories").select("*").order("created_at",{ascending:false}).limit(200)
  ]);
  if(o.error)setError("Could not load opportunities: "+o.error.message);else setRows((o.data||[]) as Opportunity[]);
  if(s.error)setError(v=>v? v+" • Could not load stories: "+s.error.message:"Could not load stories: "+s.error.message);else setStories((s.data||[]) as Story[]);
  setLoading(false);
 },[]);
 useEffect(()=>{void load()},[load]);

 async function updateOpportunity(item:Opportunity,status:"verified"|"rejected"|"expired"){
  if(status==="verified"){
   if(!item.verification_evidence?.trim()){setError("Cannot approve without written verification evidence. Add evidence in the opportunity record first.");return;}
   if(!/^https?:\/\//i.test(item.source_url)||!/^https?:\/\//i.test(item.application_url)){setError("Cannot approve: official source and application links must both be valid HTTP(S) links.");return;}
   if(item.deadline_at&&new Date(item.deadline_at).getTime()<Date.now()){setError("This deadline has passed. Mark it expired instead of approving.");return;}
  }
  setBusy(item.id);setError("");
  const payload:Record<string,unknown>={status,updated_at:new Date().toISOString(),last_checked_at:new Date().toISOString()};
  if(status==="verified"){payload.verified_at=new Date().toISOString();payload.published_at=new Date().toISOString();}
  const {error:e}=await supabase.from("opportunities").update(payload).eq("id",item.id);
  if(e)setError("Update failed: "+e.message);else setRows(v=>v.map(x=>x.id===item.id?{...x,...payload,status}:x));
  setBusy("");
 }
 function startEdit(item:Opportunity){
  setEditingId(item.id);
  setDraft({
   title:item.title||"",category:item.category||"other",country:item.country||"",location:item.location||"",
   description:item.description||"",eligibility:item.eligibility||"",requirements:item.requirements||"",
   benefit:item.benefit||"",source_name:item.source_name||"",source_url:item.source_url||"",
   application_url:item.application_url||"",deadline_at:item.deadline_at?item.deadline_at.slice(0,10):"",
   verification_evidence:item.verification_evidence||""
  });
  setError("");
 }
 async function saveEdit(item:Opportunity){
  if(!draft.title?.trim()||!draft.description?.trim()||!draft.source_name?.trim()||!draft.source_url?.trim()||!draft.application_url?.trim()){
   setError("Title, description, provider, official source URL and application URL are required.");return;
  }
  if(!/^https?:\/\//i.test(draft.source_url)||!/^https?:\/\//i.test(draft.application_url)){
   setError("Both source and application links must start with https:// or http://.");return;
  }
  setBusy(item.id);setError("");
  const payload={
   title:draft.title.trim(),category:draft.category,country:draft.country.trim()||null,location:draft.location.trim()||null,
   description:draft.description.trim(),eligibility:draft.eligibility.trim()||null,requirements:draft.requirements.trim()||null,
   benefit:draft.benefit.trim()||null,source_name:draft.source_name.trim(),source_url:draft.source_url.trim(),
   application_url:draft.application_url.trim(),deadline_at:draft.deadline_at?new Date(draft.deadline_at+"T23:59:59.000Z").toISOString():null,
   verification_evidence:draft.verification_evidence.trim()||null,updated_at:new Date().toISOString()
  };
  const {error:e}=await supabase.from("opportunities").update(payload).eq("id",item.id);
  if(e)setError("Save failed: "+e.message);
  else {setRows(v=>v.map(x=>x.id===item.id?{...x,...payload}:x));setEditingId(null);setDraft({});}
  setBusy("");
 }
 async function updateStory(item:Story,status:"approved"|"rejected"){
  setBusy(item.id);setError("");
  const {error:e}=await supabase.from("success_stories").update({status}).eq("id",item.id);
  if(e)setError("Story update failed: "+e.message);else setStories(v=>v.map(x=>x.id===item.id?{...x,status}:x));
  setBusy("");
 }
 const visible=rows.filter(x=>(filter==="all"||x.status===filter)&&[x.title,x.category,x.country,x.location,x.source_name].join(" ").toLowerCase().includes(query.toLowerCase()));
 const pendingStories=stories.filter(x=>x.status==="pending_review");
 if(loading)return <main style={wrap}><section style={panel}>Checking secure administrator access…</section></main>;
 if(!allowed)return <main style={wrap}><section style={panel}><h1>Admin access</h1><p>{error}</p><Link href="/">Return to Opportunity Bridge</Link></section></main>;
 return <main style={wrap}><div style={{maxWidth:1100,margin:"0 auto"}}>
  <header style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap",alignItems:"center",marginBottom:20}}>
   <div><span style={eyebrow}>OPPORTUNITY BRIDGE • CONTROL ROOM</span><h1 style={{fontSize:32,margin:"8px 0"}}>Admin Dashboard</h1><p style={muted}>Signed in as Mkbaialsanibabu@gmail.com • Secure review workspace</p></div>
   <div style={{display:"flex",gap:12,flexWrap:"wrap"}}><Link href="/admin/advertisements" style={link}>Manage advertisements →</Link><Link href="/opportunities" style={link}>← Public dashboard</Link></div>
  </header>
  <section style={{...panel,marginTop:8,marginBottom:12,border:"1px solid #d9b56d",background:"#18212a"}}><small style={{display:"block",color:"#e8cd8a",fontWeight:800,letterSpacing:".08em"}}>TOTAL REGISTERED USERS</small><b style={{display:"block",fontSize:34,marginTop:5}}>{userCount===null?"Loading…":userCount.toLocaleString()}</b>{userCountError&&<small style={{display:"block",color:"#ffb6b6",marginTop:5}}>{userCountError}</small>}</section><div style={stats}><div style={panel}><b>{rows.filter(x=>x.status==="pending_review").length}</b><small>Pending opportunities</small></div><div style={panel}><b>{rows.filter(x=>x.status==="verified").length}</b><small>Verified opportunities</small></div><div style={panel}><b>{pendingStories.length}</b><small>Stories awaiting review</small></div></div>
  <nav style={{display:"flex",gap:8,flexWrap:"wrap",margin:"18px 0"}}><button style={tab=== "opportunities"?activeTab:tabStyle} onClick={()=>setTab("opportunities")}>Opportunities</button><button style={tab==="stories"?activeTab:tabStyle} onClick={()=>setTab("stories")}>Success stories</button><button style={tabStyle} onClick={()=>void load()}>Refresh</button></nav>
  {error&&<p role="alert" style={errorStyle}>{error}</p>}
  {tab==="opportunities"?<>
   <section style={panel}><h2 style={h2}>Opportunity review</h2><div style={controls}><select value={filter} onChange={e=>setFilter(e.target.value)} style={field}><option value="pending_review">Pending review</option><option value="verified">Verified</option><option value="rejected">Rejected</option><option value="expired">Expired</option><option value="all">All statuses</option></select><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search title, country, source…" style={field}/></div><p style={muted}>Review the provider, official source, application link, deadline and evidence before approving. Approval is blocked when evidence or links are missing.</p></section>
   {visible.map(item=><article key={item.id} style={panel}>
    <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><h3 style={h3}>{item.title}</h3><span style={pill}>{item.status.replace("_"," ")}</span></div>
    {editingId===item.id?<section style={{...panel,margin:"12px 0",background:"#0b1219"}}>
     <h4 style={h3}>Edit opportunity details</h4>
     <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:9}}>
      <label style={labelStyle}>Title<input style={field} value={draft.title||""} onChange={e=>setDraft(v=>({...v,title:e.target.value}))}/></label>
      <label style={labelStyle}>Category<select style={field} value={draft.category||"other"} onChange={e=>setDraft(v=>({...v,category:e.target.value}))}><option value="scholarship">Scholarship</option><option value="grant">Grant</option><option value="job">Job</option><option value="training">Training</option><option value="business_support">Business support</option><option value="online_earning">Online earning (surveys, tasks & rewards)</option><option value="other">Other</option></select></label>
      <label style={labelStyle}>Country<input style={field} value={draft.country||""} onChange={e=>setDraft(v=>({...v,country:e.target.value}))}/></label>
      <label style={labelStyle}>Location<input style={field} value={draft.location||""} onChange={e=>setDraft(v=>({...v,location:e.target.value}))}/></label>
      <label style={labelStyle}>Provider / organisation<input style={field} value={draft.source_name||""} onChange={e=>setDraft(v=>({...v,source_name:e.target.value}))}/></label>
      <label style={labelStyle}>Deadline<input type="date" style={field} value={draft.deadline_at||""} onChange={e=>setDraft(v=>({...v,deadline_at:e.target.value}))}/></label>
      <label style={{...labelStyle,gridColumn:"1 / -1"}}>Description<textarea style={area} value={draft.description||""} onChange={e=>setDraft(v=>({...v,description:e.target.value}))}/></label>
      <label style={{...labelStyle,gridColumn:"1 / -1"}}>Eligibility<textarea style={area} value={draft.eligibility||""} onChange={e=>setDraft(v=>({...v,eligibility:e.target.value}))}/></label>
      <label style={{...labelStyle,gridColumn:"1 / -1"}}>Requirements<textarea style={area} value={draft.requirements||""} onChange={e=>setDraft(v=>({...v,requirements:e.target.value}))}/></label>
      <label style={{...labelStyle,gridColumn:"1 / -1"}}>Benefits<textarea style={area} value={draft.benefit||""} onChange={e=>setDraft(v=>({...v,benefit:e.target.value}))}/></label>
      <label style={{...labelStyle,gridColumn:"1 / -1"}}>Official source URL<input style={field} value={draft.source_url||""} onChange={e=>setDraft(v=>({...v,source_url:e.target.value}))}/></label>
      <label style={{...labelStyle,gridColumn:"1 / -1"}}>Application URL<input style={field} value={draft.application_url||""} onChange={e=>setDraft(v=>({...v,application_url:e.target.value}))}/></label>
      <label style={{...labelStyle,gridColumn:"1 / -1"}}>Verification evidence<textarea style={area} value={draft.verification_evidence||""} onChange={e=>setDraft(v=>({...v,verification_evidence:e.target.value}))}/></label>
     </div>
     <div style={actions}><button disabled={!!busy} style={approve} onClick={()=>void saveEdit(item)}>{busy===item.id?"Saving…":"Save changes"}</button><button disabled={!!busy} style={neutral} onClick={()=>{setEditingId(null);setDraft({});}}>Cancel</button></div>
    </section>:<button style={neutral} disabled={!!busy} onClick={()=>startEdit(item)}>Edit details</button>}
    <p style={muted}>{item.category.replace("_"," ")} • {item.country||"Country not specified"} • {item.location||"Location not specified"}</p>
    <p style={bodyText}>{item.description}</p>
    {item.eligibility&&<p style={bodyText}><b>Eligibility:</b> {item.eligibility}</p>}
    {item.requirements&&<p style={bodyText}><b>Requirements:</b> {item.requirements}</p>}
    {item.benefit&&<p style={bodyText}><b>Benefits:</b> {item.benefit}</p>}
    <p style={bodyText}><b>Provider:</b> {item.source_name}</p>
    <p style={bodyText}><b>Deadline:</b> {item.deadline_at?new Date(item.deadline_at).toLocaleString():"Not stated"}</p>
    <p style={bodyText}><b>Verification evidence:</b> {item.verification_evidence||"MISSING — do not approve yet."}</p>
    <div style={actions}><a href={item.source_url} target="_blank" rel="noreferrer" style={link}>Official source ↗</a><a href={item.application_url} target="_blank" rel="noreferrer" style={link}>Application link ↗</a></div>
    <div style={actions}>{item.status!=="verified"&&<button disabled={!!busy} onClick={()=>void updateOpportunity(item,"verified")} style={approve}>{busy===item.id?"Saving…":"Approve & publish"}</button>}{item.status!=="rejected"&&<button disabled={!!busy} onClick={()=>void updateOpportunity(item,"rejected")} style={danger}>Reject</button>}{item.status!=="expired"&&<button disabled={!!busy} onClick={()=>void updateOpportunity(item,"expired")} style={neutral}>Mark expired</button>}</div>
   </article>)}
   {!visible.length&&<section style={panel}><p>No opportunities match this filter.</p></section>}
  </>:<>
   <section style={panel}><h2 style={h2}>Success story moderation</h2><p style={muted}>Only approve stories that appear genuine and do not expose private personal information.</p></section>
   {stories.filter(x=>x.status==="pending_review"||filter==="all"||x.status===filter).map(item=><article key={item.id} style={panel}><h3 style={h3}>{item.display_name} — {item.outcome}</h3><p style={bodyText}>{item.story}</p><p style={muted}>Submitted {new Date(item.created_at).toLocaleString()} • {item.status}</p><div style={actions}>{item.status!=="approved"&&<button disabled={!!busy} style={approve} onClick={()=>void updateStory(item,"approved")}>Approve story</button>}{item.status!=="rejected"&&<button disabled={!!busy} style={danger} onClick={()=>void updateStory(item,"rejected")}>Reject story</button>}</div></article>)}
   {!stories.length&&<section style={panel}>No submitted stories yet.</section>}
  </>}
  <p style={{...muted,marginTop:24}}>Admin actions are protected by Supabase Row Level Security. Never approve an opportunity without checking the provider's official source and evidence.</p>
 </div></main>;
}
const wrap:React.CSSProperties={minHeight:"100vh",background:"#080d12",color:"#f4f0e6",padding:"24px 14px 60px"};
const panel:React.CSSProperties={padding:18,margin:"12px 0",border:"1px solid rgba(217,181,109,.25)",borderRadius:16,background:"#111923"};
const stats:React.CSSProperties={display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:10};
const eyebrow:React.CSSProperties={fontSize:10,letterSpacing:".16em",fontWeight:900,color:"#d9b56d"};
const muted:React.CSSProperties={fontSize:12,color:"#aeb8c0",lineHeight:1.7};
const h2:React.CSSProperties={fontSize:19,margin:"0 0 12px"};
const h3:React.CSSProperties={fontSize:17,margin:"0 0 8px"};
const bodyText:React.CSSProperties={fontSize:13,lineHeight:1.65,color:"#d5dce1"};
const field:React.CSSProperties={padding:11,borderRadius:9,border:"1px solid #685b3a",background:"#0b1219",color:"#fff",minWidth:0,flex:"1 1 220px",width:"100%"};
const area:React.CSSProperties={...field,minHeight:82,resize:"vertical",fontFamily:"inherit"};
const labelStyle:React.CSSProperties={display:"flex",flexDirection:"column",gap:6,fontSize:12,color:"#e8cd8a",fontWeight:700};
const controls:React.CSSProperties={display:"flex",gap:9,flexWrap:"wrap"};
const actions:React.CSSProperties={display:"flex",gap:8,flexWrap:"wrap",marginTop:12};
const link:React.CSSProperties={color:"#e8cd8a",fontSize:12,fontWeight:800,textDecoration:"none"};
const pill:React.CSSProperties={fontSize:10,padding:"5px 9px",borderRadius:30,background:"#26313b",color:"#e8cd8a",height:"fit-content"};
const tabStyle:React.CSSProperties={padding:"10px 14px",borderRadius:9,border:"1px solid #655634",background:"#111923",color:"#e8cd8a",fontWeight:800};
const activeTab:React.CSSProperties={...tabStyle,background:"#e8cd8a",color:"#17130b"};
const approve:React.CSSProperties={...tabStyle,background:"#e8cd8a",color:"#17130b",border:0};
const danger:React.CSSProperties={...tabStyle,borderColor:"#884848",color:"#ffb0a8"};
const neutral:React.CSSProperties={...tabStyle,color:"#c6d1da"};
const errorStyle:React.CSSProperties={padding:12,borderRadius:9,background:"#3a1b1b",color:"#ffb6b6",fontSize:13};
