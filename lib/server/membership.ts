import { createClient } from "@supabase/supabase-js";
export const plans = { premium:{monthly:2500,yearly:20000,name:"Premium"}, pro:{monthly:5000,yearly:45000,name:"Pro"} } as const;
export type PaidPlan=keyof typeof plans;
export type BillingCycle="monthly"|"yearly";
export function getAdminClient(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key) throw new Error("Supabase server configuration is incomplete.");
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
export async function getAuthenticatedUser(request:Request){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const header=request.headers.get("authorization")||"", token=header.startsWith("Bearer ")?header.slice(7):"";
 if(!url||!key||!token) return null;
 const client=createClient(url,key,{global:{headers:{Authorization:"Bearer "+token}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await client.auth.getUser(token);
 return error?null:data.user;
}
export async function activateMembership(admin:ReturnType<typeof getAdminClient>,payment:{user_id:string;plan:PaidPlan;billing_cycle:BillingCycle}){
 const {data:current}=await admin.from("memberships").select("expires_at").eq("user_id",payment.user_id).maybeSingle();
 const now=new Date(), oldExpiry=current?.expires_at?new Date(current.expires_at):now;
 const expiry=new Date(oldExpiry>now?oldExpiry:now);
 if(payment.billing_cycle==="monthly") expiry.setMonth(expiry.getMonth()+1); else expiry.setFullYear(expiry.getFullYear()+1);
 const {error}=await admin.from("memberships").upsert({user_id:payment.user_id,plan:payment.plan,status:"active",billing_cycle:payment.billing_cycle,started_at:now.toISOString(),expires_at:expiry.toISOString(),updated_at:now.toISOString()},{onConflict:"user_id"});
 if(error) throw error;
}
