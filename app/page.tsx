"use client";

import { useState } from "react";
import AuthProfile from "@/app/components/AuthProfile";
import { ArrowRight, BadgeCheck, BriefcaseBusiness, GraduationCap, HandCoins, Menu, ShieldAlert, Sparkles, Globe2, BookOpenCheck, Users, Search, X } from "lucide-react";

const categories = [
  { icon: GraduationCap, title: "Scholarships", desc: "Education funding and study opportunities", count: "Education" },
  { icon: HandCoins, title: "Grants & Funding", desc: "Business grants and financial support", count: "Funding" },
  { icon: BriefcaseBusiness, title: "Jobs & Careers", desc: "Employment and career opportunities", count: "Careers" },
  { icon: BookOpenCheck, title: "Free Training", desc: "Skills, courses and professional training", count: "Learning" },
];

export default function Home() {
  const [warningOpen, setWarningOpen] = useState(true);
  const [warningAccepted, setWarningAccepted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <main className="min-h-screen overflow-hidden">
      <header className="nav-wrap">
        <nav className="nav container">
          <a className="brand" href="#"><span className="brand-mark"><Globe2 size={22}/></span><span>OPPORTUNITY<span className="gold"> BRIDGE</span><small>CONNECTING PEOPLE TO POSSIBILITIES</small></span></a>
          <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X/> : <Menu/>}</button>
          <div className={`nav-links ${menuOpen ? "show" : ""}`}>
            <a href="#opportunities" onClick={() => setMenuOpen(false)}>Opportunities</a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#safety" onClick={() => setMenuOpen(false)}>Safety</a>
            <a className="nav-login" href="/login">Log in <ArrowRight size={15}/></a>
          </div>
          <AuthProfile />
        </nav>
      </header>

      <section className="hero container">
        <div className="hero-copy">
          <div className="eyebrow"><span className="pulse"/> YOUR NEXT CHAPTER STARTS HERE</div>
          <h1>Find the opportunity.<br/><span>Build your future.</span></h1>
          <p className="hero-text">A smarter way to discover scholarships, grants, jobs, free training and support opportunities — gathered in one place.</p>
          <div className="hero-actions"><a className="primary-btn" href="/opportunities">Explore opportunities <ArrowRight size={18}/></a><a className="text-btn" href="#how-it-works">See how it works <span>↗</span></a></div>
          <div className="trust-row"><span><BadgeCheck size={17}/> Review-focused listings</span><span><ShieldAlert size={17}/> Safety-first platform</span></div>
        </div>
        <div className="hero-art" aria-label="Opportunity network illustration">
          <div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit orbit-three"/>
          <div className="globe"><Globe2 size={112} strokeWidth={0.8}/></div>
          <div className="float-card card-top"><span className="mini-icon"><GraduationCap size={18}/></span><span><b>Learn more</b><small>Scholarship pathways</small></span></div>
          <div className="float-card card-bottom"><span className="mini-icon green"><BriefcaseBusiness size={18}/></span><span><b>Move forward</b><small>Career opportunities</small></span></div>
          <div className="spark spark-a">✦</div><div className="spark spark-b">✧</div>
        </div>
      </section>

      <section className="stats container">
        <div><strong>01</strong><span>Discover opportunities</span></div><div><strong>02</strong><span>Check eligibility</span></div><div><strong>03</strong><span>Apply through official sources</span></div>
      </section>

      <section id="opportunities" className="section container">
        <div className="section-heading"><div><div className="eyebrow">EXPLORE YOUR OPTIONS</div><h2>Opportunities for <span>every ambition.</span></h2></div><p>Find a path that matches your goals, skills and circumstances.</p></div>
        <div className="category-grid">{categories.map(({icon: Icon,title,desc,count}) => <article className="category-card" key={title}><div className="category-icon"><Icon size={24}/></div><span className="category-label">{count}</span><h3>{title}</h3><p>{desc}</p><a href="/opportunities" aria-label={`Explore ${title}`}><ArrowRight size={18}/></a></article>)}</div>
      </section>

      <section id="how-it-works" className="match-section">
        <div className="container match-inner"><div className="match-icon"><Sparkles size={30}/></div><div><div className="eyebrow">A SMARTER WAY TO SEARCH</div><h2>Meet your opportunity match.</h2><p>Tell us about your education, location and goals. The Smart Match assistant is designed to help surface relevant opportunities — nearby and beyond.</p></div><a className="outline-btn" href="/opportunities">Discover Smart Match <ArrowRight size={17}/></a></div>
      </section>

      <section id="safety" className="safety-section container"><div className="safety-symbol"><ShieldAlert size={28}/></div><div><div className="eyebrow">YOUR SAFETY MATTERS</div><h2>Stay alert. Apply safely.</h2><p>Opportunity Bridge aims to direct users to official application sources. Always verify the organisation and website before sharing information or making a payment.</p></div><div className="safety-points"><span><BadgeCheck size={16}/> Review before publishing</span><span><BadgeCheck size={16}/> Official links where available</span><span><BadgeCheck size={16}/> No requests for your OTP or password</span></div></section>

      <section id="access" className="access-section"><div className="container access-card"><div className="eyebrow">TAKE THE NEXT STEP</div><h2>Your next opportunity is<br/><span>worth discovering.</span></h2><p>Explore the directory now. Create an account to prepare for personalised features. Secure sign-in and payment will be enabled only after setup is complete.</p><div className="access-actions"><a className="primary-btn" href="/signup">Create your account <ArrowRight size={18}/></a><a className="text-btn" href="/login">Already registered? Log in</a><span className="secure-note"><ShieldAlert size={15}/> Never share OTP, BVN or passwords</span></div></div></section>

      <footer className="footer"><div className="container footer-inner"><a className="brand" href="#"><span className="brand-mark"><Globe2 size={20}/></span><span>OPPORTUNITY<span className="gold"> BRIDGE</span><small>CONNECTING PEOPLE TO POSSIBILITIES</small></span></a><p>Discover responsibly. Apply confidently.</p><small>© {new Date().getFullYear()} Opportunity Bridge. All rights reserved.</small></div></footer>

      {warningOpen && <div className="modal-backdrop"><section className="warning-modal" role="dialog" aria-modal="true" aria-labelledby="warning-title"><div className="warning-top"><div className="warning-icon"><ShieldAlert size={26}/></div><span className="warning-tag">IMPORTANT SAFETY NOTICE</span></div><h2 id="warning-title">Please read before continuing</h2><p className="warning-lead">Opportunity Bridge is an information and discovery platform. It is not a government agency, scholarship board, employer or grant provider.</p><div className="warning-list"><p><b>Never share your BVN, OTP, ATM PIN, card PIN or account password</b> with anyone claiming to offer an opportunity.</p><p>Do not pay an individual to guarantee a scholarship, job, grant or selection. Verify every offer using the organisation’s official website.</p><p>Some listings may change or close. Always confirm deadlines and eligibility with the official provider before applying.</p><p>We do not guarantee acceptance, funding, employment or approval.</p></div><div className="warning-divider"/><h3>MUHIMMIN GARGADI</h3><p className="hausa-warning">Opportunity Bridge dandamali ne na neman bayanai, ba hukumar gwamnati ko mai bayar da tallafi kai tsaye ba. Kada ka ba kowa BVN, OTP, PIN ko kalmar sirrin bankinka. Kada ka biya mutum don ya tabbatar maka da aiki, tallafi ko scholarship. Ka tabbatar da kowace dama ta shafin hukuma. Ba mu da tabbacin za a karɓe ka ko a ba ka kuɗi.</p><label className="accept-line"><input type="checkbox" checked={warningAccepted} onChange={e=>setWarningAccepted(e.target.checked)}/> I have read and understood this safety notice.</label><button className="primary-btn warning-button" disabled={!warningAccepted} onClick={()=>setWarningOpen(false)}>I understand — continue <ArrowRight size={17}/></button></section></div>}
    </main>
  );
}