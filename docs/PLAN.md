# Get it · Approved campus project plan

The competition entry is a mobile website for a few hundred students. Target completion on 14 December 2026. Choose the simplest working implementation. Use free services without a card. Drop any feature that needs billing. Every phase requires approval. The historical research records the initial recommendations. The rulings below govern implementation.

## Experience

A requester posts a prepaid food or parcel pickup from the rider at the main gate and chooses a public campus handover point. Eligible students can both post and volunteer. Select from approved labels, windows and points. Payment, signature and ID-required orders are excluded. “I'm unable to go myself” sets priority without collecting a reason. Sort open cards by priority, then closing window and posting time. A user can share a generic board URL using a wa.me link on an open card. Keep identifying details out of the link.

A matched volunteer can collect an order requiring a delivery code if the provider permits delegated pickup. Safety card: “Keep delivery codes out of this app. Only if the provider allows it, the requester may call the matched volunteer at the main gate with the delivery code. Never share login, banking or payment codes.” No fields for codes, order credentials, arbitrary notes or payments.

Explain contact sharing at signup and require affirmative consent. Once given, sharing is on by default and the setting is visible on the profile. Show only the counterpart's contact on active matched detail and hide it on dispute, block, release, closure or consent withdrawal. Phones stay out of lists, ledger, exports and logs. In the public demo use fake numbers and inert Call and WhatsApp controls. External sharing of the generic board is separate. Report unsafe contact to the coordinator. Use public meeting spots only.

The public landing explains the theme, benefits and three steps. /demo runs entirely locally, with roughly 15 fictional students, 12 requests, switch person and reset, persistent storage with a memory fallback. Users post, accept, see fake contact, collect, hand over, confirm and earn a badge. Include personal timelines, preset thanks, report/block review and private profile. Show sample metrics explicitly. Monthly leaderboard shows only opted-in students. Badges at 1, 5, 10 and 25 use all-time credited fetches.

## State and credit

| From | Who and action | Result |
|---|---|---|
| Open | Different student accepts, requester cancels, or deadline passes | Accepted, cancelled or expired |
| Accepted | Volunteer releases before pickup, requester cancels, or rider declines | Open if still in time, otherwise expired on release. Cancellation or failed pickup closes the request. |
| Accepted | Matched volunteer collects directly from rider | Collected |
| Collected | Volunteer hands item to requester | Handed over |
| Handed over | Requester confirms or 12 hours elapse | Completed on confirmation, otherwise unconfirmed without credit |
| Accepted, collected, handed over or unconfirmed | Either matched party reports uncertain custody | Disputed, contact hidden |
| Disputed | Coordinator records resolution | Completed with corroborated receipt, otherwise cancelled |

Use trusted time in live mode. Food expires 45 minutes after window end and parcel after 6 hours. Apply effective states on reads and actions. Never release collected items for reassignment. Three open requests per requester and two in-progress fetches per volunteer. One credit per confirmed request, at most three per volunteer and one per unordered pair per India date. Revoked credits disappear from counts, badges and leaderboard. Record resolution and revocation. Retain a used credit slot for its day to prevent recycling.

## Implementation

React, Vite, TypeScript, Tailwind and React Router. Brand name, tagline and colours in src/config/brand.ts. Original SVG artwork, locally served fonts, warm mobile-first layout and reduced-motion support. Share plain domain functions between demo and optional backend. Add a second data implementation only when needed.

Optional stretch: Workers Static Assets plus same-origin /api and D1. GIS checks signature against Google keys, issuer, audience, expiry, exact allowed hosted domain (see the listed Gmail exception below), verified email and a nonce in a short-lived signed host-only cookie cleared on use. The private pilot now admits only named TESTER_EMAILS who also have an allowed college hosted domain or an exactly listed @gmail.com address. The invitation list does not establish enrollment. Coordinators come from configured verified emails. Opaque revocable sessions in Secure, HttpOnly, SameSite cookies. Same-origin checks and custom header on writes. Check block/deletion on every authenticated request. Privacy page must explain the need for operator verification before a real pilot. Public submission uses fictional data.

Store users (Google sub, email, display name, phone, consent, optional Digital ID, leaderboard opt-in, block), sessions (hash, user, expiry), requests (two parties, type, label, priority, point, window, state and times), credits (unique request, participants, time, revoked), preset thanks, reports and hidden pairs. Digital ID is private to the submitting student and coordinator export. Account deletion clears identifiers, removes public recognition and revokes sessions. Review unresolved custody before erasing operational details.

API groups: auth/login/logout, own profile and deletion, paginated requests/list/detail/actions, personal history, reports/hides, opt-in rankings and coordinator-only cases, block, resolution, revocation and monthly CSV. Export only name, optional Digital ID, count and dates. Escape spreadsheet formulas. Use minimal explicit projections and return 404 for inaccessible tasks. Use one conditional UPDATE to win acceptance. Put credit count queries and conditional insert inside the confirm batch. No operation keys, versions, challenge table or scheduled jobs. Lazy bounded cleanup on writes, including expired sessions and closed records. Explain delayed physical cleanup during inactivity. Index lookup, board, history and daily/monthly ledger columns. Check indexes; skip query-plan audit.

## Free-tier budget and fallback

Serve /demo as static files with no API calls. For stretch prefer manual refresh plus refresh after actions. At 300 students × 10 board views and 10 other calls per day, estimate 6,000 calls, 210,000 rows read (50 per board, 20 per other call), 8,200 writes and about 18 MB per rolling month under the Phase 0 workload assumptions. These are estimates. Free limits are 100,000 dynamic requests/day, 10 ms CPU/call, 5 million reads/day, 100,000 writes/day and 500 MB per database. Keep reads to 30 cards/page. Slow or suspend live mode if other workloads consume headroom. A busy/error view offers the static demo. No billing upgrade. Recheck the no-card deployment path in Phase 2. [Cloudflare static pricing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) · [research and limits](research/E-feasibility.md).

## Phases and acceptance

| Phase | Target IST | Deliverable and checks |
|---|---|---|
| 1 | Dec 6 | Scaffold, brand, design system, landing and routing. Shared state machine, validation, contact visibility, credit and recognition rules. Focused Vitest tests, lint, type-check, build and 375 px browser check. |
| 2 | Dec 9 | All main demo screens, contact reveal, switch/reset, credit badge and opt-in board. One Playwright post-to-badge happy path. Prepare no-card static deployment instructions for the developer. Verify the build in a private local preview with API calls blocked. The developer publishes and checks the public URL. This is the submission fallback. |
| 3 · stretch | Dec 12 | Worker/D1, Google login, coordinator actions and CSV. Verify sign-in, race and privacy with test identities. Drop backend if unfinished by Dec 12. |
| 4 | Dec 14 | Accessibility, privacy and safety pages, optional native-reviewed Tamil, DEPLOY.md and submission checklist. Verify mobile locally. The student publishes and checks the logged-out public link. |

Phase 4 checklist includes a Drive file named DigitalID-YourName-ActivityName-SSNYRC, Google Form submission, replying with the live link to the original Website Development email, and a private-window test. Check competition originality/disclosure terms before submission. The checklist does not authorize sending email or submitting entries.

Main risks are a departing rider, uncertain custody, copied contact, quota exhaustion and delayed stretch work. Use failed-pickup and dispute states, a staffed public point, short contact visibility and a static fallback. Keep reports short. Stop at each approval gate.
