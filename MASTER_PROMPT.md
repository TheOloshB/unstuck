Build and deploy "Unstuck", a probate workflow app that answers: "What is holding up this estate, and who needs to act next?"

RULES
- Never ask me questions. Hard deadline: 12 minutes. A working deployed app matters most.
- gh and npx vercel are already signed in.
- No Groq, no external AI, no database, no API keys.
- Next.js App Router, TypeScript strict, Tailwind, Vitest. Minimal dependencies. Pure logic in /lib.
- Store data in validated localStorage with a "Reset demo" button. Label it "browser demo". Make no server-security claims.
- Label letters, will reading and summaries "Rules-based". Never call them AI.
- Never weaken a test, hard-code an expected answer or claim something you did not check.
- If behind, stop adding features, fix the build and deploy.

FIRST 3 MINUTES
Scaffold here, add .gitignore, create a public GitHub repo "unstuck", deploy to Vercel production, print both URLs.

DEMO ESTATE (fictional, label it)
Margaret Ellison, Los Angeles County. Death 2026-07-06. Letters issued 2026-09-14. Creditor notice mailed 2026-10-01. Editable "as of" date, default 2026-12-26. Executor Daniel Ellison. Attorney Priya Raman.
Assets: home 850000, brokerage 210000, bank 64000, vehicle 18000.
Debts: mortgage 240000, funeral 9500, medical 4300. Admin costs 2500.
Will: "I, Margaret Ellison, of Los Angeles County, California, declare this to be my will. I appoint my son, Daniel Ellison, as executor. I give $25,000 to my niece, Clara Voss. I give the rest of my estate as follows: 50% to Daniel Ellison, 30% to my daughter, Sofia Ellison, and 20% to Harbor Light Literacy Fund."

TASKS (calendar days; lane, duration, dependencies)
A Banks: date-of-death balance letter, 10, none
B Law firm: home appraisal, 14, none
C Court: file inventory DE-160, 3, after A and B
D Court: creditor claim period ends, fixed date, cannot be delayed or completed
E Family: beneficiaries confirm addresses, 5, none
F Law firm: prepare final petition, 14, after C, D, E
G Court: hearing and order, 45, after F
H Family (owner Executor): distribute inheritance, 7, after G
Incomplete task start = later of as-of date and latest dependency finish. Finish = start + duration + delay. Completed tasks use their actual date.
Actionable = incomplete, dependencies complete, not D.
Days to spare = smaller of (days of delay before distribution moves) and (days of delay before a legal deadline is missed). Negative means late.
Blocker = actionable task with fewest days to spare; ties by earliest finish, then order.

CALIFORNIA RULES (show code section and "Verify with counsel and the local court")
- Inventory: 4 months after letters (Prob. Code 8800).
- Creditor claims: later of 4 months after letters or 60 days after notice (9100).
- Final petition: 1 year after letters if no federal estate tax return is required (12200).
- Attorney and executor compensation EACH (10810): 4% of first 100000, 3% of next 100000, 2% of next 800000, 1% of next 9000000. Above 10000000 show "Manual review required". Use gross assets and say real cases may adjust.
- Net = assets - debts - costs - both compensations. Residue = net - gifts. Shares must total 100%, otherwise, or if insolvent or gifts exceed net, show "Manual legal review required".
- Integer cents, largest-remainder rounding, timezone-safe dates, month-end clamping.

TESTS (write with the engine, all must pass)
- Inventory and creditor deadlines 2027-01-14; final petition 2027-09-14.
- No delay: B is blocker with 2 days to spare; DE-160 finishes 2027-01-12; distribution 2027-03-21.
- Bank +6: DE-160 2027-01-14, distribution unchanged.
- Bank +7: A is blocker at -1 day; DE-160 2027-01-15; distribution 2027-03-22.
- Gross 1142000; compensation 24420 each; net 836860; residue 811860; Clara 25000; Daniel 405930; Sofia 243558; Harbor Light 162372.
- 100.01 split 33/33/34 = 33.00, 33.00, 34.01.
- Shares of 99% and 101% and insolvency are handled safely.

BUILD IN THIS ORDER, committing and deploying after each
1. Engine, rules, tests.
2. /estate Blocker Board: blocker sentence, next action (the only primary button), key dates, four lanes, complete and reopen.
3. Delay Simulator: any task except D, 0-60 days, before/after dates, warnings, apply or discard.
4. Distribution with "Why this amount?" for each beneficiary; editable asset values that update shares.
5. Letters: template bank request, edit, approve, mark "Logged" (never "Sent"), copy and download. Browser audit list.
6. Will Reader: paste text, extract executor, gifts and shares by pattern matching, show exact source quotes, mark missing items "Not found", require approval before saving.
7. /features (only claims checked on production, with 2-3 steps each), README with limitations, MASTER_PROMPT.md containing this prompt.

DESIGN
Calm and plain. Background #F7F4ED, surface #FFFFFF, ink #1C2321, primary #1F5C46. Newsreader for titles, Inter elsewhere. Works on mobile, keyboard accessible, no emoji, no dead buttons. Footer: "Demo software. Not legal advice."

FINISH
Run tests and production build, push, deploy, check the bank +7 case on the live site, then print:
LIVE DEMO URL:
GITHUB / REPO URL:
BUILDER / PROJECT URL: (same as GitHub unless a real public Claude Code link exists)
TESTS: passed/failed
DATA MODE: browser demo
AI MODE: Rules-based fallback
KNOWN LIMITATIONS:
