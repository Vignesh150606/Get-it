<div align="center">

<img src="public/icon-192.png" width="88" alt="Get it logo">

# Get it

**Can't make it to the gate? Someone will get it.**

A free helper for campus life: when you can't collect your order, a fellow SSN student who is heading that way brings it to you.

### [▶ Try the demo (no sign-in)](https://get-it-campus-demo.get-it-campus.workers.dev/demo) &nbsp;·&nbsp; [Open the live app (SSN accounts)](https://get-it-campus-demo.get-it-campus.workers.dev/app)

<table>
<tr>
<td><img src="docs/screenshots/readme-board.png" width="240" alt="The pickup board listing open requests"></td>
<td><img src="docs/screenshots/readme-post.png" width="240" alt="The form for posting a pickup"></td>
<td><img src="docs/screenshots/readme-track.png" width="240" alt="A pickup in progress with its tracker"></td>
</tr>
<tr>
<td align="center">See who needs help</td>
<td align="center">Ask for a pickup</td>
<td align="center">Follow it to your hands</td>
</tr>
</table>

<sub>Pictures show the demo. Every name and number in it is made up.</sub>

</div>

---

## How it works

| If you need your order | If you are free to help |
|---|---|
| 1. Tap **Post a pickup**. | 1. Open the **Board**. |
| 2. Say what it is, where to collect it and where to meet. | 2. Pick a request on your way and accept it. |
| 3. Call your volunteer if you need to. | 3. Collect it and tap **Mark collected**. |
| 4. Receive it and tap **Confirm received**. | 4. Hand it over and earn a service credit. |

Every pickup moves through the same five steps, so both of you always know where it stands:

**Posted → Accepted → Collected → Handed over → Confirmed**

You can meet at any of thirty places on campus.

<details>
<summary><b>See all the places</b></summary>

| Group | Places |
|---|---|
| Gates and parking | Main Gate / Entrance, Visitor Parking, Boys Hostel - Gate |
| Blocks and offices | Admin Block (Main Building), Biomedical & Chemical Block, CDC - Career Development Cell, Central Library, Civil Block, CSE Block, ECE Block, EEE Block, IT Block, Mechanical Block |
| Food | Ashwin's Food Court, Main Canteen, Metro Cafe, PR Food Court, Rishabh's Food Court, Snow Cube |
| Hostels and medical | Boys Hostel - Office, Ladies Hostel, Medical Center |
| Venues and landmarks | Clock Tower, Main Auditorium, Mini Auditorium, Open Air Theatre, Sports Complex, SSN Cricket Ground, SSN Football Ground, SSN Fountain |

</details>

## Fair use, built in

Limits stop one person from crowding out everyone else. A "day" means the last 24 hours.

| What you can do | Limit |
|---|---|
| Requests waiting on the board at once | 3 |
| New requests in a day | 8, of which 2 can be marked "unable to go" |
| Pickups you are carrying at once | 2 |
| Pickups you accept in a day | 8 |
| Pickups you give back or let lapse in a day | 3, then no new accepts for a day |
| Reports in a day | 5 |

- If many people tap the same request, **only one gets it**. The others are told it has been taken.
- If a volunteer accepts and never collects, the pickup **lapses by itself**.
- Only the person who asked (or the coordinator) can cancel a request. A volunteer can only give it back.
- Very fast repeated requests are slowed down automatically.

## Safety and privacy

- **Never share login, banking or payment codes.** The app never asks for delivery codes.
- Your phone number is shown **only to the one person you are matched with**, and only while the pickup is active.
- Meet in public. Either side can **report a problem**, and a coordinator can block an account.
- You can **delete your account** from your profile. If a report about you is still open, a scrambled fingerprint is kept so deleting can't be used to dodge it.
- Signing in uses Google. The app never sees your password.

## What it costs

Nothing to use. It is built to run on Cloudflare's free plan, with no payment method and no paid services. If the free daily allowance ever runs out, the app shows errors until the next day.

## Honest limits

- It does **not** check that someone is currently enrolled, how old they are, or that a typed name or phone number is really theirs. Google confirms the college account. For student addresses, the app reads the Digital ID from the address and closes sign-in after 31 July, four years after joining. The coordinator can list exceptions.
- At the handover, ask to see the college ID card.
- There are no push notifications. Open screens refresh on their own about once a minute or faster.
- The speed limits are approximate. Someone determined to flood the site could still use up the free daily allowance and take it offline until it resets.
- Before real campus use, the [launch checklist](docs/LAUNCH_CHECKLIST.md) has checks a person must complete.

---

## For developers

### Run it on your computer

You need [Node.js 24 or newer](https://nodejs.org) and [pnpm](https://pnpm.io/installation).

```bash
git clone https://github.com/Vignesh150606/Get-it.git
cd Get-it
pnpm install
pnpm dev
```

Open the address it prints and add `/demo`. The demo needs no account, no keys and no internet after the first load.

To run your **own** live copy with sign-in and a database, follow [SETUP_LIVE.md](docs/SETUP_LIVE.md). It uses `wrangler.live.jsonc`, where you put your own database ID.

### Is it safe to download this code?

Yes, for both sides. Downloading or copying this repository gives **no access to the running app or its data**.

- No passwords, keys or student details are stored in the repository. The live secrets are kept in Cloudflare.
- `wrangler.prod.jsonc` names the original deployment. Those names and IDs do nothing without the owner's Cloudflare login. Please use your own copy of `wrangler.live.jsonc` instead.
- Please test on your own computer, never against the live app.

### Check your changes

```bash
pnpm lint
pnpm test
pnpm build
pnpm e2e
```

`pnpm e2e` also needs Google Chrome installed.

### What is inside

| Folder | What it holds |
|---|---|
| `src/` | The screens (React). `src/demo` is the made-up campus, `src/live` is the real app |
| `src/domain/` | The pickup rules and the list of campus places, shared by screens and server |
| `worker/` | The server (a Cloudflare Worker). `limits.ts` holds the daily limits |
| `migrations/` | Database changes, applied in order |
| `tests/`, `e2e/` | Server, misuse and browser tests, all using made-up data |
| `docs/` | [How it works](docs/HOW_IT_WORKS.md), [decisions](docs/ASSUMPTIONS.md), [deploying](docs/DEPLOY.md), [more pictures](docs/screenshots/README.md) |

<div align="center"><sub>A student volunteer project.</sub></div>
