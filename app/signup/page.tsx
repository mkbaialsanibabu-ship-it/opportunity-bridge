"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/lib/supabase";

const AUTH_CALLBACK_URL = "https://opportunity-bridge-official.vercel.app/auth/callback";

export default function Signup() {
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function continueWithGoogle() {
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: AUTH_CALLBACK_URL },
    });
    if (error) {
      setMessage("Google sign-in could not start. Please try again.");
      setBusy(false);
    }
  }

  return (
    <main className="authPage">
      <a href="/" className="back"><ArrowLeft size={17}/> Back home</a>
      <section className="authCard">
        <div className="authMark">OB</div>
        <span className="eyebrow">OPPORTUNITY BRIDGE</span>
        <h1>Continue securely</h1>
        <p>Create an account or sign in using your Google account.</p>
        <div className="warning-list" style={{textAlign:"left",margin:"20px 0"}}>
          <p><b>IMPORTANT SAFETY WARNING</b></p>
          <p>Never share your BVN, OTP, ATM PIN, card details or bank/email password with anyone.</p>
          <p>Do not pay anyone who promises guaranteed jobs, grants or scholarships. Always verify offers through official sources.</p>
          <p className="hausa-warning">Kada ka ba kowa BVN, OTP, PIN ko kalmar sirrin bankinka. Kada ka biya mutum don ya tabbatar maka da aiki ko tallafi. Ka tabbatar da kowace dama ta shafin hukuma.</p>
        </div>
        <label className="accept-line"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/> I have read and understood this warning.</label>
        {message && <p role="alert" className="authMessage">{message}</p>}
        <button className="goldBtn" type="button" disabled={!accepted || busy} onClick={continueWithGoogle}>{busy ? "Connecting to Google..." : "Continue with Google"}</button>
        <p className="authFoot">One Google account gives you your personal Opportunity Bridge account.</p>
      </section>
    </main>
  );
}
