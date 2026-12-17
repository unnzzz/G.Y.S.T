# GYST — Get Your Shit Together

A local-first daily quest app. Clover turns ambitions into short actions and links later wins to the actions that led to them.

## Run the beta

Use Node 24 and npm. Run `npm ci`, `npm run build`, then `npm start`. Open http://localhost:3000/#onboarding to meet Clover, / for the landing page or /#app after setup. For front-end hot reload use `npm run dev`. Vite alone doesn't run the directory or AI endpoints.

- The web server serves dist/ and uses SQLite under .data/ by default. Configure PORT and GYST_DATA if needed. Keep this directory private, outside the web root, and on persistent storage. Deploy behind HTTPS and access control.
- The server requests Remotive jobs at startup and every six hours while running. It caches successful listings for up to 24 hours. GYST_OFFLINE=1 disables automatic refresh. The career view matches job titles locally. Events and grants use external searches. Check provider terms and availability before release.
- The default planner, check-in parser and Ask Clover suggestions use local rules. No model key is required. To test generative advice on a trusted private server only, inject OPENAI_API_KEY and GYST_ENABLE_AI=yes in the server environment. GYST_MODEL defaults to gpt-4.1-mini. Never add secrets to the client, VITE variables or Git. The optional checkbox sends the question, goal, focus and open quest titles to the Responses API with storage disabled. An hourly server cap is a beta guardrail. Add authenticated per-user quotas before public use.
- Use BASE_URL=http://localhost:3000 for npm test, node interactions.test.mjs, node bloom.test.mjs and node onboard.test.mjs. Set CHROME to your Chromium executable if needed. Run node match.test.mjs against a separate clean test instance with BASE_URL, PORT and GYST_DATA set appropriately. It checks consent using two temporary profiles. The default test port for directory tests is 3100.

## How Clover works

Enter up to six goals, pick a focus, review experience, choose a priority and set a time budget. The local planner weighs the chosen focus, experience, outreach comfort, recent repetition, feedback and recorded wins. You can revisit setup from Settings. Previous actions remain in the ledger.

Clover only starts voice input on request in supported browsers. Speech recognition may use the browser's speech service. Use keyboard dictation on iOS. Check-in notes stay local. Adding a person or a follow-up is opt-in. A lighter plan only applies to the selected next day. Email drafts and calendar links require user review. No automated messages, inbox monitoring or background microphone.

## Privacy and introductions

The profile, contacts, goals and ledger use device-local storage with no cross-device synchronization. Export or delete from Settings. Clearing storage also loses the anonymous token used to manage directory membership.

People has a local introduction graph and a separate optional beta directory. Each participating adult offers and requests a skill. Only complementary skill pairs can match. The server stores a hashed device token, random ID, skills and a public professional URL for up to 30 days. URLs are returned only after both parties consent. Withdrawal prevents further retrieval but cannot recall previously shared information. Leave the directory before clearing browser data. The directory is for trusted beta use. Add verified accounts, moderation, reporting and abuse prevention before opening it publicly.

## iOS

On macOS with Xcode, use npm ci, npm run ios, then npx cap open ios. Set VITE_GYST_API to your private HTTPS server origin before building to enable remote features in Capacitor. Otherwise the app runs local features only. Choose a signing team and bundle identifier. Regenerate icons with node icons.mjs after changing public/logo.svg. Verify device dictation, sharing, photo access, mail links, safe areas and keyboard interaction before release.
