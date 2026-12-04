"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, ArrowLeft } from "lucide-react";

export default function ProfileError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Profile page error:", error);
  }, [error]);

  return (
    <main style={{minHeight:"100vh",background:"#080d12",color:"#f4f0e6",display:"grid",placeItems:"center",padding:24}}>
      <section style={{width:"100%",maxWidth:520,border:"1px solid rgba(217,181,109,.35)",borderRadius:20,padding:24,background:"#111a23",textAlign:"center"}}>
        <AlertTriangle size={38} color="#d9b56d" style={{margin:"0 auto 14px"}}/>
        <h1 style={{fontSize:25,margin:"0 0 10px"}}>Your profile could not open</h1>
        <p style={{color:"#b7c0c8",fontSize:14,lineHeight:1.7}}>Your account has not been deleted. Please try loading this page again. If the problem continues, return to your dashboard.</p>
        <button onClick={() => reset()} style={{width:"100%",padding:13,border:0,borderRadius:11,background:"linear-gradient(135deg,#e8cd8a,#bd9141)",color:"#17130b",fontWeight:800,marginTop:12,display:"flex",justifyContent:"center",alignItems:"center",gap:8}}><RefreshCw size={16}/> Try again</button>
        <Link href="/opportunities" style={{display:"inline-flex",alignItems:"center",gap:7,color:"#e5c77f",textDecoration:"none",marginTop:18,fontSize:13}}><ArrowLeft size={15}/> Back to dashboard</Link>
      </section>
    </main>
  );
}
