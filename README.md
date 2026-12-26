# Unstuck
What is holding up this estate, and who needs to act next? A browser demo for California probate, using a fictional estate.

Run tests: `node --test test.js`. No build step: `public/` is the whole app.

60-second walkthrough: see `public/features.html`.

## Limitations
- No AI. Letters and will reading are rules-based.
- Static JavaScript app, not the Next.js/TypeScript stack in MASTER_PROMPT.md.
- On Vercel with Supabase, `api/state.js` saves each visitor workspace (signed cookie) and an append-only action log. On GitHub Pages, data stays in localStorage.
- No accounts or roles. Actions in the server log are reported by the browser, so it is not proof of who did what.
- No server roles, admin, pricing or trust pages, or evals.
- Not legal advice.

## Backend setup
1. Run `supabase/schema.sql` in the Supabase SQL editor.
2. Import the repo in Vercel with `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `SESSION_SECRET`.
