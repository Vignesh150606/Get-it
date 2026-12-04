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

Google sends the live site a signed ID token. The Worker verifies the signature, audience, issuer, expiry, verified email, allowed hosted domain and nonce bound to the browser by a short-lived signed cookie. It exchanges that credential for a random session cookie. D1 stores a hash of the session token and checks the account on each request. Logout, blocking and deletion revoke sessions. A coordinator's authority comes from a server-side email list.

A single conditional database update assigns an open pickup. If two volunteers tap at the same time, one update wins. On confirmation, D1 checks the volunteer's count and the unordered pair's count for the India calendar day inside the same transaction as the request change. A coordinator can resolve a disputed handover, block an account, revoke a credit and export a monthly CSV. Phone numbers are excluded. Text fields that could execute as spreadsheet formulas are escaped.

The installable app stores the built shell, fonts, icons, styles and scripts. The service worker can open the fictional demo offline. It never writes a response received during an API request into Cache Storage. All live API responses carry private, no-store headers. Contact details are rendered from a fresh matched-detail response and are kept out of browser storage.

The database LIVE_MODE switch takes effect on the next API request. If live mode is disabled, login fails or a free-tier service is busy, /app offers the static demo. A real pilot requires operator and college verification. [Setup and verification](SETUP_LIVE.md). The privacy notice is available at /privacy.
