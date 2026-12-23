// Gemini as Clover's brain. Same contract as the Claude path in clover.mjs:
// structured JSON out, Google Search grounding for the quest scout, images for flyers.
const BASE = "https://generativelanguage.googleapis.com/v1beta/models/";
export const geminiOn = () => Boolean(process.env.GEMINI_API_KEY);
const model = () => process.env.GEMINI_MODEL || "gemini-3.5-flash";

async function call(body, ms = 90000) {
  const r = await fetch(`${BASE}${encodeURIComponent(model())}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(ms),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(j.error?.message || `Gemini ${r.status}`);
  return j;
}
const textOf = (j) => (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
const blocked = (j) => ["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST"].includes(j.candidates?.[0]?.finishReason) || j.promptFeedback?.blockReason;

// Anthropic-style messages → Gemini contents (text and base64 images).
function contents(messages) {
  return messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts:
      typeof m.content === "string"
        ? [{ text: m.content }]
        : m.content.map((b) =>
            b.type === "image" || b.type === "document"
              ? { inline_data: { mime_type: b.source.media_type, data: b.source.data } }
              : { text: b.text || "" },
          ),
  }));
}
function parse(text) {
  const m = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = (m ? m[1] : text).trim();
  return JSON.parse(raw.slice(raw.search(/[[{]/)));
}

export async function geminiStructured({ system, messages, schema, maxTokens = 2000, fast = false, timeoutMs = 90000 }) {
  const base = {
    systemInstruction: { parts: [{ text: system }] },
    contents: contents(messages),
    generationConfig: { maxOutputTokens: Math.max(maxTokens, 4000), responseMimeType: "application/json", ...(fast ? { thinkingConfig: { thinkingLevel: "low" } } : {}) },
  };
  let j;
  try {
    j = await call({ ...base, generationConfig: { ...base.generationConfig, responseJsonSchema: schema } }, timeoutMs);
  } catch (e) {
    // Older models reject some JSON Schema keywords: fall back to the schema in the instructions.
    if (fast && /thinking/i.test(e.message)) return geminiStructured({ system, messages, schema, maxTokens, timeoutMs });
    if (!/schema|Invalid JSON payload|Unknown name/i.test(e.message)) throw e;
    j = await call({
      ...base,
      systemInstruction: { parts: [{ text: `${system}\n\nReply with JSON only, matching this JSON Schema exactly:\n${JSON.stringify(schema)}` }] },
    }, timeoutMs);
  }
  if (blocked(j)) return null;
  return parse(textOf(j));
}

// Google Search grounding. Returns the notes and the real page URLs behind them.
export async function geminiSearch({ system, prompt, timeoutMs = 150000 }) {
  // Search grounding counts against the same quota; skip it while the quota is used up.
  const j = await call({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: `${prompt}\n\nFor every specific you report, write the exact https URL of the page it came from.` }] }],
    tools: [{ google_search: {} }],
  }, timeoutMs);
  if (blocked(j)) return null;
  const text = textOf(j);
  const chunks = (j.candidates?.[0]?.groundingMetadata?.groundingChunks || []).map((c) => c.web?.uri).filter(Boolean);
  const urls = new Set((text.match(/https:\/\/[^\s)\]"'<>]+/g) || []).map((u) => u.replace(/[.,;:]+$/, "")));
  // Grounding links are Google redirects: follow each one to the page it points at.
  await Promise.all(
    chunks.slice(0, 15).map(async (u) => {
      try {
        const r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(6000) });
        const to = r.headers.get("location");
        if (to && /^https:\/\//.test(to)) urls.add(to);
      } catch {}
    }),
  );
  return { text, urls: [...urls] };
}
