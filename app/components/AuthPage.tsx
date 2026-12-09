"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AuthPage({ mode = "login" }: { mode?: "login" | "signup" }) {
  const router = useRouter();
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const isSignup=mode==="signup";

  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    if(isSignup) {
      const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:window.location.origin}});
      if(error) setError(error.message);
      else if(data.session) router.replace("/opportunities");
      else setMessage("Account created. Check your email for a confirmation link if email verification is enabled.");
    } else {
      const {data,error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
      if(error) setError(error.message);
      else if(data.session) router.replace("/opportunities");
    }
    setBusy(false);
  }

  async function google() {
    setBusy(true); setError(""); setMessage("");
    const {error}=await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin}});
    if(error){setError(error.message);setBusy(false);}
  }

  const input:React.CSSProperties={width:"100%",padding:"14px 15px",borderRadius:10,border:"1px solid #34404b",background:"#0b1219",color:"#fff",fontSize:15,boxSizing:"border-box"};
  return <main style={{minHeight:"75vh",display:"grid",placeItems:"center",padding:"28px 16px",background:"#080d12",color:"#f5f1e8"}}>
    <section style={{width:"100%",maxWidth:440,padding:26,border:"1px solid rgba(217,181,109,.35)",borderRadius:18,background:"#111a23",boxShadow:"0 20px 70px #0008"}}>
      <Link href="/" style={{color:"#e6c77e",textDecoration:"none",fontWeight:900,letterSpacing:".08em"}}>NEXTCHANCE</Link>
      <h1 style={{fontSize:28,margin:"22px 0 8px"}}>{isSignup?"Create your account":"Welcome back"}</h1>
      <p style={{color:"#aeb9c3",lineHeight:1.6,marginTop:0}}>{isSignup?"Join NEXTCHANCE to save opportunities and track your applications.":"Sign in to view saved opportunities and track your applications."}</p>
      <form onSubmit={submit} style={{display:"grid",gap:13,marginTop:22}}>
        <label style={{display:"grid",gap:7,fontSize:13,color:"#e8cd8a"}}>Email address<input style={input} type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
        <label style={{display:"grid",gap:7,fontSize:13,color:"#e8cd8a"}}>Password<input style={input} type="password" autoComplete={isSignup?"new-password":"current-password"} minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label>
        <button disabled={busy} type="submit" style={{padding:14,border:0,borderRadius:10,background:"#d9b56d",color:"#111820",fontWeight:900,fontSize:15,cursor:"pointer",opacity:busy?.7:1}}>{busy?(isSignup?"Creating account…":"Signing in…"):(isSignup?"Create account":"Sign in with email")}</button>
      </form>
      <div style={{display:"flex",alignItems:"center",gap:12,color:"#71808d",fontSize:12,margin:"18px 0"}}><span style={{height:1,background:"#34404b",flex:1}}/>OR<span style={{height:1,background:"#34404b",flex:1}}/></div>
      <button onClick={google} disabled={busy} style={{width:"100%",padding:13,border:"1px solid #53606c",borderRadius:10,background:"transparent",color:"#fff",fontWeight:800,fontSize:14,cursor:"pointer"}}>Continue with Google</button>
      {error&&<p role="alert" style={{color:"#ffaaaa",fontSize:13,marginTop:16}}>{error}</p>}
      {message&&<p role="status" style={{color:"#e8cd8a",fontSize:13,marginTop:16}}>{message}</p>}
      <p style={{color:"#aeb9c3",fontSize:13,marginTop:22,textAlign:"center"}}>{isSignup?"Already have an account? ":"New to NEXTCHANCE? "}<Link href={isSignup?"/login":"/signup"} style={{color:"#e8cd8a",fontWeight:800}}>{isSignup?"Sign in":"Create account"}</Link></p>
      <p style={{fontSize:11,color:"#71808d",lineHeight:1.5,textAlign:"center",marginBottom:0}}>Never share your BVN, OTP, bank PIN or email password with anyone.</p>
    </section>
  </main>;
}
