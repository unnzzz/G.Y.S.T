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
  if (u.includes("hn.algolia.com/api/v1/search?")) return R({ hits: [{ objectID: "100", author: "mchen", comment_text: "Location: Ann Arbor<p>Technologies: video software, DaVinci<p>Email: maya.c [at] halfmoon [dot] film" }] });
  if (u.includes("/api/v2/search")) return R({ accounts: [{ display_name: "Maya Chen", username: "maya", acct: "maya", url: "https://mastodon.social/@maya", note: "<p>Film editor in Ann Arbor</p>", followers_count: 120, fields: [] }] });
  if (u.includes("wikidata.org")) return R({ search: [{ id: "Q1", label: "Maya Chen", description: "American film editor" }, { id: "Q2", label: "Maya Chen", description: "disambiguation page" }] });
  if (u.includes("api.stackexchange.com")) return R({ items: [{ display_name: "Maya Chen", link: "https://stackoverflow.com/users/1/maya", reputation: 1200, location: "Ann Arbor" }] });
  if (u.includes("dev.to/search")) return R({ result: [{ name: "Maya Chen", username: "mayac", website_url: "https://mayachen.com", github_username: "mayac" }] });
  if (u.includes("openlibrary.org/search/authors")) return R({ docs: [{ name: "Maya Chen", key: "OL1A", top_work: "Cutting Rooms", work_count: 3 }] });
  if (u.includes("api.crossref.org")) return R({ message: { items: [{ DOI: "10.1/x", title: ["Editing rhythm"], author: [{ given: "Maya", family: "Chen", ORCID: "https://orcid.org/0000-0001", affiliation: [{ name: "U Michigan" }] }] }] } });
  if (u.includes("musicbrainz.org")) return R({ artists: [{ id: "abc", name: "Maya Chen", type: "Person", area: { name: "Ann Arbor" }, tags: [{ name: "jazz" }] }] });
  if (u.includes("themoviedb.org")) return R({ results: [{ id: 7, name: "Maya Chen", known_for_department: "Editing", known_for: [{ title: "Rough Cut" }] }] });
  if (u.includes("nominatim")) return R([{ lat: "42.28", lon: "-83.74" }]);
  if (u.includes("overpass-api.de")) return R({ elements: [
    { type: "node", id: 1, lat: 42.28, lon: -83.74, tags: { name: "Michigan Theater", amenity: "cinema", website: "https://michtheater.org", "addr:housenumber": "603", "addr:street": "E Liberty St", "addr:city": "Ann Arbor", email: "info@michtheater.org" } },
    { type: "way", id: 2, center: { lat: 42.3, lon: -83.7 }, tags: { name: "Small Studio", studio: "video" } },
    { type: "node", id: 3, lat: 42.3, lon: -83.7, tags: { amenity: "cinema" } },
  ] });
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
assert.ok(!people.items.some((p) => p.source === "Hacker News")); // tech-only thread, skipped for film
const techPeople = await search("people", { domain: "tech", city: "Ann Arbor" }, f, opts);
const hn = techPeople.items.find((p) => p.source === "Hacker News");
assert.equal(hn.email, "maya.c@halfmoon.film");
assert.equal(hn.location, "Ann Arbor");

const online = await search("online", { domain: "film" }, f, opts);
assert.equal(online.items[0].title, "Short Film Jam");
assert.match(online.items[0].price, /5,000/);

const named = await search("people", { name: "Maya Chen", domain: "film" }, f, opts);
for (const id of ["mastodon", "wikidata", "stackoverflow", "devto", "openlibrary", "crossref", "musicbrainz"]) {
  const r = named.report.find((x) => x.id === id);
  assert.equal(r.count, 1, id + " returned " + JSON.stringify(r));
}
assert.equal(named.report.find((x) => x.id === "tmdb_people").off, true); // needs a key
assert.ok(!named.items.some((p) => p.source === "Wikidata" && /disambiguation/.test(p.role)));
const mus = await search("people", { domain: "music", city: "Ann Arbor" }, f, opts);
assert.equal(mus.report.find((x) => x.id === "musicbrainz").count, 1);
assert.equal(mus.report.find((x) => x.id === "openlibrary").count, 0); // writing only
const look = await lookupPerson({ name: "Maya Chen", org: "Halfmoon", where: "AAFF screening", city: "Ann Arbor", domain: "film" }, f, opts);
assert.ok(look.items.length >= 2);
assert.equal(look.items[0].name, "Maya Chen");
assert.equal(look.items[0].match, "strong");
assert.ok(!look.items.some((p) => p.name === "Wei Zhang")); // different name dropped

const places = await search("places", { domain: "film", city: "Ann Arbor" }, f, opts);
assert.equal(places.items.length, 2); // unnamed place dropped
assert.equal(places.items[0].name, "Michigan Theater"); // has email, ranked first
assert.equal(places.items[0].address, "603 E Liberty St, Ann Arbor");
assert.equal(places.items[0].emailCheck.note, "Shared inbox");
assert.equal(places.items[1].url, "https://www.openstreetmap.org/way/2");
assert.equal((await checkEmail("x@nomail.org", opts)).status, "bad");

assert.equal((await checkEmail("jo@example.org", opts)).status, "bad");
assert.equal((await checkEmail("not an email", opts)).status, "bad");
assert.equal((await checkEmail("events@museum.org", opts)).note, "Shared inbox");
assert.ok(channelStatus().length >= 20);
console.log("channels: ok");
