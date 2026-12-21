// Every email Clover shows is checked before it reaches the user.
// 1. Syntax. 2. Not a throwaway domain. 3. The domain has a mail server (MX, or A as the RFC fallback).
// 4. With HUNTER_KEY: Hunter's verifier says the mailbox is deliverable.
// Result: {email, status: "deliverable"|"mail_server"|"risky"|"bad", note}
import { resolveMx, resolve4 } from "node:dns/promises";

const RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const DISPOSABLE = new Set(
  "mailinator.com guerrillamail.com 10minutemail.com tempmail.com trashmail.com yopmail.com sharklasers.com getnada.com dispostable.com maildrop.cc".split(
    " ",
  ),
);
const ROLE = /^(info|contact|hello|admin|office|events|press|media|team|support|programming|submissions)@/i;
const cache = new Map();

// true / false, or null when DNS itself is unreachable (then nothing is marked bad by mistake).
let dnsWorks = null;
async function acceptsMail(domain, dns, fetchImpl) {
  const mxFn = dns?.resolveMx || resolveMx;
  const aFn = dns?.resolve4 || resolve4;
  if (!dns && dnsWorks === null) dnsWorks = (await resolveMx("gmail.com").catch(() => [])).length > 0;
  if (dns || dnsWorks) {
    if ((await mxFn(domain).catch(() => [])).length) return true;
    return (await aFn(domain).catch(() => [])).length > 0;
  }
  // DNS over HTTPS as a fallback for hosts without a working resolver.
  try {
    const r = await fetchImpl(`https://dns.google/resolve?type=MX&name=${encodeURIComponent(domain)}`, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    const j = await r.json();
    if (j.Status === 3) return false; // NXDOMAIN
    return (j.Answer || []).length > 0 || null;
  } catch {
    return null;
  }
}

export async function checkEmail(raw, { fetchImpl = fetch, dns } = {}) {
  const email = String(raw || "").trim().toLowerCase();
  if (!RE.test(email)) return { email, status: "bad", note: "Not a valid address" };
  const hit = cache.get(email);
  if (hit && Date.now() - hit.at < 7 * 864e5) return hit.v;
  const domain = email.split("@")[1];
  let v;
  if (DISPOSABLE.has(domain)) v = { email, status: "bad", note: "Throwaway domain" };
  else if (/\.(example|test|invalid|localhost)$|(^|\.)example\.(org|com|net)$/.test(domain))
    v = { email, status: "bad", note: "Example domain" };
  else {
    const ok = await acceptsMail(domain, dns, fetchImpl);
    if (ok === null) v = { email, status: "unchecked", note: "Mail server not checked" };
    else if (!ok) v = { email, status: "bad", note: "Domain doesn't accept mail" };
    else v = { email, status: "mail_server", note: ROLE.test(email) ? "Shared inbox" : "Mail server checked" };
    const key = process.env.HUNTER_KEY;
    if (ok && key) {
      try {
        const u = new URL("https://api.hunter.io/v2/email-verifier");
        u.search = new URLSearchParams({ email, api_key: key });
        const r = await fetchImpl(u, { signal: AbortSignal.timeout(12000) });
        const d = r.ok ? (await r.json()).data : null;
        if (d?.status === "valid") v = { email, status: "deliverable", note: "Mailbox confirmed" };
        else if (d?.status === "invalid") v = { email, status: "bad", note: "Mailbox doesn't exist" };
        else if (d?.status) v = { email, status: "risky", note: "Can't confirm the mailbox (catch-all)" };
      } catch {}
    }
  }
  cache.set(email, { at: Date.now(), v });
  return v;
}

// Checks a list of cards in place: keeps good emails with their status, removes bad ones.
export async function checkEmails(items, key = "email", opts) {
  await Promise.all(
    items.map(async (x) => {
      if (!x[key]) return;
      const c = await checkEmail(x[key], opts);
      if (c.status === "bad") x[key] = null;
      else x.emailCheck = { status: c.status, note: c.note };
    }),
  );
  return items;
}

// Also reads the common "name [at] site [dot] org" spelling.
export const emailsIn = (text = "") =>
  [...new Set((String(text)
    .replace(/&#x40;|&#64;/g, "@")
    .replace(/\s*[\[(<{]\s*at\s*[\])>}]\s*/gi, "@")
    .replace(/\s*[\[(<{]\s*dot\s*[\])>}]\s*/gi, ".")
    .match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).map((e) => e.toLowerCase()))]
    .filter((e) => !/\.(png|jpg|gif|webp)$/.test(e));
