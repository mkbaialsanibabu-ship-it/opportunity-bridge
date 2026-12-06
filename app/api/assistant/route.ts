import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getAdminClient } from "@/lib/server/membership";

export const runtime = "nodejs";
export const maxDuration = 30;

const stateAliases: Record<string, string[]> = {
  maiduguri: ["borno"], yola: ["adamawa"], bauchi: ["bauchi"], gombe: ["gombe"],
  damaturu: ["yobe"], jalingo: ["taraba"], makurdi: ["benue"], lokoja: ["kogi"],
  ilorin: ["kwara"], minna: ["niger"], lafia: ["nasarawa"], jos: ["plateau"],
  abuja: ["fct"], lagos: ["lagos"], ibadan: ["oyo"], abeokuta: ["ogun"],
  akure: ["ondo"], osogbo: ["osun"], adoekiti: ["ekiti"], benincity: ["edo"],
  asaba: ["delta"], yenagoa: ["bayelsa"], "port harcourt": ["rivers"], uyo: ["akwa ibom"],
  calabar: ["cross river"], owerri: ["imo"], umuahia: ["abia"], awka: ["anambra"],
  enugu: ["enugu"], abakaliki: ["ebonyi"], kano: ["kano"], kaduna: ["kaduna"],
  katsina: ["katsina"], daura: ["katsina"], dutse: ["jigawa"], "birnin kebbi": ["kebbi"],
  sokoto: ["sokoto"], gusau: ["zamfara"]
};

function rankOpportunity(item: any, message: string) {
  const query = message.toLowerCase();
  const text = [
    item.title, item.category, item.country, item.location, item.region_scope,
    item.description, item.eligibility, item.benefit, item.source_name
  ].filter(Boolean).join(" ").toLowerCase();
  let score = 0;

  const stopWords = new Set(["the","and","for","with","from","that","this","are","you","your","find","show","give","please","want","need","looking","what","where","when","how"]);
  const terms = (query.match(/[a-z0-9]{3,}/g) || []).filter(term => !stopWords.has(term));
  for (const term of terms) {
    if (text.includes(term)) score += 3;
  }

  // Respect an explicitly requested country; never rank a different country
  // above a local match simply because its title shares generic words.
  if (/\bnigeria\b|\bnigerian\b/.test(query) && !/\bnigeria\b|\bnigerian\b/.test(text)) score -= 40;
  if (/\bghana\b/.test(query) && !/\bghana\b/.test(text)) score -= 40;
  if (/\bkenya\b/.test(query) && !/\bkenya\b/.test(text)) score -= 40;
  if (/\bsouth africa\b/.test(query) && !/\bsouth africa\b/.test(text)) score -= 40;

  for (const [city, states] of Object.entries(stateAliases)) {
    if (query.includes(city.toLowerCase()) && states.some(state => text.includes(state))) score += 24;
  }

  if (/nigeria|nigerian|state|maiduguri|borno|abuja|lagos|kano|kaduna|uyo|ibadan/.test(query) && /nigeria|nigerian/.test(text)) score += 12;
  if (/africa|african/.test(query) && /africa|pan-african/.test(text)) score += 12;
  if (/world|global|international|abroad/.test(query) && /global|worldwide|international/.test(text)) score += 12;

  if (/training|train|skill|vocational|ict|computer|learn|apprentice|course/.test(query) && item.category === "training") score += 18;
  if (/job|work|employment|vacancy|career|internship/.test(query) && item.category === "job") score += 12;
  if (/scholarship|school|university|study|education/.test(query) && item.category === "scholarship") score += 16;
  if (/grant|funding|business|startup/.test(query) && ["grant", "business_support"].includes(item.category)) score += 16;
  if (/jss|school leaver|no degree|non graduate|no experience|beginner|youth|young/.test(query) && /15.?35|school|youth|beginner|student|intern|training|secondary|no formal/.test(text)) score += 10;
  if (/free|no fee|fully funded/.test(query) && /free|funded|no fee/.test(text)) score += 5;

  return score;
}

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

    // Enforce paid AI access on the server; the client-side lock is only presentation.
    const admin = getAdminClient();
    const { data: membership, error: membershipError } = await admin
      .from("memberships")
      .select("plan,status,expires_at")
      .eq("user_id", userData.user.id)
      .maybeSingle();
    const membershipValid = !membershipError
      && membership?.status === "active"
      && ["premium", "pro"].includes(membership?.plan)
      && !!membership?.expires_at
      && new Date(membership.expires_at).getTime() > Date.now();
    if (!membershipValid) {
      return NextResponse.json({
        error: "AI Opportunity Finder is a Premium feature. Please choose Premium or Pro to continue. The opportunity directory and official application links remain free."
      }, { status: 403 });
    }

    // Handle greetings and casual conversation before querying listings or calling the AI.
    // A greeting must never trigger a dump of directory opportunities.
    const normalizedMessage = message.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
    const greetingOnly = /^(hi|hello|hey|good morning|good afternoon|good evening|how are you|how r u|howdy|sannu|ina kwana|ina wuni|ina yini|barka da safe|barka da rana|barka da yamma|nagode|thank you|thanks)(\\s+(there|assistant|opportunity bridge|chatgpt))?$/.test(normalizedMessage);
    if (greetingOnly) {
      const isHausa = /^(sannu|ina kwana|ina wuni|ina yini|barka|nagode)/.test(normalizedMessage);
      const answer = /^(nagode|thank you|thanks)/.test(normalizedMessage)
        ? (isHausa ? "Babu komai! Ina nan idan kana buƙatar taimako." : "You're welcome! I'm here whenever you need help.")
        : (isHausa ? "Sannu! Barka da zuwa OPPORTUNITY BRIDGE. Yaya zan taimaka maka yau?" : "Hello! Welcome to OPPORTUNITY BRIDGE. How can I help you today?");
      return NextResponse.json({ answer, matchedListings: 0, webSearchEnabled: false, model: "greeting-handler" });
    }

    // Answer simple language-capability questions directly; they are not opportunity searches.
    if (/^(kana jin hausa|kanajin hausa|kana iya hausa|kina jin hausa|do you speak hausa|can you speak hausa|do you understand hausa)[?.! ]*$/i.test(normalizedMessage)) {
      return NextResponse.json({ answer: "Eh, ina jin Hausa kuma zan iya taimaka maka da Hausa. Me kake son sani?", matchedListings: 0, webSearchEnabled: false, model: "conversation-handler" });
    }

    const { data: opportunities, error: listingsError } = await supabase
      .from("opportunities")
      .select("title,category,country,location,description,eligibility,benefit,source_name,source_url,application_url,deadline_at,region_scope")
      .eq("status", "verified")
      .or("deadline_at.is.null,deadline_at.gte." + new Date().toISOString())
      .order("deadline_at", { ascending: true, nullsFirst: false })
      .limit(250);

    if (listingsError) {
      console.error("Opportunity lookup error:", listingsError.message);
    }

    const ranked = (opportunities || [])
      .map(item => ({ item, score: rankOpportunity(item, message) }))
      .filter(entry => entry.score >= 10)
      .sort((a, b) => b.score - a.score || (a.item.deadline_at || "9999").localeCompare(b.item.deadline_at || "9999"))
      .slice(0, 4);

    // Keep the Groq prompt small: send only the strongest matches and
    // cap every free-text field so long listings cannot exhaust the TPM limit.
    const shortText = (value: unknown, max: number) =>
      typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

    const context = ranked.map(({ item }, index) => ({
      number: index + 1,
      title: shortText(item.title, 120),
      category: shortText(item.category, 32),
      country: shortText(item.country, 60),
      location: shortText(item.location, 80),
      region_scope: shortText(item.region_scope, 60),
      description: shortText(item.description, 160),
      eligibility: shortText(item.eligibility, 120),
      benefit: shortText(item.benefit, 100),
      source_name: shortText(item.source_name, 80),
      source_url: shortText(item.source_url, 160),
      application_url: shortText(item.application_url, 160),
      deadline_at: shortText(item.deadline_at, 32)
    }));

    // Detect opportunity searches in both English and Hausa. Without a tool,
    // GPT-OSS defaults to tool_choice=none and can reject Hausa search requests
    // when its system prompt asks it to browse.
    const shouldSearch = /\b(job|jobs|work|vacancy|vacancies|employment|scholarship|scholarships|grant|grants|funding|training|internship|internships|apprenticeship|opportunity|opportunities|current|latest|new|newly|today|open now|find|search|available|deadline|closing soon|this week|tallafi|taimako|aiki|ayyuka|karatu|horaswa|horarwa|sana'a|damar aiki|neman aiki|neman tallafi|karatu kyauta)\b/i.test(message);
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        temperature: 0.2,
        max_completion_tokens: 500,
        ...(shouldSearch ? { tool_choice: "auto" } : {}),
        tools: shouldSearch ? [{ type: "browser_search" }] : undefined,
        messages: [
          {
            role: "system",
            content: `You are the OPPORTUNITY BRIDGE assistant. Help users find scholarships, grants, jobs, free training, internships and business support. Reply in the same language as the user (Hausa or English). Be concise, clear and practical.
- If the user is only greeting you or asking whether you understand/speak Hausa, answer that directly in one short sentence. Do not list opportunities.
- OUTPUT FORMAT: Use plain text with short headings and numbered/bulleted items. Never use Markdown tables, pipe characters as table columns, separator rows, Markdown bold markers (**), HTML tags, or escaped HTML. Write each opportunity as a compact readable item with labels on separate lines. URLs must be plain full URLs.

LIVE WEB SEARCH:
- For every direct request to find jobs, grants, scholarships, internships, apprenticeships or training — including a request that names a country, state or city without saying "latest" — use browser_search to check the live web. Do not use web search for greetings or general explanations.
- Search official provider pages first: government portals, employers' own career pages, universities, recognized scholarship providers, and official programme websites. Aggregator pages may help discover a lead but are NOT proof that it is open.
- Treat the user's requested country, state and city as hard filters. If the user asks for Nigeria, do not return Sudan, Ghana or another country just because a job title looks relevant. If no result matches the requested location, say so; ask before widening the search.
- Treat education level and desired work type as hard eligibility/category filters. Do not recommend degree-required professional roles to a user who stated JSS/secondary education unless clearly marked ineligible and only useful as an explanation.
- Use the current date supplied by the system when assessing deadlines. A deadline on or before today is closed unless the official provider explicitly confirms applications are still open. Never describe a past-deadline vacancy as open.
- Only describe an external opportunity as currently open if the official provider page itself confirms the application window is open or gives a future deadline. If you cannot verify this on the official page, omit it or label it "not confirmed".
- For every external opportunity you mention, include the exact title, provider, country/state, eligibility, stated deadline (if any), and the direct official application URL. Never invent URLs, contact details, dates or eligibility.
- Open/check the official application page for each result before including it. If the official page is inaccessible, contradictory, or does not show the vacancy/programme, exclude it rather than guessing.
- If the provider's official page does not state a deadline, write "Deadline not stated" — never infer one from a search snippet.
- Return at most 5 strong matches. Fewer reliable matches are better than a long list of weak or unrelated results.
- Label external findings clearly as "Live web results — not yet verified or published in the OPPORTUNITY BRIDGE directory." Never call web-search results "verified in the directory". Do not mix them into the directory table.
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

Do not fabricate, exaggerate, or present guesses as facts. Never use a search snippet alone as proof. If evidence is insufficient, explicitly say "I could not verify this from the official provider website" and do not present the item as an open opportunity.`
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
      webSearchEnabled: shouldSearch,
      model: result.model || "openai/gpt-oss-120b"
    });
  } catch (error) {
    console.error("Opportunity assistant error:", error);
    return NextResponse.json({ error: "Could not reach the AI service. Please try again." }, { status: 500 });
  }
}
