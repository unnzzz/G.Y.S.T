# GYST — Get Your Shit Together

GYST is a local-first web and iOS MVP. It deals three daily quests and traces later wins back to the actions that led to them.

## Web

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. The landing page is at / and the signed-in device view is at /#app after onboarding. Run `npm run build` and serve dist/ from the root of an HTTPS site.

With the dev server running on port 5173, run `npm test`. Set CHROME to your Chromium executable if it isn't /usr/bin/chromium.

## iOS

On macOS with Xcode installed, run `npm ci`, `npm run ios` and `npx cap open ios`. Choose a signing team and an available bundle identifier before installing on a device. Regenerate icons with `node icons.mjs` after changing public/logo.svg. Verify the native share sheet, links, mail, keyboard, safe areas and photo picker on-device before release.

## What's in the app

- **Today:** three cards a day (easy win, stretch, wild card) split across up to three goals, with two card swaps a day, follow-ups due, a morning moment from your vision board, the daily question and what's coming up on your radar. With a Gemini key, "Smarter deal" asks Gemini for the three cards.
- **Onboarding:** the playbook's intake questions: goal, what you've tried, where you get stuck, proof, circle, hours, budget, mobility, travel radius and cities, lane and social comfort zone. All of it feeds the scoring rule.
- **Radar:** Opportunities from every connected source, plus "Snap a flyer or paste a link" (Gemini reads flyers, screenshots and links). Channels lists all 102 channels from the playbook in its 7 types, each one a quest or a 3-week test, plus your field's hidden ecosystem. Tests runs the 3-week channel test (15–20 attempts, judged on conversations). Sources shows every connector and its status.
- **People:** your circle with statuses (to contact, sent, replied, meeting booked, met, no reply) and follow-up dates, the 3-sentence note composer with the playbook's scenarios, people search (Gemini with Google Search, Apollo, People Data Labs, Hunter), LinkedIn and Instagram export imports, Google Contacts, and the rolodex with CSV export.
- **Ledger:** seeds, wins, photo proof, a weekly luck letter and a bar per channel. **Board:** vision pins with WOOP plans; a pin is starred once wins trace back to it. **Coach:** a Gemini chat that logs people, quests, wins and opportunities from what you tell it.

## Connectors and keys

Keys go in Settings › Connect sources. They are stored in local storage on the device, sent only to their own service, and left out of exports.

| Source                                                        | Cost                          | Key                           |
| ------------------------------------------------------------- | ----------------------------- | ----------------------------- |
| Gemini (AI)                                                   | Free tier, then paid          | API key from Google AI Studio |
| OpenStreetMap places (Overpass, Nominatim)                    | Free                          | None                          |
| Library, campus and venue iCal or RSS feeds                   | Free                          | Feed URLs                     |
| City council meetings (Legistar)                              | Free                          | Your city's Legistar name     |
| Remotive jobs, Grants.gov, Hacker News, Reddit, GitHub, arXiv | Free                          | None                          |
| Ticketmaster, SeatGeek                                        | Free key                      | Consumer key, client ID       |
| PredictHQ                                                     | Paid (trial)                  | Access token                  |
| Apify (Eventbrite, Meetup, Luma, public Facebook events)      | Paid ($5 monthly free credit) | API token and actor ID        |
| Google Places                                                 | Free monthly cap, then paid   | API key                       |
| TMDB                                                          | Free key, non-commercial      | v3 API key                    |
| YouTube, Vimeo                                                | Free                          | API key, access token         |
| Tavily                                                        | Free tier                     | API key                       |
| Hunter.io, Apollo, People Data Labs                           | Free credits, then paid       | API keys                      |
| Google Contacts                                               | Free                          | OAuth web client ID           |

Some services refuse requests from web browsers (CORS). The iOS build turns on CapacitorHttp, which sends requests natively and gets around this. Eventbrite, Meetup and Luma have no free public event search, so they come through Apify or pasted links. Private Facebook groups and Instagram stories come in only as pasted links or screenshots.

## Scope and privacy

- Up to three goals. Profile, plans, people, tests, radar, chat and the ledger persist in local storage per browser or app. Clearing storage or removing the app loses this data. Export from Settings before clearing it. No account, sync, analytics, background notifications or server.
- Without a Gemini key, local templates and a scoring rule pick the cards from sector, comfort, intake answers, active channel tests, recent repetition, mood and wins. Cards are cached by local date. Review reminders appear in-app on days 3, 10 and 30, and follow-ups on the date set per person.
- GYST never sends messages, connection requests or DMs. Notes are drafted for you to send. Contact search asks only for public work routes. Love goals stay exposure-only.
- Google Calendar opens an editable event with quest details. The mail link opens a draft for review. The app counts draft openings, not confirmed sends. Users must verify recipients and sign with their real name.
- The iOS target bundles the same app via Capacitor. The native build requires macOS. No distribution certificates or store credentials are included.
