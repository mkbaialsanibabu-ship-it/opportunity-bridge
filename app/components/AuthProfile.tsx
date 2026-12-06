"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, UserRound, PencilLine } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function AuthProfile() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<{full_name:string|null;avatar_url:string|null}>({full_name:null,avatar_url:null});
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let mounted = true;
    async function loadUser() {
      const { data } = await supabase.auth.getUser();
      if (!mounted || !data.user) return;
      setUser(data.user);
      const { data: details } = await supabase.from("profiles").select("full_name,avatar_url").eq("id",data.user.id).maybeSingle();
      if (mounted && details) setProfile({full_name:details.full_name,avatar_url:details.avatar_url});
    }
    loadUser();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setUser(session?.user ?? null);
        if (!session?.user) setProfile({full_name:null,avatar_url:null});
      }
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
  const displayName = profile.full_name || user.user_metadata?.full_name || user.user_metadata?.name || "My profile";

  return (
    <div className="accountBar">
      <a href="/profile" className="accountIdentity" style={{textDecoration:"none",color:"inherit"}}>
        <span className="accountAvatar" style={{overflow:"hidden"}}>
          {profile.avatar_url ? <img src={profile.avatar_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/> : <UserRound size={19}/>}
        </span>
        <span className="accountDetails"><b>{displayName}</b><small>{user.email}</small><small style={{color:"#d9b56d",display:"flex",alignItems:"center",gap:4}}><PencilLine size={10}/> Edit profile</small></span>
      </a>
      {user.email?.toLowerCase() === "mkbaialsanibabu@gmail.com" && <a href="/admin" className="accountLogout" style={{textDecoration:"none",borderColor:"#d9b56d",color:"#e8cd8a"}}>Admin dashboard</a>}\n      <button className="accountLogout" onClick={logout} disabled={busy}>
        <LogOut size={15}/>{busy ? "Logging out..." : "Log out"}
      </button>
    </div>
  );
}
