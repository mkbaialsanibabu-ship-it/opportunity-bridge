import { NextRequest,NextResponse } from "next/server";
import { activateMembership,getAdminClient,type PaidPlan,type BillingCycle } from "@/lib/server/membership";
export const runtime="nodejs";

// Flutterwave is verified server-side against the unique pending payment record.
export async function POST(request:NextRequest){
 try{
  const secret=process.env.FLW_SECRET_KEY;
  if(!secret) return NextResponse.json({error:"Payment verification is not configured."},{status:503});
  const body=await request.json(), txRef=body.tx_ref, transactionId=body.transaction_id;
  if(typeof txRef!=="string"||txRef.length<20||!(typeof transactionId==="string"||typeof transactionId==="number")) return NextResponse.json({error:"Missing or invalid payment reference."},{status:400});
  const admin=getAdminClient();
  const {data:payment,error:lookupError}=await admin.from("membership_payments").select("id,user_id,tx_ref,plan,billing_cycle,amount_ngn,status").eq("tx_ref",txRef).maybeSingle();
  if(lookupError||!payment) return NextResponse.json({error:"Payment record was not found."},{status:404});

  const {data:membership}=await admin.from("memberships").select("plan,status,expires_at").eq("user_id",payment.user_id).maybeSingle();
  if(payment.status==="successful"&&membership?.status==="active"&&membership.plan===payment.plan){
   return NextResponse.json({success:true,message:"Payment verified. Your membership is already active."});
  }

  const response=await fetch("https://api.flutterwave.com/v3/transactions/"+encodeURIComponent(String(transactionId))+"/verify",{headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"},cache:"no-store",signal:AbortSignal.timeout(15000)});
  const result=await response.json(),tx=result?.data;
  const checks={
   httpOk:response.ok,
   flutterwaveStatus:tx?.status??null,
   currency:tx?.currency??null,
   amount:tx?.amount??null,
   txRefMatches:tx?.tx_ref===payment.tx_ref,
   apiMessage:typeof result?.message==="string"?result.message.slice(0,180):null
  };
  const valid=response.ok&&tx?.status==="successful"&&tx?.tx_ref===payment.tx_ref&&tx?.currency==="NGN"&&Number(tx?.amount)>=Number(payment.amount_ngn);
  if(!valid){
   console.error("Flutterwave verification did not pass",checks);
   return NextResponse.json({error:"Flutterwave could not match the payment details yet. Please do not pay again. Contact support with your Flutterwave transaction reference.",verification:"not_confirmed"},{status:402});
  }

  if(payment.status!=="successful"){
   const {error:updateError}=await admin.from("membership_payments").update({status:"successful",flutterwave_transaction_id:String(transactionId),paid_at:new Date().toISOString()}).eq("id",payment.id).eq("status","pending");
   if(updateError) throw updateError;
  }
  await activateMembership(admin,{user_id:payment.user_id,plan:payment.plan as PaidPlan,billing_cycle:payment.billing_cycle as BillingCycle});
  return NextResponse.json({success:true,message:"Payment verified. Your membership is active."});
 }catch(error){console.error("Membership verification error:",error);return NextResponse.json({error:"We could not verify the payment right now. Please try again."},{status:500});}
}
