# Contributing

## Setup

Node 22, pnpm 10 and Bun 1.3 or later. Docker is needed by the Redis and
infrastructure tests.

```bash
pnpm install
cp starters/voip-rtc/.env.example starters/voip-rtc/.env
RTC_E2E_FAKE_PROVIDER=1 pnpm dev:voip-rtc   # simulated model, no key needed
```

## Before a pull request

```bash
pnpm audit:solid     # audits, types, builds, every test that runs unattended
pnpm pack:dry-run
```

After a change to the starter's UI or voice flow, also run the browser smoke:

```bash
pnpm --filter @voiceagentsdk/starter-voip-rtc exec playwright-core install chromium
pnpm audit:browser   # or CHROMIUM_PATH=/path/to/chrome pnpm audit:browser
```

`test:db` and `test:knowledge-tool` need a Postgres database, a Voyage key and a
compiled knowledge draft, so no suite runs them.

## Rules the audits enforce

- 300 lines at most per hand-written file, scripts, tests and CSS included;
- 5 runtime exports at most per module, one component per `.tsx`;
- `src/` never imports a starter, and gets credentials through
  `SecretResolverPort` only;
- a new public export is declared in `scripts/public-api/manifest.ts`;
- a new `test:*` script belongs to `scripts/quality/matrix.ts`.

Describe a behaviour change in `CHANGELOG.md`. Report vulnerabilities as
described in `SECURITY.md`, not in an issue.
