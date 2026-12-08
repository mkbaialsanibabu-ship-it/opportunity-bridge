"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Globe2, ShieldCheck, ExternalLink, GraduationCap, BriefcaseBusiness, HandCoins, BookOpenCheck, Sparkles, Send, BookmarkCheck, ClipboardList, Trash2, Bell, Trophy, Clock3, Star, TrendingUp } from "lucide-react";
import { supabase } from "@/lib/supabase";
import AuthProfile from "@/app/components/AuthProfile";

type Application = { id: string; opportunity_id: string; status: string; applied_at: string | null; notes: string | null; updated_at: string; opportunities: { title: string; category: string; application_url: string; deadline_at: string | null } | null; };

type PublicAd = { advertisement_id:string; business_name:string; title:string; description:string; website_url:string|null; whatsapp:string; image_path:string|null; package_key:string; ends_at:string };

type Opportunity = {
  id: string; title: string; category: string; country: string | null; published_at?: string | null; created_at?: string;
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
  { value: "online_earning", label: "Online earning (surveys & tasks)" },
];
const icons: Record<string, typeof GraduationCap> = {
  scholarship: GraduationCap, grant: HandCoins, job: BriefcaseBusiness,
  training: BookOpenCheck, business_support: Sparkles, online_earning: HandCoins,
};


function deadlineStatus(value: string | null) {
  if (!value) return "No deadline published";
  const deadline = new Date(value);
  if (Number.isNaN(deadline.getTime())) return "Check deadline on provider site";
  const dueDay = new Date(deadline.getFullYear(), deadline.getMonth(), deadline.getDate());
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((dueDay.getTime() - today.getTime()) / 86400000);
  if (days < 0) return "Deadline may have passed — confirm with provider";
  if (days === 0) return "Closes today";
  if (days === 1) return "1 day left";
  return days + " days left";
}

export default function Opportunities() {
  const [rows, setRows] = useState<Opportunity[]>([]);
  const [advertisements, setAdvertisements] = useState<PublicAd[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [sortBy, setSortBy] = useState("deadline");
  const [region, setRegion] = useState("All regions");
  const [countryFilter, setCountryFilter] = useState("All countries");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applications, setApplications] = useState<Application[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [applicationMessage, setApplicationMessage] = useState("");
  const [applicationError, setApplicationError] = useState("");
  const [successStories, setSuccessStories] = useState<{id:string;display_name:string;story:string;outcome:string;created_at:string}[]>([]);
  const [storyName, setStoryName] = useState("");
  const [storyOutcome, setStoryOutcome] = useState("Got a job");
  const [storyText, setStoryText] = useState("");
  const [storyMessage, setStoryMessage] = useState("");
  const [storyLoading, setStoryLoading] = useState(false);
  const [educationLevel, setEducationLevel] = useState("");
  const [town, setTown] = useState("");
  const [stateName, setStateName] = useState("");
  const [country, setCountry] = useState("");
  const [desiredWork, setDesiredWork] = useState("");
  const [smartFinderSubmitted, setSmartFinderSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) { window.location.replace("/"); return; }
      const { data: applicationData } = await supabase.from("user_applications").select("id,opportunity_id,status,applied_at,notes,updated_at,opportunities(title,category,application_url,deadline_at)").eq("user_id", sessionData.session.user.id).order("updated_at", { ascending: false });
      if (active) setApplications((applicationData ?? []) as unknown as Application[]);
      const { data: storyData } = await supabase.from("success_stories").select("id,display_name,story,outcome,created_at").eq("status","approved").order("created_at",{ascending:false}).limit(6);
      if (active) setSuccessStories((storyData ?? []) as typeof successStories);
      const { data: adData } = await supabase.from("advertisement_publications").select("advertisement_id,business_name,title,description,website_url,whatsapp,image_path,package_key,ends_at").lte("starts_at",new Date().toISOString()).gt("ends_at",new Date().toISOString()).order("created_at",{ascending:false}).limit(6);
      if (active) setAdvertisements((adData ?? []) as PublicAd[]);
      const { data, error } = await supabase
        .from("opportunities")
        .select("id,title,category,country,location,description,eligibility,benefit,source_name,application_url,deadline_at,region_scope,published_at,created_at")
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

  function runSmartFinder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSmartFinderSubmitted(true);
  }

  async function saveApplication(opportunityId: string) {
    setSavingId(opportunityId); setApplicationMessage(""); setApplicationError("");
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) throw new Error("Please sign in again.");
      const { error } = await supabase.from("user_applications").upsert(
        { user_id: user.id, opportunity_id: opportunityId, status: "saved", updated_at: new Date().toISOString() },
        { onConflict: "user_id,opportunity_id" }
      );
      if (error) throw error;
      const { data } = await supabase.from("user_applications").select("id,opportunity_id,status,applied_at,notes,updated_at,opportunities(title,category,application_url,deadline_at)").eq("user_id", user.id).order("updated_at", { ascending: false });
      setApplications((data ?? []) as unknown as Application[]);
      setApplicationMessage("Opportunity saved to My Applications.");
    } catch (err) {
      setApplicationError(err instanceof Error ? err.message : "Could not save this opportunity.");
    } finally { setSavingId(null); }
  }

  async function updateApplicationStatus(id: string, status: string) {
    setApplicationError(""); setApplicationMessage("");
    const { error } = await supabase.from("user_applications").update({
      status,
      applied_at: status === "applied" ? new Date().toISOString() : undefined,
      updated_at: new Date().toISOString()
    }).eq("id", id);
    if (error) { setApplicationError("Could not update application status. Please try again."); return; }
    setApplications(current => current.map(item => item.id === id ? { ...item, status, applied_at: status === "applied" ? new Date().toISOString() : item.applied_at, updated_at: new Date().toISOString() } : item));
  }

  async function removeApplication(id: string) {
    const { error } = await supabase.from("user_applications").delete().eq("id", id);
    if (error) { setApplicationError("Could not remove this saved opportunity."); return; }
    setApplications(current => current.filter(item => item.id !== id));
  }

  const availableCountries = useMemo(() => Array.from(new Set(rows.map(x => (x.country || "").trim()).filter(Boolean))).sort((a,b)=>a.localeCompare(b)), [rows]);

  const filtered = useMemo(() => rows.filter(x => {
    const haystack = [x.title, x.category, x.country, x.location, x.region_scope, x.description].join(" ").toLowerCase();
    const regionText = [x.country, x.location, x.region_scope].filter(Boolean).join(" ").toLowerCase();
    const regionMatch = region === "All regions"
      || (region === "Global" && /global|worldwide|international/.test(regionText))
      || (region === "Africa" && /africa|pan-african/.test(regionText))
      || (region === "Nigeria" && /nigeria/.test(regionText))
      || (states.includes(region) && regionText.includes(region.toLowerCase()));
    const countryMatch = countryFilter === "All countries" || (x.country || "").trim().toLowerCase() === countryFilter.toLowerCase();
    return countryMatch && regionMatch && (cat === "All" || x.category === cat) && haystack.includes(q.toLowerCase());
  }), [rows, q, cat, region, countryFilter]);

  const sortedFiltered = useMemo(() => {
    const items = [...filtered];
    if (sortBy === "newest") {
      return items.sort((a, b) => new Date(b.published_at || b.created_at || 0).getTime() - new Date(a.published_at || a.created_at || 0).getTime());
    }
    if (sortBy === "title") return items.sort((a, b) => a.title.localeCompare(b.title));
    return items.sort((a, b) => {
      if (!a.deadline_at && !b.deadline_at) return 0;
      if (!a.deadline_at) return 1;
      if (!b.deadline_at) return -1;
      return new Date(a.deadline_at).getTime() - new Date(b.deadline_at).getTime();
    });
  }, [filtered, sortBy]);

  const smartMatches = useMemo(() => {
    if (!smartFinderSubmitted) return [];
    const normalize = (value: string | null | undefined) => (value || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
    const wanted = normalize(desiredWork);
    const terms = wanted.split(" ").filter(word => word.length > 2 && !["the","and","for","with","want","need","looking","find","opportunity","opportunities"].includes(word));
    const requestedCountry = normalize(country);
    const requestedState = normalize(stateName);
    const requestedTown = normalize(town);
    const education = normalize(educationLevel);
    const categoryHints: Record<string, string[]> = {
      scholarship: ["scholarship","education","study","university","student"],
      grant: ["grant","funding","business support","startup"],
      job: ["job","work","employment","vacancy","career"],
      training: ["training","skill","vocational","apprentice","course"],
      online_earning: ["online earning","survey","surveys","microtask","microtasks","reward","rewards","paid task","freelance","mining"]
    };
    const wantedCategories = Object.entries(categoryHints).filter(([, words]) => words.some(word => wanted.includes(word))).map(([key]) => key);
    return rows.map(item => {
      const title = normalize(item.title);
      const itemCountry = normalize(item.country);
      const location = normalize(item.location);
      const regionScope = normalize(item.region_scope);
      const details = normalize([item.title,item.category,item.description,item.eligibility,item.benefit].join(" "));
      const globalListing = /global|worldwide|international|remote|online/.test([location,regionScope,itemCountry].join(" "));
      if (requestedCountry && itemCountry && !itemCountry.includes(requestedCountry) && !requestedCountry.includes(itemCountry) && !globalListing) return null;
      const locationText = [location,regionScope].join(" ");
      const townMatch = requestedTown && locationText.includes(requestedTown);
      const stateMatch = requestedState && locationText.includes(requestedState);
      const stateIsInTown = requestedState && requestedTown.includes(requestedState);
      if (!globalListing && locationText && requestedState && !stateMatch && !townMatch && !stateIsInTown && !/nigeria|africa/.test(regionScope)) return null;
      const eligibility = normalize(item.eligibility);
      const requiresDegree = /bachelor|master|phd|degree/.test(eligibility);
      const hasDegree = /bachelor|master|phd|degree/.test(education);
      if (requiresDegree && !hasDegree && !/equivalent|or higher|any qualification/.test(eligibility)) return null;
      let score = 0;
      for (const term of terms) if (details.includes(term)) score += title.includes(term) ? 4 : 2;
      if (wantedCategories.includes(item.category)) score += 5;
      if (townMatch) score += 4;
      if (stateMatch || stateIsInTown) score += 3;
      if (globalListing) score += 1;
      if (itemCountry && requestedCountry && itemCountry.includes(requestedCountry)) score += 4;
      if (!eligibility || /all education|any education|no formal|school leaver|jss|secondary|ssce/.test(eligibility)) score += 1;
      return { item, score };
    }).filter((entry): entry is {item: Opportunity; score: number} => !!entry && entry.score >= 2)
      .sort((a,b)=>b.score-a.score || (a.item.deadline_at || "9999").localeCompare(b.item.deadline_at || "9999"))
      .slice(0,8).map(entry=>entry.item);
  }, [rows, smartFinderSubmitted, educationLevel, town, stateName, country, desiredWork]);

  const now = Date.now();
  const freshOpportunities = rows.filter(x => {
    const stamp = x.published_at || x.created_at;
    return stamp ? now - new Date(stamp).getTime() <= 7 * 86400000 : false;
  }).sort((a,b)=>new Date(b.published_at || b.created_at || 0).getTime()-new Date(a.published_at || a.created_at || 0).getTime()).slice(0,4);
  const personalReminders = applications
    .filter(app => app.status !== "successful" && app.status !== "rejected" && app.opportunities?.deadline_at)
    .map(app => ({ ...app, daysLeft: Math.ceil((new Date(app.opportunities!.deadline_at!).getTime() - now) / 86400000) }))
    .filter(app => app.daysLeft >= 0 && app.daysLeft <= 14)
    .sort((a,b) => a.daysLeft - b.daysLeft);
  const closingSoon = rows.filter(x => {
    if (!x.deadline_at) return false;
    const days = new Date(x.deadline_at).getTime() - now;
    return days >= 0 && days <= 14 * 86400000;
  }).sort((a,b)=>new Date(a.deadline_at!).getTime()-new Date(b.deadline_at!).getTime()).slice(0,4);
  const appliedCount = applications.filter(a=>a.status!=="saved").length;
  const successfulCount = applications.filter(a=>a.status==="successful").length;
  const recommendationCategory = applications.find(a=>a.opportunities?.category)?.opportunities?.category;
  const recommended = rows.filter(x => !applications.some(a=>a.opportunity_id===x.id) && (!recommendationCategory || x.category===recommendationCategory)).slice(0,4);
  const achievements = [
    {name:"First step",detail:"Save your first opportunity",done:applications.length>=1,icon:BookmarkCheck},
    {name:"Action taker",detail:"Track your first application",done:appliedCount>=1,icon:Send},
    {name:"Opportunity hunter",detail:"Save 5 opportunities",done:applications.length>=5,icon:Star},
    {name:"Rising achiever",detail:"Reach 3 successful outcomes",done:successfulCount>=3,icon:Trophy},
  ];
  async function submitSuccessStory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStoryLoading(true); setStoryMessage("");
    try {
      const {data} = await supabase.auth.getSession();
      const user=data.session?.user;
      if(!user) throw new Error("Please sign in again.");
      const {error}=await supabase.from("success_stories").insert({user_id:user.id,display_name:storyName.trim(),outcome:storyOutcome,story:storyText.trim(),status:"pending_review"});
      if(error) throw error;
      setStoryName(""); setStoryText("");
      setStoryMessage("Thanks! Your story has been sent for review. It will appear publicly only after verification.");
    } catch(err) {
      setStoryMessage(err instanceof Error ? err.message : "Could not submit your story. Please try again.");
    } finally { setStoryLoading(false); }
  }

  return (
    <main className="directory">
      <style>{`
        @keyframes obGlobeSpin {from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        @keyframes obOrbitPulse {0%,100%{opacity:.62}50%{opacity:1}}
        .ob-globe-map{animation:obGlobeSpin 34s linear infinite;transform-origin:50% 50%}
        .ob-country{position:absolute;padding:6px 9px;border:1px solid rgba(226,194,122,.35);border-radius:999px;background:rgba(7,13,19,.88);color:#f1d69a;font-size:10px;font-weight:800;letter-spacing:.02em;white-space:nowrap;box-shadow:0 5px 18px #0005;animation:obOrbitPulse 4s ease-in-out infinite}
        .ob-country:nth-of-type(2n){animation-delay:1.3s}
        @media(max-width:700px){.ob-hero{grid-template-columns:1fr!important}.ob-globe-stage{min-height:250px!important;order:2}.ob-hero-copy{order:1}.ob-country{font-size:9px;padding:5px 7px}}
        @media(prefers-reduced-motion:reduce){.ob-globe-map,.ob-country{animation:none!important}}
      `}</style>
      <a href="/advertise" aria-label="Advertise your business now" style={{position:"fixed",left:"50%",bottom:"max(14px, env(safe-area-inset-bottom))",transform:"translateX(-50%)",zIndex:99999,width:"calc(100% - 28px)",maxWidth:390,minHeight:54,display:"flex",alignItems:"center",justifyContent:"center",gap:10,padding:"14px 18px",borderRadius:15,border:"2px solid #fff0c2",background:"linear-gradient(135deg,#f3d58d,#c5963e)",boxShadow:"0 8px 30px rgba(0,0,0,.55)",color:"#15100a",fontSize:14,fontWeight:1000,letterSpacing:".03em",textDecoration:"none"}}>📢 ADVERTISE FOR ₦300 — 30 MINUTES <span aria-hidden="true">→</span></a>
      <section aria-label="Advertise your business" style={{margin:"0 0 16px",padding:"17px 16px",border:"2px solid #f1d69a",borderRadius:17,background:"linear-gradient(115deg,#f3d58d 0%,#d5a94f 55%,#b9822e 100%)",boxShadow:"0 8px 26px rgba(0,0,0,.28)",color:"#17120a",display:"flex",alignItems:"center",justifyContent:"space-between",gap:14,flexWrap:"wrap"}}>
        <div style={{minWidth:0,flex:"1 1 190px"}}>
          <span style={{display:"block",fontSize:10,fontWeight:1000,letterSpacing:".13em",marginBottom:5}}>BUSINESS PROMOTION • SPONSORED ADVERTISING</span>
          <h2 style={{fontSize:"clamp(19px,3vw,25px)",lineHeight:1.15,margin:"0 0 5px",fontWeight:1000}}>Put your business in front of more people.</h2>
          <p style={{fontSize:12,lineHeight:1.5,margin:0,fontWeight:650}}>Start with our ₦300 test package for 30 minutes, or choose another package. Submit your advert for review.</p>
        </div>
        <a href="/advertise" aria-label="Start advertising your business" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",gap:9,minHeight:48,padding:"13px 17px",borderRadius:11,background:"#15120d",border:"1px solid #15120d",color:"#f8dfa6",fontSize:13,fontWeight:1000,textDecoration:"none",whiteSpace:"nowrap",flex:"0 0 auto"}}>📢 START ADVERTISING — ₦300 / 30 MIN <span aria-hidden="true">→</span></a>
      </section>
      <section className="ob-hero" style={{display:"grid",gridTemplateColumns:"minmax(0,1.05fr) minmax(280px,.95fr)",alignItems:"center",gap:12,margin:"4px 0 20px",padding:"22px 18px",border:"1px solid rgba(217,181,109,.3)",borderRadius:20,overflow:"hidden",background:"radial-gradient(ellipse at 78% 45%,rgba(54,105,122,.2),transparent 42%),linear-gradient(130deg,#14222d,#0a1118 72%)"}}>
        <div className="ob-hero-copy" style={{minWidth:0}}>
          <span className="eyebrow">OPPORTUNITY BRIDGE • GLOBAL ACCESS</span>
          <h1 style={{fontSize:"clamp(27px,4vw,40px)",lineHeight:1.12,margin:"12px 0 9px"}}>Your next opportunity can start <span style={{color:"#e4c47d"}}>anywhere.</span></h1>
          <p style={{color:"#bdc7ce",fontSize:13,lineHeight:1.75,maxWidth:490,margin:"0 0 17px"}}>Explore genuine opportunities from Nigeria, Africa and around the world — all in one place.</p>
          <div style={{display:"flex",gap:9,flexWrap:"wrap"}}><a href="/profile" aria-label="Open my profile" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",gap:9,padding:"12px 17px",minHeight:45,borderRadius:11,border:"1px solid #d9b56d",background:"linear-gradient(135deg,rgba(217,181,109,.23),rgba(217,181,109,.08))",color:"#f1d69a",fontSize:12,fontWeight:900,whiteSpace:"nowrap"}}>◉ MY PROFILE <span aria-hidden="true">→</span></a><a href="/advertise" aria-label="Advertise your business" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",gap:8,padding:"12px 17px",minHeight:45,borderRadius:11,border:"1px solid rgba(255,255,255,.28)",background:"#d9b56d",color:"#101820",fontSize:12,fontWeight:900,whiteSpace:"nowrap"}}>📢 ADVERTISE — FROM ₦300 <span aria-hidden="true">→</span></a></div>
        </div>
        <div className="ob-globe-stage" aria-label="Animated globe showing countries around the world" style={{position:"relative",height:270,minWidth:0,display:"grid",placeItems:"center"}}>
          <div style={{position:"absolute",width:220,height:220,border:"1px solid rgba(224,190,113,.28)",borderRadius:"50%",transform:"rotate(-24deg) scaleY(.42)"}}/>
          <div style={{position:"absolute",width:248,height:248,border:"1px solid rgba(224,190,113,.16)",borderRadius:"50%",transform:"rotate(48deg) scaleY(.42)"}}/>
          <div style={{width:178,height:178,borderRadius:"50%",overflow:"hidden",position:"relative",background:"radial-gradient(circle at 34% 28%,#83b7c0 0%,#2c6577 28%,#123747 65%,#081923 100%)",border:"1px solid rgba(224,190,113,.7)",boxShadow:"0 0 45px rgba(60,143,164,.25),inset -18px -12px 35px rgba(0,0,0,.55),inset 10px 8px 24px rgba(255,255,255,.13)"}}>
            <svg viewBox="0 0 180 180" width="100%" height="100%" style={{position:"absolute",inset:0}}>
              <defs><clipPath id="obGlobeClip"><circle cx="90" cy="90" r="88"/></clipPath><linearGradient id="obOcean" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5a9aaa"/><stop offset="1" stopColor="#092b3b"/></linearGradient></defs>
              <circle cx="90" cy="90" r="88" fill="url(#obOcean)"/>
              <g className="ob-globe-map" clipPath="url(#obGlobeClip)" fill="#d2c18b" stroke="#f1dca7" strokeWidth=".8">
                <path d="M18 40l13-12 17-4 9 8 17 2 7 10-8 8-2 13-13 7-5 15-10 3-6-13-13-6-8-15z"/>
                <path d="M57 91l13 4 10 14-3 16-9 19-8 13-7-9 2-16-8-14 3-16z"/>
                <path d="M91 37l13-8 17 3 7 9 17 2 10 12-6 9-13-2-9 9-13-5-10 7-9-9-12-4-4-12z"/>
                <path d="M103 81l13-5 14 8 7 18-8 18-8 18-12-7-7-20-9-12z"/>
                <path d="M143 132l12-5 10 8-3 12-13 4-8-8z"/>
                <path d="M22 112l10-5 8 8-3 8-12 1z"/>
                <path d="M72 20l8-5 7 5-4 8-8 1z"/>
              </g>
              <circle cx="90" cy="90" r="87" fill="none" stroke="rgba(240,218,165,.5)"/>
              <ellipse cx="90" cy="90" rx="87" ry="34" fill="none" stroke="rgba(230,218,180,.2)"/>
              <path d="M90 3C56 35 56 145 90 177M90 3c34 32 34 142 0 174" fill="none" stroke="rgba(230,218,180,.22)" strokeWidth="1"/>
            </svg>
            <div style={{position:"absolute",inset:0,background:"linear-gradient(90deg,transparent 45%,rgba(2,10,17,.55))",pointerEvents:"none"}}/>
          </div>
          <span className="ob-country" style={{top:"7%",left:"7%"}}>🇳🇬 Nigeria</span>
          <span className="ob-country" style={{top:"3%",right:"4%"}}>🇬🇧 UK</span>
          <span className="ob-country" style={{top:"37%",right:"0%"}}>🇺🇸 USA</span>
          <span className="ob-country" style={{bottom:"9%",right:"5%"}}>🇨🇦 Canada</span>
          <span className="ob-country" style={{bottom:"2%",left:"30%"}}>🇿🇦 South Africa</span>
          <span className="ob-country" style={{bottom:"23%",left:"0%"}}>🇦🇪 UAE</span>
          <span className="ob-country" style={{top:"38%",left:"0%"}}>🇬🇭 Ghana</span>
          <span className="ob-country" style={{top:"18%",right:"1%"}}>🇩🇪 Germany</span>
        </div>
      </section>
      <div className="directoryTop" style={{alignItems:"center",flexWrap:"wrap",marginBottom:12}}><div style={{minWidth:0,flex:"1 1 220px"}}><span className="eyebrow">YOUR ACCOUNT</span><h2 style={{fontSize:19,margin:"6px 0 0"}}>Account overview</h2></div></div>
      <div style={{marginBottom:20}}><AuthProfile /></div>
      <section style={{margin:"0 0 22px",padding:"15px 17px",border:"1px solid rgba(217,181,109,.38)",borderRadius:14,background:"linear-gradient(110deg,rgba(90,67,31,.25),rgba(15,22,29,.95))",display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
        <div><span className="eyebrow">OPTIONAL MEMBER TOOLS</span><b style={{display:"block",marginTop:4,fontSize:15}}>Get more support with Premium or Pro</b><small style={{color:"#aeb8c0"}}>Opportunity listings and official application links remain free.</small></div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><a href="/member-tools" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",padding:"11px 16px",borderRadius:9,border:"1px solid #d9b56d",color:"#f1d69a",fontWeight:900,fontSize:12,textDecoration:"none",whiteSpace:"nowrap"}}>Open member tools →</a><a href="/pricing" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",padding:"11px 16px",borderRadius:9,background:"linear-gradient(135deg,#e8cd8a,#bd9141)",color:"#17130b",fontWeight:900,fontSize:12,textDecoration:"none",whiteSpace:"nowrap"}}>View membership plans →</a></div>
      </section>
      <section role="note" aria-label="Important safety warning" style={{margin:"0 0 25px",padding:"17px 16px",border:"1px solid rgba(240,177,92,.55)",borderLeft:"4px solid #e6b65f",borderRadius:15,background:"linear-gradient(115deg,rgba(86,54,20,.27),rgba(16,22,28,.96))"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:9}}><span style={{width:34,height:34,display:"grid",placeItems:"center",borderRadius:10,background:"rgba(230,182,95,.15)",fontSize:19}}>⚠️</span><div><span style={{fontSize:10,fontWeight:900,letterSpacing:".14em",color:"#f0c879"}}>IMPORTANT USER SAFETY ALERT</span><h2 style={{fontSize:18,margin:"3px 0",color:"#fff0cf"}}>Protect yourself from scams</h2></div></div>
        <ul style={{margin:"0 0 10px",paddingLeft:19,color:"#e4d8c2",fontSize:12,lineHeight:1.8}}>
          <li><b style={{color:"#f3d28f"}}>Never share</b> your BVN, OTP, ATM PIN, passwords or card details with anyone claiming they can secure an opportunity for you.</li>
          <li><b style={{color:"#f3d28f"}}>Never pay</b> a person for a guaranteed job, scholarship, grant or selection. Check fees only on the provider’s official website.</li>
          <li>Apply through the official source, confirm the deadline and eligibility, and be careful with WhatsApp-only offers or suspicious links.</li>
          <li>OPPORTUNITY BRIDGE is an information directory, not a government agency or grant provider. We cannot guarantee acceptance, employment or funding.</li>
        </ul>
        <div style={{borderTop:"1px solid rgba(240,177,92,.2)",paddingTop:10,color:"#f0d9ae",fontSize:12,lineHeight:1.8}}>
          <b>SAFETY WARNING:</b> Never share your BVN, OTP, PIN, password or bank card details. Never pay anyone who promises to secure a job, grant or scholarship. Always verify opportunities on the official provider website. OPPORTUNITY BRIDGE is an independent information directory, not a government agency, and does not guarantee jobs, funding or selection.
          <div style={{borderTop:"1px solid rgba(240,177,92,.16)",marginTop:10,paddingTop:10}}>
            <b>GARGADI A HAUSA:</b> Kada ka ba kowa BVN, OTP, PIN ko kalmar sirrin bankinka ko email. Kada ka biya mutum don ya tabbatar maka da aiki ko tallafi. Ka tabbatar da kowace dama a shafin hukuma. Ba mu da tabbacin samun aiki ko kuɗin tallafi.
          </div>
        </div>
      </section>
      <section style={{margin:"20px 0 26px",padding:18,border:"1px solid rgba(217,181,109,.38)",borderRadius:16,background:"linear-gradient(145deg,rgba(20,29,38,.96),rgba(10,16,22,.96))"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:6}}><ClipboardList size={23} color="#d9b56d"/><div><span className="eyebrow">PERSONAL TRACKER</span><h2 style={{fontSize:22,margin:"3px 0"}}>My Applications</h2></div></div>
        <p style={{fontSize:13,color:"#a6b0ba",lineHeight:1.6,margin:"5px 0 14px"}}>Ajiye damar da kake so, sannan ka sabunta matsayin neman aikinka. Saved opportunities ɗinka na nan a account ɗinka.</p>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:14}}>
          {["saved","applied","shortlisted","interview","successful","rejected"].map(status=><span key={status} style={{fontSize:10,padding:"5px 8px",borderRadius:20,border:"1px solid rgba(217,181,109,.25)",color:"#e8d39e"}}>{status === "saved" ? "Saved" : status === "applied" ? "Applied" : status === "shortlisted" ? "Shortlisted" : status === "interview" ? "Interview" : status === "successful" ? "Successful" : "Not selected"}</span>)}
        </div>
        {applicationError && <p role="alert" style={{color:"#ff9b9b",fontSize:12}}>{applicationError}</p>}
        {applicationMessage && <p role="status" style={{color:"#9de0b6",fontSize:12}}>{applicationMessage}</p>}
        {applications.length === 0 ? <div style={{padding:16,borderRadius:12,background:"rgba(255,255,255,.035)",textAlign:"center"}}><BookmarkCheck size={26} color="#d9b56d"/><p style={{margin:"8px 0 4px",fontWeight:700}}>No saved applications yet</p><p style={{margin:0,fontSize:12,color:"#a6b0ba"}}>Select “Save to My Applications” on any opportunity you want to track.</p></div> :
          <div style={{display:"grid",gap:10}}>{applications.map(app=><article key={app.id} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) auto",gap:12,alignItems:"center",padding:13,borderRadius:12,background:"rgba(255,255,255,.045)",border:"1px solid rgba(255,255,255,.07)"}}>
            <div style={{minWidth:0}}><b style={{fontSize:13,display:"block",overflowWrap:"anywhere"}}>{app.opportunities?.title || "Saved opportunity"}</b><small style={{color:"#a6b0ba"}}>{app.opportunities?.category || "Opportunity"}{app.opportunities?.deadline_at ? " • Deadline: "+new Date(app.opportunities.deadline_at).toLocaleDateString() : ""}</small><div style={{display:"flex",gap:8,marginTop:8,flexWrap:"wrap"}}><select aria-label="Update application status" value={app.status} onChange={e=>updateApplicationStatus(app.id,e.target.value)} style={{padding:"7px 9px",borderRadius:8,background:"#101923",color:"#f6f7f8",border:"1px solid #806b36",fontSize:11}}><option value="saved">Saved</option><option value="applied">Applied</option><option value="shortlisted">Shortlisted</option><option value="interview">Interview</option><option value="successful">Successful</option><option value="rejected">Not selected</option></select>{app.opportunities?.application_url && <a href={app.opportunities.application_url} target="_blank" rel="noopener noreferrer" style={{fontSize:11,color:"#e8c75a",alignSelf:"center",textDecoration:"underline"}}>Open application</a>}</div></div>
            <button type="button" onClick={()=>removeApplication(app.id)} aria-label="Remove saved application" title="Remove" style={{border:"1px solid rgba(255,255,255,.13)",background:"transparent",color:"#b9c2ca",borderRadius:8,padding:9}}><Trash2 size={15}/></button>
          </article>)}</div>}
      </section>


      <section style={{margin:"22px 0",padding:18,border:"1px solid rgba(217,181,109,.3)",borderRadius:16,background:"rgba(12,18,25,.88)"}}>
        <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:12}}><Bell color="#e8c75a"/><div><span className="eyebrow">STAY AHEAD</span><h2 style={{fontSize:21,margin:"3px 0"}}>Daily Opportunity Alerts</h2></div></div>
        {freshOpportunities.length ? <div style={{display:"grid",gap:9}}>{freshOpportunities.map(x=><article key={x.id} style={{padding:12,borderRadius:10,background:"rgba(255,255,255,.04)"}}><span style={{fontSize:10,color:"#9de0b6",fontWeight:800}}>NEW • VERIFIED</span><b style={{display:"block",margin:"4px 0"}}>{x.title}</b><small style={{color:"#a6b0ba"}}>{x.country || x.location || "Global"} · {x.category}</small></article>)}</div> : <p style={{fontSize:13,color:"#a6b0ba",margin:0}}>No newly published verified opportunities in the last 7 days. Check back for updates.</p>}
      </section>
      <section style={{margin:"22px 0",padding:18,border:"1px solid rgba(217,181,109,.3)",borderRadius:16,background:"rgba(12,18,25,.88)"}}>
        <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:12}}><Bell color="#e8c75a"/><div><span className="eyebrow">PERSONAL REMINDERS</span><h2 style={{fontSize:21,margin:"3px 0"}}>Your saved deadlines</h2></div></div>
        <p style={{fontSize:12,color:"#a6b0ba",margin:"0 0 12px"}}>A reminder list for opportunities you saved. Open this page to check upcoming dates; these are in-app reminders, not push notifications.</p>
        {personalReminders.length ? <div style={{display:"grid",gap:9}}>{personalReminders.map(app=><article key={app.id} style={{padding:12,borderRadius:10,background:"rgba(255,255,255,.04)"}}><b>{app.opportunities?.title || "Saved opportunity"}</b><p style={{fontSize:12,color:"#e8c75a",margin:"5px 0"}}>{app.daysLeft===0?"Deadline is today":app.daysLeft===1?"1 day left":app.daysLeft+" days left"} · {new Date(app.opportunities!.deadline_at!).toLocaleDateString()}</p><a href={app.opportunities?.application_url || "#"} target="_blank" rel="noopener noreferrer" style={{fontSize:12,color:"#e8c75a",textDecoration:"underline"}}>Open provider application</a></article>)}</div> : <p style={{fontSize:13,color:"#a6b0ba",margin:0}}>No saved opportunities are closing in the next 14 days. Save opportunities you plan to apply for and their upcoming deadlines will appear here.</p>}
      </section>
      <section style={{margin:"22px 0",padding:18,border:"1px solid rgba(217,181,109,.3)",borderRadius:16,background:"rgba(12,18,25,.88)"}}>
        <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:12}}><Clock3 color="#e8c75a"/><div><span className="eyebrow">DON'T MISS OUT</span><h2 style={{fontSize:21,margin:"3px 0"}}>Closing Soon</h2></div></div>
        {closingSoon.length ? <div style={{display:"grid",gap:9}}>{closingSoon.map(x=><article key={x.id} style={{padding:12,borderRadius:10,background:"rgba(255,255,255,.04)"}}><b>{x.title}</b><p style={{fontSize:12,color:"#e8c75a",margin:"5px 0 0"}}>{deadlineStatus(x.deadline_at)} · Deadline: {new Date(x.deadline_at!).toLocaleDateString()}</p><a href={x.application_url} target="_blank" rel="noopener noreferrer" style={{fontSize:12,color:"#e8c75a",textDecoration:"underline"}}>Official application</a></article>)}</div> : <p style={{fontSize:13,color:"#a6b0ba",margin:0}}>No verified opportunities have a deadline within the next 14 days.</p>}
      </section>
      <section style={{margin:"22px 0",padding:18,border:"1px solid rgba(217,181,109,.3)",borderRadius:16,background:"rgba(12,18,25,.88)"}}>
        <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:12}}><TrendingUp color="#e8c75a"/><div><span className="eyebrow">MATCHED TO YOUR ACTIVITY</span><h2 style={{fontSize:21,margin:"3px 0"}}>Recommended Opportunities</h2></div></div>
        <p style={{fontSize:12,color:"#a6b0ba"}}>Recommendations improve as you save and track opportunities. These are suggestions, not guarantees of eligibility.</p>
        {recommended.length ? <div style={{display:"grid",gap:9}}>{recommended.map(x=><article key={x.id} style={{padding:12,borderRadius:10,background:"rgba(255,255,255,.04)"}}><b>{x.title}</b><small style={{display:"block",color:"#a6b0ba",margin:"4px 0 8px"}}>{x.category} · {x.country || x.location || "Global"}</small><a href={x.application_url} target="_blank" rel="noopener noreferrer" style={{fontSize:12,color:"#e8c75a",textDecoration:"underline"}}>View official opportunity</a></article>)}</div> : <p style={{fontSize:13,color:"#a6b0ba"}}>No additional verified matches right now.</p>}
      </section>
      <section style={{margin:"22px 0",padding:18,border:"1px solid rgba(217,181,109,.3)",borderRadius:16,background:"rgba(12,18,25,.88)"}}>
        <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:12}}><Trophy color="#e8c75a"/><div><span className="eyebrow">YOUR JOURNEY</span><h2 style={{fontSize:21,margin:"3px 0"}}>Achievements & Progress</h2></div></div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8,marginBottom:14}}>
          <div style={{padding:12,borderRadius:10,background:"rgba(255,255,255,.05)"}}><b style={{fontSize:23,color:"#e8c75a"}}>{applications.length}</b><small style={{display:"block",color:"#a6b0ba"}}>Saved</small></div>
          <div style={{padding:12,borderRadius:10,background:"rgba(255,255,255,.05)"}}><b style={{fontSize:23,color:"#e8c75a"}}>{appliedCount}</b><small style={{display:"block",color:"#a6b0ba"}}>Applied / tracked</small></div>
          <div style={{padding:12,borderRadius:10,background:"rgba(255,255,255,.05)"}}><b style={{fontSize:23,color:"#e8c75a"}}>{successfulCount}</b><small style={{display:"block",color:"#a6b0ba"}}>Successful</small></div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:8}}>{achievements.map(a=>{const Icon=a.icon;return <div key={a.name} style={{padding:11,borderRadius:10,border:"1px solid "+(a.done?"rgba(157,224,182,.5)":"rgba(255,255,255,.1)"),background:a.done?"rgba(42,115,75,.12)":"rgba(255,255,255,.025)"}}><Icon size={18} color={a.done?"#9de0b6":"#d9b56d"}/><b style={{display:"block",fontSize:12,marginTop:5}}>{a.name}</b><small style={{color:"#a6b0ba"}}>{a.detail}</small><small style={{display:"block",marginTop:5,color:a.done?"#9de0b6":"#d9b56d"}}>{a.done?"Unlocked":"In progress"}</small></div>})}</div>
      </section>
      <section style={{margin:"22px 0",padding:18,border:"1px solid rgba(217,181,109,.3)",borderRadius:16,background:"rgba(12,18,25,.88)"}}>
        <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:12}}><Star color="#e8c75a"/><div><span className="eyebrow">REAL PEOPLE • REAL JOURNEYS</span><h2 style={{fontSize:21,margin:"3px 0"}}>Success Stories</h2></div></div>
        {successStories.length ? <div style={{display:"grid",gap:10,marginBottom:16}}>{successStories.map(s=><article key={s.id} style={{padding:13,borderRadius:10,background:"rgba(255,255,255,.04)"}}><b>{s.display_name} · {s.outcome}</b><p style={{fontSize:13,lineHeight:1.6,margin:"7px 0 0",color:"#d0d5da"}}>{s.story}</p></article>)}</div> : <p style={{fontSize:13,color:"#a6b0ba"}}>No stories have been approved yet. We will publish only genuine stories shared with permission and reviewed by our team.</p>}
        <form onSubmit={submitSuccessStory} style={{display:"grid",gap:9,marginTop:14}}>
          <b style={{fontSize:13}}>Share your own success (optional)</b>
          <input required minLength={2} maxLength={60} value={storyName} onChange={e=>setStoryName(e.target.value)} placeholder="Name to display" style={{padding:11,borderRadius:9,border:"1px solid #806b36",background:"#171717",color:"white"}}/>
          <select value={storyOutcome} onChange={e=>setStoryOutcome(e.target.value)} style={{padding:11,borderRadius:9,border:"1px solid #806b36",background:"#171717",color:"white"}}><option>Got a job</option><option>Received a grant</option><option>Won a scholarship</option><option>Completed free training</option><option>Started a business</option></select>
          <textarea required minLength={30} maxLength={1200} rows={3} value={storyText} onChange={e=>setStoryText(e.target.value)} placeholder="Tell us what happened. Please do not include BVN, OTP, passwords or private documents." style={{padding:11,borderRadius:9,border:"1px solid #806b36",background:"#171717",color:"white"}}/>
          <button className="goldBtn" type="submit" disabled={storyLoading}>{storyLoading?"Submitting...":"Submit story for review"}</button>
          {storyMessage && <p role="status" style={{fontSize:12,color:"#9de0b6"}}>{storyMessage}</p>}
          <small style={{color:"#a6b0ba"}}>Your story stays private until reviewed and approved. By submitting, you agree it may be displayed publicly if approved.</small>
        </form>
      </section>

      <section style={{margin:"22px 0",padding:"20px",border:"1px solid rgba(212,175,55,.45)",borderRadius:18,background:"rgba(12,12,12,.72)"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}><Search size={24} color="#e8c75a"/><div><span className="eyebrow">SMART OPPORTUNITY FINDER</span><h2 style={{margin:"3px 0",fontSize:22}}>Find opportunities that match you</h2></div></div>
        <p style={{margin:"0 0 14px",lineHeight:1.6}}>Tell us your education level and what you need. Add your town, state or country if you want nearby matches. Location is optional, and this free tool is available to everyone.</p>
        <form onSubmit={runSmartFinder} style={{display:"grid",gap:10}}>
          <label style={{display:"grid",gap:5,fontSize:12,color:"#e8d39e",fontWeight:800}}>EDUCATION LEVEL
            <select required value={educationLevel} onChange={e=>setEducationLevel(e.target.value)} style={{width:"100%",padding:12,borderRadius:10,border:"1px solid #806b36",background:"#171717",color:"white"}}>
              <option value="">Choose education level</option><option>Primary school</option><option>JSS / Junior secondary</option><option>SSCE / Senior secondary</option><option>OND / NCE</option><option>HND</option><option>Bachelor's degree</option><option>Master's degree</option><option>PhD</option><option>Vocational / Trade qualification</option><option>No formal education</option><option>Currently a student</option>
            </select>
          </label>
          <label style={{display:"grid",gap:5,fontSize:12,color:"#e8d39e",fontWeight:800}}>TOWN / CITY (OPTIONAL)
            <input maxLength={70} value={town} onChange={e=>{setTown(e.target.value);setSmartFinderSubmitted(false);}} placeholder="e.g. Maiduguri" style={{width:"100%",padding:12,borderRadius:10,border:"1px solid #806b36",background:"#171717",color:"white"}}/>
          </label>
          <label style={{display:"grid",gap:5,fontSize:12,color:"#e8d39e",fontWeight:800}}>STATE / REGION (OPTIONAL)
            <input maxLength={70} value={stateName} onChange={e=>{setStateName(e.target.value);setSmartFinderSubmitted(false);}} placeholder="e.g. Borno" style={{width:"100%",padding:12,borderRadius:10,border:"1px solid #806b36",background:"#171717",color:"white"}}/>
          </label>
          <label style={{display:"grid",gap:5,fontSize:12,color:"#e8d39e",fontWeight:800}}>COUNTRY (OPTIONAL)
            <input maxLength={60} value={country} onChange={e=>{setCountry(e.target.value);setSmartFinderSubmitted(false);}} placeholder="e.g. Nigeria" style={{width:"100%",padding:12,borderRadius:10,border:"1px solid #806b36",background:"#171717",color:"white"}}/>
          </label>
          <label style={{display:"grid",gap:5,fontSize:12,color:"#e8d39e",fontWeight:800}}>WHAT WORK OR OPPORTUNITY ARE YOU LOOKING FOR?
            <input required maxLength={120} value={desiredWork} onChange={e=>{setDesiredWork(e.target.value);setSmartFinderSubmitted(false);}} placeholder="e.g. mechanic training, driving job, scholarship, business grant" style={{width:"100%",padding:12,borderRadius:10,border:"1px solid #806b36",background:"#171717",color:"white"}}/>
          </label>
          <button type="submit" disabled={!educationLevel || !desiredWork.trim()} className="goldBtn" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8}}><Search size={16}/> Find my matches</button>
        </form>
        {smartFinderSubmitted && <div style={{marginTop:16}}>
          <b style={{display:"block",marginBottom:10,color:"#f1d69a"}}>{smartMatches.length} matching verified {smartMatches.length===1?"opportunity":"opportunities"} found</b>
          {smartMatches.length===0 ? <p style={{fontSize:13,lineHeight:1.65}}>No verified listing currently matches all the details closely. Try a broader opportunity type or location. This finder searches only listings already in our directory; it does not search the whole internet.</p> :
            <div style={{display:"grid",gap:12}}>{smartMatches.map(item=><article key={item.id} style={{padding:14,border:"1px solid rgba(217,181,109,.28)",borderRadius:12,background:"rgba(255,255,255,.035)"}}>
              <span style={{fontSize:10,color:"#e8c75a",fontWeight:800,textTransform:"uppercase"}}>{item.category.replace("_"," ")}</span>
              <h3 style={{margin:"5px 0",fontSize:16}}>{item.title}</h3>
              <p style={{fontSize:12,lineHeight:1.6,margin:"0 0 7px"}}>{item.description}</p>
              {item.eligibility && <p style={{fontSize:12,margin:"4px 0"}}><b>Eligibility:</b> {item.eligibility}</p>}
              {item.deadline_at && <p style={{fontSize:12,margin:"4px 0"}}><b>Deadline:</b> {new Date(item.deadline_at).toLocaleDateString()}</p>}
              <p style={{fontSize:11,color:"#aeb8c0",margin:"6px 0"}}>Verified source: {item.source_name}</p>
              <a className="primary-btn" href={item.application_url} target="_blank" rel="noopener noreferrer">Official application <ExternalLink size={15}/></a>
            </article>)}</div>}
        </div>}
        <p style={{fontSize:12,opacity:.75,margin:"12px 0 0"}}>Matches are selected from verified listings in OPPORTUNITY BRIDGE only. Location details are optional; adding them can help prioritise nearby listings. Always check eligibility and deadlines on the provider's official website. Never share BVN, OTP, PIN or passwords.</p>
      </section>


      {advertisements.length > 0 && <section style={{margin:"24px 0",padding:18,border:"1px solid rgba(217,181,109,.4)",borderRadius:17,background:"linear-gradient(135deg,rgba(76,57,27,.28),rgba(12,18,25,.96))"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap",marginBottom:12}}><div><span className="eyebrow">SPONSORED</span><h2 style={{fontSize:22,margin:"4px 0"}}>Featured promotions</h2></div><a href="/advertise" style={{color:"#f1d69a",fontSize:12,fontWeight:900}}>Advertise with us →</a></div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,230px),1fr))",gap:11}}>{advertisements.map(ad=>{const media=ad.image_path?supabase.storage.from("advertisement-media").getPublicUrl(ad.image_path).data.publicUrl:null;return <article key={ad.advertisement_id} style={{padding:13,borderRadius:12,background:"rgba(255,255,255,.045)",border:"1px solid rgba(255,255,255,.08)"}}>{media&&<img src={media} alt={ad.business_name+" promotion"} loading="lazy" style={{width:"100%",maxHeight:165,objectFit:"cover",borderRadius:9,marginBottom:9}}/>}<small style={{color:"#e8c75a",fontWeight:900,letterSpacing:".1em"}}>SPONSORED · {ad.business_name}</small><h3 style={{fontSize:16,margin:"7px 0"}}>{ad.title}</h3><p style={{fontSize:12,lineHeight:1.6,color:"#c6ced4"}}>{ad.description}</p><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{ad.website_url&&<a href={ad.website_url} target="_blank" rel="noopener noreferrer" style={{fontSize:12,color:"#f1d69a",fontWeight:800}}>Visit website ↗</a>}<a href={"https://wa.me/"+ad.whatsapp.replace(/[^0-9]/g,"")} target="_blank" rel="noopener noreferrer" style={{fontSize:12,color:"#9de0b6",fontWeight:800}}>WhatsApp contact ↗</a></div></article>})}</div>
      </section>}
      <span className="eyebrow">OPPORTUNITY BRIDGE DIRECTORY</span>
      <h1>Explore opportunities</h1>
      <p>Discover verified scholarships, grants, jobs, free training, business support and online earning platforms from official sources worldwide, across Africa and throughout Nigeria.</p>
      <div className="dirSearch"><Search/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by title, category or region"/></div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,240px),1fr))",gap:10,margin:"12px 0"}}><label style={{display:"grid",gap:5,fontSize:11,color:"#e8d39e",fontWeight:800}}>FILTER BY COUNTRY<select aria-label="Filter opportunities by country" value={countryFilter} onChange={e=>setCountryFilter(e.target.value)} style={{width:"100%",padding:12,borderRadius:10,border:"1px solid #806b36",background:"#171717",color:"white"}}><option>All countries</option>{availableCountries.map(country=><option key={country} value={country}>{country}</option>)}</select></label><label style={{display:"grid",gap:5,fontSize:11,color:"#e8d39e",fontWeight:800}}>FILTER BY REGION / NIGERIAN STATE<select aria-label="Filter by region or Nigerian state" value={region} onChange={e=>setRegion(e.target.value)} style={{width:"100%",padding:12,borderRadius:10,border:"1px solid #806b36",background:"#171717",color:"white"}}><option>All regions</option><option>Global</option><option>Africa</option><option>Nigeria</option><optgroup label="Nigeria • 36 States and FCT">{states.map(s=><option key={s} value={s}>{s}</option>)}</optgroup></select></label></div>
      <div className="filters">{categories.map(x=><button className={cat===x.value?"active":""} onClick={()=>setCat(x.value)} key={x.value}>{x.label}</button>)}</div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap",margin:"12px 0"}}>
        <span style={{fontSize:12,color:"#aeb8c0"}}>{sortedFiltered.length} verified {sortedFiltered.length===1?"opportunity":"opportunities"} found</span>
        <label style={{display:"flex",alignItems:"center",gap:8,fontSize:11,color:"#e8d39e",fontWeight:800}}>SORT BY
          <select aria-label="Sort opportunities" value={sortBy} onChange={e=>setSortBy(e.target.value)} style={{padding:"9px 11px",borderRadius:9,border:"1px solid #806b36",background:"#171717",color:"white"}}>
            <option value="deadline">Nearest deadline</option><option value="newest">Newest first</option><option value="title">Title A–Z</option>
          </select>
        </label>
        <button type="button" onClick={()=>{setQ("");setCat("All");setRegion("All regions");setCountryFilter("All countries");setSortBy("deadline");}} style={{padding:"9px 12px",borderRadius:9,border:"1px solid rgba(217,181,109,.4)",background:"transparent",color:"#f1d69a",fontSize:11,fontWeight:800}}>Clear filters</button>
      </div>
      {loading ? <p className="dirNote">Loading verified opportunities...</p> :
        error ? <p className="dirNote" role="alert">{error}</p> :
        sortedFiltered.length === 0 ? <section className="emptyState"><ShieldCheck size={30}/><h2>No verified opportunities listed yet</h2><p>We will show listings here only after their source and application details have been checked. Please check again soon.</p></section> :
        <div className="listingGrid">{sortedFiltered.map(x=>{const Icon=icons[x.category] ?? Sparkles;return <article className="listing" key={x.id}>
          <div className="listingIcon"><Icon/></div><span className="region"><Globe2 size={13}/>{[x.location,x.country].filter(Boolean).join(", ") || "Global"}</span>
          <h2>{x.title}</h2><p>{x.description}</p>
          {x.eligibility && <p><b>Eligibility:</b> {x.eligibility}</p>}
          {x.benefit && <p><b>Benefit:</b> {x.benefit}</p>}
          {x.deadline_at && <p><b>Deadline:</b> {new Date(x.deadline_at).toLocaleDateString()} <span style={{display:"inline-block",marginLeft:5,padding:"3px 7px",borderRadius:999,background:"rgba(217,181,109,.13)",color:"#f1d69a",fontSize:11,fontWeight:800}}>{deadlineStatus(x.deadline_at)}</span></p>}
          <span className="review"><ShieldCheck size={14}/> Verified source: {x.source_name}</span>
          <button type="button" onClick={()=>saveApplication(x.id)} disabled={savingId===x.id || applications.some(a=>a.opportunity_id===x.id)} style={{width:"100%",marginTop:10,padding:"11px 13px",borderRadius:8,border:"1px solid rgba(217,181,109,.5)",background:"rgba(217,181,109,.08)",color:"#f1d69a",fontWeight:700,fontSize:12,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>{savingId===x.id ? "Saving..." : applications.some(a=>a.opportunity_id===x.id) ? "Saved to My Applications" : <><BookmarkCheck size={15}/> Save to My Applications</>}</button>
          <a className="primary-btn" href={x.application_url} target="_blank" rel="noopener noreferrer">Official application <ExternalLink size={15}/></a>
        </article>})}</div>}
      <p className="dirNote">Always confirm eligibility and deadlines on the provider's official website. We do not guarantee selection or funding.</p>
    </main>
  );
}
