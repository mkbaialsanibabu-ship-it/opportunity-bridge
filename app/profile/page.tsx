"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, CheckCircle2, ChevronRight, Globe2, GraduationCap, Linkedin, LoaderCircle, MapPin, Save, ShieldCheck, Sparkles, UserRound, X } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Profile = {
  full_name: string; preferred_language: string; bio: string; city: string; state: string; country: string;
  education_level: string; skills: string[]; career_interests: string[]; website_url: string; linkedin_url: string;
  avatar_url: string; cover_url: string;
};

const emptyProfile: Profile = {
  full_name: "", preferred_language: "English", bio: "", city: "", state: "", country: "Nigeria",
  education_level: "", skills: [], career_interests: [], website_url: "", linkedin_url: "", avatar_url: "", cover_url: ""
};
const states = ["Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","FCT","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara"];
const inputStyle: React.CSSProperties = { width:"100%", padding:"12px 13px", borderRadius:11, border:"1px solid rgba(217,181,109,.24)", background:"#101821", color:"#f5f2e9", outline:"none", fontSize:14 };
const labelStyle: React.CSSProperties = { display:"block", fontSize:12, color:"#c6cbd0", fontWeight:700, marginBottom:7, letterSpacing:".02em" };

export default function ProfilePage() {
  const router = useRouter();
  const [userId,setUserId] = useState("");
  const [email,setEmail] = useState("");
  const [activity,setActivity] = useState({saved:0,applied:0,successful:0});
  const [profile,setProfile] = useState<Profile>(emptyProfile);
  const [skillsText,setSkillsText] = useState("");
  const [interestsText,setInterestsText] = useState("");
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [uploading,setUploading] = useState<"avatar"|"cover"|null>(null);
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data: authData, error: authError } = await supabase.auth.getUser();
        const user = authData?.user;
        if (authError || !user) { if (active) router.replace("/login"); return; }
        if (!active) return;
        setUserId(user.id); setEmail(user.email ?? "");
        const { data: activityRows, error: activityError } = await supabase.from("user_applications").select("status").eq("user_id",user.id);
        if (!active) return;
        if (!activityError && Array.isArray(activityRows)) setActivity({
          saved: activityRows.length,
          applied: activityRows.filter(row=>row?.status !== "saved").length,
          successful: activityRows.filter(row=>row?.status === "successful").length
        });
        const { data, error: profileError } = await supabase.from("profiles").select("full_name,preferred_language,bio,city,state,country,education_level,skills,career_interests,website_url,linkedin_url,avatar_url,cover_url").eq("id",user.id).maybeSingle();
        if (!active) return;
        if (profileError) setError("Some profile details could not be loaded. You can still complete and save your profile.");
        if (data) {
          const asText = (value: unknown, fallback = "") => typeof value === "string" ? value : fallback;
          const asList = (value: unknown): string[] => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
          const next: Profile = {
            full_name: asText(data.full_name), preferred_language: asText(data.preferred_language,"English") || "English",
            bio: asText(data.bio), city: asText(data.city), state: asText(data.state), country: asText(data.country,"Nigeria") || "Nigeria",
            education_level: asText(data.education_level), skills: asList(data.skills), career_interests: asList(data.career_interests),
            website_url: asText(data.website_url), linkedin_url: asText(data.linkedin_url), avatar_url: asText(data.avatar_url), cover_url: asText(data.cover_url)
          };
          setProfile(next); setSkillsText(next.skills.join(", ")); setInterestsText(next.career_interests.join(", "));
        } else {
          const initialName = user.user_metadata?.full_name || user.user_metadata?.name || "";
          setProfile(p=>({...p,full_name:typeof initialName === "string" ? initialName : ""}));
        }
      } catch (loadError) {
        console.error("Profile load failed:", loadError);
        if (active) setError("We could not load some account details. Please check your connection and try again.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active=false; };
  },[router]);

  const completion = useMemo(() => {
    const checks = [profile.full_name,profile.bio,profile.city,profile.state,profile.education_level,profile.skills.length,profile.career_interests.length,profile.avatar_url];
    return Math.round(checks.filter(Boolean).length / checks.length * 100);
  },[profile]);

  function update<K extends keyof Profile>(key: K, value: Profile[K]) {
    setProfile(p=>({...p,[key]:value}));
  }

  async function uploadImage(file: File | undefined, kind: "avatar"|"cover") {
    if (!file || !userId) return;
    setMessage(""); setError("");
    if (!["image/jpeg","image/png","image/webp"].includes(file.type)) { setError("Choose a JPG, PNG or WEBP image."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("Image must be 5 MB or smaller."); return; }
    setUploading(kind);
    const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = userId + "/" + kind + "-" + Date.now() + "." + extension;
    const { error: uploadError } = await supabase.storage.from("profile-media").upload(path,file,{cacheControl:"3600",contentType:file.type,upsert:false});
    if (uploadError) { setError("Image upload failed. Please try again."); setUploading(null); return; }
    const { data } = supabase.storage.from("profile-media").getPublicUrl(path);
    update(kind === "avatar" ? "avatar_url" : "cover_url",data.publicUrl);
    setUploading(null);
    setMessage(kind === "avatar" ? "Profile photo uploaded. Save your profile to keep the change." : "Cover photo uploaded. Save your profile to keep the change.");
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || saving) return;
    setSaving(true); setMessage(""); setError("");
    const payload = {
      id:userId, full_name:profile.full_name.trim(), preferred_language:profile.preferred_language || "English",
      bio:profile.bio.trim(), city:profile.city.trim(), state:profile.state, country:profile.country.trim() || "Nigeria",
      education_level:profile.education_level, skills:skillsText.split(",").map(x=>x.trim()).filter(Boolean).slice(0,20),
      career_interests:interestsText.split(",").map(x=>x.trim()).filter(Boolean).slice(0,12),
      website_url:profile.website_url.trim() || null, linkedin_url:profile.linkedin_url.trim() || null,
      avatar_url:profile.avatar_url || null, cover_url:profile.cover_url || null, updated_at:new Date().toISOString()
    };
    const { error: saveError } = await supabase.from("profiles").upsert(payload,{onConflict:"id"});
    if (saveError) setError("We could not save your profile. Please try again.");
    else { setProfile(p=>({...p,skills:payload.skills,career_interests:payload.career_interests})); setMessage("Your profile has been saved successfully."); }
    setSaving(false);
  }

  if (loading) return <main style={{minHeight:"100vh",background:"#080d12",color:"#f4f0e6",display:"grid",placeItems:"center"}}><LoaderCircle className="spin" color="#d9b56d"/> Loading your profile...</main>;

  return (
    <main style={{minHeight:"100vh",background:"radial-gradient(ellipse at 50% -15%,rgba(175,133,51,.16),transparent 42%),#080d12",color:"#f4f0e6",padding:"22px 14px 56px"}}>
      <div style={{maxWidth:980,margin:"0 auto"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,marginBottom:22,flexWrap:"wrap"}}>
          <Link href="/opportunities" style={{display:"inline-flex",alignItems:"center",gap:8,color:"#e5c77f",textDecoration:"none",fontSize:13,fontWeight:700}}><ArrowLeft size={17}/> Back to dashboard</Link>
          <span style={{fontSize:10,letterSpacing:".18em",color:"#c5a75d",fontWeight:800}}>OPPORTUNITY BRIDGE • MEMBER PROFILE</span>
        </div>
        <header style={{marginBottom:18}}>
          <div style={{display:"flex",alignItems:"center",gap:9,color:"#d9b56d",fontSize:11,fontWeight:800,letterSpacing:".15em"}}><Sparkles size={16}/> YOUR PROFESSIONAL IDENTITY</div>
          <h1 style={{fontSize:"clamp(28px,5vw,42px)",lineHeight:1.08,margin:"10px 0 8px",letterSpacing:"-.035em"}}>Build your profile<span style={{color:"#d9b56d"}}>.</span></h1>
          <p style={{color:"#aeb7bf",fontSize:14,lineHeight:1.7,maxWidth:660,margin:0}}>Create a clear professional profile so you can keep your skills, education and career goals organised in one place.</p>
        </header>

        <section style={{border:"1px solid rgba(217,181,109,.28)",borderRadius:22,overflow:"hidden",background:"linear-gradient(145deg,#131d27,#0d141b)",boxShadow:"0 22px 70px rgba(0,0,0,.28)",marginBottom:18}}>
          <div style={{height:190,position:"relative",background:profile.cover_url ? "linear-gradient(90deg,rgba(5,9,14,.55),rgba(5,9,14,.08)),url("+profile.cover_url+") center/cover" : "linear-gradient(115deg,#192b37,#293d45 48%,#775c2d 100%)"}}>
            {!profile.cover_url && <div style={{position:"absolute",inset:0,opacity:.24,backgroundImage:"radial-gradient(circle at 18% 30%,#f1d69a 0 1px,transparent 2px),radial-gradient(circle at 72% 60%,#f1d69a 0 1px,transparent 2px)",backgroundSize:"38px 38px"}}/>}
            <label style={{position:"absolute",right:14,top:14,display:"inline-flex",alignItems:"center",gap:7,padding:"9px 12px",borderRadius:30,background:"rgba(7,12,17,.78)",border:"1px solid rgba(255,255,255,.2)",fontSize:11,fontWeight:700,cursor:"pointer"}}><Camera size={14}/> {uploading==="cover"?"Uploading...":"Change cover"}<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>uploadImage(e.target.files?.[0],"cover")}/></label>
          </div>
          <div style={{padding:"0 20px 20px"}}>
            <div style={{display:"flex",alignItems:"end",justifyContent:"space-between",gap:12,marginTop:-47,flexWrap:"wrap"}}>
              <div style={{position:"relative",width:108,height:108,borderRadius:30,border:"4px solid #111a22",background:"#263541",overflow:"hidden",display:"grid",placeItems:"center"}}>
                {profile.avatar_url ? <img src={profile.avatar_url} alt="Profile" style={{width:"100%",height:"100%",objectFit:"cover"}}/> : <UserRound size={42} color="#d9b56d"/>}
                <label title="Upload profile photo" style={{position:"absolute",right:4,bottom:4,width:30,height:30,borderRadius:50,background:"#d9b56d",color:"#111",display:"grid",placeItems:"center",cursor:"pointer",border:"2px solid #111a22"}}><Camera size={15}/><input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>uploadImage(e.target.files?.[0],"avatar")}/></label>
              </div>
              <div style={{fontSize:11,color:"#aeb7bf",paddingBottom:8}}><ShieldCheck size={14} style={{verticalAlign:"-3px",marginRight:5,color:"#d9b56d"}}/>Private account details • You control what you share</div>
            </div>
            <h2 style={{fontSize:23,margin:"13px 0 3px"}}>{profile.full_name || "Your name"}</h2>
            <div style={{fontSize:12,color:"#aeb7bf",display:"flex",gap:7,alignItems:"center",overflowWrap:"anywhere"}}><span>{email}</span>{profile.city || profile.state ? <><span>·</span><MapPin size={13}/>{[profile.city,profile.state].filter(Boolean).join(", ")}</> : null}</div>
            <div style={{marginTop:18,display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}>
              <div><div style={{fontSize:11,color:"#b5bdc4",marginBottom:6}}>PROFILE COMPLETION</div><div style={{height:7,width:"min(420px,65vw)",borderRadius:20,background:"#26313b",overflow:"hidden"}}><div style={{height:"100%",width:completion+"%",background:"linear-gradient(90deg,#a77a2c,#f0d58f)",borderRadius:20,transition:"width .25s"}}/></div></div>
              <b style={{color:"#e6ca84",fontSize:18}}>{completion}%</b>
            </div>
          </div>
        </section>

        <section style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:10,marginBottom:18}}>
          {[
            {label:"Saved opportunities",value:activity.saved},
            {label:"Applications tracked",value:activity.applied},
            {label:"Successful outcomes",value:activity.successful}
          ].map(item=><div key={item.label} style={{padding:"16px 12px",border:"1px solid rgba(217,181,109,.22)",borderRadius:15,background:"linear-gradient(145deg,#131d27,#0d141b)",minWidth:0}}>
            <div style={{fontSize:"clamp(20px,4vw,28px)",fontWeight:900,color:"#e6ca84"}}>{item.value}</div>
            <div style={{fontSize:11,color:"#aeb7bf",lineHeight:1.4,marginTop:4}}>{item.label}</div>
          </div>)}
        </section>

        <form onSubmit={saveProfile} style={{display:"grid",gap:16}}>
          <section style={{padding:20,border:"1px solid rgba(217,181,109,.2)",borderRadius:18,background:"rgba(17,26,35,.9)"}}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:17}}><UserRound color="#d9b56d"/><div><h2 style={{fontSize:17,margin:0}}>Personal information</h2><p style={{fontSize:12,color:"#9eabb5",margin:"4px 0 0"}}>Tell us the basics about yourself.</p></div></div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,230px),1fr))",gap:14}}>
              <label><span style={labelStyle}>Full name</span><input required maxLength={90} value={profile.full_name} onChange={e=>update("full_name",e.target.value)} placeholder="Your full name" style={inputStyle}/></label>
              <label><span style={labelStyle}>Email address</span><input value={email} readOnly style={{...inputStyle,opacity:.7}}/></label>
              <label><span style={labelStyle}>City / Town</span><input maxLength={80} value={profile.city} onChange={e=>update("city",e.target.value)} placeholder="e.g. Maiduguri" style={inputStyle}/></label>
              <label><span style={labelStyle}>State</span><select value={profile.state} onChange={e=>update("state",e.target.value)} style={inputStyle}><option value="">Select state</option>{states.map(s=><option key={s}>{s}</option>)}</select></label>
              <label><span style={labelStyle}>Country</span><input maxLength={70} value={profile.country} onChange={e=>update("country",e.target.value)} style={inputStyle}/></label>
              <label><span style={labelStyle}>Preferred language</span><select value={profile.preferred_language} onChange={e=>update("preferred_language",e.target.value)} style={inputStyle}><option>English</option><option>Hausa</option><option>Arabic</option></select></label>
            </div>
            <label style={{display:"block",marginTop:15}}><span style={labelStyle}>About you</span><textarea maxLength={500} rows={4} value={profile.bio} onChange={e=>update("bio",e.target.value)} placeholder="Write a short introduction about yourself, your goals and what you are working towards..." style={{...inputStyle,resize:"vertical",lineHeight:1.6}}/><small style={{color:"#87939d"}}>{profile.bio.length}/500 characters</small></label>
          </section>

          <section style={{padding:20,border:"1px solid rgba(217,181,109,.2)",borderRadius:18,background:"rgba(17,26,35,.9)"}}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:17}}><GraduationCap color="#d9b56d"/><div><h2 style={{fontSize:17,margin:0}}>Education & skills</h2><p style={{fontSize:12,color:"#9eabb5",margin:"4px 0 0"}}>Highlight your learning and strengths.</p></div></div>
            <label style={{display:"block",marginBottom:14}}><span style={labelStyle}>Highest education level</span><select value={profile.education_level} onChange={e=>update("education_level",e.target.value)} style={inputStyle}><option value="">Choose education level</option>{["No formal education","Primary school","JSS3","SSCE / O-Level","OND / NCE","HND","Bachelor's degree","Postgraduate","Vocational / Trade training","Other"].map(v=><option key={v}>{v}</option>)}</select></label>
            <label style={{display:"block",marginBottom:14}}><span style={labelStyle}>Skills (separate with commas)</span><input value={skillsText} onChange={e=>setSkillsText(e.target.value)} maxLength={500} placeholder="e.g. Communication, Welding, Microsoft Word, Driving" style={inputStyle}/></label>
            <label style={{display:"block"}}><span style={labelStyle}>Career interests (separate with commas)</span><input value={interestsText} onChange={e=>setInterestsText(e.target.value)} maxLength={400} placeholder="e.g. Scholarships, Apprenticeships, IT, Engineering" style={inputStyle}/></label>
          </section>

          <section style={{padding:20,border:"1px solid rgba(217,181,109,.2)",borderRadius:18,background:"rgba(17,26,35,.9)"}}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:17}}><Globe2 color="#d9b56d"/><div><h2 style={{fontSize:17,margin:0}}>Professional links</h2><p style={{fontSize:12,color:"#9eabb5",margin:"4px 0 0"}}>Optional links you choose to share.</p></div></div>
            <label style={{display:"block",marginBottom:14}}><span style={labelStyle}>Personal website</span><input type="url" maxLength={240} value={profile.website_url} onChange={e=>update("website_url",e.target.value)} placeholder="https://yourwebsite.com" style={inputStyle}/></label>
            <label style={{display:"block"}}><span style={labelStyle}><Linkedin size={13} style={{verticalAlign:"-2px"}}/> LinkedIn profile</span><input type="url" maxLength={240} value={profile.linkedin_url} onChange={e=>update("linkedin_url",e.target.value)} placeholder="https://linkedin.com/in/your-profile" style={inputStyle}/></label>
          </section>

          {error && <p role="alert" style={{margin:0,padding:12,borderRadius:10,background:"rgba(170,55,55,.14)",color:"#ffaaaa",fontSize:13}}>{error}</p>}
          {message && <p role="status" style={{margin:0,padding:12,borderRadius:10,background:"rgba(65,150,100,.12)",color:"#a7e4bd",fontSize:13}}><CheckCircle2 size={15} style={{verticalAlign:"-3px",marginRight:6}}/>{message}</p>}
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}>
            <span style={{fontSize:11,color:"#8d9aa5"}}>Your profile is optional. Never add BVN, OTP, passwords or bank details.</span>
            <button type="submit" disabled={saving || !!uploading} style={{display:"inline-flex",alignItems:"center",justifyContent:"center",gap:9,padding:"13px 22px",border:0,borderRadius:12,background:"linear-gradient(135deg,#e8cd8a,#bd9141)",color:"#17130b",fontWeight:900,fontSize:13,cursor:"pointer",boxShadow:"0 8px 24px rgba(196,151,63,.2)"}}>{saving?<LoaderCircle size={17} className="spin"/>:<Save size={17}/>} {saving?"Saving profile...":"Save profile"}</button>
          </div>
        </form>
        <div style={{marginTop:22,display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",fontSize:12,color:"#8e9aa4"}}>
          <span>OPPORTUNITY BRIDGE • Your next opportunity starts here.</span>
          <Link href="/opportunities" style={{color:"#e5c77f",textDecoration:"none",display:"inline-flex",alignItems:"center",gap:5}}>Explore opportunities <ChevronRight size={14}/></Link>
        </div>
      </div>
    </main>
  );
}
