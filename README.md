# GYST — Get Your Shit Together

GYST is a local-first web and iOS MVP. It deals three daily quests and traces later wins back to the actions that led to them.

## Web

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. The landing page is at / and the signed-in device view is at /#app after onboarding. Run `npm run build` and serve dist/ from the root of an HTTPS site.

With the dev server running on port 5173, run `npm test`. Set CHROME to your Chromium executable if it isn't /usr/bin/chromium.

## iOS

On macOS with Xcode installed, run `npm ci`, `npm run ios` and `npx cap open ios`. Choose a signing team and an available bundle identifier before installing on a device. Regenerate icons with `node icons.mjs` after changing public/logo.svg. Verify the native share sheet, links, mail, keyboard, safe areas and photo picker on-device before release.

## Scope and privacy

- One active goal. Editable targets, daily questions, check-ins, manual contacts, photo plans and the ledger persist in local storage per browser or app. Clearing storage or removing the app loses this data. Export from Settings before clearing it. No account, sync, analytics, background notifications or server.
- Local templates and a scoring rule use sector, comfort, recent repetition, mood and wins. Cards are cached by local date. No model keys required. Review reminders appear in-app on days 3, 10 and 30.
- Remotive is the sole live data API. Jobs load on demand and can be added to the deal. Availability and listing terms need checking before production. Events and open calls use external search links or manual entries. There is no verified local feed, inbox access, social import or automatic outreach.
- Google Calendar opens an editable event with quest details. The mail link opens a draft for review. The app counts draft openings, not confirmed sends. Users must verify recipients and sign with their real name.
- The iOS target bundles the same app via Capacitor. The native build requires macOS. No distribution certificates or store credentials are included.

## Network graph

Open People to see an example before adding contacts. Each contact can be a direct connection or have one introducer. Select a node to edit it. Links are entered manually and saved locally.
