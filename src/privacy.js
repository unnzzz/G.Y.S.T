// What GYST keeps and what it sends, in plain words. Shown once during setup (with a real choice)
// and any time in Settings. App Store review requires asking before personal data goes to an AI
// provider, and people share more when they know where it goes.
import { get, set } from "./store.js";
import { icon } from "./ui.js";

export function setConsent(yes) {
  set((s) => {
    s.profile.aiConsent = !!yes;
    s.profile.aiConsentAt = Date.now();
  });
}

export function privacyHTML({ onboarding = false } = {}) {
  const on = get().profile.aiConsent !== false;
  return `<div class="privacy">
    ${onboarding ? `<h2>Before we start: your data</h2>` : `<h2>Privacy</h2>`}
    <p class="sub">The short version, no small print.</p>
    <ul class="plain">
      <li>${icon("lock")}<span><b>Stays on this phone</b>Your quests, notes, photos, people, journal and vision board. There's no GYST account and no GYST copy of them.</span></li>
      <li>${icon("spark")}<span><b>Sent to the AI to plan your quests</b>Your goals, your answers to Clover's questions, your city, and anything you add to About you. It goes to Google's Gemini through GYST's server, only to research and write your quests. GYST doesn't sell it or use it for ads.</span></li>
      <li>${icon("globe")}<span><b>Never sent anywhere</b>Your photos, your journal, your contacts and your saved people.</span></li>
      <li>${icon("mail")}<span><b>You always press send</b>Clover drafts messages. It never sends an email, DM or form for you.</span></li>
      <li>${icon("trash")}<span><b>Delete everything any time</b>Settings → Data → Delete everything. It's gone from this phone, and nothing is left on our side.</span></li>
    </ul>
    ${
      onboarding
        ? `<button type="button" class="textBtn" id="noAI">Use GYST without AI</button><p class="tiny">Without AI, Clover can't research your goal, so your quests come from public event feeds and people you add. You can turn AI on later in Settings.</p>`
        : `<div class="setRow"><span><b>Use AI to plan my quests</b><small>${on ? "On. Your goals and answers are sent to Gemini to research quests." : "Off. Nothing is sent to an AI. Quests come from public feeds and people you add."}</small></span><label class="switch"><input type="checkbox" id="aiConsentT" ${on ? "checked" : ""}><i></i></label></div>`
    }
  </div>`;
}

export function wirePrivacy(el, rerender) {
  const t = el.querySelector("#aiConsentT");
  if (t) t.onchange = () => (setConsent(get().profile.aiConsent === false), location.reload());
}
