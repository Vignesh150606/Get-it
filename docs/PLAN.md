# Get it · Proposed specification

**Outcome.** A student in class posts an eligible prepaid order. Another verified student already going to the main gate collects it directly from the rider and brings it to an agreed public meeting point. Judges can try both roles in one browser. No real student records enter the submission. The competition target is 24 December 2026 at 4 pm IST.

## People and screens

Everyone can visit / and /demo. The landing page gives the problem in one line, three steps, a Try the demo button, a privacy promise, the connection to International Volunteer Day and clearly labelled sample totals. A student can both request help and volunteer. Coordinators review reports, block accounts, resolve custody and revoke credit. Role switching exists only in the synthetic demo. /app remains closed to public enrollment.

The requester selects a preset item label, arrival window and public handover point, confirms eligibility and posts. The board shows type, gate, handover point, window and current availability. Filter food/parcel and point. Sort by earliest closing window then oldest posting and stable ID. The volunteer sees the safety rule before acceptance. Both get a timeline showing the same two meetings. A requester can update an open window. After matching, changes require release and repost before collection or help after collection. No payments, chat, tracking, delivery codes or rider integration.

## State and credit

| From | Actor and action | To and effect |
|---|---|---|
| Open | Eligible different volunteer accepts | Accepted, bind exactly one volunteer |
| Open | Requester cancels or server deadline passes | Cancelled or expired |
| Accepted | Volunteer releases before collection | Open while eligible, otherwise expired |
| Accepted | Requester cancels with known pre-pickup custody, or volunteer confirms rider refused/left | Cancelled, explain next steps |
| Accepted | Matched volunteer receives item at main gate | Collected, lock volunteer assignment |
| Collected | Volunteer passes item to requester at public point | Handed over, start confirmation clock |
| Handed over | Requester confirms | Completed, calculate credit once |
| Handed over | No confirmation for 12 hours | Unconfirmed, no credit, parties can seek review |
| Accepted, collected, handed over or unconfirmed | Either party reports uncertain custody or failed meeting | Disputed, hide contact and freeze credit |
| Disputed | Coordinator records reason and outcome | Completed with corroborated receipt or cancelled without credit, preserve audit record |

Reject every other transition. All rules use server UTC instants. Display Asia/Kolkata. Open expiry initially food 45 minutes and parcel 6 hours after window end, immediate closure if the rider has left. Apply effective state on every read and conditional mutation regardless of cleanup. Once a window has ended show “Check rider availability” and require fresh availability before accepting. If pickup might have happened during cancellation, freeze for review. Provide a post-closure reporting route including an already completed request.

Limit three open per requester and two in-progress fetches per volunteer (accepted, collected, handed over). Recheck at mutation time. Condition updates on actor, version, state, deadline, block status and caps in the same database operation. Use a transaction/transactional batch with constraints for related event and credit writes. Zero changed rows cannot produce events or credit. Match actions are idempotent by actor/action key. Competing claims yield one winner and a 409 with fresh state for the loser. Account blocking/deletion releases known uncollected assignments, closes own open requests and routes uncertain or collected ones to coordinator custody review.

Count confirmed service by India date of receipt. Enforce unique credit per request, one unordered pair per day, three per volunteer per day using unique pair/day and volunteer/day slot constraints. Allow valid handovers beyond caps without credit. Retain revoked entries for review and prevent replay. Derive profile totals from the ledger.

## Components and data

React, Vite, TypeScript, Tailwind and React Router render a single build. One narrow adapter implements board, detail, transitions, profile and reports. The demo adapter stores versioned synthetic fixtures locally, falls back to memory if storage fails and regenerates dates on Reset. No live API, sign-in, external message or call in demo. Seed about 15 fictional students and 12 varied requests including one open lunch. Share domain functions and contracts. Keep server authorization authoritative. Use a Vite static build served by Workers Static Assets, same-origin Worker /api/* and one D1 DB binding. Ensure missing API paths return JSON errors and deep links return the SPA. Keep /demo asset-only during quota failure.

| Table | Minimum fields and useful indexes |
|---|---|
| users | id, unique Google sub, verified institutional email, display name, optional contact for approved pilot, consent version/time, role, blocked/deleted timestamps. Index roster lookup. |
| sessions and login challenges | Token hash, user, expiry, consumed/revoked time. Index by expiry and user. |
| requests | ID, requester, volunteer, type, label/point enums, UTC window, expiry, state, version, transition times, per-match contact choices. Index board by state/end/creation/ID and histories by participant/time. |
| events | Request, actor, action, time, operation key, resulting version. Unique operation key per actor. Index request/time. |
| credits | Request, volunteer, canonical pair, India date, slot, revoked time/reason. Unique constraints above and monthly export index. |
| reports and hidden_users | Request, reporter, reason enum, outcome, assignee, timestamps. Index case status/time. Unique directed hide pair, exclude either direction from matching. |
| thanks | Request, preset phrase, sender. Unique per confirmed request. No raw notes. |

Purge expired sessions, redact closed details and review retention through bounded scheduled maintenance with indexed deadlines. Do not depend on another student posting. Separate cases under active review and document any required holds. Account removal clears identifiers and linked optional data, revokes sessions, removes partner contact and suppresses identifiable exports. Keep only necessary restricted case records or aggregate counts, with documented retention. Links still capable of identifying someone require protection.

## API and authorization

| Interface under /api | Access and response |
|---|---|
| POST /auth/challenge, /auth/google, /auth/logout | Single-use browser-bound challenge, validated Google credential, session issue or revocation. Rate-limit issuance and credential attempts. |
| GET/PATCH/DELETE /me | Own profile, consent, preferences and erasure. Incomplete profiles access only onboarding, privacy and logout/erasure. |
| GET/POST /requests | Eligible signed-in users get at most 30 public card projections or create an eligible task. Never serialize identities or contacts into board cards. |
| GET /requests/:id and POST /requests/:id/actions | Open card visibility or matched-party detail. Only matched parties with mutual consent get contact during accepted, collected and handed over. Each action authorizes actor and state. |
| GET /me/requests and /me/fetches | Own paginated history with events and credit result. |
| POST /reports and /me/hidden | Reason picker, private acknowledgment, hide pair, suppress further contact and route existing match to review. |
| GET /admin/reports and POST /admin/actions | Fresh coordinator authorization per request. Return minimal case data, record resolution, block or revoke action. |
| GET /admin/export | Optional monthly CSV of credited display name, date and count only. Audit access, neutralize formula-like text and suppress deleted identities. |

Unauthorized object lookup returns 404. Sign-in required returns 401. Closed/changed task returns 409. Bad field returns 400. Rate limit returns 429. Exclude secrets and phone numbers from URLs, logs, lists, events and exports. Use explicit response field lists, no-store sensitive responses and evict match details on navigation, logout, block or role switch. No service-worker caching of API responses. Once viewed, recipients can still retain a number.

Use GIS on the frontend and verified claims as described in research E. Use a random opaque revocable session ID in a host-only Secure, HttpOnly, SameSite=Lax cookie with Path=/ and expiry. Store only its hash. Validate session and account status each call. Use POST/JSON for mutations or appropriate PATCH/DELETE, require same origin matching a configured exact origin and a custom header, disable cross-origin credentialed access and reject missing/null origin on browser writes. Use a browser-bound nonce for the login callback, never accept a free-floating ID token. Render strings as text. Use Zod enums, length and Unicode-aware validation, parameterized SQL, per-account throttles for claims/reports and bounded login attempts. Handle blocked popup with a user-initiated retry and demo link.

Keep visible name, colours and tagline in future src/config/brand.ts. Keep campus points in typed config and secrets server-side. Phase 4 supplies .env.example and .dev.vars.example with placeholders for client ID, allowed hosted domains, origin, enrollment and coordinator config. Seed roles from verified identities, never from the browser. Public client ID is configuration. No signing secret is needed for a random server-side session.

## Budget and failure behavior

At 300 students × 20 board minutes/day, 20-second foreground refresh yields 18,300 initial/refresh calls. Add 3,000 other API calls for 21,300/day. Model 975,000 rows read, 8,200 rows written and about 18 MB of task data per rolling month. Free caps are 100,000 requests/day, 5 million reads/day, 100,000 writes/day and 500 MB per database. See [budget assumptions and dated sources](research/E-feasibility.md). Measure in test before promising capacity.

Start with a full refresh of page one, stable keyset pagination for older cards and manual refresh for subsequent pages. Invalidate old cursors on filter change. Refetch after mutations. Pause on hidden tab, offline, or outside the board. Back off on failures. Read server time to display expiry. Never queue a pickup or confirmation offline. If an action times out, fetch its outcome before retrying with the same key. A platform error offers retry and the static demo. Inspect EXPLAIN QUERY PLAN and billed rows including filters, index updates and auth overhead.

## Risks and phase acceptance

| Risk | Signal and response |
|---|---|
| Rider departs, declines or requests ID/code | Mark failed pickup and direct requester to original provider. |
| Volunteer disappears with item | Preserve custody and report to coordinator. Never reassign. |
| Copied number, abusive contact or minor enrollment | Synthetic entry, optional contact, immediate block and operator review before any live pilot. |
| Duplicate credit or simultaneous actions | Database constraints, conditional transitions and concurrency/retry tests. |
| Quota or CPU saturation | Measure rows and CPU, slow polling, keep demo available. |
| Missed approvals, limited demand or originality restrictions | Ship early demo, label synthetic impact, check submission terms and record student contributions. |

| Phase and target IST | Exit criteria before next approval |
|---|---|
| 0 · Dec 4 | Review this plan and seven dated research notes. Verify docs-only diff. |
| 1 · Dec 5–7 | Brand config, routes, original mark, landing and design system. At 375 px no horizontal scroll, 44 px targets, keyboard focus and AA contrast. Use Barlow and Spectral with system fallbacks and reduced motion. |
| 2 · Dec 8–10 | Vitest enumerates allowed and forbidden state/actor combinations, deadlines, blocked/deleted users, private responses, duplicate phones, long text/emoji, credit caps, idempotency and India midnight. |
| 3 · Dec 11–14 | Complete logged-out local demo, storage fallback and reset. Playwright walks post through confirmation. Time a first-time judge and check network for API/phone leaks. Publish synthetic static demo on a free URL and verify in private browsing. |
| 4 · Dec 15–17 | Worker and D1 migrations, local Wrangler dev with synthetic accounts, Google test login, coordinator actions. Verify concurrent claims, revocation, deleted profiles, retry, offline and CPU/row budget. Keep backend private if any gate fails. |
| 5 · Dec 18–19 | Accessibility, offline/error states, privacy and safety text. Ship Tamil only if native-reviewed, optional PWA shell only after private-cache tests. Record reviewed strings and asset provenance. |
| 6 · Dec 20–21 | DEPLOY.md with exact PowerShell steps for free static deployment, optional D1, migrations, secrets, OAuth origins and smoke/rollback checks. Finalize student explanation. Reopen public demo logged out on phone. Buffer Dec 22–23. |

At each coding phase run lint, type-check, applicable tests and production build. Add the demo E2E check from Phase 3 onward. For Phase 0 use document completeness, reference and Git checks. Every phase ends with its own commit, tag, report and explicit approval gate.
