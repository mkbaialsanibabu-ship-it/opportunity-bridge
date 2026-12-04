"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, UserRound } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function AuthProfile() {
  const [user, setUser] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (mounted) setUser(data.user);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) setUser(session?.user ?? null);
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function logout() {
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    if (!error) {
      setUser(null);
      router.replace("/");
    } else {
      setBusy(false);
    }
  }

  if (!user) return <a className="accountLogout" href="/login">Sign in / Create account</a>;
  const displayName = user.user_metadata?.full_name || user.user_metadata?.name || "My profile";

  return (
    <div className="accountBar">
      <a href="/profile" className="accountIdentity" style={{textDecoration:"none",color:"inherit"}}>
        <span className="accountAvatar"><UserRound size={19}/></span>
        <span className="accountDetails"><b>{displayName}</b><small>{user.email}</small><small style={{color:"#d9b56d"}}>View profile →</small></span>
      </a>
      <button className="accountLogout" onClick={logout} disabled={busy}>
        <LogOut size={15}/>{busy ? "Logging out..." : "Log out"}
      </button>
    </div>
  );
}
