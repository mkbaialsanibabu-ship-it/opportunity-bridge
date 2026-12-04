"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [message, setMessage] = useState("Completing secure Google sign-in...");

  useEffect(() => {
    let active = true;
    async function finish() {
      const code = searchParams.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          if (active) setMessage("Sign-in could not be completed. Please return and try Google sign-in again.");
          return;
        }
      }
      const { data } = await supabase.auth.getSession();
      if (data.session) router.replace("/opportunities");
      else if (active) setMessage("No active session found. Please sign in again.");
    }
    finish();
    return () => { active = false; };
  }, [router, searchParams]);

  return <main className="authPage"><section className="authCard"><div className="authMark">OB</div><h1>Secure sign-in</h1><p>{message}</p><a className="goldBtn" href="/login">Back to sign in</a></section></main>;
}

export default function AuthCallback() {
  return (
    <Suspense fallback={<main className="authPage"><section className="authCard"><div className="authMark">OB</div><h1>Secure sign-in</h1><p>Loading secure sign-in...</p></section></main>}>
      <AuthCallbackContent />
    </Suspense>
  );
}
