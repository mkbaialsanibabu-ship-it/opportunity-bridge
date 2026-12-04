"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search, Globe2, ShieldCheck, ExternalLink, GraduationCap, BriefcaseBusiness, HandCoins, BookOpenCheck, Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase";
import AuthProfile from "@/app/components/AuthProfile";

type Opportunity = {
  id: string; title: string; category: string; country: string | null;
  location: string | null; description: string; eligibility: string | null;
  benefit: string | null; source_name: string; application_url: string;
  deadline_at: string | null;
};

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

export default function Opportunities() {
  const router = useRouter();
  const [authChecking, setAuthChecking] = useState(true);
  const [rows, setRows] = useState<Opportunity[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const { data, error } = await supabase
        .from("opportunities")
        .select("id,title,category,country,location,description,eligibility,benefit,source_name,application_url,deadline_at")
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

  const filtered = useMemo(() => rows.filter(x =>
    (cat === "All" || x.category === cat) &&
    [x.title, x.category, x.country, x.location, x.description].join(" ").toLowerCase().includes(q.toLowerCase())
  ), [rows, q, cat]);

  return (
    <main className="directory">
      <div className="directoryTop"><div><span className="eyebrow">OPPORTUNITY BRIDGE • YOUR ACCOUNT</span><h1 style={{fontSize:"clamp(26px,4vw,38px)",margin:"10px 0 0"}}>Your dashboard</h1></div><AuthProfile /></div>
      <span className="eyebrow">OPPORTUNITY BRIDGE DIRECTORY</span>
      <h1>Explore opportunities</h1>
      <p>Discover verified scholarships, grants, jobs, free training and business support from official sources.</p>
      <div className="dirSearch"><Search/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by title, category or region"/></div>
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
