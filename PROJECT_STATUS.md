# Project status

**Current milestone:** website preview shared with the first 5 pairs of testers.

## Built (web page tested in a browser; Android version bundles but is not yet confirmed on a real phone)
- Welcome Screen and navigation (Expo Router)
- Questionnaire as a house: 34 answers fill six rooms, using sliders, tiles and neighbourhood cards
- Each person gets a home name (such as The Midnight Host), just for fun
- 43 Bengaluru areas in 8 groups, with hints for newcomers
- Matching engine with 20 automated tests
- Two people can compare answers on one device and see a score with reasons

## Founder's tasks
1. Open the web page, try it, and share it
2. Try it with 5 pairs of people; for each, note the score and whether it felt right
3. List any question that confused someone or was missing

## Next
- Supabase accounts and profiles, with Row Level Security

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
- The result shows both people's actual answers. That suits two friends on one device; decide what strangers may see before Discover is built.

## Known limits
- Answers survive a refresh on the website, and are lost when the page or app closes.
- Have someone who lives in Bengaluru check the area list and group notes.
- Not asked yet: name, age, job, gender preferences. They belong with accounts.
- `canBeShown` (gender preferences, blocking, inactive profiles) is written and tested but unused until accounts exist. The database must enforce it too.
- Not built: accounts, profiles, Discover, likes, matches, chat, safety tools.
