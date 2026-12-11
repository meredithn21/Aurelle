# Aurelle (demo)

Aurelle is a weekly briefing and draft-message tool for association component-relations staff who support volunteer-run chapters. Every Monday it reads public chapter pages, flags things worth a look, and drafts a friendly check-in for staff to review.

This is a demo built for MKTG 6258, AI Applications in Marketing Strategy (Fall 2026). The data is fictional (the Ice Cream Association of America and its chapters), nothing is ever sent, and no credentials are stored.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 and sign in with the pre-filled demo account. The demo date is fixed at Monday, Dec 7, 2026.

## Deploy

The repo deploys to Vercel as a standard Next.js app (`npm run build`). No environment variables are needed.

## Data

- `data/replay/`: the five real Monday outputs from the Aurelle pipeline (Nov 9 to Dec 7, 2026), run against the fictional ICAA test site.
- `scripts/generate-data.mjs`: turns the replay files into `data/flags.json` and `data/drafts.json`, and builds the simulated Jan to Dec history (events, newsletters, contacts, briefings) with a fixed seed. Run `node scripts/generate-data.mjs` to rebuild.
- App state (sent, dismissed, snoozed, notes, contacts) lives in the browser's localStorage. Settings has a Reset demo button.

## Brand

`docs/Aurelle_Brand_Handoff.md` has the palette and logo spec. The logo in `public/brand/aurelle-logo.svg` is used as supplied.
