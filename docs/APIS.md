# GYST: the minimum set of APIs

GYST runs with **zero keys** (on-device Clover, campus calendars, Remotive jobs, Grants.gov). Each key below switches on one more layer. Ordered by how much each one adds.

## Must have (launch)

| # | API | What it powers in GYST | Access | Cost | Env var |
|---|-----|------------------------|--------|------|---------|
| 1 | **Anthropic Claude API** | Clover chat (drafts, ideas, logging people and wins as actions), goal → luck-target breakdown in onboarding, and the quest scout (web search tool finds named people, places, events, tickets and published work emails for each quest, every card linked to its source page; web search is billed per search on top of tokens) | console.anthropic.com → API key | Pay per token. Default model `claude-opus-5-5`, effort `low`, structured JSON output | `ANTHROPIC_API_KEY` (optional `GYST_MODEL`, `GYST_AI_HOURLY`) |
| 2 | **Public iCal calendars** (libraries, museums, universities, venues) | Local events, free or paid, ranked into the deal. On-goal events become *Show up* quests; the rest become *Explore* (novelty) quests | No sign-up. Find the "iCal / Subscribe" link on LibCal (libraries), Localist (universities), WordPress "The Events Calendar" (`?ical=1`, museums) or a public Google Calendar | Free | `GYST_ICAL_FEEDS="Name\|https://…ics,…"`; users add their own in Settings → Connections |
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

## Every channel (people, events, online)

The server searches all of these at once (`server/channels.mjs`, routes `/api/find?kind=people|events|online`, `/api/lookup`, `/api/channels`). Settings → Connections shows which are on. Every result links to the public page it came from.

### People

| Channel | What it finds | Emails | Key |
|---|---|---|---|
| GitHub | Builders by skill and city, or by name for a lookup | Public profile email only | none (`GITHUB_TOKEN` raises limits and returns full profiles) |
| Bluesky | Artists, writers, founders by keyword or name | Only if listed in their bio | none |
| ORCID | Researchers and academics | The emails they made public | none |
| OpenAlex | Published authors by topic, institution, ORCID | none | none |
| Mastodon | People across the fediverse, by name or field | bio emails if listed | none (set `MASTODON_INSTANCE` to use another server) |
| Crossref | Authors of published papers, with affiliation and ORCID | none | none |
| Wikidata and Wikipedia | Notable people by name, with a one-line description | none | none |
| Stack Overflow | Developers by name, with reputation | none | none |
| Dev.to | Writers and developers, with site and GitHub | none | none |
| Open Library | Published authors and their best-known work | none | none |
| MusicBrainz | Musicians and bands by name or city | none | none (1 request a second) |
| TMDB (film people) | Directors, crew and actors by name | none | `TMDB_KEY` |
| Hacker News "Who wants to be hired" | People posting skills and contact this month | Usually yes | none |
| YouTube Data API | Creators by topic and city | Only if in the channel description | `YOUTUBE_KEY` |
| Hunter | Work email for a named person at a company domain; mailbox verification | Yes, with confidence score | `HUNTER_KEY` (free tier available) |
| Claude web search | Named people, venues and tickets on any public page; each page is re-opened and checked | Only if printed on the page | `ANTHROPIC_API_KEY` |
| LinkedIn connections (CSV export) | The user's own connections | Only for connections who allow it in the export | none |
| Your phone's address book | Contacts picked on the device: iPhone app (Contacts permission), Chrome on Android (Contact Picker). Desktop browsers don't allow this | Yes | none |
| Google, iCloud, Outlook contacts file | CSV or vCard export | Yes | none |

### Places

| Channel | What it finds | Key |
|---|---|---|
| OpenStreetMap (Nominatim to find the city, Overpass to query the map, with mirrors) | Studios, cinemas, theatres, galleries, music venues, bookshops, coworking and hacker spaces, community centres near the user, with the website, email, phone, address and hours they publish | none (be polite: one request per second, cache results) |
| Google Places / Yelp Fusion (not built yet) | Richer business listings and reviews | key needed |

### Events

| Channel | Key |
|---|---|
| Library, museum, university and venue calendars (any iCal: LibCal, Localist, WordPress, Google Calendar, Meetup group feeds, Luma calendars) | none |
| Campus Localist calendars (built in) | none |
| Ticketmaster | `TICKETMASTER_KEY` |
| SeatGeek | `SEATGEEK_CLIENT_ID` |
| PredictHQ (conferences, expos, festivals, community) | `PREDICTHQ_TOKEN` |

### Online and opportunities

| Channel | Key |
|---|---|
| Devpost hackathons and challenges | none |
| Hacker News "Who is hiring" (with direct emails) | none |
| Grants.gov | none |
| Remotive remote jobs | none |
| TMDB (films and crews) | `TMDB_TOKEN` |

### How emails are checked

Every email shown anywhere in GYST goes through `server/emailcheck.mjs`: valid format, not a throwaway or example domain, the domain has a mail server (MX lookup), and with `HUNTER_KEY` the mailbox itself is verified. Addresses that fail are removed, not shown. Emails found by web search must also appear on the cited page (`server/verify.mjs`). Clover never guesses an address from a name pattern.

### Sending

Drafts open in the user's own Gmail (web compose), Outlook on the web or mail app, from their own address, and they press send. Sending from inside GYST and spotting replies needs the Gmail API (`gmail.send` is a sensitive scope that needs Google's app verification).

### LinkedIn, honestly

LinkedIn's open API covers only the signed-in member's own name, headline, photo and email (Sign in with LinkedIn) and posting on their behalf. There is no API to read connections or search people; Sales Navigator and Talent APIs need partner approval, and scraping breaks LinkedIn's terms (Proxycurl shut down in 2025 after LinkedIn sued). GYST uses the user's own connections export, plus "search on LinkedIn" links that open the user's signed-in LinkedIn.

### Need the app's own keys (OAuth client)

Google Calendar and Gmail, Sign in with LinkedIn (`LINKEDIN_CLIENT_ID`), Instagram (Meta Graph API, business or creator accounts only), Eventbrite (user's own orders only), Meetup (GraphQL, Meetup Pro only).

## Later (after the loop is proven)

| API | Why later |
|-----|-----------|
| Supabase (auth, Postgres, cron) | Accounts and sync across web + iOS. Today everything is local-first on the device |
| PostHog | Which quests get done or skipped, to tune the ranker |
| Google Calendar API / Microsoft Graph | One-tap holds without leaving the app; needs OAuth verification |
| Gmail API (`gmail.send`) | Send from inside GYST; sensitive scope, `readonly` needs a yearly CASA audit |
| Sign in with LinkedIn (OpenID) | One-tap sign-up with name, headline, photo. Cannot read connections |
| Vimeo | "Your contact just posted something" nudges |

## Closed or not worth it

Eventbrite (public search shut down 2019), Meetup (Pro + approval), Luma (per-calendar keys only), LinkedIn connections and Instagram personal feeds (no API). GYST works around them with iCal feeds, the share sheet (share any link into GYST on iOS) and quick-add people.

## How we know people (connection data, no extra APIs)

An address book only holds a name, number and sometimes an email. GYST fills in the story without asking per contact:

| Source | What it gives | Needs |
|---|---|---|
| Email address | Workplace or school guessed from the domain (acme.com → Acme, .edu → school) | nothing |
| Calendar export (.ics) | "Met at AAFF screening, Mar 2026 · 3 events together", last-contact date | a file, read on device |
| Email export (.mbox / .eml, e.g. Google Takeout) | How often and when you wrote, last subject | a file, read on device |
| LinkedIn Connections.csv | Company, position | a file |
| One tap on a person | "How do you know them?" | one tap |
| Sort in bulk (People tab) | Tick many people, set once; same-workplace groups in one tap | optional |

Later, one Google sign-in (Gmail metadata + Calendar) would do the same live; it needs the app's OAuth keys.

## LinkedIn (honest version)

LinkedIn has no public connections or messages API; sign-in only returns your own name and email. The working route is your own data export (Settings → Data privacy → Get a copy of your data → Connections + Messages), read on the device:

- `Connections.csv` → name, company, position, profile link, "Connected on LinkedIn, Mar 2024".
- `messages.csv` → merged into the same people: "3 LinkedIn messages" and a real last-contact date.
- Upload both files together; no keys needed.

## Added in the luckmaxxing update

| Env var | What it unlocks | Cost |
|---|---|---|
| `GEMINI_API_KEY` (optional `GEMINI_MODEL`, default `gemini-3.5-flash`; `GYST_AI=gemini` to prefer it over Claude) | Clover's brain, the quest scout with Google Search grounding, Snap a flyer, and city ecosystem maps | Free tier, then paid |
| `GOOGLE_PLACES_KEY` | Studios, rental houses, run clubs and cafés with website and phone | Monthly free credit |
| `APIFY_TOKEN` (optional `APIFY_EVENTS_ACTOR`, `APIFY_FACEBOOK=off`) | Eventbrite, Meetup and Luma listings, plus public Facebook events, for your city. One token runs both scrapers. | $5 free monthly credit, then pay per event |
| `VIMEO_TOKEN` | People who just posted a short or a reel | Free |
| `TAVILY_KEY` | Niche conferences, Discords and open calls no feed lists | Free tier |
| `APOLLO_KEY` | Licensed people search with work emails | Paid |
| `PDL_KEY` | People Data Labs person search | Free tier, then paid |
| `LEGISTAR_CLIENT` (e.g. `annarbor`) | City council and civic board meetings | Free, no key |
| `REDDIT_SUB` (optional) | Your city's subreddit; defaults to the city name | Free, no key |
| arXiv | Researchers whose paper just came out | Free, no key |

Front end: a channel library (all 102 playbook channels in the 7 types, quest it or test it for 3 weeks), Channel tests on Progress (tries and conversations counted automatically from quests and wins), Snap a flyer on Today, the five-backdoors ecosystem and credit-trail guide, 3-sentence note scenarios on each person, and a rolodex CSV export in Settings.
