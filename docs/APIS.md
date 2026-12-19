# GYST: the minimum set of APIs

GYST runs with **zero keys** (on-device Clover, campus calendars, Remotive jobs, Grants.gov). Each key below switches on one more layer. Ordered by how much each one adds.

## Must have (launch)

| # | API | What it powers in GYST | Access | Cost | Env var |
|---|-----|------------------------|--------|------|---------|
| 1 | **Anthropic Claude API** | Clover chat (drafts, ideas, logging people and wins as actions), goal → luck-target breakdown in onboarding, and the quest scout (web search tool finds named people, places, events, tickets and published work emails for each quest, every card linked to its source page; web search is billed per search on top of tokens) | console.anthropic.com → API key | Pay per token. Default model `claude-opus-5-5`, effort `low`, structured JSON output | `ANTHROPIC_API_KEY` (optional `GYST_MODEL`, `GYST_AI_HOURLY`) |
| 2 | **Public iCal calendars** (libraries, museums, universities, venues) | Local events, free or paid, ranked into the deal. On-goal events become *Show up* quests; the rest become *Explore* (novelty) quests | No sign-up. Find the "iCal / Subscribe" link on LibCal (libraries), Localist (universities), WordPress "The Events Calendar" (`?ical=1`, museums) or a public Google Calendar | Free | `GYST_ICAL_FEEDS="Name\|https://…ics,…"`; users add their own in Profile → Local calendars |
| 3 | **Ticketmaster Discovery API** | Ticketed concerts, theatre, screenings, festivals near the user | developer.ticketmaster.com, key issued at once | Free, 5,000 calls/day | `TICKETMASTER_KEY` |
| 4 | **Grants.gov search2** | Grants and fellowships for creative, founder and money goals (wild-card *Apply* quests) | No sign-up, POST `api.grants.gov/v1/api/search2` | Free | none |
| 5 | **Apple Push / Local Notifications** | Morning deal and 8:30 pm check-in reminders on iOS | Apple Developer Program (needed for the App Store anyway) | $99/yr | none (local notifications via Capacitor) |

## Already wired, no key

- **Campus calendars** (Michigan, MIT, Stanford, Cornell, USC Localist APIs) via `feeds.mjs`.
- **Remotive** remote jobs for career, tech, design and writing goals.
- **Google Calendar template links** for holds (no OAuth needed).
- **mailto: / iOS share sheet** for drafts. The user always presses send, so no Gmail scopes or Google verification.

## Nice to have (domain-specific)

| API | Adds | Access | Env var |
|-----|------|--------|---------|
| **TMDB** | Film daily questions: "what did you watch?" → crew credits → "tell them why" quest. `/api/film?q=` | themoviedb.org developer key (free non-commercial; commercial needs TMDB terms). Credit TMDB in About | `TMDB_TOKEN` |

## Networks

Working now, no keys: LinkedIn connections (the user's own Connections.csv data export), Google/iPhone/Outlook contacts (.csv or .vcf), GitHub (public REST API), library/museum/university calendars (.ics), a work link. All stay on the device.

Need the app's own keys (OAuth client) before they can switch on: Google Calendar and Gmail (Google Cloud OAuth, sensitive scopes need Google verification), LinkedIn sign-in (OpenID Connect gives name, email and photo only; connections need the data export above), Instagram (Meta Graph API, business or creator accounts only), Eventbrite (OAuth token for the user's own orders), Meetup (GraphQL API, Meetup Pro).

## Later (after the loop is proven)

| API | Why later |
|-----|-----------|
| Supabase (auth, Postgres, cron) | Accounts and sync across web + iOS. Today everything is local-first on the device |
| PostHog | Which quests get done or skipped, to tune the ranker |
| PredictHQ | One feed for many local event types; paid after a 14-day trial |
| Google Calendar API / Microsoft Graph | One-tap holds without leaving the app; needs OAuth verification |
| Gmail API (`gmail.send`) | Send from inside GYST; sensitive scope, `readonly` needs a yearly CASA audit |
| Hunter.io | Verified public work emails for curated contacts; 50 free credits/month |
| Sign in with LinkedIn (OpenID) | One-tap sign-up with name, headline, photo. Cannot read connections |
| YouTube Data / Vimeo | "Your contact just posted something" nudges |

## Closed or not worth it

Eventbrite (public search shut down 2019), Meetup (Pro + approval), Luma (per-calendar keys only), LinkedIn connections and Instagram personal feeds (no API). GYST works around them with iCal feeds, the share sheet (share any link into GYST on iOS) and quick-add people.
