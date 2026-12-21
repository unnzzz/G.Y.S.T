// Talk instead of typing. Uses the phone or browser's own speech recognition, so the audio is
// not sent to GYST. Where it is not available the button is hidden and typing still works.
import { toast } from "./ui.js";

const Rec = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
export const canDictate = !!Rec;

// Turns `btn` into a talk toggle that fills `ta`. `onText` runs after each recognised phrase.
export function dictate(btn, ta, onText) {
  if (!Rec) return btn.remove();
  let rec = null;
  btn.setAttribute("aria-pressed", "false");
  btn.onclick = () => {
    if (rec) return rec.stop();
    rec = new Rec();
    rec.interimResults = true;
    rec.continuous = true;
    rec.lang = navigator.language || "en-US";
    const base = ta.value.trim();
    btn.classList.add("rec");
    btn.setAttribute("aria-pressed", "true");
    rec.onresult = (e) => {
      const said = [...e.results].map((x) => x[0].transcript).join(" ").replace(/\s+/g, " ").trim();
      ta.value = (base ? base + " " : "") + said;
      onText && onText(ta.value);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed")
        toast("Allow the microphone and tap Talk again.");
    };
    rec.onend = () => {
      rec = null;
      btn.classList.remove("rec");
      btn.setAttribute("aria-pressed", "false");
    };
    try {
      rec.start();
    } catch {
      rec = null;
      btn.classList.remove("rec");
    }
  };
}
