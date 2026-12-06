"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, UserRound, PencilLine, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function AuthProfile() {
  const [user, setUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<{full_name:string|null;avatar_url:string|null}>({full_name:null,avatar_url:null});
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let mounted = true;
    async function loadUser() {
      const { data } = await supabase.auth.getUser();
      if (!mounted || !data.user) return;
      setUser(data.user);
      const [{ data: details }, { data: admin }] = await Promise.all([
        supabase.from("profiles").select("full_name,avatar_url").eq("id", data.user.id).maybeSingle(),
        supabase.from("admin_users").select("user_id").eq("user_id", data.user.id).maybeSingle()
      ]);
      if (!mounted) return;
      if (details) setProfile({full_name:details.full_name,avatar_url:details.avatar_url});
      setIsAdmin(!!admin);
    }
    void loadUser();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      if (!session?.user) {
        setProfile({full_name:null,avatar_url:null});
        setIsAdmin(false);
      } else {
        const id = session.user.id;
        void supabase.from("admin_users").select("user_id").eq("user_id", id).maybeSingle()
          .then(({data}) => { if (mounted) setIsAdmin(!!data); });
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
      setIsAdmin(false);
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
      {isAdmin && <a href="/admin" className="accountLogout" style={{textDecoration:"none",borderColor:"#d9b56d",color:"#e8cd8a",display:"inline-flex",alignItems:"center",gap:7}}><ShieldCheck size={15}/> Admin dashboard</a>}
      <button className="accountLogout" onClick={logout} disabled={busy}>
        <LogOut size={15}/>{busy ? "Logging out..." : "Log out"}
      </button>
    </div>
  );
}
