import "@fontsource-variable/dm-sans";
import "./styles.css";
import { get } from "./store.js";
import { startOnboarding } from "./onboarding.js";
import { startApp } from "./app.js";

const root = document.querySelector("#root");
function boot() {
  root.innerHTML = "";
  if (!get().onboarded || location.hash === "#onboarding") {
    root.className = "obRoot";
    startOnboarding(root, () => {
      history.replaceState(null, "", "#today");
      root.classList.add("leaving");
      setTimeout(boot, 350);
    });
  } else {
    root.className = "";
    startApp(root);
  }
}
boot();

// Offline support on the web (the iOS app bundles its files already). Skipped in Vite dev.
if ("serviceWorker" in navigator && !import.meta.env.DEV && !window.Capacitor?.isNativePlatform?.())
  addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
// Tell the person when they're offline; their quests still work.
addEventListener("offline", () => document.body.classList.add("offline"));
addEventListener("online", () => document.body.classList.remove("offline"));
if (!navigator.onLine) document.body.classList.add("offline");
