import { NextRequest,NextResponse } from "next/server";
import { activateMembership,getAdminClient,type PaidPlan,type BillingCycle } from "@/lib/server/membership";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 try{
  const expected=process.env.FLW_WEBHOOK_HASH, supplied=request.headers.get("verif-hash");
  if(!expected||!supplied||supplied!==expected) return NextResponse.json({error:"Unauthorized webhook."},{status:401});
  const payload=await request.json(), transactionId=payload?.data?.id, txRef=payload?.data?.tx_ref;
  if(!transactionId||!txRef) return NextResponse.json({received:true});
  const secret=process.env.FLW_SECRET_KEY;
  if(!secret) return NextResponse.json({error:"Webhook is not configured."},{status:503});
  const admin=getAdminClient();
  const {data:payment}=await admin.from("membership_payments").select("id,user_id,tx_ref,plan,billing_cycle,amount_ngn,status").eq("tx_ref",txRef).maybeSingle();
  if(payment){
   if(payment.status==="successful") return NextResponse.json({received:true,verified:true});
   const response=await fetch("https://api.flutterwave.com/v3/transactions/"+encodeURIComponent(String(transactionId))+"/verify",{headers:{Authorization:"Bearer "+secret},cache:"no-store",signal:AbortSignal.timeout(15000)});
   const result=await response.json(),tx=result?.data;
   if(!response.ok||tx?.status!=="successful"||tx?.tx_ref!==payment.tx_ref||tx?.currency!=="NGN"||Number(tx?.amount)<Number(payment.amount_ngn)) return NextResponse.json({received:true,verified:false});
   const {error}=await admin.from("membership_payments").update({status:"successful",flutterwave_transaction_id:String(transactionId),paid_at:new Date().toISOString()}).eq("id",payment.id).eq("status","pending");
   if(error) throw error;
   await activateMembership(admin,{user_id:payment.user_id,plan:payment.plan as PaidPlan,billing_cycle:payment.billing_cycle as BillingCycle});
   return NextResponse.json({received:true,verified:true});
  }
  const {data:adPayment}=await admin.from("advertisement_payments").select("id,user_id,advertisement_id,tx_ref,amount_ngn,status").eq("tx_ref",txRef).maybeSingle();
  if(!adPayment||adPayment.status==="successful") return NextResponse.json({received:true});
  const response=await fetch("https://api.flutterwave.com/v3/transactions/"+encodeURIComponent(String(transactionId))+"/verify",{headers:{Authorization:"Bearer "+secret},cache:"no-store",signal:AbortSignal.timeout(15000)});
  const result=await response.json(),tx=result?.data;
  if(!response.ok||tx?.status!=="successful"||tx?.tx_ref!==adPayment.tx_ref||tx?.currency!=="NGN"||Number(tx?.amount)<Number(adPayment.amount_ngn)) return NextResponse.json({received:true,verified:false});
  const {error:paymentError}=await admin.from("advertisement_payments").update({status:"successful",flutterwave_transaction_id:String(transactionId),paid_at:new Date().toISOString()}).eq("id",adPayment.id).eq("status","pending");
  if(paymentError) throw paymentError;
  const {error:adError}=await admin.from("advertisements").update({status:"pending_review",updated_at:new Date().toISOString()}).eq("id",adPayment.advertisement_id).eq("user_id",adPayment.user_id);
  if(adError) throw adError;
  return NextResponse.json({received:true,verified:true});
 }catch(error){console.error("Flutterwave webhook error:",error);return NextResponse.json({error:"Webhook processing failed."},{status:500});}
}
