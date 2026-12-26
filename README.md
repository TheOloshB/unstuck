# Unstuck
What is holding up this estate, and who needs to act next? A browser demo for California probate, using a fictional estate.

Run tests: `node --test test.js`. No build step: `public/` is the whole app.

60-second walkthrough: see `public/features.html`.

## Limitations
- No AI. Letters and will reading are rules-based.
- Static JavaScript app, not the Next.js/TypeScript stack in MASTER_PROMPT.md.
- Data is in localStorage. No server, accounts, roles or security claims. The audit list can be altered.
- One letter type. No filings register, case brief, admin, pricing or trust pages, or evals.
- Not legal advice.
