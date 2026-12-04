"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function Signup() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim() } },
    });
    setBusy(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    if (data.session) {
      router.push("/opportunities");
      router.refresh();
      return;
    }
    setMessage("Account created. Check your email for a confirmation link before logging in.");
  }

  return (
    <main className="authPage">
      <a href="/" className="back"><ArrowLeft size={17}/> Back home</a>
      <section className="authCard">
        <div className="authMark">OB</div>
        <span className="eyebrow">JOIN OPPORTUNITY BRIDGE</span>
        <h1>Create your account</h1>
        <p>Set up your personal account to access the platform.</p>
        <form onSubmit={handleSubmit}>
          <label>Full name<input autoComplete="name" required value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label>
          <label>Email address<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
          <label>Create password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label>
          {message && <p role="status" className="authMessage">{message}</p>}
          <button className="goldBtn" type="submit" disabled={busy}>{busy ? "Creating account..." : "Create account"}</button>
        </form>
        <p className="authFoot">Already registered? <a href="/login">Log in</a></p>
        <small><ShieldCheck size={13}/> We will never ask for your BVN, OTP or ATM PIN.</small>
      </section>
    </main>
  );
}
