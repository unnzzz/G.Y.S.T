// iOS Share extension → GYST. Items shared from Safari, Notes, Instagram etc. land in the App Group;
// on launch/resume we show each one and let the user decide what it becomes. Nothing is sent anywhere.
import { Capacitor, registerPlugin } from "@capacitor/core";
import { set, today } from "./store.js";
import { questFromText } from "./engine.js";
import { apply } from "./clover.js";
import { sheet, esc, icon, $, toast, buzz } from "./ui.js";

const bridge = registerPlugin("GYSTInbox");
let busy = false;

export function listenForShares(onChange) {
  if (!Capacitor.isNativePlatform()) return;
  const check = async () => {
    if (busy) return;
    busy = true;
    try {
      const { items = [] } = await bridge.read();
      for (const it of items) await review(it, onChange);
    } catch {}
    busy = false;
  };
  check();
  document.addEventListener(
    "visibilitychange",
    () => document.visibilityState === "visible" && check(),
  );
}

function review({ key, text }, onChange) {
  return new Promise((resolve) => {
    const raw = String(text || "").slice(0, 4000);
    const url = (raw.match(/https:\/\/[^\s<>"]+/) || [""])[0];
    const note = raw.replace(url, "").trim();
    const isProfile =
      /linkedin\.com\/in\/|instagram\.com\/|vimeo\.com\/|x\.com\/|twitter\.com\//i.test(
        url,
      );
    const done = async (msg) => {
      await bridge.remove({ key }).catch(() => {});
      if (msg) (toast(msg, "good"), buzz("success"));
      close();
      onChange?.();
      resolve();
    };
    const { el, close } =
      sheet(`<div class="formSheet"><p class="eyebrow">${icon("share")} Shared to GYST</p><h2>What should this <em>become?</em></h2>
      <div class="whyBox"><p>${esc(note || url)}</p>${url && note ? `<small class="tiny">${esc(url)}</small>` : ""}</div>
      <div class="ciOpts">
        <button class="ciOpt" data-a="quest">${icon("cards")} Make it today's quest</button>
        ${isProfile ? `<button class="ciOpt" data-a="person">${icon("people")} Add this person</button>` : ""}
        <button class="ciOpt" data-a="pin">${icon("board")} Pin to my vision board</button>
        <button class="ciOpt" data-a="drop">${icon("trash")} Discard</button>
      </div></div>`);
    el.querySelectorAll("[data-a]").forEach(
      (b) =>
        (b.onclick = () => {
          const a = b.dataset.a;
          if (a === "drop") return done();
          if (a === "quest") {
            const q = questFromText(
              note ? note.slice(0, 90) : "Act on the link you saved",
              "explore",
            );
            q.link = url || null;
            q.why = "You saved this from another app. Future you says thanks.";
            set((s) => {
              s.quests[q.id] = q;
              (s.deals[today()] ||= []).push(q.id);
            });
            return done("Added to today's deal");
          }
          if (a === "person") {
            const name = (
              note.split("\n")[0] ||
              url.split("/").filter(Boolean).pop() ||
              "New contact"
            ).slice(0, 60);
            return done(apply({ type: "add_person", name, link: url }));
          }
          if (a === "pin")
            return done(
              apply({ type: "add_pin", wish: (note || url).slice(0, 120) }),
            );
        }),
    );
  });
}
