# GYST — Get Your Shit Together

A local-first daily quest app. Clover turns ambitions into short actions and links later wins to the actions that led to them.

## Run the beta

Use Node 24 and npm. Run `npm ci`, `npm run build`, then `npm start`. Open http://localhost:3000/#onboarding to meet Clover, / for the landing page or /#app after setup. For front-end hot reload use `npm run dev`. Vite alone doesn't run the directory or AI endpoints.

- The web server serves dist/ and uses SQLite under .data/ by default. Configure PORT and GYST_DATA if needed. Keep this directory private, outside the web root, and on persistent storage. Deploy behind HTTPS and access control.
- The server requests Remotive jobs at startup and every six hours while running. It caches successful listings for up to 24 hours. GYST_OFFLINE=1 disables automatic refresh. The career view matches job titles locally. Events use the public calendars at the University of Michigan, MIT, Stanford, Cornell and USC. Refresh and cache intervals match the jobs feed. Curated festival and fellowship dates have cutoffs. Other areas use selected organizer links and labeled searches when no verified listing is available. Check provider terms and availability before release.
- The default planner, check-in parser and Ask Clover suggestions use local rules. No model key is required. To test generative advice on a trusted private server only, inject OPENAI_API_KEY and GYST_ENABLE_AI=yes in the server environment. GYST_MODEL defaults to gpt-4.1-mini. Never add secrets to the client, VITE variables or Git. The optional checkbox sends the question, goal, focus and open quest titles to the Responses API with storage disabled. An hourly server cap is a beta guardrail. Add authenticated per-user quotas before public use.
- Use BASE_URL=http://localhost:3000 for npm test, node interactions.test.mjs, node bloom.test.mjs, node onboard.test.mjs, node replay.test.mjs, node quests.test.mjs and node features.test.mjs. The feature suite uses a small test calendar by default. Use LIVE_EVENTS=1 for the live integration test when there is a matching virtual film event. Set CHROME to your Chromium executable if needed. Run node match.test.mjs against a separate clean test instance with BASE_URL, PORT and GYST_DATA set appropriately. It checks consent using two temporary profiles. The default test port for directory tests is 3100.

## How Clover works

Enter up to six goals, pick a focus, review experience, choose a priority and set a time budget. The local planner weighs the chosen focus, experience, outreach comfort, recent repetition, feedback and recorded wins. You can revisit setup from Settings. Previous actions remain in the ledger.

Clover only starts voice input on request in supported browsers. Speech recognition may use the browser's speech service. Use keyboard dictation on iOS. Check-in notes stay local. Adding a person or a follow-up is opt-in. A lighter plan only applies to the selected next day. Email drafts and calendar links require user review. No automated messages, inbox monitoring or background microphone.

## Privacy and introductions

The profile, contacts, goals and ledger use device-local storage with no cross-device synchronization. Export or delete from Settings. Clearing storage also loses the anonymous token used to manage directory membership.

People has a local introduction graph and a separate optional beta directory. Each participating adult offers and requests a skill. Only complementary skill pairs can match. The server stores a hashed device token, random ID, skills and a public professional URL for up to 30 days. URLs are returned only after both parties consent. Withdrawal prevents further retrieval but cannot recall previously shared information. Leave the directory before clearing browser data. The directory is for trusted beta use. Add verified accounts, moderation, reporting and abuse prevention before opening it publicly.

## iOS

On macOS with Xcode, use npm ci, npm run ios, then npx cap open ios. Set VITE_GYST_API to your private HTTPS server origin before building to enable remote features in Capacitor. Otherwise the app runs local features only. Choose a signing team and bundle identifier. Regenerate icons with node icons.mjs after changing public/logo.svg. Verify device dictation, sharing, photo access, mail links, safe areas and keyboard interaction before release.


## Actionable quest previews

Use /?quest=easy, /?quest=stretch or /?quest=wild to open the sample film deal without changing a profile. The sample uses an illustrative classmate. Real deals only select personal connections from saved People records. Add a role or skill, meeting place and optionally a work email or HTTPS profile. The planner matches these locally, includes introductions and avoids previously logged contacts. Group activities for Love never use the matcher. A direct work link and a credited name for a daily film question can be supplied by the user. The Neighbors’ Window also has curated credits.

Checklist progress stays on the device. Swapping an unstarted card reduces its rank for a week. A calendar button prepares a Google Calendar entry for review. A festival hold covers the published dates and is not a confirmed assignment. An undated task defaults to an editable time block an hour ahead. No automatic messages, applications or bookings. Opening an external action shares its displayed details with the selected provider.

## Events and opportunity radar

Open /?events=1 to see Events after setup. Select your ambition, city and travel preference. Today ranks new matches and Events includes listings you have already added. Campus feeds are partial and can include restricted events. Verify access, price, times and venue with the organizer. Calendar holds use the listing’s timestamps.

Filtering runs on the device. The 1–500 mile limit uses straight-line distances from a supported city center or an optional saved location rounded to three decimal places. Venue locations are approximate. Unlocated in-person listings are excluded. Hybrid sessions are treated as virtual. If there is no local coverage, try virtual events or save an event manually. For a saved in-person event, provide a distance from the current starting point. Save it again with an updated distance after changing your starting point.

## Inbox and device sharing

Paste an HTTPS link in Inbox or share text and links to an installed GYST web app on platforms supporting Web Share Target over HTTPS. The service worker handles incoming shares locally. Review each item before using it. A profile can join People, an opportunity becomes a quest, an event goes to Events and a quote or link can become a vision pin. Sharing never sends an introduction or registers for an event. Photos can be selected within Board.

The iOS Share extension writes pending items to the app group. The host reads them on launch and foreground, then acknowledges each saved item. Enable the App Groups capability for both app.gyst.luck and app.gyst.luck.share with group.app.gyst.luck. Use the same signing team on both targets. If you change identifiers, update both targets, the entitlements, the Swift group names and the Capacitor app ID together. On a signed iPhone build, share from Safari and Notes, reopen GYST, check Inbox, review or discard and reopen to check for duplicates.

## Vision board and luck experiments

Each ambition has its own board. Add a photo, quote, link or wish, describe the desired outcome and obstacle, and set an if–then plan. Flip pins to see the plan. Rearrange with drag or the move buttons. Today rotates one pin into a morning prompt. Turn a pin into a quest or link an existing quest to the board. Log a win against the completed action to add evidence to the pin.

Try one seven-day experiment in Today. Notice something unexpected, show work in progress, help a peer or take a long shot. The ledger tracks attempts separately from wins. Log a surprise to record an outside event and your response, with an optional follow-up quest. These are prompts for reflection. A linked outcome records the user’s own interpretation and cannot establish causation.

## Standalone landing page

Run `npm ci` and `node landing/build.mjs` on Node 24. Serve only the resulting `dist/landing/` at the root of a static HTTPS site. Rebuild this folder after running the separate full-app build, which clears dist. The landing entry shares the artwork and local quest planner with the beta. It excludes the service worker, contacts, private app routes, server, and runtime data. A guest can create three temporary quests and copy one without signing up. The demo stores no ambitions after reload. External links open only on visitor action.
