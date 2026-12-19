// Channel adapters and email checks with stubbed network (no real calls).
import assert from "node:assert/strict";
import { search, lookupPerson, channelStatus } from "./server/channels.mjs";
import { checkEmail } from "./server/emailcheck.mjs";

const dns = {
  resolveMx: async (d) => (d === "nomail.org" ? [] : [{ exchange: "mx." + d }]),
  resolve4: async () => [],
};
const R = (o) => ({ ok: true, json: async () => o });
const f = async (u) => {
  u = String(u);
  if (u.includes("api.github.com/search/users")) return R({ items: [{ login: "mayac" }] });
  if (u.includes("api.github.com/users/mayac"))
    return R({ login: "mayac", name: "Maya Chen", bio: "Editor and colorist", company: "@Halfmoon", location: "Ann Arbor, MI", html_url: "https://github.com/mayac", email: "maya@halfmoon.film", public_repos: 4, followers: 9, blog: "mayachen.com" });
  if (u.includes("bsky.app")) return R({ actors: [{ handle: "maya.bsky.social", displayName: "Maya Chen", description: "Film editor. maya [at] nomail [dot] org" }] });
  if (u.includes("orcid.org")) return R({ "expanded-result": [{ "orcid-id": "0000-0001", "given-names": "Maya", "family-names": "Chen", email: ["mchen@umich.edu"], "institution-name": ["University of Michigan"] }] });
  if (u.includes("openalex.org")) return R({ results: [{ id: "https://openalex.org/A1", display_name: "Wei Zhang", works_count: 30, last_known_institutions: [{ display_name: "MIT" }] }] });
  if (u.includes("search_by_date")) return R({ hits: [{ objectID: "99", title: "Ask HN: Who wants to be hired? (December 2026)" }] });
  if (u.includes("hn.algolia.com/api/v1/search?")) return R({ hits: [{ objectID: "100", author: "mchen", comment_text: "Location: Ann Arbor<p>Technologies: Premiere, DaVinci<p>Email: maya.c [at] halfmoon [dot] film" }] });
  if (u.includes("devpost.com")) return R({ hackathons: [{ title: "Short Film Jam", url: "https://filmjam.devpost.com/", displayed_location: { location: "Online" }, prize_amount: "$<span>5,000</span>", submission_period_dates: "Jan 5 - Feb 1, 2027" }] });
  return { ok: false, status: 404, json: async () => ({}) };
};
const opts = { dns };

const people = await search("people", { domain: "film", city: "Ann Arbor" }, f, opts);
const by = Object.fromEntries(people.report.map((r) => [r.id, r]));
assert.equal(by.github.count, 1);
assert.equal(by.youtube.off, true); // needs a key
const gh = people.items.find((p) => p.source === "GitHub");
assert.equal(gh.email, "maya@halfmoon.film");
assert.equal(gh.emailCheck.status, "mail_server");
assert.equal(gh.site, "https://mayachen.com");
const bs = people.items.find((p) => p.source === "Bluesky");
assert.equal(bs.email, null); // domain without mail server is removed
const hn = people.items.find((p) => p.source === "Hacker News");
assert.equal(hn.email, "maya.c@halfmoon.film");
assert.equal(hn.location, "Ann Arbor");

const online = await search("online", { domain: "film" }, f, opts);
assert.equal(online.items[0].title, "Short Film Jam");
assert.match(online.items[0].price, /5,000/);

const look = await lookupPerson({ name: "Maya Chen", org: "Halfmoon", where: "AAFF screening", city: "Ann Arbor", domain: "film" }, f, opts);
assert.ok(look.items.length >= 2);
assert.equal(look.items[0].name, "Maya Chen");
assert.equal(look.items[0].match, "strong");
assert.ok(!look.items.some((p) => p.name === "Wei Zhang")); // different name dropped

assert.equal((await checkEmail("x@nomail.org", opts)).status, "bad");
assert.equal((await checkEmail("jo@example.org", opts)).status, "bad");
assert.equal((await checkEmail("not an email", opts)).status, "bad");
assert.equal((await checkEmail("events@museum.org", opts)).note, "Shared inbox");
assert.ok(channelStatus().length >= 20);
console.log("channels: ok");
