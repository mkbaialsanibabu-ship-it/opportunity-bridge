import { NextRequest,NextResponse } from "next/server";
import { activateMembership,getAdminClient,type PaidPlan,type BillingCycle } from "@/lib/server/membership";
export const runtime="nodejs";

// Verify by our unique merchant reference so redirect IDs cannot be mismatched.
export async function POST(request:NextRequest){
 try{
  const secret=process.env.FLW_SECRET_KEY;
  if(!secret) return NextResponse.json({error:"Payment verification is not configured."},{status:503});
  const body=await request.json(), txRef=body.tx_ref;
  if(typeof txRef!=="string"||txRef.length<20) return NextResponse.json({error:"Missing or invalid payment reference."},{status:400});
  const admin=getAdminClient();
  const {data:payment,error:lookupError}=await admin.from("membership_payments").select("id,user_id,tx_ref,plan,billing_cycle,amount_ngn,status").eq("tx_ref",txRef).maybeSingle();
  if(lookupError||!payment) return NextResponse.json({error:"Payment record was not found."},{status:404});

  const {data:membership}=await admin.from("memberships").select("plan,status,expires_at").eq("user_id",payment.user_id).maybeSingle();
  if(payment.status==="successful"&&membership?.status==="active"&&membership.plan===payment.plan){
   return NextResponse.json({success:true,message:"Payment verified. Your membership is already active."});
  }

  const verifyUrl="https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref="+encodeURIComponent(payment.tx_ref);
  const response=await fetch(verifyUrl,{headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json","accept":"application/json"},cache:"no-store",signal:AbortSignal.timeout(15000)});
  const result=await response.json(),tx=result?.data;
  const checks={
   httpOk:response.ok,
   responseStatus:result?.status??null,
   flutterwaveStatus:tx?.status??null,
   currency:tx?.currency??null,
   amount:tx?.amount??null,
   txRefMatches:tx?.tx_ref===payment.tx_ref,
   apiMessage:typeof result?.message==="string"?result.message.slice(0,180):null
  };
  const valid=response.ok&&result?.status==="success"&&tx?.status==="successful"&&tx?.tx_ref===payment.tx_ref&&tx?.currency==="NGN"&&Number(tx?.amount)>=Number(payment.amount_ngn);
  if(!valid){
   console.error("Flutterwave verification by reference did not pass",checks);
   return NextResponse.json({error:"Flutterwave could not confirm this payment yet. Please do not pay again. Contact support with your Flutterwave transaction reference.",verification:"not_confirmed"},{status:402});
  }

  if(payment.status!=="successful"){
   const {error:updateError}=await admin.from("membership_payments").update({status:"successful",flutterwave_transaction_id:String(tx.id),paid_at:new Date().toISOString()}).eq("id",payment.id).eq("status","pending");
   if(updateError) throw updateError;
  }
  await activateMembership(admin,{user_id:payment.user_id,plan:payment.plan as PaidPlan,billing_cycle:payment.billing_cycle as BillingCycle});
  return NextResponse.json({success:true,message:"Payment verified. Your membership is active."});
 }catch(error){console.error("Membership verification error:",error);return NextResponse.json({error:"We could not verify the payment right now. Please try again."},{status:500});}
}
