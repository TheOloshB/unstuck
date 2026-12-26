# Unstuck master prompt

This prompt describes the app in this repository so it can be rebuilt or extended. It was written after the build, from the finished app.

You are a senior product designer and senior engineer. Build "Unstuck", a probate workflow demo for California estates that answers one question: "What is holding up this estate, and who needs to act next?"

## Problem
An estate stalls because work depends on separate organizations. The court needs the inventory, the inventory needs bank balances and appraisals, the final petition waits for the creditor period, and the family hears nothing. A task list hides these links, so a small bank delay can become a missed court deadline.

## Rules
- Never claim what you did not check. Never weaken a test or hard-code a result.
- No external AI. Label generated text "Rules-based".
- Without server settings the app runs as a browser demo. Claim only what was verified.
- Never say a letter was sent. Footer: "Demo software. Not legal advice."

## Architecture
- Static site in public/: index.html, app.js (screens and state), engine.js (pure logic), features.html. No framework or build step.
- State is versioned and validated in localStorage, with "Reset demo".
- Escape all user content before putting it in HTML.
- Tests in test.js, run with `node --test test.js`.

## Backend
- api/state.js is a Vercel function that reads and writes Supabase with a secret key held only on the server.
- Each visitor gets a workspace in a signed, HttpOnly, Secure, SameSite=Lax cookie. Check origin and validate data on writes.
- supabase/schema.sql creates unstuck_state and an append-only unstuck_audit, with row level security and no browser policies.
- If storage is unavailable, the app keeps data in localStorage and says so.

## Demo estate (fictional)
Margaret Ellison, Los Angeles County. Letters issued 2026-09-14. Creditor notice mailed 2026-10-01. Editable "as of" date, default 2026-12-26. Executor Daniel Ellison. Attorney Priya Raman.
Assets: home 850000, brokerage 210000, bank account 64000, vehicle 18000.
Debts: mortgage 240000, funeral 9500, medical 4300. Administration costs 2500.
Will: "I, Margaret Ellison, of Los Angeles County, California, declare this to be my will. I appoint my son, Daniel Ellison, as executor. I give $25,000 to my niece, Clara Voss. I give the rest of my estate as follows: 50% to Daniel Ellison, 30% to my daughter, Sofia Ellison, and 20% to Harbor Light Literacy Fund."

## Task engine (calendar days)
| ID | Lane | Task | Days | Depends on |
|---|---|---|---|---|
| A | Banks | Date-of-death balance letter | 10 | - |
| B | Law firm | Home appraisal | 14 | - |
| C | Court | File inventory DE-160 | 3 | A, B |
| D | Court | Creditor claim period ends | fixed date | - |
| E | Family | Beneficiaries confirm addresses | 5 | - |
| F | Law firm | Prepare final petition | 14 | C, D, E |
| G | Court | Hearing and order | 45 | F |
| H | Family (Executor) | Distribute inheritance | 7 | G |

- Incomplete task start = later of the as-of date and the latest dependency finish. Finish = start + duration + delay. Completed tasks use their completion date.
- D cannot be delayed or completed early.
- Actionable = incomplete, dependencies complete, not D.
- Days to spare = smaller of the delay possible before distribution moves and before a legal deadline is missed. Negative means late.
- Blocker = actionable task with the fewest days to spare; ties by earliest finish, then task order.
- Reopening a task also reopens the tasks that depend on it.

## California rules
Show the code section and "Verify with counsel and the local court".
- Inventory due 4 months after letters (Prob. Code 8800).
- Creditor period: later of 4 months after letters or 60 days after notice (9100).
- Final petition: 1 year after letters when no federal estate tax return is required (12200).
- Attorney and executor compensation each (10810): 4% of first 100000, 3% of next 100000, 2% of next 800000, 1% of next 9000000. Above 10000000 show "Manual review required". The demo uses gross assets; real cases may adjust.
- Net = assets - debts - costs - both compensations. Residue = net - gifts.
- Shares must total 100%. Otherwise, or if insolvent or gifts exceed net, show "Manual legal review required".
- Integer cents, largest-remainder rounding, timezone-safe dates, month-end clamping.

## Screens (linkable tabs)
1. Board: blocker sentence, days to spare, the only primary button, four key dates, critical path, as-of date, four lanes with "Waiting for" labels, complete and reopen, a progress bar and a clickable timeline that opens the simulator for that task.
2. Simulator: any open task except D, a 0-60 day slider with +7, +14 and +30 buttons, live before and after dates, deadline warnings, apply, discard, clear.
3. Assets: editable asset values, live shares, "Why this amount?" for each residue beneficiary.
4. Filings: DE-111, DE-121, DE-140, DE-150, DE-157, DE-160 with purpose, status, owner and date. A register only, no e-filing.
5. Letters: bank request, appraiser follow-up, court cover letter, family update. Needs attorney review, then Approved, then Logged. Saving makes a new version and returns it to review. Copy and .txt download.
6. Will: paste text, extract executor, gifts and shares by pattern matching with exact source quotes, show "Not found" for missing items, edit and approve before saving.
7. Brief: attorney version and family version built from saved data.
8. Audit: newest 20 actions. Say it is not tamper-proof.

## Design
Calm and plain. Background #F7F4ED, surface #FFFFFF, ink #1C2321, muted #5C645F, border #DDD8CC, primary #1F5C46. Newsreader for titles and key figures, Inter elsewhere. 12px cards, 8px controls, 44px targets, visible focus, tabular numerals, text alongside status color. No emoji, gradients or dead buttons. No sideways page scroll at 375, 768 or 1440px.

Show a short confirmation message after each saved action and respect reduced motion.

## Required tests
- Inventory and creditor deadlines 2027-01-14; final petition 2027-09-14.
- Notice 2026-12-20 gives creditor deadline 2027-02-18. Letters 2026-10-31 give inventory 2027-02-28.
- No delay: B is blocker with 2 days to spare; DE-160 finishes 2027-01-12; distribution 2027-03-21.
- Bank +6: DE-160 2027-01-14; distribution unchanged.
- Bank +7: A is blocker at -1; DE-160 2027-01-15; distribution 2027-03-22.
- Bank +21: DE-160 2027-01-29; distribution 2027-04-05.
- Gross 1142000; compensation 24420 each; net 836860; residue 811860; Clara 25000; Daniel 405930; Sofia 243558; Harbor Light 162372.
- 100.01 split 33/33/34 = 33.00, 33.00, 34.01.
- Shares of 99% and 101% and insolvency are handled safely.

## Deploy
Public GitHub repo. Push main, then publish public/ to the gh-pages branch:
`git push origin $(git subtree split --prefix public):refs/heads/gh-pages`
Check the bank +7 case on the live site.

## Limitations and roadmap
Not built: AI, real identity and roles, server-enforced audit of who acted, adding or deleting assets and debts, admin, pricing, e-filing, bank or court connections.
