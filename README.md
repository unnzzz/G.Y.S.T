# GYST · Get Your Shit Together

A luck-maximising app. Every morning **Clover**, your luck sidekick, deals 3 quest cards (easy win, stretch, wild card) with the prep already done: a draft, a link, a calendar hold. Do one and a seed drops into your **luck garden**. When something comes back weeks later, you trace it to the seed that caused it.

Web app + iOS app (Capacitor) from one codebase. Local-first: no account, data stays on the device.

## What's in the app

| Screen | What it does |
|---|---|
| **Onboarding** | 7 taps, about 60 seconds. Name → life sectors (stickers, up to 3) → main goal (live detection) → stage → *luck map* (goal split into targets, Claude when available) → boldness slider (cosy to chaos goblin, live preview) + time per day → city + travel → **first deal**: cards shuffle in, tap to flip. XP from the first tap. |
| **Today** | Greeting, streak sun, XP/level ring, luck surface score. Morning manifestation pin. 3 rarity cards (butter common, periwinkle rare with star, lilac legendary with holographic tilt). Swap a card. Daily question → spawns a quest. Evening check-in. "Something lucky happened?" |
| **Quest detail** | Why you, why now. Tappable steps. Editable draft → copy, mail app, share, or "ask Clover to tweak". Open listing, calendar hold. Coral **Do it** → seed drop, luck dust, XP, badges, level-up. |
| **Check-in** | 3 taps: which cards, how it felt, met anyone (→ add person). |
| **Garden** | Ledger as garden beds per sector: seeds, sprouts, blooms; gold threads to wins. Channel yield bars, luck surface meter, full timeline. |
| **People** | Constellation: stars glow brighter when a tie is warm. Follow-ups due at 3, 10, 30 days with drafts. |
| **Board** | Vision board per sector: polaroids with washi tape, sway, flip to WOOP (wish, outcome, obstacle, if-then). Quest it. Evidence wall with gold "manifested" stamps. |
| **Clover** | Chat sheet from the centre tab. Claude-powered when the server has a key, on-device rules otherwise. Proposes actions (add person, log win, add quest, quiet week, change goal, pin a dream) that are applied on the device with receipts. Voice input in supported browsers. |
| **Profile** | Level, badges, goal and targets, boldness, time, city, morning deal time, theme (auto night mode), quiet week, **local calendars** (library, museum, university iCal) with free-only filter, export and delete. |
| **Weekly luck letter** | Postcard: seeds, wins, new people, best channel, next week's focus. Shareable. |

Rules from the spec are built in: one coral button per screen, colour means a kind of thing, rest days count towards streaks, no shame copy, love sector is exposure only, drafts are never sent for you.

## Run it

Node 24.

```bash
npm ci
npm run build
npm start            # http://localhost:3000
```

`npm run dev` gives hot reload for the front end (API calls need `npm start` running; set `VITE_GYST_API=http://localhost:3000`).

### Turn on the smart parts

```bash
export ANTHROPIC_API_KEY=...          # Clover on Claude (or run: ant auth login)
export TICKETMASTER_KEY=...           # ticketed events near the user
export TMDB_TOKEN=...                 # film questions and crew credits
export GYST_ICAL_FEEDS="Downtown Library|https://…/events.ics,City Museum|https://…/?ical=1"
npm start
```

Without keys everything still works: Clover uses on-device rules, events come from campus calendars and user-added iCal feeds, jobs from Remotive, grants from Grants.gov. See **[docs/APIS.md](docs/APIS.md)** for the minimum API list and costs.

Server endpoints: `/api/status`, `/api/opportunities`, `/api/clover`, `/api/breakdown`, `/api/film`, `/api/events`, `/api/jobs`, `/api/match`. Claude calls use structured JSON output, effort `low`, server-side refusal fallbacks, and an hourly cap (`GYST_AI_HOURLY`, default 200). Add authenticated per-user quotas before a public launch. User-added calendar URLs must be public https hosts; private and local addresses are refused.

## iOS

On a Mac with Xcode:

```bash
npm ci
VITE_GYST_API=https://your-gyst-server.example npm run ios   # build + cap sync
npx cap open ios
```

Pick a signing team. Enable the App Groups capability (`group.app.gyst.luck`) on both the app and the `GYSTShare` extension so links shared from Safari, Instagram or Notes land in GYST and can become a quest, a person or a pin. Native extras: haptics on taps, local notifications for the morning deal and the evening check-in.

## Tests

```bash
npm start &
BASE_URL=http://localhost:3000 SHOTS=shots node test.mjs
```

Walks the whole onboarding and every screen in Chromium, asserts the core loop (deal → do → seed → win traced → bloom), and saves screenshots. Set `CHROME=/path/to/chrome` if Playwright's browser isn't installed. `node match.test.mjs` covers the opt-in directory.

## Code map

```
src/            front end (vanilla JS + Vite)
  main.js       boot: onboarding or app
  onboarding.js the 7-tap flow
  app.js        shell, Today, quest detail, check-in, wins, Clover chat, levels
  views.js      Garden, People, Board, Profile, weekly letter
  engine.js     luck engine: sectors, goal detection, targets, quest templates, ranking, daily questions
  clover.js     Clover mascot (SVG moods) + assistant (local rules, Claude via server)
  store.js      local-first state, XP, levels, streaks, badges
  data.js       opportunities + iOS reminders
  inbox.js      iOS share-extension inbox
  styles.css    "Lucky sunrise" design system, animations, night mode
server.mjs      static server + API
server/         clover.mjs (Claude), sources.mjs (Ticketmaster, Grants.gov, Remotive, TMDB), ical.mjs (library/museum/uni calendars)
landing/        standalone marketing page (node landing/build.mjs)
ios/            Capacitor iOS project + share extension
```
