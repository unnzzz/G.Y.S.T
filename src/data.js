import { followNotifications } from "./followups.js";
// Live opportunities and reminders.
import { get } from "./store.js";
import { apiBase } from "./clover.js";
import { native } from "./ui.js";

let cache = null;
export async function loadOpportunities(
  { goal, domain, city } = get().profile,
) {
  const feeds = (get().profile.feeds || []).map(({ name, url }) => ({
    name,
    url,
  }));
  const key = [goal, domain, city, JSON.stringify(feeds)].join("|");
  if (cache?.key === key && Date.now() - cache.at < 3600000) return cache.items;
  const q = new URLSearchParams({
    goal: goal || "",
    domain: domain || "",
    city: city || "",
    feeds: JSON.stringify(feeds),
  });
  const r = await fetch(apiBase() + "/api/opportunities?" + q, {
    signal: AbortSignal.timeout(6000),
  });
  if (!r.ok) return [];
  const items = (await r.json()).items || [];
  cache = { key, at: Date.now(), items };
  return items;
}

// Morning deal + evening check-in reminders (iOS local notifications). Ask only when first needed.
export async function scheduleReminders() {
  if (!native) return;
  try {
    const { LocalNotifications } =
      await import("@capacitor/local-notifications");
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== "granted") return;
    const p = get().profile;
    const [h, m] = (p.deliverAt || "08:00").split(":").map(Number);
    await LocalNotifications.cancel({
      notifications: [{ id: 1 }, { id: 2 }, ...[...Array(64)].map((_, k) => ({ id: 100 + k }))],
    }).catch(() => {});
    if (p.quiet) return;
    const follow = followNotifications();
    if (follow.length) await LocalNotifications.schedule({ notifications: follow });
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 1,
          title: "Your 3 cards are in 🍀",
          body: "Easy, stretch and a spicy wild card. Prep's done.",
          schedule: { on: { hour: h, minute: m }, repeats: true },
        },
        {
          id: 2,
          title: "10-second check-in 🌙",
          body: "Done? How did it feel? Meet anyone?",
          schedule: { on: { hour: 20, minute: 30 }, repeats: true },
        },
      ],
    });
  } catch {}
}

export const clearOpportunityCache = () => (cache = null);
