// Niche finds that a normal web search doesn't surface: small subreddits and the posts in them,
// "looking for" posts on Bluesky and Mastodon, Are.na channels, and invite-only rooms (Discord,
// Slack, lu.ma, Partiful, Google Groups, Substack) that people link from their own pages.
// Everything here comes from public APIs that need no login. Results go into research as notes
// with their own URLs, so the AI can pick the best niche ones and cite them.
const UA = { "User-Agent": "GYST/1.0 (niche finder; contact via app)", Accept: "application/json" };
const DAY = 864e5;

async function getJSON(url, ms = 9000) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw Error(`HTTP ${r.status}`);
  return r.json();
}

// The two or three words that name the field ("watercolor painting", "cinematographer").
function terms(goal) {
  const stop = new Set("i want to be become get more make start find learn better a an the my me and or for of in on with at by more really new some good someone who is am be have".split(" "));
  const words = String(goal).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !stop.has(w));
  return [...new Set(words)].slice(0, 3);
}

// Field words to the people who'd post "looking for a …".
const ROLE = [
  [/cinemat|camera|\bdp\b/, "cinematographer"],
  [/film|direct/, "filmmaker"],
  [/edit(or|ing)/, "video editor"],
  [/\bart\b|paint|draw|illustrat/, "artist"],
  [/photo/, "photographer"],
  [/music|song|band|produc/, "musician"],
  [/writ|poet|novel/, "writer"],
  [/design|\bux\b|\bui\b/, "designer"],
  [/code|develop|engineer|software/, "developer"],
  [/act(or|ing)|theat/, "actor"],
  [/danc/, "dancer"],
];
const roleFor = (goal) => (ROLE.find(([re]) => re.test(String(goal).toLowerCase())) || [])[1] || terms(goal)[0] || "";

async function subreddits(goal, city) {
  const t = terms(goal).join(" ");
  if (!t) return [];
  const town = String(city).split(",")[0].trim();
  const qs = [t, town && `${town} ${terms(goal)[0]}`].filter(Boolean);
  const out = [];
  for (const q of qs) {
    const j = await getJSON(`https://www.reddit.com/subreddits/search.json?limit=10&q=${encodeURIComponent(q)}`).catch(() => null);
    for (const { data: s } of j?.data?.children || []) {
      // Small and active is the point: under 200k members, not quarantined, not NSFW.
      if (s.over18 || s.quarantine || !(s.subscribers > 300 && s.subscribers < 200000)) continue;
      out.push({ kind: "community", title: `r/${s.display_name}`, url: `https://www.reddit.com/r/${s.display_name}/`, text: `${s.subscribers} members. ${String(s.public_description || "").slice(0, 200)}` });
    }
  }
  return out.slice(0, 8);
}

async function redditWanted(goal, city) {
  const role = roleFor(goal);
  if (!role) return [];
  const town = String(city).split(",")[0].trim();
  const q = `"looking for" ${role}${town ? ` OR "${town}" ${role}` : ""}`;
  const j = await getJSON(`https://www.reddit.com/search.json?sort=new&t=month&limit=20&q=${encodeURIComponent(q)}`).catch(() => null);
  return (j?.data?.children || [])
    .map(({ data: p }) => p)
    .filter((p) => !p.over_18 && /looking for|seeking|need(ed)?|wanted|hiring|collab/i.test(p.title))
    .slice(0, 8)
    .map((p) => ({ kind: "wanted", title: p.title, url: `https://www.reddit.com${p.permalink}`, date: new Date(p.created_utc * 1000).toISOString().slice(0, 10), text: `Posted in r/${p.subreddit} by u/${p.author}. ${String(p.selftext || "").slice(0, 300)}` }));
}

async function blueskyWanted(goal) {
  const role = roleFor(goal);
  if (!role) return [];
  const j = await getJSON(`https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts?sort=latest&limit=25&q=${encodeURIComponent(`"looking for" ${role}`)}`).catch(() => null);
  return (j?.posts || [])
    .filter((p) => Date.now() - Date.parse(p.indexedAt) < 30 * DAY)
    .slice(0, 8)
    .map((p) => ({ kind: "wanted", title: String(p.record?.text || "").slice(0, 120), url: `https://bsky.app/profile/${p.author.handle}/post/${p.uri.split("/").pop()}`, date: String(p.indexedAt).slice(0, 10), text: `Posted by ${p.author.displayName || p.author.handle} (@${p.author.handle}): ${String(p.record?.text || "").slice(0, 300)}` }));
}

// Hashtags that niche fields actually use for calls and crews.
const TAGS = {
  artist: ["opencall", "callforartists", "artopencall"],
  filmmaker: ["filmcrew", "indiefilm", "callforentries"],
  cinematographer: ["cinematography", "filmcrew"],
  writer: ["callforsubmissions", "amwriting"],
  photographer: ["photocall", "photography"],
  musician: ["musiccollab"],
  designer: ["uxjobs", "designjobs"],
  developer: ["fedihire", "getfedihired"],
};
async function mastodonTags(goal) {
  const tags = TAGS[roleFor(goal)] || [];
  const host = process.env.MASTODON_INSTANCE || "mastodon.social";
  const out = [];
  for (const t of tags.slice(0, 2)) {
    const j = await getJSON(`https://${host}/api/v1/timelines/tag/${t}?limit=15`).catch(() => null);
    for (const p of j || []) {
      if (Date.now() - Date.parse(p.created_at) > 30 * DAY) continue;
      const text = String(p.content || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      out.push({ kind: /looking for|seeking|call for|deadline|submit|hiring/i.test(text) ? "wanted" : "feed", title: text.slice(0, 120), url: p.url, date: String(p.created_at).slice(0, 10), text: `#${t}, by ${p.account?.display_name || p.account?.acct}: ${text.slice(0, 300)}` });
    }
  }
  return out.slice(0, 10);
}

async function arena(goal) {
  const t = terms(goal).join(" ");
  if (!t) return [];
  const j = await getJSON(`https://api.are.na/v2/search/channels?per=8&q=${encodeURIComponent(t)}`).catch(() => null);
  return (j?.channels || [])
    .filter((c) => c.length >= 15 && c.status !== "private")
    .slice(0, 5)
    .map((c) => ({ kind: "feed", title: `Are.na: ${c.title}`, url: `https://www.are.na/${c.user?.slug}/${c.slug}`, text: `${c.length} blocks collected by ${c.user?.full_name || "someone"} about ${t}. Good for finding small studios, zines and people to follow.` }));
}

// Run every niche source for one goal. Never throws; returns notes for research plus their URLs.
export async function nicheFinds(goal, city = "") {
  const love = /\b(love|dating|date|partner|relationship|marry|marriage|soulmate|girlfriend|boyfriend)\b/i.test(goal);
  const runs = love ? [subreddits(goal, city)] : [subreddits(goal, city), redditWanted(goal, city), blueskyWanted(goal), mastodonTags(goal), arena(goal)];
  const items = (await Promise.allSettled(runs)).flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  return {
    items,
    note: items.length
      ? `Niche finds from public APIs (small subreddits, posts from people looking for someone, hashtag calls, Are.na channels). These are not on the first page of a web search, so prefer the good ones as niche items and cite their URLs:\n` +
        items.map((x) => `- [${x.kind}] ${x.title}${x.date ? ` (${x.date})` : ""}: ${x.text} ${x.url}`).join("\n")
      : "",
  };
}

// Search instructions that reach past the first page of Google: site-scoped queries for the
// rooms people link from their own pages.
export const NICHE_SEARCH = `Find niche things a normal search won't show, with at least 6 site-scoped searches such as:
site:discord.gg OR site:discord.com/invite <field> <city>; site:lu.ma <field> <city>; site:partiful.com <field>; site:groups.google.com <field> <city>; site:substack.com <field> <city> newsletter; site:docs.google.com/forms "open call" <field>; site:linktr.ee <field> collective <city>; site:eventbrite.com <field> <city> small; site:meetup.com <field> <city>; "<field>" zine OR collective OR "artist-run" OR "crit group" OR "open studio" <city>; "<field>" listserv OR "mailing list" <city>; alumni or guild groups for this field.
Report: small collectives, artist-run spaces, crit groups, zines taking submissions, newsletters with job or call listings, Discord and Slack communities (with the invite page their own site links), lu.ma or Partiful events, mailing lists, guilds and alumni groups, and the named person who runs each one (founder, editor, organiser, moderator, booker) with their contact page or public work email. Skip big well-known platforms and anything on the first page of an ordinary search.`;
