import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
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
