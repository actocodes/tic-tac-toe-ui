# tic-tac-toe-ui

Generated with the IDP Copier template.

## Framework

- Framework: Next.js
- Language: TypeScript
- UI components: `@actocodes/next-components`
- Service port: 8000
- Local PostgreSQL: disabled
- Production output: static files
- Browser telemetry: disabled in development; configure the public Faro receiver URL before building static assets.
- Backend URL: `NEXT_PUBLIC_API_URL` (defaults to `http://localhost:8010` for authentication).

Browser telemetry uses the public Faro endpoint only. Do not put credentials in
frontend environment variables. Restrict the receiver with deployment-level
origin, rate, and payload controls.

The welcome screen connects to the identity API for sign-in, registration,
guest sessions, and password recovery. Set `NEXT_PUBLIC_API_URL` at build time
to the browser-reachable backend URL. Use HTTPS for deployed frontend and API
origins and configure the backend CORS policy for the frontend origin.
Authentication tokens are kept in session storage for the current browser tab;
signing out revokes the token.

The lobby displays the backend's recent player count and sends a presence
heartbeat every 25 seconds. The local setup screen supports same-device or
computer mode, mark selection, and computer difficulty. The backend validates
moves, plays the computer's turns, and maintains the session scoreboard.
Same-device and computer games require a connection to the API. The current
game can be restored in the same browser tab after a reload; rematches keep the
session score, which can be viewed and reset from setup. Computer matches can
also be resigned. Casual and ranked matchmaking, private rooms and invitations,
online rematches, history, leaderboard, profile settings, and match reports use
the multiplayer and identity APIs. Ranked availability and eligibility are
decided by the backend. Online games poll for updates and send presence
heartbeats while the board is open; the backend handles disconnect forfeits.
Private room codes are retained while navigating in the current session, but
not after a page reload. Presence expires on the backend if the browser closes
before it can notify the server.

The theme preference is stored in browser local storage. The saved preferred
mark is used when opening local or computer setup. Sound and haptic feedback
are used for confirmed moves when supported by the browser.

Configure the backend's `IDENTITY_RECOVERY_URL` as the frontend HTTPS URL ending
in `/account-recovery/change-password`. The recovery screen removes the reset
token from the URL fragment and does not initialize browser telemetry. Existing
`/play#token=...` recovery links continue to work. Password recovery requires
the backend's SMTP configuration; see the identity API documentation.

The static export includes `/` for authentication, `/account-recovery` for
requesting a reset, and `/account-recovery/change-password` for setting a new
password. Authenticated pages are `/lobby`, `/play/local`, `/play/board`,
`/play/online`, `/play/online/private`, `/invitations`, `/stats`,
`/leaderboard`, and `/profile`. Configure static hosting to serve extensionless
URLs as their corresponding exported HTML files, including on direct visits and
reloads. Visitors without a session are sent to the sign-in page.

Local Compose also starts `tic-tac-toe-api-app:latest` as `backend`, exposing its
port 8010 at `http://localhost:8010`. Authenticate
with its registry before starting Compose if the image is private. Add any
environment variables, dependencies, or persistent storage required by the
image to `docker-compose.yml`. Configure the backend's CORS policy for the frontend
origin when needed; the Compose hostname `backend` is not reachable by browsers.

Feature API modules use the shared Axios client factory in `src/shared/lib/http-client.ts`.
The query hook passes the build-time backend URL to the API; the factory reuses
the client for that URL and configures common headers, timeout, and retries.
TanStack Query manages server state; Zustand manages client-only state.

Configure a Grafana Alloy Faro receiver to forward logs to Loki and traces to
Tempo before enabling browser telemetry. The Alloy Faro receiver is currently
public preview; validate its support status before production use. Static
assets embed the configured receiver URL at build time; use a rebuild to change
it.

See [DESIGN_TOKENS.md](./DESIGN_TOKENS.md) for the token source, font override,
and theme controls.

## Icons

Import icon data from `@iconify-icons/lucide` and pass it to the shared
`Icon` component's `icon` prop. Icons are bundled with the app and do not
require an icon API at runtime.

## Brand assets

The tic-tac-toe logo is in `public/brand/tic-tac-toe.svg`. The same mark is used
in the app headers and browser icon; `public/brand/apple-touch-icon.png` is its
180-pixel version for Apple devices. The mark works in both color themes.

## Requirements

- Docker Compose and `just`
- Node.js 20+ and pnpm for running commands outside Docker

## Commands

```sh
just prep
just dev
just test
just lint
just run
```

`just prep` installs project dependencies. `just run` builds TypeScript
applications and starts the app in production mode. FastAPI has no separate
build step, so `just run` starts Uvicorn without reload in production mode.
FastAPI and NestJS require `OTEL_EXPORTER_OTLP_ENDPOINT` when run in production;
set it in `.env` before running `just run`.

Install the Playwright browser once with `pnpm exec playwright install chromium`,
then run the end-to-end static page smoke test with `pnpm run test:e2e`.

`just dev` starts the local app without a telemetry collector or browser receiver.
Application logs are written to stdout.
Telemetry is initialized only outside development; configure its OTLP endpoint in the deployment environment.
Copy `.env.example` to `.env` before changing local environment settings.

## Template updates

Install or upgrade the private `actocodes-template` CLI, then run this from the
project directory:

```sh
actocodes-template update
```

The project must be committed to Git with `.copier-answers.yml` tracked, and
the working tree must be clean. Review any template changes and run the
project's checks before committing the update.

## Shared package registry

The `.npmrc` configures the `@actocodes` scope for GitHub Packages and reads
its token from `NODE_AUTH_TOKEN`. Copy `.env.example` to `.env` and set
`NODE_AUTH_TOKEN` to a GitHub classic personal access token with `read:packages`
permission and access to the `@actocodes` packages before running `just prep` or
`just dev`.
The same token must be available when installing dependencies outside Docker.
CI uses the `NPM_TOKEN` secret. For Python projects, configure the private PyPI
index and its `PYPI_USERNAME`/`PYPI_PASSWORD` credentials instead.

```sh
just prep
```

## GitHub Actions

The generated workflow calls reusable workflows from the platform repository.
Update the marked platform repository references, configure the package
registry token or credentials needed by the selected language, and publish
the platform workflows under the referenced version. Main-branch image
publication requires GitHub Packages write access. ArgoCD verification also
requires the marked application settings, a read-only token, and GitOps
automation that updates the application to the published image tag.
For static frontend services, set the `FARO_URL` repository variable before
publishing so the public receiver URL is embedded during the image build.
