"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {Check,ShieldCheck,Sparkles,ArrowLeft,LoaderCircle} from "lucide-react";
import {supabase} from "@/lib/supabase";

type Plan="premium"|"pro";
type Cycle="monthly"|"yearly";
const money=(n:number)=>"₦"+n.toLocaleString("en-NG");
const plans=[
 {id:"premium" as Plan,name:"Premium",monthly:2500,yearly:20000,description:"Practical tools to prepare stronger applications.",features:["CV builder with print / save as PDF","Editable cover-letter template","Application preparation checklist","Personal application action plan"]},
 {id:"pro" as Plan,name:"Pro",monthly:5000,yearly:45000,description:"Extra preparation tools for active applicants.",features:["Everything in Premium","Interview preparation guide","Expanded cover-letter templates","30-day application planner"]}
];
export default function PricingPage(){
 const [cycle,setCycle]=useState<Cycle>("monthly");
 const [busy,setBusy]=useState<Plan|null>(null);
 const [error,setError]=useState("");
 const [membership,setMembership]=useState<any>(null);
 const [signedIn,setSignedIn]=useState(false);
 const [checkingAuth,setCheckingAuth]=useState(true);
 useEffect(()=>{let active=true;(async()=>{const {data}=await supabase.auth.getUser();if(!active)return;setSignedIn(!!data.user);if(data.user){const {data:row}=await supabase.from("memberships").select("plan,status,expires_at").eq("user_id",data.user.id).maybeSingle();if(active)setMembership(row);}if(active)setCheckingAuth(false);})().catch(()=>{if(active){setCheckingAuth(false);setError("Could not check your sign-in session. Refresh this page and sign in again.");}});return()=>{active=false};},[]);
 async function checkout(plan:Plan){
  setBusy(plan);setError("");
  try{
   const {data}=await supabase.auth.getSession(),token=data.session?.access_token;
   if(!token){setError("Your sign-in session has expired. Please sign in again, then return to Pricing.");setBusy(null);return;}
   const response=await fetch("/api/payments/checkout",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({plan,billingCycle:cycle})});
   const result=await response.json();
   if(!response.ok||!result.checkoutUrl)throw new Error(result.error||"Could not start checkout.");
   window.location.assign(result.checkoutUrl);
  }catch(e){setError(e instanceof Error?e.message:"Payment could not be started.");setBusy(null);}
 }
 return <main style={{minHeight:"100vh",background:"radial-gradient(ellipse at 50% -10%,rgba(181,139,54,.18),transparent 42%),#080d12",color:"#f5f0e5",padding:"24px 14px 60px"}}>
  <div style={{maxWidth:1050,margin:"0 auto"}}>
   <Link href="/opportunities" style={{display:"inline-flex",alignItems:"center",gap:8,color:"#e6c77e",textDecoration:"none",fontSize:13,fontWeight:700,marginBottom:28}}><ArrowLeft size={16}/> Back to dashboard</Link>
   <header style={{textAlign:"center",maxWidth:720,margin:"0 auto 25px"}}>
    <span style={{fontSize:11,letterSpacing:".2em",fontWeight:900,color:"#d9b56d"}}>OPPORTUNITY BRIDGE MEMBERSHIP</span>
    <h1 style={{fontSize:"clamp(30px,6vw,48px)",lineHeight:1.1,margin:"12px 0"}}>More support. More direction.</h1>
    <p style={{color:"#b7c0c8",fontSize:14,lineHeight:1.7}}>Choose optional tools to help organise your opportunity search. Finding opportunities and using official application links stays free.</p>
   </header>
   <div style={{display:"flex",justifyContent:"center",alignItems:"center",gap:10,marginBottom:24,flexWrap:"wrap"}}>
    <button onClick={()=>setCycle("monthly")} style={{padding:"10px 16px",borderRadius:30,border:"1px solid #b38b43",background:cycle==="monthly"?"#d9b56d":"#101821",color:cycle==="monthly"?"#16120a":"#f5e8c6",fontWeight:800}}>Monthly</button>
    <button onClick={()=>setCycle("yearly")} style={{padding:"10px 16px",borderRadius:30,border:"1px solid #b38b43",background:cycle==="yearly"?"#d9b56d":"#101821",color:cycle==="yearly"?"#16120a":"#f5e8c6",fontWeight:800}}>Yearly · Save more</button>
   </div>
   {membership?.status==="active"&&<div style={{maxWidth:720,margin:"0 auto 18px",padding:14,border:"1px solid rgba(120,190,140,.45)",borderRadius:13,background:"rgba(40,100,65,.13)",fontSize:13}}>Your current plan: <b>{membership.plan?.toUpperCase()}</b> · Active{membership.expires_at?" until "+new Date(membership.expires_at).toLocaleDateString():""}. <Link href="/member-tools" style={{color:"#e8c77e",fontWeight:800,marginLeft:8}}>Open member tools →</Link></div>}
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,290px),1fr))",gap:16}}>
    <section style={{padding:22,border:"1px solid rgba(217,181,109,.25)",borderRadius:20,background:"linear-gradient(145deg,#131d27,#0d141b)"}}>
     <span style={{fontSize:11,letterSpacing:".16em",fontWeight:900,color:"#b9c3cb"}}>FREE FOREVER</span>
     <h2 style={{fontSize:27,margin:"9px 0 3px"}}>Free</h2><div style={{fontSize:32,fontWeight:900,marginBottom:8}}>{money(0)}<small style={{fontSize:12,color:"#aeb8c0"}}> / always</small></div>
     <p style={{color:"#aeb8c0",fontSize:13,minHeight:42}}>Start exploring genuine opportunities without paying.</p>
     {["Browse the opportunity directory","Official application links","Daily and closing-soon opportunity alerts","Save and track applications"].map(x=><p key={x} style={{fontSize:13,display:"flex",gap:9,alignItems:"center"}}><Check size={16} color="#9bd6ad"/>{x}</p>)}
     <Link href="/opportunities" style={{display:"block",textAlign:"center",marginTop:18,padding:12,borderRadius:10,border:"1px solid #6e7880",color:"#f1eee6",textDecoration:"none",fontWeight:800}}>Continue free</Link>
    </section>
    {plans.map((p,i)=><section key={p.id} style={{position:"relative",padding:22,border:"1px solid "+(i?"rgba(217,181,109,.65)":"rgba(217,181,109,.42)"),borderRadius:20,background:i?"linear-gradient(145deg,rgba(93,68,29,.32),#111923 65%)":"linear-gradient(145deg,#17232c,#0d141b)",boxShadow:i?"0 16px 40px rgba(0,0,0,.22)":"none"}}>
     {i===1&&<span style={{position:"absolute",right:16,top:15,fontSize:9,letterSpacing:".1em",padding:"6px 9px",borderRadius:20,background:"#d9b56d",color:"#17130b",fontWeight:900}}>FULL SUPPORT</span>}
     <span style={{fontSize:11,letterSpacing:".16em",fontWeight:900,color:"#e4c47d"}}>{i?"ADVANCED":"POPULAR"}</span>
     <h2 style={{fontSize:27,margin:"9px 0 3px"}}>{p.name}</h2>
     <div style={{fontSize:32,fontWeight:900,marginBottom:8}}>{money(p[cycle])}<small style={{fontSize:12,color:"#aeb8c0"}}> / {cycle==="monthly"?"month":"year"}</small></div>
     <p style={{color:"#aeb8c0",fontSize:13,minHeight:42}}>{p.description}</p>
     {p.features.map(x=><p key={x} style={{fontSize:13,display:"flex",gap:9,alignItems:"center"}}><Check size={16} color="#e5c77f"/>{x}</p>)}
     <button type="button" onClick={()=>checkout(p.id)} disabled={checkingAuth||!signedIn||!!busy} style={{width:"100%",marginTop:18,padding:13,border:0,borderRadius:10,background:"linear-gradient(135deg,#e8cd8a,#bd9141)",color:"#17130b",fontWeight:900,cursor:"pointer",opacity:busy?0.7:1}}>{busy===p.id?<><LoaderCircle size={15}/> Starting secure checkout...</>:checkingAuth?"Checking account...":!signedIn?"Sign in to continue":"Choose "+p.name}</button>
    </section>)}
   </div>
   {!signedIn&&!checkingAuth&&<p style={{textAlign:"center",color:"#e8c77e",fontSize:12,marginTop:18}}>Sign in to purchase a membership. <Link href="/" style={{color:"#e8c77e"}}>Sign in here</Link>, then return to Pricing.</p>}
   {error&&<p role="alert" style={{textAlign:"center",color:"#ffaaaa",fontSize:13,marginTop:15}}>{error}</p>}
   <div style={{maxWidth:820,margin:"26px auto 0",padding:16,border:"1px solid rgba(217,181,109,.22)",borderRadius:14,background:"rgba(255,255,255,.025)"}}>
    <div style={{display:"flex",gap:9,alignItems:"center",color:"#e6c77e",fontWeight:900,fontSize:13}}><ShieldCheck size={18}/> Fair access and safe payments</div>
    <p style={{fontSize:12,color:"#aeb8c0",lineHeight:1.7,marginBottom:0}}>Membership is optional. Jobs, grants, scholarships, training listings and official application links remain free. Premium does not guarantee selection, employment, funding or a visa. Payments are processed on Flutterwave's secure checkout. Membership access begins only after the payment is verified. Plans renew manually; no automatic recurring charge is made.</p>
   </div>
  </div>
 </main>;
}
