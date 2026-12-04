# Run the optional live service

The public submission uses the static config in wrangler.jsonc. The separate wrangler.live.jsonc serves the same static files and routes /api/* to a Worker backed by D1. Campus mode is at /app. The migration sets LIVE_MODE to off. Project checks use fictional records and a test-only signing key. They do not need Google, a Cloudflare account or a payment card.

## 1. Verify locally on Windows

Use PowerShell with Node 24 LTS or newer, pnpm 11 and Chrome installed. Run from the repository:

```powershell
Set-Location -LiteralPath 'D:\Downloads\Get it'
pnpm install --frozen-lockfile
pnpm lint
pnpm test
pnpm build
pnpm e2e
pnpm exec wrangler d1 migrations apply DB --local --config wrangler.live.jsonc
pnpm exec wrangler dev --local --config wrangler.live.jsonc --ip 127.0.0.1 --port 8787
```

Open http://localhost:8787/demo and http://localhost:8787/app in a private window. The initial live-off message is expected. In a second PowerShell window, run the following from the same directory to enable only the local database:

```powershell
pnpm exec wrangler d1 execute DB --local --config wrangler.live.jsonc --command "UPDATE settings SET value='on' WHERE key='LIVE_MODE'"
Invoke-RestMethod 'http://localhost:8787/api/me'
```

A signed-out response is JSON null. Refresh /app and choose Continue with Google after completing steps 2 and 3. The automated integration test verifies real signature validation against an isolated synthetic issuer fixture, D1 writes and authorization. Only a configured real Google Workspace test user can verify the Google-hosted consent and account selection prompts. Never commit tokens, email addresses, operator configuration or screenshots from that run.

## 2. Configure Google Identity Services

In Google Cloud Console, select a project and open **Google Auth Platform**. Under Branding, set the app name, support email and developer contact. Under Audience, choose **External** and keep the publishing status **Testing**. Add designated Workspace test accounts under Test users. Use accounts created for testing in an allowed hosted domain. A public Gmail account has no hosted-domain claim and is accepted only when its exact address is in TESTER_EMAILS. Google may show fewer consent steps for basic sign-in. The Worker checks the hosted domain or listed Gmail address, and the verified email, independently. Test-user configuration alone is not operator or age verification.

Under Clients, choose **Create client → Web application**. Add the exact **Authorized JavaScript origins** you will use, including http://localhost and http://localhost:8787 for this local test. For an owner-published pilot add its exact HTTPS origin without a path. Open the hostname you registered. The GIS popup returns the credential to JavaScript. No redirect endpoint or Google client secret is required by this flow. Copy the public web client ID.

[Google web client setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) · [Google token verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token). Checked 4 December 2026.

## 3. Set local secrets and test the login

Stop Wrangler with Ctrl+C. The following creates a new local secrets file and opens it for editing. Use a valid web client ID, allowed Workspace domains and comma-separated named TESTER_EMAILS. Put each coordinator in both TESTER_EMAILS and ADMIN_EMAILS. Keep real student accounts out of the public submission.

```powershell
if (Test-Path -LiteralPath .dev.vars) { throw 'A local settings file already exists. Edit it instead.' }
$nonceKey = node -e "process.stdout.write(require('node:crypto').randomBytes(48).toString('hex'))"
$template = Get-Content -Raw -LiteralPath .dev.vars.example
[IO.File]::WriteAllText((Join-Path (Get-Location) '.dev.vars'), $template.Replace('replace-with-a-random-secret-of-at-least-32-characters', $nonceKey))
Remove-Variable nonceKey,template
code .dev.vars
```

After saving:

```powershell
pnpm exec wrangler dev --local --config wrangler.live.jsonc --ip 127.0.0.1 --port 8787
```

Use two separate browser profiles with designated test identities. At /app, sign in, complete the consent form and use synthetic contact details. Post from one account and accept from the other. Open My fetches to collect and hand over. Use My requests in the first window to confirm. Use Refresh to obtain current state after the other person's action. In an active match, submit a report and verify both numbers disappear. A configured coordinator can resolve the case, block the reported account or revoke a service credit. Export a month and inspect name, optional Digital ID, India date and count. No phone column is exported.

## 4. Owner-only Cloudflare setup, if the operator approves a pilot

Keep the public submission on the static address. If using a separate live test site, choose Workers Free and use a free workers.dev hostname. No paid service or billing upgrade is required by this design. The following remote operations are for the account owner. None were run during Phase 3.

```powershell
pnpm exec wrangler login
pnpm exec wrangler whoami
pnpm exec wrangler d1 create get-it-campus
Copy-Item -LiteralPath wrangler.live.jsonc -Destination wrangler.pilot.jsonc
code wrangler.pilot.jsonc
```

Copy the returned database UUID into database_id in the private pilot config. Set an unused Worker name, GOOGLE_CLIENT_ID, ALLOWED_EMAIL_DOMAINS, TESTER_EMAILS and ADMIN_EMAILS. The all-zero example UUID with final digit 1 in the tracked config is for local development. Keep the private config untracked. Run:

```powershell
pnpm exec wrangler d1 migrations apply DB --remote --config wrangler.pilot.jsonc
pnpm build
pnpm exec wrangler deploy --config wrangler.pilot.jsonc
pnpm exec wrangler secret put NONCE_SECRET --config wrangler.pilot.jsonc
```

At the secret prompt enter a new, independently generated random secret of at least 32 characters from your password manager. Store it securely. Register the resulting pilot URL's origin in Google Auth Platform. The worker stays closed until its D1 flag is set. Verify the operator, college, test account eligibility, retention and grievance contact before enabling any real pilot. Keep all public judging data fictional.

Enable or disable the service immediately by updating its settings row:

```powershell
pnpm exec wrangler d1 execute DB --remote --config wrangler.pilot.jsonc --command "UPDATE settings SET value='on' WHERE key='LIVE_MODE'"
```

```powershell
pnpm exec wrangler d1 execute DB --remote --config wrangler.pilot.jsonc --command "UPDATE settings SET value='off' WHERE key='LIVE_MODE'"
```

For local tests replace --remote with --local and use wrangler.live.jsonc. Test the off state in a private window. The next API access reports that live mode is off. The landing and demo continue to load. If Google login, D1 capacity or verification is unresolved on 12 December, use the [static-only submission](DEPLOY.md).

[Wrangler D1 commands](https://developers.cloudflare.com/workers/wrangler/commands/d1/) · [Cloudflare secrets](https://developers.cloudflare.com/workers/configuration/secrets/) · [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/). Checked 4 December 2026.
