"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Globe2, ShieldCheck, ExternalLink, GraduationCap, BriefcaseBusiness, HandCoins, BookOpenCheck, Sparkles, Send, Bot, LoaderCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import AuthProfile from "@/app/components/AuthProfile";

type Opportunity = {
  id: string; title: string; category: string; country: string | null;
  location: string | null; description: string; eligibility: string | null;
  benefit: string | null; source_name: string; application_url: string;
  deadline_at: string | null; region_scope: string | null;
};

const states = ["Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","FCT","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara"];
const categories = [
  { value: "All", label: "All" },
  { value: "scholarship", label: "Scholarships" },
  { value: "grant", label: "Grants" },
  { value: "job", label: "Jobs" },
  { value: "training", label: "Free training" },
  { value: "business_support", label: "Business support" },
];
const icons: Record<string, typeof GraduationCap> = {
  scholarship: GraduationCap, grant: HandCoins, job: BriefcaseBusiness,
  training: BookOpenCheck, business_support: Sparkles,
};

function renderAiAnswer(value: string) {
  return value.split(/(https?:\/\/[^\s]+)/g).map((part, index) => {
    if (!/^https?:\/\//i.test(part)) return part;
    const clean = part.replace(/[),.;!?]+$/, "");
    const suffix = part.slice(clean.length);
    return <span key={index}><a href={clean} target="_blank" rel="noopener noreferrer" style={{color:"#e8c75a",textDecoration:"underline",overflowWrap:"anywhere"}}>{clean}</a>{suffix}</span>;
  });
}

export default function Opportunities() {
  const [rows, setRows] = useState<Opportunity[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [region, setRegion] = useState("All regions");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [aiError, setAiError] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) { window.location.replace("/"); return; }
      const { data, error } = await supabase
        .from("opportunities")
        .select("id,title,category,country,location,description,eligibility,benefit,source_name,application_url,deadline_at,region_scope")
        .eq("status", "verified")
        .or("deadline_at.is.null,deadline_at.gte." + new Date().toISOString())
        .order("deadline_at", { ascending: true, nullsFirst: false });
      if (!active) return;
      if (error) setError("We could not load opportunities right now. Please try again later.");
      else setRows((data ?? []) as Opportunity[]);
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, []);

  async function askAssistant(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question.trim() || aiLoading) return;
    setAiLoading(true); setAiError(""); setAnswer("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Please sign in again.");
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: question.trim() })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "AI request failed.");
      setAnswer(result.answer);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Could not contact the AI. Try again.");
    } finally {
      setAiLoading(false);
    }
  }

  const filtered = useMemo(() => rows.filter(x => {
    const haystack = [x.title, x.category, x.country, x.location, x.region_scope, x.description].join(" ").toLowerCase();
    const regionText = [x.country, x.location, x.region_scope].filter(Boolean).join(" ").toLowerCase();
    const regionMatch = region === "All regions"
      || (region === "Global" && /global|worldwide|international/.test(regionText))
      || (region === "Africa" && /africa|pan-african/.test(regionText))
      || (region === "Nigeria" && /nigeria/.test(regionText))
      || (states.includes(region) && regionText.includes(region.toLowerCase()));
    return regionMatch && (cat === "All" || x.category === cat) && haystack.includes(q.toLowerCase());
  }), [rows, q, cat, region]);

  return (
    <main className="directory">
      <div className="directoryTop"><div><span className="eyebrow">OPPORTUNITY BRIDGE • YOUR ACCOUNT</span><h1 style={{fontSize:"clamp(26px,4vw,38px)",margin:"10px 0 0"}}>Your dashboard</h1></div><AuthProfile /></div>

      <section style={{margin:"22px 0",padding:"20px",border:"1px solid rgba(212,175,55,.45)",borderRadius:18,background:"rgba(12,12,12,.72)"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}><Bot size={24}/><div><span className="eyebrow">GROQ AI • LIVE WEB SEARCH</span><h2 style={{margin:"3px 0",fontSize:22}}>Ask the AI assistant</h2></div></div>
        <p style={{margin:"0 0 14px",lineHeight:1.6}}>Ask about jobs, grants, scholarships or free training. The AI can search current official websites worldwide, across Africa and in Nigeria. Hausa or English is welcome.</p>
        <form onSubmit={askAssistant} style={{display:"grid",gap:10}}>
          <textarea value={question} onChange={e=>setQuestion(e.target.value)} maxLength={700} rows={3} placeholder="Example: Find free skills training and jobs for JSS3 school leavers in Borno and other Nigerian states." style={{width:"100%",padding:13,borderRadius:12,border:"1px solid #806b36",background:"#171717",color:"white",resize:"vertical"}} />
          <button type="submit" disabled={aiLoading || question.trim().length<3} className="goldBtn" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>{aiLoading ? <><LoaderCircle size={17} className="spin"/> Searching official websites...</> : <><Send size={16}/> Ask AI</>}</button>
        </form>
        {aiError && <p role="alert" style={{color:"#ff9b9b",marginBottom:0}}>{aiError}</p>}
        {answer && <div style={{marginTop:16,padding:14,borderRadius:12,background:"rgba(255,255,255,.06)",lineHeight:1.7,whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}><b style={{display:"block",marginBottom:8}}>OPPORTUNITY BRIDGE AI</b>{renderAiAnswer(answer)}</div>}
        <p style={{fontSize:12,opacity:.75,margin:"12px 0 0"}}>Live web findings are not automatically verified or added to the directory. Only listings marked Verified in the directory are confirmed by OPPORTUNITY BRIDGE. Never share BVN, OTP, PIN or passwords.</p>
      </section>

      <span className="eyebrow">OPPORTUNITY BRIDGE DIRECTORY</span>
      <h1>Explore opportunities</h1>
      <p>Discover verified scholarships, grants, jobs, free training and business support from official sources worldwide, across Africa and throughout Nigeria.</p>
      <div className="dirSearch"><Search/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by title, category or region"/></div>
      <div style={{margin:"12px 0"}}><select aria-label="Filter by country or Nigerian state" value={region} onChange={e=>setRegion(e.target.value)} style={{width:"100%",maxWidth:420,padding:12,borderRadius:10,border:"1px solid #806b36",background:"#171717",color:"white"}}><option>All regions</option><option>Global</option><option>Africa</option><option>Nigeria</option><optgroup label="Nigeria • 36 States and FCT">{states.map(s=><option key={s} value={s}>{s}</option>)}</optgroup></select></div>
      <div className="filters">{categories.map(x=><button className={cat===x.value?"active":""} onClick={()=>setCat(x.value)} key={x.value}>{x.label}</button>)}</div>
      {loading ? <p className="dirNote">Loading verified opportunities...</p> :
        error ? <p className="dirNote" role="alert">{error}</p> :
        filtered.length === 0 ? <section className="emptyState"><ShieldCheck size={30}/><h2>No verified opportunities listed yet</h2><p>We will show listings here only after their source and application details have been checked. Please check again soon.</p></section> :
        <div className="listingGrid">{filtered.map(x=>{const Icon=icons[x.category] ?? Sparkles;return <article className="listing" key={x.id}>
          <div className="listingIcon"><Icon/></div><span className="region"><Globe2 size={13}/>{[x.location,x.country].filter(Boolean).join(", ") || "Global"}</span>
          <h2>{x.title}</h2><p>{x.description}</p>
          {x.eligibility && <p><b>Eligibility:</b> {x.eligibility}</p>}
          {x.benefit && <p><b>Benefit:</b> {x.benefit}</p>}
          {x.deadline_at && <p><b>Deadline:</b> {new Date(x.deadline_at).toLocaleDateString()}</p>}
          <span className="review"><ShieldCheck size={14}/> Verified source: {x.source_name}</span>
          <a className="primary-btn" href={x.application_url} target="_blank" rel="noopener noreferrer">Official application <ExternalLink size={15}/></a>
        </article>})}</div>}
      <p className="dirNote">Always confirm eligibility and deadlines on the provider's official website. We do not guarantee selection or funding.</p>
    </main>
  );
}
