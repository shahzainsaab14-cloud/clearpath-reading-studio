// ClearStudent Mini-Clear Explain — Cloudflare Worker (free Workers AI allocation).
// No secrets here: the AI binding is provided by Cloudflare.
// Model note: @cf/meta/llama-3.2-3b-instruct was deprecated 2026-11-20.
// GLM-4.7-Flash with thinking off answers directly in chat-completion shape
// (choices[0].message.content) and uses ~1-2 neurons per explain, well
// inside the free 10,000 neurons/day allocation.
const MODEL = "@cf/zai-org/glm-4.7-flash";
const ALLOWED_ORIGINS = new Set([
  "https://clearstudent.pages.dev",
  "https://clearpath-reading-studio.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:3000",
]);
const LANGUAGES = {
  en: "English", it: "Italian", ur: "Urdu", es: "Spanish", fr: "French",
  de: "German", pt: "Portuguese", ar: "Arabic", hi: "Hindi", pa: "Punjabi",
  uk: "Ukrainian", "zh-CN": "Chinese (Simplified)",
};
// Best-effort per-isolate limits: 10/minute/IP and 20/day/IP (UTC date).
const hits = new Map();
const dailyHits = new Map();
function dailyLimited(ip) {
  const key = `${ip}|${new Date().toISOString().slice(0,10)}`;
  const count = dailyHits.get(key) || 0;
  if (count >= 20) return true;
  dailyHits.set(key, count + 1);
  if (dailyHits.size > 10000) dailyHits.clear();
  return false;
}
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60000);
  if (list.length >= 10) { hits.set(ip, list); return true; }
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return false;
}
function cors(origin) {
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "vary": "Origin",
  };
}
function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...cors(origin) },
  });
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = ALLOWED_ORIGINS.has(origin) || /^https:\/\/[a-z0-9-]+\.clearstudent\.pages\.dev$/.test(origin);
    if (!allowed) return json({ error: "Origin not allowed." }, 403, "null");
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method !== "POST") return json({ error: "Use POST." }, 405, origin);
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (rateLimited(ip)) return json({ error: "Too many explains. Wait one minute and try again." }, 429, origin);
    let data;
    try { data = await request.json(); } catch { return json({ error: "Bad request." }, 400, origin); }
    const text = typeof data?.text === "string" ? data.text.trim() : "";
    const language = LANGUAGES[data?.language] || "English";
    if (!text) return json({ error: "Write or paste a hard sentence first." }, 400, origin);
    if (text.length > 1200) return json({ error: "Text is too long. Use one hard sentence (max 1200 characters)." }, 413, origin);
    if (dailyLimited(ip)) return json({ error: "Mini-Clear limit finished today (20/20). Come back tomorrow." }, 429, origin);
    try {
      const answer = await env.AI.run(MODEL, {
        messages: [
          { role: "system", content: `You explain hard school text to a student in very simple ${language}. Reply only in ${language}. Use short easy sentences. Keep names, dates, numbers and deadlines exact. Say what it means and what the student must do, if anything. Maximum 90 words. Do not invent facts. If the text is unclear, say so simply.` },
          { role: "user", content: text },
        ],
        max_tokens: 220,
        temperature: 0.2,
        chat_template_kwargs: { enable_thinking: false },
      });
      const explanation = (answer?.response || answer?.choices?.[0]?.message?.content || "").trim();
      if (!explanation) return json({ error: "Mini-Clear gave no answer. Try again." }, 502, origin);
      return json({ explanation, model: MODEL }, 200, origin);
    } catch (error) {
      console.error("AI explain failed", error?.message || error);
      return json({ error: "Mini-Clear is busy or the free daily limit is finished. Try again later." }, 503, origin);
    }
  },
};
