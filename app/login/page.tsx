"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (error) {
      setMessage(error.message.includes("Email not confirmed")
        ? "Please confirm your email address using the link we sent you."
        : "We could not sign you in. Check your email and password, then try again.");
      return;
    }
    router.push("/opportunities");
    router.refresh();
  }

  return (
    <main className="authPage">
      <a href="/" className="back"><ArrowLeft size={17}/> Back home</a>
      <section className="authCard">
        <div className="authMark">OB</div>
        <span className="eyebrow">OPPORTUNITY BRIDGE</span>
        <h1>Welcome back</h1>
        <p>Sign in to continue to your opportunity dashboard.</p>
        <form onSubmit={handleSubmit}>
          <label>Email address<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
          <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/></label>
          {message && <p role="alert" className="authMessage">{message}</p>}
          <button className="goldBtn" type="submit" disabled={busy}>{busy ? "Signing in..." : "Log in"}</button>
        </form>
        <p className="authFoot">New here? <a href="/signup">Create an account</a></p>
        <small><LockKeyhole size={13}/> Never share your OTP, BVN or password with anyone.</small>
      </section>
    </main>
  );
}
