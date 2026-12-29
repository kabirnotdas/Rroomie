# Project status

**Current milestone:** switch on the real app, where strangers in Bengaluru meet, match and chat. It is built and tested on a local copy of Supabase, and stays off until the real Supabase project is connected.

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

## To switch the real app on
1. Create the Supabase project (region: Mumbai) and run `supabase/migrations/20261229000000_roomie.sql` in it
2. In Supabase's email sign-in settings, turn "Confirm email" off for the pilot
3. Put the project URL and publishable key in `src/backend/config.ts`, then push
4. Join with two test accounts on the live site and check the whole journey, then delete them

## Before inviting strangers
- Ask a lawyer to check privacy, terms and India's data protection rules (DPDP Act)
- Check reports daily: Supabase > Table Editor > `reports`. To suspend someone, set `is_suspended` to true in `profiles`.
- Add an email service, so people can confirm their email and reset a password
- Fill one or two areas first. An empty Discover page is the biggest risk to the product.

## Decisions
- The questions must not feel like a form: every answer changes the drawing of the home.
- Areas are picked from cards by name, not on a map (founder's choice).
- Website first, Android app later, from the same code (founder asked for a website, December 2026).
- The preview is hosted free on GitHub Pages at https://kabirnotdas.github.io/Rroomie/. Every push to main is checked and then deployed. The real launch needs its own hosting and domain, along with Supabase.
- SDK 58: the version Expo Go on Google Play supported in December 2026. Plan an upgrade when it moves to SDK 59 (expected early January 2027).
- Matching weights follow the blueprint. Scoring inside each category is a first guess to tune with real feedback.
- Two people must share at least one exact area. Neighbouring areas don't count, so the page suggests choosing a few.
- Two people who both already have a flat are not matched.
- Move-in date, length of stay, room type and bills are pointed out but not scored.
- Smoking and pets have no weight, but a mismatch is always listed as a difference.
- An unknown answer to someone's deal-breaker rules the pair out.
- Strangers see a chosen few answers (listed in `private.card` in the migration). Food, smoking, alcohol and guests are only shown as alike or different.
- Comparing with a friend on one device is only the preview. It disappears when the real app is on.

## Known limits
- Answers survive a refresh on the website, and are lost when the page or app closes.
- Have someone who lives in Bengaluru check the area list and group notes.
- Tested only on a local copy, not yet on Supabase itself.
- Emails aren't confirmed and there is no password reset until an email service is added.
- Someone determined can guess private answers or gender from who appears and which topics match. The privacy page says so.
- Chat checks for new messages every 4 seconds. There are no notifications.
- `questions` in the migration copies `questionnaire.ts`. If the questions change, add a new migration. `tests/backend/parity.mjs` catches differences.
- The Android app doesn't stay logged in after closing yet.
