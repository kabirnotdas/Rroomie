# Project status

**Current milestone:** the real app is live. Next, a small pilot in one or two areas.

## Built (web page tested in a browser; Android version bundles but is not yet confirmed on a real phone)
- Welcome Screen and navigation (Expo Router)
- Questionnaire as a house: 34 answers fill six rooms, using sliders, tiles and neighbourhood cards
- Each person gets a home name (such as The Midnight Host), just for fun
- 43 Bengaluru areas in 8 groups, with hints for newcomers
- Matching engine with 20 automated tests
- Two people can compare answers on one device and see a score with reasons

- Accounts, profiles, Discover (like or pass), mutual matches, text chat, unmatch, block, report, pause and delete
- The database scores people itself, so full answers never reach other users. 6,000 random pairs gave the same result as the TypeScript engine.
- 14 privacy and safety tests run against the database as several real users

## Switched on (29 December 2026)
- Supabase project "Roomie" (free plan, Mumbai, the closest region to Bengaluru)
- "Confirm email" is off for the pilot
- All 14 privacy tests and the full two-person journey passed on the real database. Test accounts were deleted.

## Before inviting strangers
- Ask a lawyer to check privacy, terms and India's data protection rules (DPDP Act)
- Check reports daily: Profile > Reports, in the app. It shows the profile and their chat, and can suspend or restore someone. A suspended person could still join again with a new email.
- Add an email service, so people can confirm their email and reset a password
- Fill one or two areas first. An empty Discover page is the biggest risk to the product.

## Next
- Paid pass, only once people regularly match. Idea: one-time 30 days, about ₹199. Matching, chat and safety stay free.

## Switching on email (built and tested locally, waiting for Roomie's Gmail account)
1. Supabase > Authentication > SMTP: smtp.gmail.com, port 465, Roomie's Gmail address and app password
2. Email templates "Magic link" and "Confirm sign up": show `{{ .Token }}`
3. Secrets GMAIL_ADDRESS and GMAIL_APP_PASSWORD for the `alerts` function, then a schedule that calls it with the key in `private.alert_key`
4. Set `canEmail` to true in `src/backend/config.ts`. Then remove the password screens and turn "Confirm email" back on.

## Decisions
- Distance is optional, mutual and rounded: places are moved to a 2 km grid before they are saved. Exact distances would let a stranger work out where someone lives. This replaces the blueprint's "no GPS" rule (founder's request, December 2026).
- People log in with a code from their email instead of a password, once email works.
- Everyone needs at least 2 photos of themselves; profiles without them stay hidden (founder's choice, December 2026).
- "Photos checked" means a person on the team compared a live selfie, in a random pose, with the photos. It is optional, isn't an ID check, and uses no face-recognition software. The selfie is deleted after the decision.
- To let someone check selfies, add their user id to `private.admins` in Supabase. They then see "Check selfies" in My profile.
- First area to fill: HSR Layout.
- Look: Bumble-style. Black, white and marigold, Schibsted Grotesk, full-screen photos, round Pass and Like buttons, one question per screen (founder's request, December 2026). Colours live in `src/theme/palettes.ts`.
- An empty Discover page says Roomie is new and offers an invite. Never use fake profiles.
- The questions must not feel like a form: every answer changes the drawing of the home.
- Areas are picked from cards by name, not on a map (founder's choice).
- Website first, Android app later, from the same code (founder asked for a website, December 2026).
- The preview is hosted free on GitHub Pages at https://kabirnotdas.github.io/Rroomie/. Every push to main is checked and then deployed. The real launch needs its own hosting and domain, along with Supabase.
- SDK 58: the version Expo Go on Google Play supported in December 2026. Plan an upgrade when it moves to SDK 59 (expected early January 2027).
- Matching weights follow the blueprint. Scoring inside each category is a first guess to tune with real feedback.
- People who picked the same area come first, then everyone else who fits, marked "Different area" (founder's request). Rent, deal-breakers and gender choices still rule people out.
- Two people who both already have a flat are not matched.
- Move-in date, length of stay, room type and bills are pointed out but not scored.
- Smoking and pets have no weight, but a mismatch is always listed as a difference.
- An unknown answer to someone's deal-breaker rules the pair out.
- Strangers see a chosen few answers (listed in `private.card` in the migration). Food, smoking, alcohol and guests are only shown as alike or different.
- Comparing with a friend on one device is only the preview. It disappears when the real app is on.

## Known limits
- Answers survive a refresh on the website, and are lost when the page or app closes.
- Have someone who lives in Bengaluru check the area list and group notes.
- Photos can only be added on the website, not yet in the Android app.
- Free Supabase projects pause after about a week without use. Open the Supabase dashboard to restore it.
- Emails aren't confirmed and there is no password reset until an email service is added.
- Someone determined can guess private answers or gender from who appears and which topics match. The privacy page says so.
- Chat checks for new messages every 4 seconds. There are no notifications.
- `questions` in the migration copies `questionnaire.ts`. If the questions change, add a new migration. `tests/backend/parity.mjs` catches differences.
- The Android app doesn't stay logged in after closing yet.
