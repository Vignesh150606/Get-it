# Working assumptions · 4 December 2026

The developer confirmed that the rider usually stops at the main gate. A matched student collects directly from the rider. College arrangements are settled for planning. Example public handover spots are illustrative. Delivery volume, volunteer availability and time saved have not been measured.

Category, originality condition and 24 December, 4 pm IST deadline are from the brief, UNVERIFIED against a competition circular. The student owns the final design, explains their contributions and checks AI assistance and disclosure rules before submission.

Schedule assumes one student developer and prompt phase approvals. Use fictional fixtures and designated test identities throughout. A future live service needs an accountable operator and an appropriate eligibility process. A domain check establishes neither age nor current student status.

Phase 1 update: the approved four-phase plan supersedes the original schedule. The static demo is due Dec 9, with manual refresh for the optional live board. Phase 1 exposes a read-only sample pickup while Phase 2 owns the interactive lifecycle.

Deployment fix, 4 December 2026: the offline cache stores clean copies of HTML files because Cloudflare redirects /index.html and /offline.html, and browsers reject redirected responses for page loads. Campus sign-in reports "not configured" when the client ID, allowed domains or tester list is missing. Live mode stays off until the operator supplies those settings and approves switching it on.

Pilot sign-in change, 4 December 2026: approved by the developer. A personal @gmail.com account may sign in only when its exact address is in the private tester list. This does not show college membership. College accounts still need an allowed hosted domain.

Access change, 4 December 2026: requested by the developer so a technical reviewer with a college account can enter without an invitation. Any account on a domain in ALLOWED_EMAIL_DOMAINS is admitted. Gmail addresses still need to be listed. A college account does not show current enrollment or age, and the operator checks in the launch checklist remain open. Interface refresh the same day: tab navigation, saved profile view, arrival window on live posts and a once-a-minute board refresh while the board is visible.

Misuse and crowding change, 4 December 2026: requested by the developer after local scenario tests. All numbers below are reversible defaults in worker/limits.ts and the wrangler config.

| Rule | Default |
|---|---|
| Open posts at once / posts per rolling day | 3 / 8 |
| Posts per day marked "unable to go" | 2 |
| Pickups in hand at once (accepted or collected) / accepts per day | 2 / 8 |
| Pickups given back or left to lapse per day before new accepts stop | 3. A pickup given back cannot be re-accepted by the same person that day |
| Reports / profile saves / sign-ins per day | 5 / 20 / 20, with five signed-in devices at most |
| Burst limits per minute | 3000 per network address, 600 sign-in calls per address, 60 requests and 20 changes per person |

Behaviour decisions: "failed pickup" now reopens the order, so only the requester or a coordinator cancels it. An acceptance with nothing collected lapses one hour after the pickup window. A collected order never closes by itself, because someone is holding it; its number is hidden 12 hours after the window and a report remains available. A handed-over order no longer occupies the volunteer, and the requester can confirm it for seven days. If an account with an open report is deleted, a scrambled form of its Google account ID blocks a return until the case closes without a block. Daily counts use the same scrambled form and are cleared after a day in small batches.

Burst limits use Cloudflare's rate limit bindings, which are approximate and counted per location. Refused requests still count towards the free daily Worker request allowance, and a workers.dev address cannot stop a determined flood before it reaches the Worker.

Shared network and logs, 5 December 2026 (developer approved, reversible): the per-address limits were raised from 600 and 60 to 3000 and 600 a minute, because students on campus Wi-Fi may share an address. In a local test with the old limits, 30 of 100 sign-ins from one address succeeded within a minute. Whether the campus network actually shares addresses is unverified. The higher limits give one abusive address more room; the per-person limits are unchanged. Workers Logs is switched on with Cloudflare's per-request records off. The Worker writes one line per request (method, path with pickup IDs masked, status and duration) and the error name and message when it fails unexpectedly. The request line holds no headers, query string, network address or account. What Cloudflare itself attaches to a stored entry is unverified, so one entry is to be checked in the dashboard after the first deploy.

Campus places, 4 December 2026: the developer supplied thirty places inside the campus. A post names where to collect (main gate unless changed) and where to meet, both from that list in src/domain/rules.ts. The spelling "Biomedical & Chemical Block" and the grouping in the menus are editorial choices. Whether every listed spot is suitable for meeting is for the operator to confirm.

Batch year and Digital ID, 4 December 2026 (developer approved, reversible): a college address ending in exactly seven digits before the @ is read as a student Digital ID, and its first two digits as the year of joining. That every student address follows this pattern is unverified. Courses are taken to be four years, so sign-in closes after 31 July (India time) of the fourth year after joining. Addresses without such a number, such as staff, are admitted with no Digital ID. An address listed exactly in TESTER_EMAILS skips the check, which covers longer courses and extensions; lateral entry and two-year courses stay admitted longer than needed. The check runs at sign-in only, and a sign-in lasts a day. The Digital ID can no longer be typed. Name and phone are still self-declared, and a shared or unlocked signed-in device is not detected.

Home page, 4 December 2026 (developer approved, reversible): the home page explains volunteering through original illustrations and clearly marked made-up examples, and drops the International Volunteer Day badge for general wording. The live app has a Home tab in its bottom bar. The separate pickup-situations page tried the same day was removed at the developer's request. No Red Cross emblem is used and no outside facts or impact figures are claimed.
