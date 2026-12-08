import { NextRequest,NextResponse } from "next/server";
import { getAdminClient,getAuthenticatedUser } from "@/lib/server/membership";
export const runtime="nodejs";
const packages={test:{amount:300,days:0,minutes:30},basic:{amount:3000,days:3,minutes:null},standard:{amount:7500,days:7,minutes:null},premium:{amount:15000,days:14,minutes:null},featured:{amount:30000,days:30,minutes:null}} as const;
type PackageKey=keyof typeof packages;
export async function POST(request:NextRequest){
 try{
  const user=await getAuthenticatedUser(request);
  if(!user?.email)return NextResponse.json({error:"Please sign in before submitting an advertisement."},{status:401});
  const secret=process.env.FLW_SECRET_KEY;
  if(!secret)return NextResponse.json({error:"Flutterwave payments are not configured."},{status:503});
  const body=await request.json();
  const key=body.package as PackageKey, selected=packages[key];
  const required=["businessName","contactName","whatsapp","title","description"];
  if(!selected||required.some(k=>typeof body[k]!=="string"||!body[k].trim()))return NextResponse.json({error:"Complete all required advertisement details and choose a package."},{status:400});
  if(body.title.length>90||body.description.length>1200||body.businessName.length>100||body.whatsapp.length>30)return NextResponse.json({error:"Some advertisement fields are too long."},{status:400});
  let websiteUrl:string|null=null;
  if(body.websiteUrl){try{const u=new URL(body.websiteUrl);if(!["http:","https:"].includes(u.protocol))throw new Error();websiteUrl=u.toString();}catch{return NextResponse.json({error:"Enter a valid website link beginning with https://."},{status:400});}}
  const imagePath=typeof body.imagePath==="string"&&body.imagePath.startsWith(user.id+"/")?body.imagePath:null;
  const admin=getAdminClient(), txRef="AD-"+user.id.slice(0,8)+"-"+crypto.randomUUID();
  const {data:ad,error:adError}=await admin.from("advertisements").insert({
   user_id:user.id,business_name:body.businessName.trim(),contact_name:body.contactName.trim(),
   contact_email:user.email,whatsapp:body.whatsapp.trim(),title:body.title.trim(),description:body.description.trim(),
   website_url:websiteUrl,image_path:imagePath,package_key:key,amount_ngn:selected.amount,duration_days:selected.days,duration_minutes:selected.minutes,status:"awaiting_payment"
  }).select("id").single();
  if(adError)throw adError;
  const {error:payError}=await admin.from("advertisement_payments").insert({advertisement_id:ad.id,user_id:user.id,tx_ref:txRef,amount_ngn:selected.amount,status:"pending"});
  if(payError)throw payError;
  const origin=new URL(request.url).origin;
  const response=await fetch("https://api.flutterwave.com/v3/payments",{method:"POST",headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"},body:JSON.stringify({
   tx_ref:txRef,amount:String(selected.amount),currency:"NGN",redirect_url:origin+"/advertise/payment-result",
   customer:{email:user.email,name:body.contactName.trim()},
   customizations:{title:"DAMARUN OPPORTUNITY HUB",description:"Advertisement — "+key+" package"},
   configurations:{session_duration:20,max_retry_attempt:3}
  }),signal:AbortSignal.timeout(20000)});
  const result=await response.json();
  if(!response.ok||result?.status!=="success"||!result?.data?.link){
   await admin.from("advertisement_payments").update({status:"failed"}).eq("tx_ref",txRef);
   console.error("Advertisement checkout error:",response.status,result?.message);
   return NextResponse.json({error:"Could not start payment. Please try again."},{status:502});
  }
  return NextResponse.json({checkoutUrl:result.data.link,txRef});
 }catch(error){console.error("Advertisement checkout error:",error);return NextResponse.json({error:"Could not submit advertisement. Please try again."},{status:500});}
}
