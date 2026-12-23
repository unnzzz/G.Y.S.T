import { venues } from "./venues.mjs";
const channels = {
  11: "film",
  2: "work",
  19: "friends",
  21: "workshop",
  12: "health",
  24: "virtual",
  13: "lecture",
};
const campuses = {
  "calendar.mit.edu": "MIT",
  "events.stanford.edu": "Stanford",
  "events.cornell.edu": "Cornell",
  "calendar.usc.edu": "USC",
};
const campusTime = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Detroit",
  dateStyle: "short",
  timeStyle: "medium",
});
function future(events) {
  const seen = new Set();
  return events
    .sort((a, b) => a.dates.localeCompare(b.dates))
    .filter((x) => {
      if (seen.has(x.url)) return false;
      seen.add(x.url);
      return true;
    });
}
export function listings(data, key) {
  const out = [];
  const now = campusTime
    .format(new Date())
    .replaceAll("-", "")
    .replaceAll(":", "")
    .replace(" ", "T");
  for (const e of Object.values(data)) {
    if (
      !e ||
      e.time_zone !== "America/Detroit" ||
      !/^https?:\/\/events\.umich\.edu\/event\/\d+$/.test(e.permalink) ||
      !e.has_end_time ||
      !/^\d{8}T\d{6}$/.test(e.datetime_start) ||
      !/^\d{8}T\d{6}$/.test(e.datetime_end) ||
      e.datetime_start <= now ||
      e.datetime_end <= e.datetime_start ||
      e.date_start !== e.date_end
    )
      continue;
    const title = (e.combined_title || e.event_title || "")
      .replaceAll("*", "")
      .trim();
    if (!title) continue;
    const local =
      e.building_name && e.building_name !== "Off Campus Location"
        ? e.building_name
        : e.location_name || "";
    const virtual =
      !!Number(e.has_livestream) ||
      /\b(online|virtual|zoom|webinar)\b/i.test(
        local + " " + (e.room || "") + " " + title,
      );
    const venue = /^Michigan Theat(er|re)\b/i.test(local)
      ? "Michigan Theater"
      : /^State Theatre\b/i.test(local)
        ? "State Theatre"
        : local;
    const point = venues[venue];
    if (!virtual && !Array.isArray(point)) continue;
    const place = [
      local,
      e.room,
      /ann arbor/i.test(local) ? null : "Ann Arbor, MI",
    ]
      .filter(Boolean)
      .join(", ");
    out.push({
      key,
      title,
      source: "Happening @ Michigan",
      mode: virtual ? "virtual" : "local",
      point: virtual ? undefined : point,
      where: virtual ? "Virtual" : place,
      who: e.sponsors?.[0]?.group_name || "University of Michigan",
      tags: (e.tags || []).join(" ").slice(0, 270),
      dates: e.datetime_start + "/" + e.datetime_end,
      zone: e.time_zone,
      day: e.date_start,
      when:
        e.date_start +
        " · " +
        e.time_start.slice(0, 5) +
        "–" +
        e.time_end.slice(0, 5) +
        " ET",
      url: e.permalink.replace(/^http:/, "https:"),
    });
  }
  return future(out);
}
const stamp = (t) =>
  new Date(t).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
export function campusListings(data, host) {
  const out = [];
  for (const { event: e } of data.events || []) {
    if (
      !e ||
      e.status !== "live" ||
      e.private ||
      !e.localist_url?.startsWith("https://" + host + "/event/") ||
      !e.title
    )
      continue;
    const virtual = ["virtual", "hybrid"].includes(e.experience);
    const geo = e.geo || {},
      point = [+geo.latitude, +geo.longitude];
    if (
      !virtual &&
      (!point.every(Number.isFinite) ||
        !geo.latitude ||
        !geo.longitude ||
        !e.location_name)
    )
      continue;
    for (const { event_instance: t } of e.event_instances || []) {
      if (
        t.all_day ||
        !(Date.parse(t.start) > Date.now()) ||
        !(Date.parse(t.end) > Date.parse(t.start))
      )
        continue;
      out.push({
        title: e.title.trim(),
        source: campuses[host],
        mode: virtual ? "virtual" : "local",
        point: virtual ? undefined : point,
        where: virtual
          ? "Virtual"
          : [e.location_name, e.room_number, geo.street, geo.city, geo.state]
              .filter(Boolean)
              .join(", "),
        who:
          e.groups?.[0]?.name ||
          e.departments?.[0]?.name ||
          campuses[host] + " events",
        day: t.start.slice(0, 10),
        dates: stamp(t.start) + "/" + stamp(t.end),
        when:
          t.start.slice(0, 10) +
          " · " +
          t.start.slice(11, 16) +
          "–" +
          t.end.slice(11, 16) +
          " UTC" +
          t.start.slice(19),
        url: e.localist_url,
        tags: [
          ...(e.tags || []),
          ...(e.keywords || []),
          ...(e.filters?.event_subject?.map((f) => f.name) || []),
        ]
          .join(" ")
          .slice(0, 240),
      });
    }
  }
  return future(out);
}
// Some university calendars block servers (HTTP 403). That's harmless: GYST skips them and
// uses the others. Say so once per calendar, not on every refresh.
const warned = new Set();
function quiet(url, why) {
  const host = new URL(url).hostname;
  if (warned.has(host)) return;
  warned.add(host);
  console.log(`(skipping ${host} calendar: ${why}; GYST uses the other sources)`);
}
export function eventFeed(db) {
  const read = db.prepare("SELECT * FROM feed WHERE id=?"),
    write = db.prepare("INSERT OR REPLACE INTO feed VALUES (?,?,?)");
  const sources = [
    ...Object.entries(channels).map(([id, key]) => [
      300 + Number(id),
      "https://events.umich.edu/list/json?filter=alltypes:" + id,
      (r) => listings(r, key),
    ]),
    ...Object.keys(campuses).map((host, i) => [
      400 + i,
      "https://" + host + "/api/2/events?days=60&pp=100",
      (r) => campusListings(r, host),
    ]),
  ];
  async function update() {
    await Promise.all(
      sources.map(async ([id, url, normalize]) => {
        try {
          const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { "User-Agent": "GYST/1.0 (event finder)" } });
          if (r.ok) write.run(id, Date.now(), JSON.stringify(normalize(await r.json())));
          else quiet(url, `HTTP ${r.status}`);
        } catch (e) {
          quiet(url, e?.name === "TimeoutError" ? "timed out" : "unreachable");
        }
      }),
    );
  }
  if (!process.env.GYST_OFFLINE) {
    update();
    setInterval(update, 6 * 3600000).unref();
  }
  return () =>
    sources.flatMap(([id]) => {
      const entry = read.get(id);
      return entry && Date.now() - entry.retrieved < 86400000
        ? JSON.parse(entry.items)
        : [];
    });
}
