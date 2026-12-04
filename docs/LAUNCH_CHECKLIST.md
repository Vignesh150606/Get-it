# Launch checklist

The competition link opens the fictional public demo. The live app at /app shares that site and Worker, deployed with wrangler.prod.jsonc. The live app admits any account on an allowed college domain, so complete the checks below before real campus use. Where sections 3 and 4 name wrangler.pilot.jsonc, use wrangler.prod.jsonc for this combined site. Owners perform these steps when ready.

## 1. Publish the competition build

- [ ] Confirm originality and AI-assistance rules with the challenge organizer. Complete the student's own decision notes in [SUBMISSION.md](SUBMISSION.md).
- [ ] From the project root, run the following PowerShell commands. Check every result before continuing.

```powershell
pnpm install --frozen-lockfile
pnpm lint
pnpm test
pnpm build
pnpm e2e
pnpm exec wrangler login
pnpm exec wrangler whoami
pnpm exec wrangler d1 migrations apply DB --remote --config wrangler.prod.jsonc
pnpm exec wrangler deploy --config wrangler.prod.jsonc
```

- [ ] Use Workers Free and the included workers.dev address. This updates the combined live and demo site. `wrangler.jsonc` publishes a separate static preview under its own name and does not touch the live app. Copy the exact public URL into the submission sheet. If prompted for payment details, return to the Free setup. [Deployment guide](DEPLOY.md)
- [ ] Open the URL in a private phone window. Finish the fictional pickup and check that /app shows either campus sign-in or "Live mode is switched off" with a way back to the demo. Install testing uses a regular browser tab where the OS allows installation.
- [ ] On Android, test the install card and browser menu fallback. On iPhone, use Safari → Share → Add to Home Screen. Open the installed app, load the demo once, then test it in airplane mode. Visiting the pilot while offline should offer the fictional demo. Check focus order with TalkBack or VoiceOver, including the pickup timeline and status changes. [Apple installation instructions](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios)

## 2. Decide who can use the separate live pilot

| Google OAuth audience | Trade-off | When to use |
|---|---|---|
| External, Testing | Configure the named test users in Google Auth Platform. Google's basic identity-scope exception means this setting alone cannot enforce a private guest list. | Recommended for a small, time-limited rehearsal using designated Workspace accounts. |
| Internal | A college-owned Cloud Organization project limits sign-in to that organization. Its admins control project access and app policies. Organization membership can include staff and alumni. | Prefer for an institution-owned pilot once the college agrees to operate it. |
| Published External | Google accounts can attempt authorization. Public branding or additional scopes may require review. Publication increases the operator's support obligations. | Defer for this entry. It adds no benefit to the fictional public demo. |

Every sign-in requires a verified email. Any account on a domain in ALLOWED_EMAIL_DOMAINS is admitted. An @gmail.com address needs an exact match in the private TESTER_EMAILS setting. Removing a domain or listed address cuts access on subsequent requests after the configuration update, and the coordinator can block an individual account. The app cannot verify enrollment, age or who controls a typed phone number. [Google audience rules](https://support.google.com/cloud/answer/15549945?hl=en) · [Google token verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token). Checked 4 December 2026.

- [ ] Obtain a named operator, college authorization, approved campus points and eligible tester list. Agree who checks eligibility, age and applicable consent before invitation, responds to incidents, owns the data and handles deletion, grievance requests, retention, exports and backups. Supply the coordinator's actual contact in each private invitation.
- [ ] Follow [SETUP_LIVE.md](SETUP_LIVE.md) for exact D1, migration, OAuth, secret and separate pilot deploy steps. Register the exact pilot HTTPS origin. Keep real addresses, phone numbers, IDs, session cookies and secrets out of Git, screenshots and public material.
- [ ] Set ALLOWED_EMAIL_DOMAINS to the college domain, TESTER_EMAILS to any individually listed Gmail addresses, and ADMIN_EMAILS to the coordinators. A coordinator outside the college domain must also be in TESTER_EMAILS. Apply the config to the pilot Worker. No database role insert is needed. Verify a coordinator sees Coordinator desk and a regular tester cannot open coordinator actions.
- [ ] Confirm the free account limits and live sign-in with test accounts. If verification is incomplete on 12 December, keep LIVE_MODE off and submit the static URL.

## 3. Enable and rehearse on two phones

Run either command from the project root using the private config for the verified pilot database. Use --local with wrangler.live.jsonc for rehearsal.

```powershell
pnpm exec wrangler d1 execute DB --config wrangler.pilot.jsonc --remote --command "UPDATE settings SET value='on' WHERE key='LIVE_MODE'"
pnpm exec wrangler d1 execute DB --config wrangler.pilot.jsonc --remote --command "SELECT value FROM settings WHERE key='LIVE_MODE'"
```

1. Phone A and phone B sign in with different named testers. Each reads How we verify you and the first-pickup steps, then saves a profile and affirmative consent. Check the non-college, uninvited and live-off messages separately. Use synthetic profile details for rehearsal.
2. A posts a prepaid meal and a public handover point. B refreshes, reads the delivery-code rule and accepts. A refreshes My requests. Check that the board carries no phone and that each participant sees only the other participant's contact in the active detail.
3. B marks Collected at gate, then Handed over. A refreshes and confirms. Reopen each detail and check contact has disappeared. A coordinator checks the monthly CSV for one credited handover and no phone column.
4. On a second sample pickup, report a missed handover. Verify contact disappears. Have the coordinator resolve the case or block a designated disposable tester. That tester should lose access and see the block explanation on sign-in. Delete a disposable profile and verify the previous session no longer works.
5. Disconnect a phone. Check live mode directs you to the demo, which still works after its first online load. Reconnect and refresh the pickup before repeating an action.

## 4. Stop or roll back

- [ ] If the pilot fails, turn it off first. Verify the off message on /app and that the public demo remains usable.

```powershell
pnpm exec wrangler d1 execute DB --config wrangler.pilot.jsonc --remote --command "UPDATE settings SET value='off' WHERE key='LIVE_MODE'"
```

- [ ] Record the affected version and any open pickups. Have the coordinator reconcile any items already collected.
- [ ] In Cloudflare Workers & Pages → the affected Worker → Deployments, choose a known-good compatible version and roll back. For the public site, select the static Worker. For the pilot, keep the flag off. A Worker rollback changes code and assets; D1 data and migrations have a separate lifecycle. Check schema compatibility before proceeding. Never roll back to a pilot version that bypasses the named-tester restriction.
- [ ] Retest in a fresh private window and reopen the installed app online to update its static files. Re-enable the pilot only after the two-phone rehearsal passes. [Cloudflare rollback guide](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)
