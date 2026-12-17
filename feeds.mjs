const channels = {
  11: "film",
  2: "work",
  19: "friends",
  21: "creative",
  12: "health",
};
export function listings(data, key) {
  const seen = new Set(),
    out = [];
  for (const e of Object.values(data)) {
    if (
      !e ||
      e.time_zone !== "America/Detroit" ||
      !/^https?:\/\/events\.umich\.edu\/event\/\d+$/.test(e.permalink) ||
      !e.building_name ||
      /online|off campus|virtual|zoom|dearborn|flint/i.test(
        e.building_name + " " + e.event_title,
      ) ||
      !e.sponsors?.[0]?.group_name ||
      !e.has_end_time
    )
      continue;
    const title = e.combined_title || e.event_title;
    if (
      !title ||
      seen.has(title) ||
      !/^\d{8}T\d{6}$/.test(e.datetime_start) ||
      !/^\d{8}T\d{6}$/.test(e.datetime_end) ||
      e.datetime_end <= e.datetime_start ||
      e.date_start !== e.date_end
    )
      continue;
    if (e.date_start <= new Date().toISOString().slice(0, 10)) continue;
    seen.add(title);
    out.push({
      key,
      title: title.replaceAll("*", ""),
      where: [e.building_name, e.room, "Ann Arbor, MI"]
        .filter(Boolean)
        .join(", "),
      who: e.sponsors[0].group_name,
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
  return out.slice(0, 30);
}
export function eventFeed(db) {
  const read = db.prepare("SELECT * FROM feed WHERE id=?"),
    write = db.prepare("INSERT OR REPLACE INTO feed VALUES (?,?,?)");
  async function update() {
    for (const [id, key] of Object.entries(channels)) {
      try {
        const r = await fetch(
          "https://events.umich.edu/list/json?filter=alltypes:" + id,
          { signal: AbortSignal.timeout(12000) },
        );
        if (!r.ok) continue;
        write.run(
          100 + Number(id),
          Date.now(),
          JSON.stringify(listings(await r.json(), key)),
        );
      } catch {
        console.warn("Event feed unavailable", key);
      }
    }
  }
  if (!process.env.GYST_OFFLINE) {
    update();
    setInterval(update, 6 * 3600000).unref();
  }
  return () =>
    Object.keys(channels).flatMap((id) => {
      const entry = read.get(100 + Number(id));
      return entry && Date.now() - entry.retrieved < 86400000
        ? JSON.parse(entry.items)
        : [];
    });
}
