"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {supabase} from "@/lib/supabase";
export default function PaymentResult(){
 const [message,setMessage]=useState("Checking your payment securely...");
 const [success,setSuccess]=useState(false);
 useEffect(()=>{let active=true;(async()=>{
  const params=new URLSearchParams(window.location.search),status=params.get("status"),txRef=params.get("tx_ref"),transactionId=params.get("transaction_id");
  if(status!=="successful"||!txRef||!transactionId){if(active)setMessage("Payment was cancelled or was not completed. No membership has been activated.");return;}
  const {data}=await supabase.auth.getSession(),token=data.session?.access_token;
  if(!token){if(active)setMessage("Payment was received by Flutterwave. Please sign in with the same account and contact support if your membership does not appear.");return;}
  try{
   const response=await fetch("/api/payments/verify",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({tx_ref:txRef,transaction_id:transactionId})});
   const result=await response.json();
   if(active){setSuccess(response.ok&&!!result.success);setMessage(result.message||result.error||"We could not confirm the payment yet.");}
  }catch{if(active)setMessage("We could not check the payment right now. Please return to your dashboard and try again.");}
 })();return()=>{active=false};},[]);
 return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:20,background:"#080d12",color:"#f5f0e5"}}><section style={{maxWidth:520,width:"100%",padding:26,border:"1px solid rgba(217,181,109,.35)",borderRadius:20,background:"#111923",textAlign:"center"}}><span style={{color:success?"#9bd6ad":"#e5c77f",fontSize:12,fontWeight:900,letterSpacing:".15em"}}>OPPORTUNITY BRIDGE</span><h1 style={{fontSize:28}}>Payment update</h1><p style={{fontSize:14,lineHeight:1.7,color:"#c2cbd2"}}>{message}</p><Link href="/pricing" style={{display:"inline-block",padding:"12px 18px",borderRadius:10,background:"#d9b56d",color:"#17130b",fontWeight:900,textDecoration:"none",marginTop:12}}>Return to membership</Link></section></main>;
}
