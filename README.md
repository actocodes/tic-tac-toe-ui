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
- Backend URL: `NEXT_PUBLIC_API_URL` (defaults to JSONPlaceholder for the example).

Browser telemetry uses the public Faro endpoint only. Do not put credentials in
frontend environment variables. Restrict the receiver with deployment-level
origin, rate, and payload controls.

The example feature works without configuration using the public,
no-auth JSONPlaceholder API (`GET /todos/1`). It validates the response before
mapping it into a domain model. Set `NEXT_PUBLIC_API_URL` to your backend base
URL to use another API; update the example endpoint and schema to match its
contract.

Local Compose also starts `tic-tac-toe-api-app:latest` as `backend`, exposing its
port 8010 at `http://localhost:8010`. Authenticate
with its registry before starting Compose if the image is private. Add any
environment variables, dependencies, or persistent storage required by the
image to `docker-compose.yml`. This does not change the example API URL:
set `NEXT_PUBLIC_API_URL` to a browser-reachable backend URL and adapt the
endpoint and schema above. Configure the backend's CORS policy for the frontend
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

The approved logo variants are in `public/brand/`. The header and browser icon
switch between the light- and dark-mode assets automatically; use the available
horizontal, vertical, or icon-only variants when adapting the starter. Use the
Color theme control to follow the system setting or force light or dark mode.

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
