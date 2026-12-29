# Roomie

Find a flatmate, not just a flat. A website and Android app that match working professionals in Bengaluru by lifestyle.

## Run it

1. `npm install` (first time only)
2. `npx expo start`
3. Scan the QR code with Expo Go on your Android phone (same Wi-Fi as the computer).

`npm run build:web` builds the published web page into `dist-web/`. `npm test` checks the matching rules. `npm run typecheck` checks the code for mistakes.

## Where things are

- `src/app/`: one file per screen (the file name is the screen's address)
- `src/matching/questionnaire.ts`: every question and answer option
- `src/matching/areas.ts`: Bengaluru areas and their groups
- `src/matching/compatibility.ts`: weights, deal-breakers and scoring
- `src/home/`: the drawn house and what each answer changes in it
- `src/components/`: reusable pieces, such as buttons
- `src/state/`: answers held while the app is open
- `src/theme/`: shared colours
- `web/`: the small layer that turns the same screens into a web page
- `tests/`: checks for the matching rules

## Environment variables

None yet. They arrive with Supabase. The Supabase service-role key must never be put in this app.
