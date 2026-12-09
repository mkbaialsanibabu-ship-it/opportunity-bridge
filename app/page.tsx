"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight, ShieldCheck, Globe2, GraduationCap, BriefcaseBusiness,
  HandCoins, BookOpenCheck, Sparkles, Search, CheckCircle2, LockKeyhole,
  MapPin, ExternalLink, Menu, X, Clock3, HeartHandshake, BadgeCheck
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const categories = [
  { icon: GraduationCap, title: "Scholarships", desc: "Study support, scholarships and education programmes.", tag: "EDUCATION" },
  { icon: HandCoins, title: "Grants & funding", desc: "Funding opportunities for individuals and small businesses.", tag: "FUNDING" },
  { icon: BriefcaseBusiness, title: "Jobs", desc: "Job openings and career opportunities from listed providers.", tag: "CAREERS" },
  { icon: BookOpenCheck, title: "Free training", desc: "Skills training, apprenticeships and learning programmes.", tag: "SKILLS" },
];

export default function Home() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [warningOpen, setWarningOpen] = useState(false);
  const [warningAccepted, setWarningAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;

    // Never leave the public homepage stuck if the browser's stored auth
    // session cannot be read (for example, a slow or blocked storage lock).
    const fallbackTimer = window.setTimeout(() => {
      if (active) setChecking(false);
    }, 5000);

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      window.clearTimeout(fallbackTimer);
      if (data.session) router.replace("/opportunities");
      else setChecking(false);
    }).catch(() => {
      window.clearTimeout(fallbackTimer);
      if (active) setChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) router.replace("/opportunities");
    });

    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
      listener.subscription.unsubscribe();
    };
  }, [router]);

  async function continueWithGoogle() {
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setMessage("Google sign-in could not start. Please try again.");
      setBusy(false);
    }
  }

  function begin() {
    setWarningAccepted(false);
    setMessage("");
    setWarningOpen(true);
  }

  if (checking) return (
    <main className="authPage">
      <section className="authCard">
        <div className="authMark"><Globe2 size={28}/></div>
        <h1>Opportunity Bridge</h1>
        <p>Preparing your secure opportunity hub...</p>
      </section>
    </main>
  );

  return (
    <main>
      <header className="nav-wrap">
        <div className="container nav">
          <Link href="/" className="brand" aria-label="Opportunity Bridge home">
            <span className="brand-mark"><Globe2 size={21}/></span>
            <span>OPPORTUNITY <b className="gold">BRIDGE</b><small>YOUR NEXT STEP STARTS HERE</small></span>
          </Link>
          <button className="mobile-menu" aria-label={menuOpen ? "Close menu" : "Open menu"} onClick={() => setMenuOpen(v => !v)}>
            {menuOpen ? <X size={22}/> : <Menu size={22}/>}
          </button>
          <nav className={`nav-links ${menuOpen ? "show" : ""}`}>
            <a href="#opportunities" onClick={() => setMenuOpen(false)}>Explore</a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#safety" onClick={() => setMenuOpen(false)}>Safety</a>
            <Link href="/pricing" onClick={() => setMenuOpen(false)}>Membership</Link>
            <Link href="/advertise" onClick={() => setMenuOpen(false)}>Advertise</Link>
            <button className="nav-login" onClick={() => { setMenuOpen(false); begin(); }}>Sign in <ArrowRight size={15}/></button>
          </nav>
        </div>
      </header>

      <section className="container hero">
        <div className="hero-copy">
          <span className="eyebrow"><i className="pulse"/> OPPORTUNITIES, MADE EASIER TO FIND</span>
          <h1>Your next opportunity is <span>closer than you think.</span></h1>
          <p className="hero-text">Discover scholarships, grants, jobs, free skills training and business support in one carefully organised place. Find the official source, understand the requirements and take your next step with confidence.</p>
          <div className="hero-actions">
            <button className="primary-btn" onClick={begin}>Explore opportunities <ArrowRight size={17}/></button>
            <a className="text-btn" href="#how-it-works">See how it works <span>↗</span></a>
            <Link className="outline-btn" href="/advertise">Advertise from ₦300 <ArrowRight size={16}/></Link>
          </div>
          <div className="trust-row">
            <span><ShieldCheck size={15}/> Safety-first guidance</span>
            <span><Globe2 size={15}/> Local and global listings</span>
            <span><LockKeyhole size={14}/> Free official links</span>
          </div>
        </div>
        <div className="hero-art" aria-label="Opportunity discovery illustration">
          <div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit orbit-three"/>
          <div className="globe"><Globe2 size={112} strokeWidth={1.05}/></div>
          <span className="spark spark-a">✦</span><span className="spark spark-b">✧</span>
          <div className="float-card card-top"><span className="mini-icon"><BadgeCheck size={19}/></span><span><b>Official sources</b><small>Go directly to the provider</small></span></div>
          <div className="float-card card-bottom"><span className="mini-icon green"><MapPin size={19}/></span><span><b>Find a closer fit</b><small>Match by location and goals</small></span></div>
        </div>
      </section>

      <div className="container stats">
        <div><strong>01</strong><span>One place to explore</span></div>
        <div><strong>05</strong><span>Opportunity categories</span></div>
        <div><strong>₦0</strong><span>To browse official listings</span></div>
      </div>

      <section className="container section" id="opportunities">
        <div className="section-heading">
          <div><span className="eyebrow">OPEN NEW DOORS</span><h2>What are you looking for<span>?</span></h2></div>
          <p>Start with the kind of opportunity you need. New listings and deadlines can change, so always confirm details on the provider's official page.</p>
        </div>
        <div className="category-grid">
          {categories.map((item, index) => {
            const Icon = item.icon;
            return <button className="category-card" key={item.title} onClick={begin} style={{textAlign:"left",color:"inherit",font:"inherit",width:"100%",cursor:"pointer"}}>
              <span className="category-label">{item.tag}</span>
              <span className="category-icon"><Icon size={24}/></span>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
              <span aria-hidden="true">↗</span>
            </button>;
          })}
        </div>
      </section>

      <section className="match-section" id="how-it-works">
        <div className="container match-inner">
          <div className="match-icon"><Sparkles size={31}/></div>
          <div>
            <span className="eyebrow">SMART FINDER</span>
            <h2>Less searching. <span>More relevant opportunities.</span></h2>
            <p>Tell Smart Finder your education level, town or state, and the kind of work or support you want. It compares your details with opportunities listed in our directory, including suitable nearby and wider options when available.</p>
          </div>
          <button className="outline-btn" onClick={begin}>Try Smart Finder <ArrowRight size={16}/></button>
        </div>
      </section>

      <section className="container section" style={{paddingBottom:75}}>
        <div className="section-heading">
          <div><span className="eyebrow">SIMPLE BY DESIGN</span><h2>From discovery to your <span>next step</span></h2></div>
          <p>We help you organise the search. The official provider remains responsible for applications and final decisions.</p>
        </div>
        <div className="category-grid" style={{gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))"}}>
          <article className="category-card"><span className="category-icon"><Search size={23}/></span><h3>1. Explore</h3><p>Browse opportunities by category, location and your interests.</p></article>
          <article className="category-card"><span className="category-icon"><BadgeCheck size={23}/></span><h3>2. Check details</h3><p>Review eligibility, deadlines, source information and verification notes.</p></article>
          <article className="category-card"><span className="category-icon"><ExternalLink size={23}/></span><h3>3. Apply officially</h3><p>Use the provider's own website or application portal. Basic access stays free.</p></article>
          <article className="category-card"><span className="category-icon"><Clock3 size={23}/></span><h3>4. Track progress</h3><p>Save listings and keep notes on the applications you are working on.</p></article>
        </div>
      </section>

      <section className="container safety-section" id="safety">
        <div className="safety-symbol"><ShieldCheck size={29}/></div>
        <div><span className="eyebrow">YOUR SAFETY COMES FIRST</span><h2>Be hopeful. Stay protected.</h2><p>Opportunity Bridge is an independent information platform — not a government agency, employer, scholarship board or grant provider. We do not promise selection, jobs, funding or admission.</p></div>
        <div className="safety-points">
          <span><CheckCircle2 size={15}/> Official application links stay free</span>
          <span><CheckCircle2 size={15}/> Never share BVN, OTP or PIN</span>
          <span><CheckCircle2 size={15}/> Never pay for guaranteed selection</span>
          <span><CheckCircle2 size={15}/> Confirm deadlines with providers</span>
        </div>
      </section>

      <section className="access-section">
        <div className="container access-card">
          <span className="eyebrow">A CLEARER WAY FORWARD</span>
          <h2>Good opportunities shouldn't be <span>hard to find.</span></h2>
          <p>Start exploring for free. Optional membership tools can help with CV preparation and application planning, but they never lock away the opportunity directory or official application links.</p>
          <div className="access-actions">
            <button className="primary-btn" onClick={begin}>Get started for free <ArrowRight size={17}/></button>
            <Link className="text-btn" href="/pricing">See optional membership <span>↗</span></Link>
          </div>
          <div className="secure-note"><HeartHandshake size={14}/> Fair access • Clear information • Your choice</div>
        </div>
      </section>

      <footer className="footer">
        <div className="container footer-inner">
          <div className="brand"><span className="brand-mark"><Globe2 size={19}/></span><span>OPPORTUNITY <b className="gold">BRIDGE</b><small>YOUR NEXT STEP STARTS HERE</small></span></div>
          <p>© {new Date().getFullYear()} Opportunity Bridge. Independent opportunity information.</p>
          <small>Always verify with the official provider.</small>
        </div>
      </footer>

      {warningOpen && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setWarningOpen(false); }}>
        <section className="warning-modal" role="dialog" aria-modal="true" aria-labelledby="warning-title">
          <div className="warning-top"><span className="warning-icon"><ShieldCheck size={24}/></span><div><div className="warning-tag">OPPORTUNITY BRIDGE • SAFETY FIRST</div><small style={{color:"#9eabb6"}}>Please read before entering</small></div></div>
          <h2 id="warning-title">Protect yourself while searching.</h2>
          <p className="warning-lead">We connect you to information and official sources. We are not the organisation offering the job, grant, scholarship or training.</p>
          <div className="warning-list">
            <p><b>Never share your BVN, OTP, ATM PIN, card PIN, bank password or email password.</b></p>
            <p>Never pay anyone who promises guaranteed jobs, grants, scholarships or selection.</p>
            <p>Check the provider's official website, eligibility rules and closing date before applying.</p>
            <p>Listings can change or close. We cannot guarantee employment, funding, admission or approval.</p>
            <div className="warning-divider"/>
            <h3>GARGADI A HAUSA</h3>
            <p><b>Kada ka ba kowa BVN, OTP, PIN ko kalmar sirrin bankinka ko email.</b> Kada ka biya mutum don ya tabbatar maka da aiki ko tallafi. Ka tabbatar da kowace dama a shafin hukuma. Ba mu da tabbacin samun aiki ko kuɗin tallafi.</p>
          </div>
          <label className="accept-line"><input type="checkbox" checked={warningAccepted} onChange={e=>setWarningAccepted(e.target.checked)}/> Na karanta kuma na fahimci wannan gargadi / I understand.</label>
          {message && <p role="alert" className="authMessage">{message}</p>}
          <button className="goldBtn warning-button" disabled={!warningAccepted || busy} onClick={continueWithGoogle}>{busy ? "Connecting to Google..." : "Na fahimta — ci gaba da Google"} <ArrowRight size={16}/></button>
          <button type="button" onClick={()=>setWarningOpen(false)} style={{width:"100%",marginTop:10,padding:11,border:"1px solid rgba(255,255,255,.13)",borderRadius:9,background:"transparent",color:"#c4cdd5"}}>Not now</button>
        </section>
      </div>}
    </main>
  );
}
