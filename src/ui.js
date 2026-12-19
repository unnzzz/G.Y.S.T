import { Capacitor } from "@capacitor/core";

export const esc = (t) =>
  String(t ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const reduced = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
export const native = Capacitor.isNativePlatform();

let Haptics;
if (native) import("@capacitor/haptics").then((m) => (Haptics = m.Haptics));
export function buzz(kind = "light") {
  try {
    if (Haptics) {
      if (kind === "success") Haptics.notification({ type: "SUCCESS" });
      else
        Haptics.impact({
          style:
            kind === "heavy" ? "HEAVY" : kind === "medium" ? "MEDIUM" : "LIGHT",
        });
    } else
      navigator.vibrate?.(
        kind === "success" ? [8, 40, 14] : kind === "heavy" ? 22 : 8,
      );
  } catch {}
}

// Tiny inline icon set (stroke icons, 24px grid) so the bundle stays small.
const P = {
  arrow: "M5 12h14M13 6l6 6-6 6",
  back: "M15 18l-6-6 6-6",
  close: "M6 6l12 12M18 6L6 18",
  check: "M5 12.5l4.5 4.5L19 7",
  mic: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  send: "M4 12l16-8-6 16-2.5-6.5L4 12z",
  today:
    "M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  garden:
    "M12 21v-8M12 13c0-4 3-7 7-7 0 4-3 7-7 7zM12 15c0-3-2.5-5.5-6-5.5 0 3.5 2.5 5.5 6 5.5z",
  people:
    "M12 3l1.8 3.9 4.2.5-3.1 2.9.8 4.2-3.7-2.1-3.7 2.1.8-4.2L6 7.4l4.2-.5L12 3zM5 18.5l.8 1.7 1.8.2-1.3 1.2.3 1.8L5 22.5M19 16l.6 1.3 1.4.2-1 .9.3 1.4-1.3-.7",
  board: "M4 5h7v7H4zM13 5h7v4h-7zM13 11h7v8h-7zM4 14h7v5H4z",
  progress: "M4 20h16M7 16v-5M12 16V7M17 16v-8",
  copy: "M9 9h10v10H9zM5 15V5h10",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  plus: "M12 5v14M5 12h14",
  spark:
    "M12 3l1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3zM19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z",
  refresh:
    "M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4",
  moon: "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  flame:
    "M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z",
  pin: "M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  gift: "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0",
  share: "M12 3v12M8 7l4-4 4 4M5 13v7h14v-7",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  sliders: "M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4",
  shield: "M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  download: "M12 3v12M8 11l4 4 4-4M5 20h14",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2zM10 20a2 2 0 0 0 4 0",
  edit: "M4 20h4L19 9l-4-4L4 16v4z",
  trophy:
    "M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8",
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3",
  chevron: "M9 6l6 6-6 6",
};
export const icon = (n, cls = "") =>
  `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n] || ""}"/></svg>`;

let toastT;
export function toast(text, tone = "") {
  const el = $("#toast");
  el.className = "toast show " + tone;
  el.innerHTML = text;
  clearTimeout(toastT);
  toastT = setTimeout(() => (el.className = "toast"), 2600);
}

// Bottom sheet. Returns {el, close}.
export function sheet(html, { onClose, tall = false, cls = "" } = {}) {
  const wrap = document.createElement("div");
  wrap.className = "sheetWrap";
  wrap.innerHTML = `<div class="scrim"></div><section class="sheet ${tall ? "tall" : ""} ${cls}" role="dialog" aria-modal="true"><div class="grab"></div>${html}</section>`;
  document.body.append(wrap);
  requestAnimationFrame(() => wrap.classList.add("open"));
  const close = () => {
    wrap.classList.remove("open");
    setTimeout(() => wrap.remove(), 320);
    document.removeEventListener("keydown", onKey);
    onClose?.();
  };
  const onKey = (e) => e.key === "Escape" && close();
  document.addEventListener("keydown", onKey);
  wrap.querySelector(".scrim").onclick = close;
  // swipe down to close
  const s = wrap.querySelector(".sheet");
  let y0 = null;
  s.addEventListener(
    "touchstart",
    (e) => (s.scrollTop <= 0 ? (y0 = e.touches[0].clientY) : (y0 = null)),
    { passive: true },
  );
  s.addEventListener(
    "touchmove",
    (e) => {
      if (y0 == null) return;
      const dy = e.touches[0].clientY - y0;
      if (dy > 0) s.style.transform = `translateY(${dy}px)`;
    },
    { passive: true },
  );
  s.addEventListener("touchend", (e) => {
    if (y0 == null) return;
    const dy = e.changedTouches[0].clientY - y0;
    s.style.transform = "";
    if (dy > 110) close();
    y0 = null;
  });
  wrap.querySelectorAll("[data-close]").forEach((b) => (b.onclick = close));
  return { el: s, close };
}

export function confetti(x = innerWidth / 2, y = innerHeight / 2, n = 22) {
  if (reduced()) return;
  const colors = [
    "#FFD966",
    "#FFAD87",
    "#8EDDB8",
    "#A9B8FF",
    "#D4B8FF",
    "#FF6B5B",
  ];
  for (let i = 0; i < n; i++) {
    const p = document.createElement("i");
    p.className = "dust";
    p.style.left = x + "px";
    p.style.top = y + "px";
    p.style.background = colors[i % colors.length];
    if (i % 4 === 0) p.style.borderRadius = "50%";
    document.body.append(p);
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4,
      r = 70 + Math.random() * 90;
    p.animate(
      [
        { transform: "translate(-50%,-50%) scale(.3)", opacity: 1 },
        {
          transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 40}px) rotate(${Math.random() * 360}deg) scale(1)`,
          opacity: 0,
        },
      ],
      {
        duration: 700 + Math.random() * 400,
        easing: "cubic-bezier(.16,.68,.35,1)",
      },
    ).onfinish = () => p.remove();
  }
}

// Count-up number animation.
export function countUp(el, to, ms = 600) {
  const from = Number(el.textContent) || 0;
  if (reduced() || from === to) return (el.textContent = to);
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms);
    el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function openLink(url) {
  if (!url) return;
  if (native)
    import("@capacitor/browser").then(({ Browser }) => Browser.open({ url }));
  else window.open(url, "_blank", "noopener");
}

export async function shareText(text, title = "GYST") {
  try {
    if (native) {
      const { Share } = await import("@capacitor/share");
      return await Share.share({ title, text });
    }
    if (navigator.share) return await navigator.share({ title, text });
  } catch {}
  await navigator.clipboard?.writeText(text);
  toast("Copied");
}

export function calendarLink({ title, details = "", start, end, place = "" }) {
  const s = start ? new Date(start) : new Date(Date.now() + 3600000);
  const e = end ? new Date(end) : new Date(s.getTime() + 3600000);
  const f = (d) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${f(s)}/${f(e)}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(place)}`;
}

// Opens the draft in the user's own email so it goes from their address. They always press send.
// Remembers the last choice (mail app, Gmail or Outlook on the web).
export function sendMail(to, subject, body) {
  const links = {
    app: mailLink(to, subject, body),
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to || "")}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    outlook: `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(to || "")}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
  };
  const go = (k) => {
    try {
      localStorage.setItem("gyst.mailer", k);
    } catch {}
    if (k === "app") location.href = links.app;
    else openLink(links[k]);
  };
  const { el, close } = sheet(
    `<div class="mailPick"><h2>Send with</h2><p class="sub">${to ? `To ${esc(to)}. ` : ""}The draft opens in your email, from your own address. Read it, then press send.</p>
    <div class="mpBtns">
      <button class="mpBtn" data-k="gmail"><b>Gmail</b><small>Opens in your browser</small></button>
      <button class="mpBtn" data-k="outlook"><b>Outlook</b><small>Outlook on the web</small></button>
      <button class="mpBtn" data-k="app"><b>Mail app</b><small>Apple Mail, Outlook desktop…</small></button>
    </div>
    <button class="textBtn" id="mpCopy">${icon("copy")} Copy the draft instead</button></div>`,
  );
  const last = (() => {
    try {
      return localStorage.getItem("gyst.mailer");
    } catch {
      return null;
    }
  })();
  if (last) el.querySelector(`[data-k="${last}"]`)?.classList.add("last");
  el.querySelectorAll(".mpBtn").forEach((b) => (b.onclick = () => (close(), go(b.dataset.k))));
  el.querySelector("#mpCopy").onclick = async () => {
    await navigator.clipboard?.writeText(`${subject}\n\n${body}`).catch(() => {});
    close();
    toast("Draft copied");
  };
}
export const mailLink = (to, subject, body) =>
  `mailto:${encodeURIComponent(to || "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
