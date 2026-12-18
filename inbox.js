import { Capacitor, registerPlugin } from "@capacitor/core";
const bridge = registerPlugin("GYSTInbox");
export function splitShare(value) {
  const text = String(value || "").slice(0, 4000);
  const url =
    text.match(/https:\/\/[^\s<>"']+/i)?.[0].replace(/[.,;)]+$/, "") || "";
  const title = text.replace(url, "").trim().split("\n")[0].slice(0, 180);
  const kind =
    !url && title
      ? "pin"
      : /linkedin\.com\/in\/|instagram\.com\/(?!p\/|reel\/)|github\.com\/[^/]+\/?$/i.test(
            url,
          )
        ? "person"
        : /eventbrite|meetup.com|luma.com|lu.ma\/|\/event[s]?\//i.test(url)
          ? "event"
          : /pinterest|pin.it/i.test(url)
            ? "pin"
            : "opportunity";
  return { url, title, kind };
}
export function listenForShares(receive) {
  if (Capacitor.isNativePlatform()) {
    let pending = false;
    const collect = async () => {
      if (pending) return;
      pending = true;
      try {
        const { items } = await bridge.read();
        for (const { key, text } of items)
          if (receive(text, key)) await bridge.remove({ key });
      } catch {
        /* The share extension is available in the signed iOS build. */
      } finally {
        pending = false;
      }
    };
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) collect();
    });
    window.addEventListener("focus", collect);
    collect();
  } else if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/share-worker.js").catch(() => {});
  }
}
export function shareForm({ show, esc, kind, text, saveItem, p }) {
  const parsed = splitShare(text);
  let initial = kind || parsed.kind;
  const kinds = {
    opportunity: "Opportunity",
    event: "Event",
    person: "Profile",
    pin: "Vision pin",
  };
  const input = (label, name, value = "", type = "text", attrs = "required") =>
    `<label>${label}<input name="${name}" type="${type}" ${attrs} value="${esc(value)}"></label>`;
  show(
    "Save to GYST",
    `<p>For ${esc(p.goal)} · Review before saving.</p><label>Save as<select name="kind">${Object.entries(
      kinds,
    )
      .map(
        ([key, title]) =>
          `<option value="${key}" ${key === initial ? "selected" : ""}>${title}</option>`,
      )
      .join("")}</select></label>` +
      input(
        "Source link · HTTPS",
        "url",
        parsed.url,
        "url",
        'required pattern="https://.+" placeholder="Paste a link"',
      ) +
      input("Name or title", "title", parsed.title) +
      '<div class="importFields"></div><small role="alert"></small>',
    "Save",
    saveItem,
  );
  const form = document.querySelector("dialog form"),
    extra = form.querySelector(".importFields"),
    el = form.elements;
  const paint = () => {
    const type = el.kind.value;
    el.url.required = type !== "pin";
    el.url.placeholder = el.url.required
      ? "Paste a link"
      : "Optional for a vision pin";
    extra.innerHTML =
      type === "person"
        ? input("Role or what caught your eye", "note") +
          input("Where you met or found them", "place", "Shared profile")
        : type === "event"
          ? input("Organizer", "who") +
            input("Starts · your local time", "start", "", "datetime-local") +
            input(
              "Duration in minutes",
              "length",
              "60",
              "number",
              'required min="1" max="1440"',
            ) +
            '<label>Format<select name="mode"><option value="virtual">Virtual</option><option value="local">In person</option></select></label><div class="venueFields"></div>'
          : type === "pin"
            ? input("What would success look like?", "outcome") +
              input("What might get in the way?", "obstacle") +
              input("If it happens, I will…", "plan")
            : input(
                "Next step",
                "prep",
                "Check eligibility and save the deadline",
              ) +
              input(
                "Contact or organization · optional",
                "who",
                "",
                "text",
                "",
              );
    if (el.mode)
      el.mode.onchange = () => {
        extra.querySelector(".venueFields").innerHTML =
          el.mode.value === "local"
            ? input("Venue and address", "where") +
              input(
                "Miles from your starting point",
                "miles",
                "",
                "number",
                'min="0" step="any" required',
              )
            : "";
      };
    form.querySelector(".btn").textContent = {
      person: "Save to People",
      event: "Save to Events",
      pin: "Pin it",
      opportunity: "Add to today",
    }[type];
  };
  paint();
  el.kind.onchange = paint;
  if (!parsed.url && !kind)
    el.url.oninput = () => {
      if (!el.title.value) {
        el.kind.value = splitShare(el.url.value).kind;
        paint();
      }
    };
  form.addEventListener(
    "submit",
    (e) => {
      let problem = "";
      if (el.url.required || el.url.value)
        try {
          const u = new URL(el.url.value);
          if (u.protocol !== "https:" || u.username || u.password)
            problem = "Use a public HTTPS link without credentials.";
        } catch {
          problem = "Enter a valid HTTPS link.";
        }
      if (el.start && Date.parse(el.start.value) <= Date.now())
        problem = "Choose an upcoming date and time.";
      if (problem) {
        e.preventDefault();
        e.stopImmediatePropagation();
        form.querySelector("[role=alert]").textContent = problem;
      }
    },
    true,
  );
}
