// Unit checks for the source-page verifier (no network).
import assert from "node:assert/strict";
import { verifyScout, pageText, hasDate } from "./server/verify.mjs";

const page = pageText(`<html><body><h1>Staff</h1>
<p>Jordan Lee, Programming Director &mdash; jordan [at] aafilmfest [dot] org</p>
<p>Local Shorts Night &middot; Friday, January 9 &middot; Michigan Theater, 603 E Liberty St &middot; Free</p>
<script>var x="Made Up Person"</script></body></html>`);
const pages = { "https://a.org/staff": page, "https://a.org/down": null };
const res = await verifyScout(
  {
    people: [
      { name: "Jordan Lee", role: "Programming Director", email: "jordan@aafilmfest.org", sourceUrl: "https://a.org/staff" },
      { name: "Made Up Person", email: "x@y.org", sourceUrl: "https://a.org/staff" },
      { name: "Sam Ray", email: "sam@z.org", sourceUrl: "https://a.org/down" },
    ],
    places: [{ name: "Michigan Theater", address: "603 E Liberty St", sourceUrl: "https://a.org/staff" }],
    events: [
      { title: "Local Shorts Night", date: "2027-01-09", venue: "Michigan Theater", price: "Free", sourceUrl: "https://a.org/staff" },
      { title: "Local Shorts Night", date: "2027-01-16", sourceUrl: "https://a.org/staff" },
      { title: "Animation Marathon", date: "2027-01-09", sourceUrl: "https://a.org/staff" },
    ],
    steps: [],
    draft: { to: "Made Up Person", subject: "s", body: "b" },
  },
  async (u) => pages[u],
  { dns: { resolveMx: async () => [{ exchange: "mx" }], resolve4: async () => [] } },
);
assert.deepEqual(res.people.map((p) => p.name), ["Jordan Lee", "Sam Ray"]);
assert.equal(res.people[0].verified, "a.org");
assert.equal(res.people[0].email, "jordan@aafilmfest.org"); // obfuscated email matched
assert.ok(res.people[0].checked.includes("email"));
assert.equal(res.people[0].emailCheck.status, "mail_server");
assert.equal(res.people[1].verified, false);
assert.equal(res.people[1].email, null); // unchecked email removed
assert.equal(res.places[0].verified, "a.org");
assert.ok(res.places[0].checked.includes("address"));
assert.equal(res.events.length, 1); // wrong date and missing title dropped
assert.deepEqual(res.events[0].checked, ["title", "date", "venue", "price"]);
assert.equal(res.draft, null); // draft to a dropped person removed
assert.ok(hasDate("on jan 9, 2027", "2027-01-09"));
assert.ok(!hasDate("on jan 19", "2027-01-09"));
console.log("verify: ok");
