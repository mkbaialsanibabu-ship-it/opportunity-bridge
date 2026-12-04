"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldAlert, Globe2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

const AUTH_CALLBACK_URL = "https://opportunity-bridge-official.vercel.app/auth/callback";

export default function Home() {
  const router = useRouter();
  const [warningAccepted, setWarningAccepted] = useState(false);
  const [signAccepted, setSignAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) router.replace("/opportunities");
      else setChecking(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) router.replace("/opportunities");
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, [router]);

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

  if (checking) return <main className="authPage"><section className="authCard"><div className="authMark">OB</div><h1>Opportunity Bridge</h1><p>Checking your secure account...</p></section></main>;

  if (!warningAccepted) return (
    <main className="authPage">
      <section className="authCard warningGate">
        <div className="authMark"><ShieldAlert size={30}/></div>
        <span className="eyebrow">OPPORTUNITY BRIDGE • SAFETY FIRST</span>
        <h1>Read this warning before entering</h1>
        <p>Opportunity Bridge is an information platform. It is not a government agency, employer, scholarship board or grant provider.</p>
        <div className="warning-list">
          <p><b>NEVER share your BVN, OTP, ATM PIN, card PIN, bank password or email password.</b></p>
          <p>Never pay anyone who promises guaranteed jobs, grants, scholarships or selection. Verify every opportunity through the official organisation.</p>
          <p>Listings may change or close. We do not guarantee employment, funding, admission or approval.</p>
          <p className="hausa-warning"><b>GARGADI:</b> Kada ka ba kowa BVN, OTP, PIN ko kalmar sirrin bankinka ko email. Kada ka biya mutum don ya tabbatar maka da aiki ko tallafi. Ka tabbatar da kowace dama a shafin hukuma. Ba mu da tabbacin samun aiki ko kuɗin tallafi.</p>
        </div>
        <label className="accept-line"><input type="checkbox" checked={warningAccepted} onChange={e=>setWarningAccepted(e.target.checked)}/> Na karanta kuma na fahimci wannan gargadi / I understand.</label>
        <button className="goldBtn" disabled={!warningAccepted} onClick={()=>setWarningAccepted(true)}>Na fahimta — ci gaba <ArrowRight size={17}/></button>
      </section>
    </main>
  );

  return (
    <main className="authPage">
      <section className="authCard">
        <div className="authMark"><Globe2 size={28}/></div>
        <span className="eyebrow">OPPORTUNITY BRIDGE</span>
        <h1>Sign in to your account</h1>
        <p>Shiga da Google domin bude account naka. Bayan shiga za a kai ka kai tsaye dashboard ɗinka.</p>
        <div className="warning-list">
          <p><b>Safety reminder:</b> Never share your BVN, OTP, PIN or passwords with anyone.</p>
          <p className="hausa-warning">Kada ka ba kowa BVN, OTP, PIN ko kalmar sirri.</p>
        </div>
        <label className="accept-line"><input type="checkbox" checked={signAccepted} onChange={e=>setSignAccepted(e.target.checked)}/> I agree to use the platform safely.</label>
        {message && <p role="alert" className="authMessage">{message}</p>}
        <button className="goldBtn" type="button" disabled={!signAccepted || busy} onClick={continueWithGoogle}>{busy ? "Connecting to Google..." : "Continue with Google"}</button>
        <p className="authFoot">Google account ɗaya zai baka damar shiga account naka a duk lokacin da ka dawo.</p>
      </section>
    </main>
  );
}
