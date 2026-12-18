// Approximate city centers for the current venue regions. No location leaves this device.
const cities = {
  "ann arbor": [42.2808, -83.743],
  ypsilanti: [42.2411, -83.613],
  detroit: [42.3314, -83.0458],
  saline: [42.1667, -83.7816],
  dexter: [42.3383, -83.8886],
  canton: [42.3086, -83.4822],
  dearborn: [42.3223, -83.1763],
  flint: [43.0125, -83.6875],
  lansing: [42.7335, -84.5555],
  toledo: [41.6528, -83.5379],
  chicago: [41.8781, -87.6298],
  boston: [42.36, -71.0589],
  cambridge: [42.3736, -71.1097],
  somerville: [42.3876, -71.0995],
  brookline: [42.3318, -71.1212],
  ithaca: [42.443, -76.5019],
  "new york": [40.7128, -74.006],
  nyc: [40.7128, -74.006],
  "palo alto": [37.4419, -122.143],
  stanford: [37.4275, -122.1697],
  "san jose": [37.3382, -121.8863],
  "san francisco": [37.7749, -122.4194],
  sf: [37.7749, -122.4194],
  berkeley: [37.8715, -122.273],
  oakland: [37.8044, -122.2712],
  "mountain view": [37.3861, -122.0839],
  "menlo park": [37.453, -122.1817],
  sunnyvale: [37.3688, -122.0363],
  "los angeles": [34.0522, -118.2437],
  la: [34.0522, -118.2437],
  "santa monica": [34.0195, -118.4912],
  pasadena: [34.1478, -118.1445],
  "long beach": [33.77, -118.1937],
  "san diego": [32.7157, -117.1611],
};
export const origin = (p) =>
  p.origin ||
  cities[
    String(p.city || "")
      .toLowerCase()
      .split(",")[0]
      .trim()
      .replace(/ (mi|ca|ma|ny|michigan|california|massachusetts)$/, "")
  ];
export const radius = (p) => Math.max(1, Math.min(500, Number(p.miles) || 25));
export const travelKey = (p) => [p.city, p.travel, radius(p), p.origin];
export function distance(a, b) {
  if (
    !Array.isArray(a) ||
    !Array.isArray(b) ||
    a.length !== 2 ||
    b.length !== 2 ||
    ![...a, ...b].every(Number.isFinite)
  )
    return Infinity;
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 +
    Math.cos(rad * a[0]) *
      Math.cos(rad * b[0]) *
      Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
  return 7917.52 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function travelFields(p) {
  return `<div class="travelFields"><label>Event format<select name="travel"><option value="local">In person + virtual</option><option value="online" ${p.travel === "online" ? "selected" : ""}>Virtual only</option></select></label><label>Max miles<input name="miles" required type="number" inputmode="numeric" min="1" max="500" value="${radius(p)}"></label></div>`;
}
export function wireTravel(form) {
  const sync = () => {
    form.elements.miles.disabled = form.elements.travel.value === "online";
  };
  form.elements.travel.onchange = sync;
  sync();
}
export const whenText = (x) =>
  x.start
    ? new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
      }).format(x.start)
    : x.when;
const patterns = {
  film: /\b(film(s|making|maker\w*|ing)?|movie\w*|cinema\w*|screenwriting|documentary|videography|screenplay\w*|directing)\b/i,
  work: /\b(career\w*|recruit\w*|job\w*|resume|résumé|hiring|internship\w*|interview\w*|professional network\w*)\b/i,
  creative:
    /\b(painting|author|writing|poetry|artist\w*|creativ\w*|design\w*|photograph\w*|music\w*|gallery|concert\w*|art)\b/i,
  venture:
    /\b(startup\w*|venture\w*|founder\w*|entrepreneur\w*|small business|customer discovery|pitch competition)\b/i,
  money:
    /\b(personal finance|financial (literacy|wellness|counseling|planning|health)|budgeting|savings|freelanc\w*|tax prep\w*|investing|debt)\b/i,
  health:
    /\b(fitness|movement|running|workout\w*|yoga|wellness|meditat\w*|mindful\w*|sleep|pilates|marathon\w*|walks?|exercise)\b/i,
  friends:
    /\b(social|meetup\w*|club|coffee chat|conversation group|game night|community gathering|volunteer\w*|mixers?|movie night|meet and greet|open mic|book discussion)\b/i,
  explore:
    /\b(beginners?|workshop\w*|introduct\w*|tour\w*|open house|hands-on)\b/i,
};
const words = (s) =>
  [
    ...new Set((s || "").toLowerCase().match(/[\p{L}0-9+#]{3,}/gu) || []),
  ].filter(
    (w) =>
      !/^(the|and|for|from|job|jobs|new|work|career|want|into|role|how|people|have|learn|become|find|get|looking|position|apply|need|make|more|start|better|becoming|with|toward|build|improve|time|meet|next|change|practice|first|professional|help|director|take|your|something|step|goal|explore|feedback|starting|about|that|this|experience|open|idea|big|really|skills|grow|good|search|like|class|course|project|local|life|other|thing|jobsearch|remote|entry|level|dream|full|part|application|internship|internships|intern|opening|openings)$/.test(
        w,
      ),
  );
function relevance(key, p, e) {
  if (e.shared) return e.goal === p.goal ? 20 : 0;
  const text = e.title + " " + (e.tags || "");
  if (
    /closure|business objects|brms:|closed for|research study|clinical trial|bill due|planetarium/i.test(
      text + " " + e.who,
    )
  )
    return 0;
  const match = (s, t) =>
    words(s).filter((w) =>
      t
        .toLowerCase()
        .split(/[^\p{L}0-9+#]+/u)
        .some((v) => v === w || v === w + "s"),
    ).length;
  const sector = key === "love" ? "friends" : key;
  const direct = match(p.goal, text),
    focus = match(p.focus, text);
  const relevant = patterns[sector]?.test(text) || e.key === sector;
  if (
    !relevant &&
    (!direct || !["general", "creative", "work", "health"].includes(key))
  )
    return 0;
  // A specific craft or professional specialty takes precedence over a broad category.
  if (
    ["creative", "health", "general"].includes(key) &&
    words(p.goal).length &&
    !direct &&
    !focus
  ) {
    const specialties = [
      /music|guitar|piano|song|concert|sing/i,
      /novel|author|writing|write|book|poetry|fiction/i,
      /photo/i,
      /paint|sketch|draw/i,
      /design|ux\b|ui\b/i,
      /run|marathon|jog/i,
      /sleep/i,
      /fitness|gym|exercise|movement|workout/i,
    ];
    const skill = specialties.find((r) => r.test(p.goal));
    if (!skill?.test(text)) return 0;
  }
  if (
    key === "work" &&
    words(p.goal).length &&
    !direct &&
    !/job fair|internship fair|resume|interview|career fair|professional network/i.test(
      e.title,
    )
  )
    return 0;
  return (
    5 +
    direct * 3 +
    focus * 2 +
    (key === "film" && /conversation|q&a|director|panel/i.test(e.title) ? 2 : 0)
  );
}
const prompts = {
  film: "How do you select films for this series? Could a local director submit a short or help at the next screening?",
  work: "Which skill would you look for in a first application, and what work sample would demonstrate it?",
  venture: "What did your first customer ask for before agreeing to pay?",
  money: "What’s one free resource you’d recommend for comparing my options?",
  health: "Is there a beginner-friendly version I could try this week?",
  creative: "Could you recommend a small exercise and a place to get feedback?",
};
export function matches(key, p, d, date, events) {
  const out = [],
    seen = new Set(),
    base = origin(p);
  const history = d.log.filter(
    (x) => x.goal === p.goal && x.channel === "Show up",
  );
  const recent = Object.entries(d.plans)
    .filter(([k]) => k < date)
    .sort()
    .slice(-2)
    .flatMap(([, items]) => items);
  for (const e of events) {
    if (
      !e.day ||
      e.day < date ||
      (e.start && e.start <= Date.now()) ||
      !/^https:\/\//i.test(e.url) ||
      seen.has(e.url)
    )
      continue;
    const virtual = e.mode === "virtual";
    const miles = virtual
      ? null
      : e.shared
        ? e.distanceFrom === JSON.stringify([p.city, p.origin])
          ? e.miles
          : Infinity
        : distance(base, e.point);
    if (
      !virtual &&
      (p.travel === "online" || !Number.isFinite(miles) || miles > radius(p))
    )
      continue;
    const rank = relevance(key, p, e);
    if (!rank) continue;
    seen.add(e.url);
    const when = whenText(e),
      topic = p.focus || p.goal;
    out.push({
      ...e,
      when,
      i: 1,
      event: true,
      original: e.title,
      title: "Plan for " + e.title,
      miles,
      channel: "Show up",
      label: "Open event page",
      address: virtual ? undefined : e.where,
      rank:
        rank +
        (Date.parse(e.day) - Date.parse(date) < 14 * 86400000 ? 2 : 0) +
        (4 * history.filter((x) => x.wins.length).length) /
          (history.length + 1) -
        (recent.some((x) => x.who === e.who) ? 2 : 0),
      why:
        (e.shared ? "You saved this for " : "Selected for ") +
        "“" +
        p.goal +
        "”" +
        (p.focus ? " · " + p.focus : "") +
        ". " +
        (virtual
          ? "You can join remotely."
          : "About " +
            miles.toFixed(1) +
            " miles away, within your " +
            radius(p) +
            "-mile limit."),
      steps: [
        "Open the listing from " +
          e.who +
          ". Check access, price and registration before committing.",
        virtual
          ? "Register if required. Save the calendar hold and check for the organizer’s join link."
          : "Save the time and check your route to " + e.where + ".",
        virtual
          ? "Join five minutes early. Use the question below in the chat or Q&A."
          : "Arrive ten minutes early. Ask the host the question below after the session.",
      ],
      prep:
        prompts[key] ||
        (["love", "friends"].includes(key)
          ? "When does this group meet again? Is there a way to help at the next session?"
          : "What would be a good first exercise for someone interested in " +
            topic +
            "?"),
    });
  }
  return out.sort((a, b) => b.rank - a.rank || a.day.localeCompare(b.day));
}
export function jobScore(p, a) {
  const query = words(p.goal);
  const text = (a.title + " " + (a.category || ""))
    .toLowerCase()
    .split(/[^\p{L}0-9+#]+/u);
  const hits = query.filter((w) => text.includes(w)).length;
  if (/intern/i.test(p.goal) && !/intern/i.test(a.title)) return 0;
  return query.length ? hits : 1;
}
