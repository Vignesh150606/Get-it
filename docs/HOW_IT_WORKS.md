# Explaining Get it to a judge

“My lunch is at the main gate, but I’m in class. A classmate already walking past can collect it from the rider and meet me at the library entrance.” That second student volunteers time. The requester confirms when the order actually reaches them.

## Try it in about two minutes

1. Open the pickup board as Anu. The dismissible Start here hint explains the five actions. There is already an open lunch to explore. To try the full journey, select Post a pickup, choose an item, arrival window and public meeting point, tick eligibility and post.
2. Keep the detail screen open and switch to Kavin. Read the delivery-code safety card and accept. The two fictional participants now see the other’s pretend phone number. Call and WhatsApp are disabled. Contact visibility also depends on both profiles’ sharing preferences.
3. Mark Collected at gate when the rider gives Kavin the parcel. Mark Handed over after Kavin meets Anu. My requests and My fetches each lead back to the timeline.
4. Switch to Anu and confirm receipt. The contact card disappears. Send a preset thank-you, then switch to Kavin and open Profile to see the First fetch badge. Opt in and open Leaderboard to see the monthly entry.

## What the screens remember

The browser starts with 15 fictional students and 12 sample pickups. Priority and closing time determine board ordering. Filters narrow the board by item and meeting point. No reason is collected for priority. The landing shows starting sample totals. The board counts current open pickups and credited handovers. The share link on an open pickup contains only the generic board URL. It opens WhatsApp only when the visitor chooses to share.

Each action checks the current person, request state and time before changing the local record. A volunteer can release before collection. Once collected, a missed handover goes to review so nobody else gets sent for it. Unconfirmed handovers close after 12 hours without credit.

A ledger records credited handovers. One requester–volunteer pair can earn one per India calendar day and each volunteer can earn up to three per day. All-time milestones are 1, 5, 10 and 25. Revoked credits disappear from current recognition. The leaderboard counts opt-in volunteers’ valid credits in the current India calendar month.

Open a matched pickup and choose Report a problem to submit a preset reason. An active dispute hides both numbers. Switch to Meera, choose Reports, and open the case. A coordinator can block the reported student, review remaining custody and close with or without credit. Blocking prevents participation and removes contact access. The Safety screen explains eligibility, public handover and the code rule. The app never asks for a code.

Switch person changes the viewpoint and preserves the selected pickup. Reset asks for confirmation, starts again as Anu and generates all sample dates relative to the new reset time. Changes live in browser storage on this device. If storage is unavailable, the current demo session works in memory. Use a private window or Reset to rehearse from a clean board.

## What runs where

Cloudflare can serve the built HTML, JavaScript, CSS and bundled fonts as static files. Once those files load, nothing in the demo lifecycle needs network access. The optional outbound share link is separate. Each browser has its own copy of the fictional campus. A judge can play every role alone. The optional Phase 3 backend implements Google sign-in, shared live records and server-enforced permissions at /app. A real pilot also needs operator verification.

The Playwright test drives the built website in an isolated Chrome context, blocks API and external requests, switches offline and checks post through badge, thanks, opt-in recognition, reporting, blocking and reset. The mobile gallery records the same run. [375 px screenshots](screenshots/README.md) · [Deployment steps](DEPLOY.md).

## How live campus mode differs

The public home page and judging demo still use static files. Only /app calls the same-origin API. The two pickup adapters implement the same list, create and action operations. The demo applies domain rules to fictional browser state. The live Worker reads D1 and checks identity, assignment and custody before making a change. Live lists refresh when someone acts or taps Refresh.

Google sends the live site a signed ID token. The Worker verifies the signature, audience, issuer, expiry, verified email, an allowed college hosted domain (or a Gmail address listed exactly by the operator) and nonce bound to the browser by a short-lived signed cookie. It exchanges that credential for a random session cookie. D1 stores a hash of the session token and checks the account on each request. Logout, blocking and deletion revoke sessions. A coordinator's authority comes from a server-side email list.

A single conditional database update assigns an open pickup. If two volunteers tap at the same time, one update wins. On confirmation, D1 checks the volunteer's count and the unordered pair's count for the India calendar day inside the same transaction as the request change. A coordinator can resolve a disputed handover, block an account, revoke a credit and export a monthly CSV. Phone numbers are excluded. Text fields that could execute as spreadsheet formulas are escaped.

The installable app stores the built shell, fonts, icons, styles and scripts. The service worker can open the fictional demo offline. It never writes a response received during an API request into Cache Storage. All live API responses carry private, no-store headers. Contact details are rendered from a fresh matched-detail response and are kept out of browser storage.

The database LIVE_MODE switch takes effect on the next API request. If live mode is disabled, login fails or a free-tier service is busy, /app offers the static demo. A real pilot requires operator and college verification. [Setup and verification](SETUP_LIVE.md). The privacy notice is available at /privacy.

## Questions a judge might ask

**Where is the volunteering?** A student already walking past the main gate gives a few minutes to collect a classmate’s eligible prepaid order. The volunteer can decline or release the pickup before collection. There is no fee.

**What does the demo prove?** One judge can post, switch people, accept, collect, hand over and confirm on a phone. The displayed service totals come from fictional data. Measuring demand or impact would require a separate approved pilot.

**Why are there two handovers?** The first records that the volunteer has collected the order from the rider. The second records delivery to the requester. Only confirmed receipt can earn a credit, subject to the daily limits.

**Who is verified?** Google verifies the hosted account and email. Any account on the allowed college domain is admitted, and so are addresses the coordinator lists. A student's Digital ID is read from the address, and sign-in closes after 31 July, four years after joining. The app does not verify current enrollment, age, phone ownership or the rider’s permission. Those are separate operator, college and provider decisions.

**Who can see a phone number?** During an eligible active match, the two participants can see the counterpart’s number when both consent. A dispute, block or closed pickup prevents further reveal. Someone who has already seen a number may retain it.

**What happens when the network drops?** After the site loads and its service worker installs, the fictional demo opens offline. Live updates need a connection. The offline page points back to the demo. The browser caches static files only and the cache test checks for contact details.

**How can a student install it?** Android offers an install button when the browser provides one, with menu instructions otherwise. In Safari on iPhone, use Share, Add to Home Screen, then Add. The original parcel icon has room around it for different launcher masks.

**What would you improve after the competition?** First rehearse on two phones, measure how long matching takes and ask testers where a handover becomes confusing. The student can explain their own priorities and authorship using the blank decision section in the submission sheet.

[Launch and rollback checklist](LAUNCH_CHECKLIST.md) · [Submission sheet](SUBMISSION.md) · [75-second reel shot list](REEL_SCRIPT.md)
