import {NextRequest,NextResponse} from "next/server";
import {getAdminClient,getAuthenticatedUser} from "@/lib/server/membership";
export const runtime="nodejs";
async function adminRequest(request:NextRequest){
 const user=await getAuthenticatedUser(request);
 if(!user)return {error:NextResponse.json({error:"Sign in required."},{status:401})};
 const admin=getAdminClient();
 const {data,error}=await admin.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();
 if(error||!data)return {error:NextResponse.json({error:"Administrator access required."},{status:403})};
 return {admin};
}
export async function GET(request:NextRequest){
 const auth=await adminRequest(request);if("error" in auth)return auth.error;
 const now=new Date().toISOString();
 const {error:expiryError}=await auth.admin.from("advertisements").update({status:"expired",updated_at:now}).eq("status","approved").lte("ends_at",now);
 if(expiryError)return NextResponse.json({error:"Could not refresh expired advertisement statuses."},{status:500});
 const {data,error}=await auth.admin.from("advertisements").select("*").order("created_at",{ascending:false}).limit(300);
 if(error)return NextResponse.json({error:"Could not load advertisements."},{status:500});
 return NextResponse.json({advertisements:data||[]},{headers:{"Cache-Control":"no-store"}});
}
export async function PATCH(request:NextRequest){
 const auth=await adminRequest(request);if("error" in auth)return auth.error;
 try{
  const body=await request.json(),id=body.id,status=body.status;
  if(typeof id!=="string"||!["approved","rejected"].includes(status))return NextResponse.json({error:"Invalid moderation request."},{status:400});
  const {data:ad,error}=await auth.admin.from("advertisements").select("id,status,duration_days,duration_minutes,business_name,title,description,website_url,whatsapp,image_path,package_key").eq("id",id).maybeSingle();
  if(error||!ad)return NextResponse.json({error:"Advertisement not found."},{status:404});
  if(ad.status!=="pending_review")return NextResponse.json({error:"Only paid advertisements awaiting review can be moderated."},{status:409});
  const now=new Date(),patch:any={status,updated_at:now.toISOString()};
  if(status==="approved"){patch.starts_at=now.toISOString();const durationMs=ad.duration_minutes?ad.duration_minutes*60000:ad.duration_days*86400000;patch.ends_at=new Date(now.getTime()+durationMs).toISOString();}
  const {error:updateError}=await auth.admin.from("advertisements").update(patch).eq("id",id).eq("status","pending_review");
  if(updateError)throw updateError;
  if(status==="approved"){
   const {error:publishError}=await auth.admin.from("advertisement_publications").upsert({
    advertisement_id:ad.id,business_name:ad.business_name,title:ad.title,description:ad.description,
    website_url:ad.website_url,whatsapp:ad.whatsapp,image_path:ad.image_path,package_key:ad.package_key,
    starts_at:patch.starts_at,ends_at:patch.ends_at
   },{onConflict:"advertisement_id"});
   if(publishError){
    await auth.admin.from("advertisements").update({status:"pending_review",starts_at:null,ends_at:null,updated_at:new Date().toISOString()}).eq("id",id);
    throw publishError;
   }
  }
  return NextResponse.json({success:true});
 }catch(error){console.error("Advertisement moderation error:",error);return NextResponse.json({error:"Could not update advertisement."},{status:500});}
}
