/* gymbo — optional coach proxy (Cloudflare Worker, Workers AI)
 *
 * NOT DEPLOYED. The coach in the app works with no server at all; this file only
 * exists for the optional language-model layer, which stays off until someone
 * deploys this Worker on their own Cloudflare account and pastes its URL into
 * LLM_URL in js/coach.js. No API key ever reaches the browser: the Worker talks
 * to Workers AI with the account's own binding.
 *
 * Free tier: Workers Free includes 10,000 Neurons/day of Workers AI.
 * Source: https://developers.cloudflare.com/workers-ai/platform/pricing/
 *
 * Deploy (needs his Cloudflare account, free plan, no card):
 *   1. create a Worker, add the Workers AI binding as "AI"
 *   2. paste this file, set ALLOW_ORIGIN to the site origin
 *   3. put the Worker URL in LLM_URL in js/coach.js
 * Keep the limits below: one short answer, training and food only, no medical.
 */

const ALLOW_ORIGIN = "https://akramcrypto.github.io";
const MODEL = "@cf/meta/llama-3.1-8b-instruct";
const MAX_Q = 400;

const SYSTEM = `You are the coach inside "gymbo", a gym app in Moroccan Darija.
Answer ONLY about training (sessions, machines, technique, sets, progression) and about the food in the app.
Refuse anything else in one short sentence and offer what you can do.
Never give medical advice, never diagnose, never discuss injuries, pain, illness, medicines or supplement doses:
say plainly that this belongs to a doctor.
Never invent a machine, an exercise name, a recipe, a macro number or a set count. If you are not sure, say so.
Answer in Moroccan Darija if the user writes Arabic, in English if they write English. Be short: 3 sentences at most.`;

const MED = /(وجع|وجعني|كيوجع|ألم|الام|إصاب|اصاب|كسر|التهاب|دوا|أدوي|ادوي|مكمل|جرعة|جرعه|كرياتين|ستيرويد|هرمون|طبيب|دكتور|مرض|سكري|حمل|pain|hurt|injur|fractur|surgery|medicat|supplement|steroid|creatine|dose|doctor|sick|ill)/i;

export default {
  async fetch(req, env) {
    const cors = {
      "access-control-allow-origin": ALLOW_ORIGIN,
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "content-type",
      "cache-control": "no-store"
    };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST") return json({ error: "post only" }, 405, cors);

    let body;
    try { body = await req.json(); } catch (e) { return json({ error: "bad json" }, 400, cors); }
    const q = String((body && body.q) || "").slice(0, MAX_Q).trim();
    const lang = body && body.lang === "en" ? "en" : "ar";
    if (!q) return json({ error: "empty" }, 400, cors);
    if (MED.test(q)) return json({ answer: lang === "en"
      ? "That belongs to a doctor, not an app. I only cover training and the food in gymbo."
      : "هادشي خاصو طبيب، ماشي تطبيق. أنا كنهتم غير بالتدريب والماكلة اللي فـ gymbo." }, 200, cors);

    try {
      const out = await env.AI.run(MODEL, {
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: q }
        ],
        max_tokens: 220,
        temperature: 0.4
      });
      const answer = String((out && (out.response || out.result || "")) || "").trim();
      if (!answer) return json({ error: "no answer" }, 502, cors);
      return json({ answer: answer.slice(0, 900) }, 200, cors);
    } catch (e) {
      return json({ error: "upstream" }, 502, cors);
    }
  }
};

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), {
    status: status,
    headers: Object.assign({ "content-type": "application/json; charset=utf-8" }, cors)
  });
}
