import {NextRequest,NextResponse} from "next/server";
import {getAdminClient,getAuthenticatedUser} from "@/lib/server/membership";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 try{
  const user=await getAuthenticatedUser(request);
  if(!user)return NextResponse.json({error:"Please sign in again."},{status:401});
  const secret=process.env.FLW_SECRET_KEY;
  if(!secret)return NextResponse.json({error:"Payment verification is not configured."},{status:503});
  const {tx_ref}=await request.json();
  if(typeof tx_ref!=="string"||!tx_ref.startsWith("AD-"))return NextResponse.json({error:"Invalid advertisement payment reference."},{status:400});
  const admin=getAdminClient();
  const {data:payment,error}=await admin.from("advertisement_payments").select("id,user_id,advertisement_id,tx_ref,amount_ngn,status").eq("tx_ref",tx_ref).eq("user_id",user.id).maybeSingle();
  if(error||!payment)return NextResponse.json({error:"Advertisement payment record not found."},{status:404});
  if(payment.status==="successful")return NextResponse.json({success:true,message:"Payment received. Your advertisement is awaiting review."});
  const response=await fetch("https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref="+encodeURIComponent(tx_ref),{headers:{Authorization:"Bearer "+secret,accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(15000)});
  const result=await response.json(),tx=result?.data;
  const valid=response.ok&&result?.status==="success"&&tx?.status==="successful"&&tx?.tx_ref===tx_ref&&tx?.currency==="NGN"&&Number(tx?.amount)>=Number(payment.amount_ngn);
  if(!valid)return NextResponse.json({error:"Flutterwave has not confirmed this payment yet. Do not pay again; try verification again shortly."},{status:402});
  const {error:updateError}=await admin.from("advertisement_payments").update({status:"successful",flutterwave_transaction_id:String(tx.id),paid_at:new Date().toISOString()}).eq("id",payment.id).eq("status","pending");
  if(updateError)throw updateError;
  const {error:adError}=await admin.from("advertisements").update({status:"pending_review",updated_at:new Date().toISOString()}).eq("id",payment.advertisement_id).eq("user_id",user.id);
  if(adError)throw adError;
  return NextResponse.json({success:true,message:"Payment confirmed. Your advertisement is now waiting for admin approval."});
 }catch(error){console.error("Advertisement payment verification error:",error);return NextResponse.json({error:"Could not verify payment right now. Please try again."},{status:500});}
}
