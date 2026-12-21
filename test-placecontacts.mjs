// Unit checks for "contacts for this place" (no network).
import assert from "node:assert/strict";
import { contactsFromHtml, placeContacts } from "./server/placecontacts.mjs";

const home = `<html><body><nav><a href="/about">About</a><a href="/contact-us">Contact</a><a href="https://other.org/team">Partner</a></nav>
<p>Questions? <a href="mailto:info@michtheater.org">info@michtheater.org</a></p></body></html>`;
const about = `<html><body><h2>Staff</h2>
<p>Jordan Lee, Programming Director &mdash; jordan [at] michtheater [dot] org</p>
<p><a href="mailto:sam@michtheater.org">Sam Ray</a></p>
<p>Press: press@michtheater.org</p>
<img src="logo@2x.png"><p>sentry@wixpress.com</p></body></html>`;
const res = contactsFromHtml(about, "https://michtheater.org/about");
const by = Object.fromEntries(res.map((r) => [r.email, r]));
assert.equal(by["jordan@michtheater.org"].name, "Jordan Lee");
assert.equal(by["jordan@michtheater.org"].role, "Programming Director");
assert.equal(by["sam@michtheater.org"].name, "Sam Ray");
assert.equal(by["press@michtheater.org"].name, "");
assert.equal(by["press@michtheater.org"].shared, true);
assert.ok(!by["sentry@wixpress.com"], "noise domains dropped");

const pages = { "https://michtheater.org/": home, "https://michtheater.org/about": about, "https://michtheater.org/contact-us": null };
const fetchImpl = async (u) => {
  const href = String(u.href || u);
  const html = pages[href];
  if (html == null) return { ok: false, status: 404, url: href, headers: new Headers(), text: async () => "" };
  return { ok: true, url: href, headers: new Headers({ "content-type": "text/html" }), text: async () => html };
};
const dns = { resolveMx: async () => [{ exchange: "mx" }], resolve4: async () => [] };
const out = await placeContacts("https://michtheater.org/", { fetchImpl, emailOpts: { dns, fetchImpl }, safe: async (u) => new URL(u) });
assert.ok(out.pages.length >= 2, "follows the About link on the same site only");
assert.ok(!out.pages.some((p) => p.includes("other.org")));
assert.ok(out.items.find((i) => i.email === "jordan@michtheater.org")?.emailCheck, "emails are checked");
assert.equal(out.items[0].name !== "", true, "named people first");
const bad = await placeContacts("127.0.0.1", { fetchImpl });
assert.ok(bad.error && !bad.items.length, "private addresses refused");
console.log("placecontacts ok");
