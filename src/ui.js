import { Capacitor } from "@capacitor/core";
import { icon, noEmoji } from "./icons.js";

export const esc = (t) =>
  noEmoji(t)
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

export { icon, glyph, noEmoji, ICON_NAMES } from "./icons.js";

let toastT;
export function toast(text, tone = "") {
  const el = $("#toast");
  el.className = "toast show " + tone;
  el.innerHTML = noEmoji(text);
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
