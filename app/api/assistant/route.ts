import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!apiKey || !supabaseUrl || !anonKey) {
      return NextResponse.json({ error: "AI service is not configured yet." }, { status: 503 });
    }

    const authHeader = request.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !userData.user) return NextResponse.json({ error: "Your session expired. Please sign in again." }, { status: 401 });

    const body = await request.json();
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (message.length < 3 || message.length > 700) {
      return NextResponse.json({ error: "Write a question between 3 and 700 characters." }, { status: 400 });
    }

    const { data: opportunities } = await supabase
      .from("opportunities")
      .select("title,category,country,location,description,eligibility,benefit,source_name,source_url,application_url,deadline_at")
      .eq("status", "verified")
      .or("deadline_at.is.null,deadline_at.gte." + new Date().toISOString())
      .order("deadline_at", { ascending: true, nullsFirst: false })
      .limit(30);

    const context = (opportunities || []).map((item, index) => ({
      number: index + 1,
      ...item
    }));

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        temperature: 0.3,
        max_completion_tokens: 900,
        messages: [
          {
            role: "system",
            content: `You are the OPPORTUNITY BRIDGE assistant. Help people find scholarships, grants, jobs, free training and business support. Reply in the same language as the user (Hausa or English). Be concise, kind and practical. The platform's verified current listings are the ONLY opportunities you may describe as currently available or verified. Use only the supplied records for claims about listings, deadlines, eligibility, benefits and application links. If the records are empty or do not match the user's needs, clearly say that no matching verified listing is currently in the directory. You may give general search guidance, but label it as guidance, never as a confirmed opportunity. Never invent organizations, openings, deadlines, links or guaranteed outcomes. Warn users never to share BVN, OTP, ATM PIN or passwords, and never pay for guaranteed grants or jobs. Do not request sensitive information. Ask only for non-sensitive details when useful.`
          },
          {
            role: "user",
            content: `Verified current opportunities from our database (JSON):\n${JSON.stringify(context)}\n\nUser question: ${message}`
          }
        ]
      }),
      signal: AbortSignal.timeout(25000)
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("Groq API error:", response.status, detail.slice(0, 500));
      return NextResponse.json({ error: response.status === 401 ? "The AI key was rejected. Please check the Groq key in Vercel." : "The AI service is temporarily unavailable. Please try again." }, { status: 502 });
    }

    const result = await response.json();
    const answer = result?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) {
      return NextResponse.json({ error: "The AI returned an empty response. Please try again." }, { status: 502 });
    }

    return NextResponse.json({
      answer: answer.trim(),
      matchedListings: context.length,
      model: result.model || "openai/gpt-oss-120b"
    });
  } catch (error) {
    console.error("Opportunity assistant error:", error);
    return NextResponse.json({ error: "Could not reach the AI service. Please try again." }, { status: 500 });
  }
}
