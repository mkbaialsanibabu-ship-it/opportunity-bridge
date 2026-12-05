import { NextRequest,NextResponse } from "next/server";
import { getAdminClient,getAuthenticatedUser,plans,type PaidPlan,type BillingCycle } from "@/lib/server/membership";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 try{
  const user=await getAuthenticatedUser(request);
  if(!user) return NextResponse.json({error:"Please sign in again."},{status:401});
  const secret=process.env.FLW_SECRET_KEY;
  if(!secret) return NextResponse.json({error:"Flutterwave payments are not configured yet."},{status:503});
  const body=await request.json(), plan=body.plan as PaidPlan, cycle=body.billingCycle as BillingCycle;
  if(!Object.prototype.hasOwnProperty.call(plans,plan)||!["monthly","yearly"].includes(cycle)) return NextResponse.json({error:"Choose a valid plan and billing period."},{status:400});
  const amount=plans[plan][cycle], txRef="OB-"+user.id.slice(0,8)+"-"+crypto.randomUUID(), admin=getAdminClient();
  const {error:insertError}=await admin.from("membership_payments").insert({user_id:user.id,tx_ref:txRef,plan,billing_cycle:cycle,amount_ngn:amount,currency:"NGN",status:"pending"});
  if(insertError) throw insertError;
  const origin=new URL(request.url).origin, name=user.user_metadata?.full_name||user.user_metadata?.name||user.email||"Opportunity Bridge member";
  const response=await fetch("https://api.flutterwave.com/v3/payments",{method:"POST",headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"},body:JSON.stringify({tx_ref:txRef,amount:String(amount),currency:"NGN",redirect_url:origin+"/payment-result",customer:{email:user.email,name},customizations:{title:"OPPORTUNITY BRIDGE",description:plans[plan].name+" membership — "+cycle},configurations:{session_duration:20,max_retry_attempt:3}}),signal:AbortSignal.timeout(20000)});
  const result=await response.json();
  if(!response.ok||result?.status!=="success"||!result?.data?.link){await admin.from("membership_payments").update({status:"failed"}).eq("tx_ref",txRef);console.error("Flutterwave checkout error:",response.status,result?.message);return NextResponse.json({error:"Could not start payment. Please try again later."},{status:502});}
  return NextResponse.json({checkoutUrl:result.data.link});
 }catch(error){console.error("Membership checkout error:",error);return NextResponse.json({error:"Payment could not be started. Please try again."},{status:500});}
}
