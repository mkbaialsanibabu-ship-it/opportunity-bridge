"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Member = { plan: string; status: string; expires_at: string | null };
type Cv = { name:string; email:string; phone:string; location:string; summary:string; education:string; skills:string; experience:string; achievements:string };
const blank: Cv = {name:"",email:"",phone:"",location:"",summary:"",education:"",skills:"",experience:"",achievements:""};

export default function MemberToolsPage() {
  const [loading,setLoading]=useState(true);
  const [member,setMember]=useState<Member|null>(null);
  const [cv,setCv]=useState<Cv>(blank);
  const [letter,setLetter]=useState("Dear Hiring Team,\n\nI am writing to express my interest in the opportunity. My background, skills and willingness to learn make me a motivated candidate.\n\nI would welcome the opportunity to explain how I can contribute. Thank you for considering my application.\n\nYours faithfully,\n[Your name]");
  const [checks,setChecks]=useState([false,false,false,false,false,false]);
  const [error,setError]=useState("");
  useEffect(()=>{let active=true;(async()=>{const {data:{user}}=await supabase.auth.getUser();if(!user){if(active){setError("Please sign in to open member tools.");setLoading(false);}return;}
    const [{data:m},{data:p}]=await Promise.all([
      supabase.from("memberships").select("plan,status,expires_at").eq("user_id",user.id).maybeSingle(),
      supabase.from("profiles").select("full_name,city,state,country,education_level,skills").eq("id",user.id).maybeSingle()
    ]);
    if(!active)return;
    const valid=m?.status==="active"&&(!m.expires_at||new Date(m.expires_at).getTime()>Date.now());
    if(valid)setMember(m as Member);
    if(p)setCv(v=>({...v,name:p.full_name||user.user_metadata?.full_name||"",email:user.email||"",location:[p.city,p.state,p.country].filter(Boolean).join(", "),education:p.education_level||"",skills:Array.isArray(p.skills)?p.skills.join(", "):""}));
    setLoading(false);
  })().catch(()=>{if(active){setError("We could not load your membership. Please refresh and try again.");setLoading(false);}});return()=>{active=false};},[]);
  const update=(key:keyof Cv,value:string)=>setCv(v=>({...v,[key]:value}));
  const isPro=member?.plan==="pro";
  if(loading)return <main className="authPage"><section className="authCard"><h1>Member tools</h1><p>Checking membership...</p></section></main>;
  if(!member)return <main className="authPage"><section className="authCard"><h1>Member tools</h1><p>{error||"An active Premium or Pro membership is required."}</p><Link className="goldBtn" href="/pricing">View membership plans</Link><p><Link href="/opportunities">Back to opportunities</Link></p></section></main>;
  const field=(label:string,key:keyof Cv,placeholder:string,area=false)=><label style={{display:"grid",gap:6,fontSize:12,color:"#e8d39e",fontWeight:700}}>{label}{area?<textarea rows={4} value={cv[key]} onChange={e=>update(key,e.target.value)} placeholder={placeholder} style={input}/>:<input value={cv[key]} onChange={e=>update(key,e.target.value)} placeholder={placeholder} style={input}/>}</label>;
  return <main style={{minHeight:"100vh",background:"#080d12",color:"#f5f0e5",padding:"22px 14px 60px"}}><div style={{maxWidth:950,margin:"0 auto"}}>
    <Link href="/opportunities" style={{color:"#e6c77e",textDecoration:"none"}}>← Back to dashboard</Link>
    <header style={{margin:"22px 0"}}><span style={{color:"#d9b56d",fontSize:11,fontWeight:900,letterSpacing:".16em"}}>OPPORTUNITY BRIDGE • MEMBER TOOLS</span><h1 style={{fontSize:32,margin:"8px 0"}}>Application Preparation Kit</h1><p style={{color:"#aeb8c0",fontSize:13}}>Your {member.plan.toUpperCase()} membership is active. These tools work without AI. Fill them in and use Print / Save as PDF to keep a copy on your phone.</p></header>
    <section style={panel}><h2>1. CV builder</h2><p style={muted}>Add accurate information only. Do not include BVN, OTP, bank details or passwords.</p><div className="cvForm" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,260px),1fr))",gap:12}}>
      {field("Full name","name","Your full name")}{field("Email","email","name@example.com")}{field("Phone","phone","+234...")}{field("Location","location","City, State, Country")}
      {field("Professional summary","summary","A short summary of your experience and goals",true)}{field("Education","education","School, qualification and year",true)}{field("Skills","skills","Separate skills with commas",true)}{field("Work experience / training","experience","Role, organisation, dates and responsibilities",true)}{field("Achievements","achievements","Projects, awards or measurable results",true)}
    </div><button onClick={()=>window.print()} style={goldButton}>Print / Save CV as PDF</button></section>
    <section className="cvPreview" style={panel}><h2>{cv.name||"Your name"}</h2><p style={muted}>{[cv.email,cv.phone,cv.location].filter(Boolean).join(" • ")}</p>
      {cv.summary&&<><h3>Professional Summary</h3><p style={previewText}>{cv.summary}</p></>}
      {cv.education&&<><h3>Education</h3><p style={previewText}>{cv.education}</p></>}
      {cv.skills&&<><h3>Skills</h3><p style={previewText}>{cv.skills}</p></>}
      {cv.experience&&<><h3>Experience & Training</h3><p style={previewText}>{cv.experience}</p></>}
      {cv.achievements&&<><h3>Achievements</h3><p style={previewText}>{cv.achievements}</p></>}
    </section>
    <section style={panel}><h2>2. Cover-letter template</h2><p style={muted}>Edit this template for the exact employer or programme. Replace every bracketed section before sending.</p><textarea value={letter} onChange={e=>setLetter(e.target.value)} rows={12} style={{...input,width:"100%",lineHeight:1.6}}/><button onClick={()=>window.print()} style={goldButton}>Print / Save application pack as PDF</button></section>
    <section style={panel}><h2>3. Application checklist</h2>{["I checked the official provider website and application link.","I meet the published eligibility requirements.","I confirmed the deadline and time zone.","My CV and answers are accurate and up to date.","I prepared only the documents officially requested.","I did not pay anyone for a guaranteed selection."].map((v,i)=><label key={i} style={{display:"flex",gap:10,alignItems:"flex-start",padding:"10px 0",borderBottom:"1px solid #26313b",fontSize:13}}><input type="checkbox" checked={checks[i]} onChange={e=>setChecks(a=>a.map((x,j)=>j===i?e.target.checked:x))}/>{v}</label>)}</section>
    {isPro&&<section style={panel}><h2>4. Pro interview preparation</h2><p style={muted}>Practice concise, honest answers to these questions before an interview.</p><ol style={{lineHeight:1.9,fontSize:13}}><li>Tell us about yourself and the skills you can contribute.</li><li>Why are you interested in this role or programme?</li><li>Describe a challenge you solved and what you learned.</li><li>What would you do in your first 30 days?</li><li>What questions do you have for the organisation?</li></ol><h3>30-day action plan</h3><ul style={{lineHeight:1.9,fontSize:13}}><li>Week 1: shortlist suitable verified opportunities.</li><li>Week 2: tailor your CV and cover letter to each opportunity.</li><li>Week 3: submit applications through official links and record them.</li><li>Week 4: follow up only through official contact channels and prepare for interviews.</li></ul></section>}
    <p style={{...muted,marginTop:18}}>Your CV content is kept in this page while you use it; it is not uploaded to our database. Print / Save as PDF lets you save a copy on your device. Always follow each provider's own application instructions.</p>
  </div><style>{`@media print{body{background:#fff!important;color:#111!important}.cvForm,button,a{display:none!important}main{background:#fff!important;color:#111!important}section{break-inside:avoid;background:#fff!important;color:#111!important;border:1px solid #ddd!important}p,label,li{color:#111!important}}`}</style></main>;
}
const input:React.CSSProperties={padding:12,borderRadius:9,border:"1px solid #806b36",background:"#111923",color:"#fff",fontSize:13,width:"100%"};
const panel:React.CSSProperties={padding:18,margin:"18px 0",border:"1px solid rgba(217,181,109,.3)",borderRadius:15,background:"#111923"};
const muted:React.CSSProperties={fontSize:12,color:"#aeb8c0",lineHeight:1.7};
const previewText:React.CSSProperties={fontSize:13,lineHeight:1.7,whiteSpace:"pre-wrap",color:"#f5f0e5"};
const goldButton:React.CSSProperties={marginTop:14,padding:"12px 17px",border:0,borderRadius:9,background:"linear-gradient(135deg,#e8cd8a,#bd9141)",color:"#17130b",fontWeight:900,cursor:"pointer"};
