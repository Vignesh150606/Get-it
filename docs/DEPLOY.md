## Current public site

[Live app](https://get-it-campus-demo.get-it-campus.workers.dev/app) and [fictional demo](https://get-it-campus-demo.get-it-campus.workers.dev/demo) share one hostname. Use the checked-in wrangler.prod.jsonc to update this combined site. Its keep_vars setting preserves dashboard-managed pilot settings. The static-only commands below publish a separate fallback preview under its own Worker name, get-it-static-preview. For the combined site, run:

~~~powershell
pnpm build
pnpm exec wrangler d1 migrations apply DB --remote --config wrangler.prod.jsonc
pnpm exec wrangler deploy --config wrangler.prod.jsonc
~~~

# Publish the static demo from Windows

Phase 2 prepares the build for a permanent Workers Free account. The project does not need a payment method, domain purchase, database, API keys or Google login. Use the workers.dev address included with the account. The only command below that publishes files is the final Wrangler deploy command. The project has not been deployed by the assistant.

## Build and check locally

Install Node.js 24 LTS or newer, pnpm 11 and Google Chrome. From PowerShell:

```powershell
Set-Location -LiteralPath 'D:\Downloads\Get it'
pnpm install --frozen-lockfile
pnpm lint
pnpm test
pnpm build
pnpm e2e
```

The build type-checks and writes dist. The browser test starts its own static preview on port 4198 and uses an isolated Chrome context at 375 px. It blocks API and external requests, then switches offline after local assets load. To inspect manually:

```powershell
pnpm preview --host 127.0.0.1 --port 4174
```

Open the address printed by Vite in a private window, then /demo. The page, script, styles and fonts need an initial download. After that, all demo interactions work locally. Opening the optional external WhatsApp share link uses the visitor's connection.

## One-time account and CLI login

Create or sign in to a Free account in the Cloudflare dashboard and verify the account email. In Workers & Pages, select Workers Free and register your free workers.dev subdomain if prompted. Skip paid upgrades and custom domain registration. If a screen requires a card, stop there and verify that Workers Free was selected. Select an unused Worker name in wrangler.jsonc if get-it-static-preview already belongs to a different project in your account.

```powershell
pnpm dlx wrangler@4 login
pnpm dlx wrangler@4 whoami
```

Allow Wrangler in the browser and return to PowerShell. Check the account name before proceeding. A future login may be needed if its authorization expires.

## Publish when ready

```powershell
pnpm dlx wrangler@4 deploy --config wrangler.jsonc
```

Select your Free account if prompted. Copy the exact workers.dev URL printed at the end. The configuration uploads only dist and serves index.html for browser navigation, including direct visits to /demo/profile. Open the public URL and /demo in a new private window. Post as Anu, accept and hand over as Kavin, then confirm as Anu. Save the public URL for the Phase 4 submission checklist. Publishing and this public-URL check are owner actions and remain pending.

[Cloudflare static assets](https://developers.cloudflare.com/workers/static-assets/) · [Static asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) · [Wrangler authentication](https://developers.cloudflare.com/workers/wrangler/commands/general/). Checked 4 December 2026.
