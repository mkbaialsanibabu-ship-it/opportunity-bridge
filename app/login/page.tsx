"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LoginRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace("/"); }, [router]);
  return <main className="authPage"><section className="authCard"><h1>Opening secure sign-in...</h1></section></main>;
}
