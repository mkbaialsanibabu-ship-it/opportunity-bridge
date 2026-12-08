"use client";

import { useEffect, useState } from "react";
import { Languages, ChevronDown } from "lucide-react";

declare global {
  interface Window {
    google?: any;
    googleTranslateElementInit?: () => void;
  }
}

const languageOptions = [
  { code: "en", label: "English" },
  { code: "ha", label: "Hausa" },
  { code: "ar", label: "العربية" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "pt", label: "Português" },
  { code: "zh-CN", label: "中文" },
  { code: "hi", label: "हिन्दी" },
  { code: "sw", label: "Kiswahili" },
];

export default function LanguageSwitcher() {
  const [language, setLanguage] = useState("en");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("ob-language") || "en";
    setLanguage(saved);
    window.googleTranslateElementInit = () => {
      if (!window.google?.translate?.TranslateElement) return;
      new window.google.translate.TranslateElement(
        { pageLanguage: "en", includedLanguages: "en,ha,ar,fr,es,pt,zh-CN,hi,sw", autoDisplay: false },
        "google_translate_element"
      );
      setReady(true);
      const current = window.localStorage.getItem("ob-language") || "en";
      if (current !== "en") {
        window.setTimeout(() => applyGoogleLanguage(current), 700);
      }
    };
    if (!document.querySelector('script[data-ob-google-translate="true"]')) {
      const script = document.createElement("script");
      script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      script.dataset.obGoogleTranslate = "true";
      document.body.appendChild(script);
    } else if (window.google?.translate?.TranslateElement) {
      window.googleTranslateElementInit();
    }
  }, []);

  function applyGoogleLanguage(code: string) {
    const combo = document.querySelector<HTMLSelectElement>(".goog-te-combo");
    if (!combo) return;
    combo.value = code;
    combo.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function changeLanguage(code: string) {
    setLanguage(code);
    window.localStorage.setItem("ob-language", code);
    document.documentElement.lang = code;
    document.documentElement.dir = code === "ar" ? "rtl" : "ltr";
    if (code === "en") {
      document.cookie = "googtrans=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
      document.cookie = "googtrans=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=" + window.location.hostname;
      window.location.reload();
      return;
    }
    applyGoogleLanguage(code);
    if (!ready) window.location.reload();
  }

  return (
    <div style={{position:"sticky",top:0,zIndex:10000,width:"100%",display:"flex",alignItems:"center",justifyContent:"flex-end",gap:8,padding:"10px 14px",borderBottom:"1px solid rgba(217,181,109,.25)",background:"rgba(8,13,18,.98)",color:"#f1d69a"}}>
      <span style={{fontSize:10,fontWeight:800,letterSpacing:".12em"}}>LANGUAGE</span><Languages size={16}/>
      <select aria-label="Choose website language" value={language} onChange={e=>changeLanguage(e.target.value)} style={{maxWidth:128,background:"transparent",color:"#f1d69a",border:0,outline:0,fontSize:12,fontWeight:800,padding:"3px 0",appearance:"none",cursor:"pointer"}}>
        {languageOptions.map(item=><option key={item.code} value={item.code} style={{background:"#101820",color:"#fff"}}>{item.label}</option>)}
      </select>
      <ChevronDown size={13}/>
      <div id="google_translate_element" style={{display:"none"}}/>
    </div>
  );
}
