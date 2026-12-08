"use client";
import {useState} from "react";
import Link from "next/link";
import {supabase} from "@/lib/supabase";
const packs=[{id:"test",name:"Test package",price:300,days:0,minutes:30,detail:"Temporary ₦300 test package. Advert runs for 30 minutes after approval."},{id:"basic",name:"Basic",price:3000,days:3,minutes:null,detail:"A short campaign to introduce your business."},{id:"standard",name:"Standard",price:7500,days:7,minutes:null,detail:"More time for customers to discover your offer."},{id:"premium",name:"Premium",price:15000,days:14,minutes:null,detail:"A longer campaign for growing businesses."},{id:"featured",name:"Featured",price:30000,days:30,minutes:null,detail:"Priority placement while your campaign is active."}];
const money=(n:number)=>"₦"+n.toLocaleString("en-NG");
export default function AdvertisePage(){
 const [pkg,setPkg]=useState("basic"),[businessName,setBusinessName]=useState(""),[contactName,setContactName]=useState(""),[whatsapp,setWhatsapp]=useState(""),[title,setTitle]=useState(""),[description,setDescription]=useState(""),[websiteUrl,setWebsiteUrl]=useState(""),[file,setFile]=useState<File|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 async function submit(e:React.FormEvent){
  e.preventDefault();setBusy(true);setError("");
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session){throw new Error("Sign in to your account before submitting an advertisement.");}
   let imagePath:string|null=null;
   if(file){
    if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024)throw new Error("Choose a JPG, PNG or WEBP image up to 5 MB.");
    const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
    imagePath=session.user.id+"/"+crypto.randomUUID()+"."+ext;
    const {error:uploadError}=await supabase.storage.from("advertisement-media").upload(imagePath,file,{contentType:file.type,upsert:false});
    if(uploadError)throw new Error("Image upload failed. Please try another image.");
   }
   const response=await fetch("/api/ads/checkout",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({package:pkg,businessName,contactName,whatsapp,title,description,websiteUrl,imagePath})});
   const result=await response.json();
   if(!response.ok||!result.checkoutUrl)throw new Error(result.error||"Could not start payment.");
   window.location.assign(result.checkoutUrl);
  }catch(err){setError(err instanceof Error?err.message:"Could not submit advertisement.");setBusy(false);}
 }
 return <main style={{minHeight:"100vh",background:"#080d12",color:"#f5f0e5",padding:"26px 14px 60px"}}><div style={{maxWidth:850,margin:"0 auto"}}>
  <Link href="/opportunities" style={{color:"#e8cd8a",textDecoration:"none",fontWeight:800,fontSize:13}}>← Back to opportunities</Link>
  <header style={{textAlign:"center",margin:"28px auto",maxWidth:650}}><span style={{color:"#d9b56d",fontSize:11,letterSpacing:".18em",fontWeight:900}}>REACH OUR COMMUNITY</span><h1 style={{fontSize:"clamp(30px,6vw,44px)",margin:"10px 0"}}>Advertise with us</h1><p style={{color:"#b7c0c8",lineHeight:1.7,fontSize:14}}>Promote your product, service or business on DAMARUN OPPORTUNITY HUB. Payment is required before review. Every advertisement is checked by our admin before it goes live.</p></header>
  <form onSubmit={submit} style={{background:"#111923",border:"1px solid rgba(217,181,109,.3)",borderRadius:18,padding:18}}>
   <h2 style={{fontSize:19,marginTop:0}}>Choose your package</h2><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:10}}>
    {packs.map(p=><button type="button" key={p.id} onClick={()=>setPkg(p.id)} style={{textAlign:"left",padding:13,borderRadius:12,border:pkg===p.id?"2px solid #e8cd8a":"1px solid #46515a",background:pkg===p.id?"rgba(217,181,109,.12)":"#0b1219",color:"#f5f0e5"}}><b>{p.name}</b><strong style={{display:"block",fontSize:22,margin:"7px 0",color:"#e8cd8a"}}>{money(p.price)}</strong><small style={{color:"#b7c0c8"}}>{p.minutes ? `${p.minutes} minutes` : `${p.days} days`}</small><p style={{fontSize:11,color:"#aeb8c0",lineHeight:1.5}}>{p.detail}</p></button>)}
   </div>
   <h2 style={{fontSize:19,margin:"24px 0 12px"}}>Advertisement details</h2>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:12}}>
    <label style={label}>Business / brand name<input required maxLength={100} value={businessName} onChange={e=>setBusinessName(e.target.value)} style={field} placeholder="Your business name"/></label>
    <label style={label}>Contact person<input required maxLength={100} value={contactName} onChange={e=>setContactName(e.target.value)} style={field} placeholder="Full name"/></label>
    <label style={label}>WhatsApp number<input required maxLength={30} value={whatsapp} onChange={e=>setWhatsapp(e.target.value)} style={field} placeholder="+234..."/></label>
    <label style={label}>Website or product link (optional)<input type="url" value={websiteUrl} onChange={e=>setWebsiteUrl(e.target.value)} style={field} placeholder="https://example.com"/></label>
    <label style={{...label,gridColumn:"1 / -1"}}>Advertisement headline<input required maxLength={90} value={title} onChange={e=>setTitle(e.target.value)} style={field} placeholder="What are you promoting?"/></label>
    <label style={{...label,gridColumn:"1 / -1"}}>Advertisement description<textarea required maxLength={1200} rows={5} value={description} onChange={e=>setDescription(e.target.value)} style={{...field,resize:"vertical"}} placeholder="Describe your product or service clearly."/></label>
    <label style={{...label,gridColumn:"1 / -1"}}>Product / business image (optional, JPG/PNG/WEBP, max 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files?.[0]||null)} style={{...field,padding:9}}/></label>
   </div>
   <p style={{fontSize:12,color:"#aeb8c0",lineHeight:1.7}}>After payment, your advert will be reviewed. Payment does not guarantee approval. We may reject misleading, illegal, unsafe or prohibited promotions. The advert runs for the package duration only after approval.</p>
   {error&&<p role="alert" style={{color:"#ffb6b6",fontSize:13}}>{error}</p>}
   <button disabled={busy} type="submit" style={{width:"100%",padding:15,border:0,borderRadius:10,background:"linear-gradient(135deg,#e8cd8a,#bd9141)",color:"#17130b",fontWeight:900,fontSize:15,opacity:busy ? 0.7 : 1}}>{busy?"Preparing secure checkout…":"Continue to secure payment"}</button>
  </form>
  <p style={{textAlign:"center",fontSize:12,color:"#aeb8c0",marginTop:18}}>Payments are processed securely by Flutterwave. Never send your card PIN or OTP to anyone.</p>
 </div></main>;
}
const label:React.CSSProperties={display:"flex",flexDirection:"column",gap:7,color:"#e8cd8a",fontSize:12,fontWeight:800};
const field:React.CSSProperties={width:"100%",minWidth:0,padding:12,borderRadius:9,border:"1px solid #5c553f",background:"#0b1219",color:"#fff",font:"inherit"};
