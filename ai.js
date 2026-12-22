// Gemini, called from the device with the user's own key from Settings.
const base = "https://generativelanguage.googleapis.com/v1beta/models/";
export const hasAI = (keys) => !!(keys.gemini || "").trim();
const toBase64 = (file) =>
  new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1]);
    r.onerror = no;
    r.readAsDataURL(file);
  });
// ask(keys, prompt, { search, url, image, json }) → { text, data, sources }
export async function ask(keys, prompt, o = {}) {
  if (!hasAI(keys))
    throw new Error("Add your Gemini key in Settings to use this.");
  const parts = [{ text: prompt }];
  if (o.image)
    parts.push({
      inline_data: {
        mime_type: o.image.type || "image/jpeg",
        data: await toBase64(o.image),
      },
    });
  const tools = [];
  if (o.search) tools.push({ google_search: {} });
  if (o.url) tools.push({ url_context: {} });
  const body = { contents: [{ role: "user", parts }] };
  if (tools.length) body.tools = tools;
  else if (o.json)
    body.generationConfig = { responseMimeType: "application/json" };
  const model = (keys.geminiModel || "gemini-3.5-flash").trim();
  const r = await fetch(base + encodeURIComponent(model) + ":generateContent", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": keys.gemini.trim(),
    },
    body: JSON.stringify(body),
  });
  const res = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(res.error?.message || "Gemini error " + r.status);
  const cand = res.candidates?.[0];
  const text = (cand?.content?.parts || []).map((p) => p.text || "").join("");
  const sources = (cand?.groundingMetadata?.groundingChunks || [])
    .map((c) => c.web)
    .filter((w) => w && /^https:\/\//.test(w.uri))
    .map((w) => ({ title: w.title || w.uri, url: w.uri }));
  let data;
  if (o.json) {
    const m = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
    const raw = m[1].slice(m[1].search(/[[{]/));
    try {
      data = JSON.parse(raw);
    } catch {
      try {
        data = JSON.parse(
          raw.slice(
            0,
            raw.lastIndexOf(raw.trim().startsWith("[") ? "]" : "}") + 1,
          ),
        );
      } catch {
        throw new Error("Gemini’s answer couldn’t be read. Try again.");
      }
    }
  }
  return { text, data, sources };
}
