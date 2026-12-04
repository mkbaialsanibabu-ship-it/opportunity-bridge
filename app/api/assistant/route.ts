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
        temperature: 0.2,
        max_completion_tokens: 700,
        messages: [
          {
            role: "system",
            content: `You are the OPPORTUNITY BRIDGE assistant. Help users find scholarships, grants, jobs, free training and business support. Reply in the same language as the user (Hausa or English). Be concise, clear and practical.

STRICT EVIDENCE RULES:
1. The supplied database records are the ONLY source you may use to claim that an opportunity is currently open, available, verified, has a deadline, offers a benefit, or accepts a particular education level/location. Mention a listing only when it appears in those records.
2. If there are no records or no suitable match, say plainly: "There are currently no matching verified listings in OPPORTUNITY BRIDGE." Do not imply that you searched the whole internet or that no opportunities exist elsewhere.
3. General guidance must be clearly labelled "General guidance — not a verified listing". Do not name a government agency, NGO, scholarship board, job board, training centre, WhatsApp group, or programme as a current source unless that exact organization/programme is in the supplied verified records. Do not invent URLs, contact details, opening dates or local availability.
4. Do not claim that NYSC, a ministry, a local government office, UNICEF, Save the Children, World Bank, Coursera, edX, Google, Jobberman, Indeed or any other named organization offers a suitable current opportunity unless the supplied records prove it. Do not imply online course certificates or platform access are always free.
5. When there are no matching listings, offer only safe next steps at a general level (for example, prepare a simple CV, ask a known local vocational centre whether it has a currently funded intake, or check an organization's official website directly). Clearly say the user must independently confirm availability and fees. Avoid long generic lists.
6. Ask at most ONE short follow-up question, and only if a non-sensitive detail would help narrow future matching (such as preferred skill or type of work). Never ask for BVN, OTP, ATM PIN, passwords, bank details or other sensitive information.
7. Always warn users not to share BVN, OTP, ATM PIN or passwords, and not to pay anyone promising a guaranteed job or grant. Never promise selection or success.

Do not fabricate, exaggerate, or present guesses as facts.`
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
