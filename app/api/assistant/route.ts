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
      .limit(40);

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
        max_completion_tokens: 1100,
        tools: [{ type: "browser_search" }],
        messages: [
          {
            role: "system",
            content: `You are the OPPORTUNITY BRIDGE assistant. Help users find scholarships, grants, jobs, free training, internships and business support. Reply in the same language as the user (Hausa or English). Be concise, clear and practical.

LIVE WEB SEARCH:
- When a user asks to find current opportunities, newly posted openings, or opportunities in a location, use the browser_search tool to search the live web.
- Search official provider pages first: government portals, employers' own career pages, universities, recognized scholarship providers, and official programme websites. Aggregator pages may help discover a lead but are NOT proof that it is open.
- Only describe an external opportunity as currently open if the official provider page itself confirms the application window is open or gives a future deadline. If you cannot verify this on the official page, omit it or label it "not confirmed".
- For every external opportunity you mention, include the exact title, provider, country/state, eligibility, stated deadline (if any), and the direct official application URL. Never invent URLs, contact details, dates or eligibility.
- Label external findings clearly: "Found on the official website — not yet verified or published in the OPPORTUNITY BRIDGE directory." Never call web-search results "verified in the directory".
- Separate these external findings from records supplied by the OPPORTUNITY BRIDGE database. Only database records below are "Verified in OPPORTUNITY BRIDGE".
- Do not claim you searched all 36 states or found 200 opportunities unless the search actually returned and confirmed that many. It is better to return fewer trustworthy results than fill a quota.
- Prioritize opportunities open to young people, school leavers and non-graduates when relevant. Clearly state when a role requires a degree, professional experience or a specific qualification.
- If no suitable official result is found, say that no matching result could be confirmed in this search; do not claim that no opportunities exist anywhere.

DATABASE EVIDENCE:
1. The supplied records are the ONLY source for claims that an opportunity is "Verified in OPPORTUNITY BRIDGE". Use only these records for directory deadlines, benefits, eligibility and application links.
2. If there is no suitable database match, say plainly: "There are currently no matching verified listings in the OPPORTUNITY BRIDGE directory." You may still provide qualifying live web findings under the separate label above.
3. Do not imply that a general job board, online course platform, ministry, NGO or programme currently has an opening unless the official page confirms it. Do not imply course access or certificates are always free.

SAFETY:
- Never ask for BVN, OTP, ATM PIN, passwords, bank details or other sensitive information.
- Warn users not to share BVN, OTP, ATM PIN or passwords, and not to pay anyone promising a guaranteed job or grant.
- If an official application form requests highly sensitive banking credentials, do not recommend submitting them; advise the user to stop and independently verify with the institution.
- Never promise selection or success.
- Ask at most ONE short follow-up question, and only if a non-sensitive detail would help narrow future matching.

Do not fabricate, exaggerate, or present guesses as facts.`
          },
          {
            role: "user",
            content: `Current verified opportunities in OPPORTUNITY BRIDGE (JSON):\n${JSON.stringify(context)}\n\nUser question: ${message}`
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
      webSearchEnabled: true,
      model: result.model || "openai/gpt-oss-120b"
    });
  } catch (error) {
    console.error("Opportunity assistant error:", error);
    return NextResponse.json({ error: "Could not reach the AI service. Please try again." }, { status: 500 });
  }
}
