# Instructions for Coding Agents

These are the project owner's engineering preferences. Apply them alongside the application requirements and any more specific repository instructions.

## Work Carefully

- Read the existing code, tests, documentation, and nearby examples before making changes. Follow the repository's conventions and use its existing commands.
- Preserve existing behavior. Ask before changing already existing behavior; do not treat a request to refactor or improve code as permission to change user-visible behavior.
- Keep changes focused. Prefer the smallest design that meets the requirement, and explain necessary deviations.
- Before a substantial implementation or automation change, identify the affected user flows, domain boundaries, data ownership, contracts, and failure cases. Keep this design work lightweight.
- Prefer built-in language and framework APIs over adding dependencies or reimplementing existing capabilities.

## Architecture

- For a fresh codebase, establish a lightweight layered architecture from the start: presentation, application/domain logic, and infrastructure or data access. Keep the layers clear without creating empty abstractions that a small feature does not need.
- Organize code around features and domain capabilities. Keep related UI, application logic, API clients, and tests discoverable together.
- Keep business rules independent of React, Next.js, network clients, and other infrastructure where practical. Components should present state and handle user interaction, not become the home for business rules or data access.
- Do not couple application/domain logic directly to external databases, HTTP endpoints, SDKs, or provider-specific clients. Define narrow application-owned interfaces and implement them in replaceable infrastructure adapters; keep endpoint details out of business logic and make adapters easy to fake in tests.
- Prefer a modular application. Add separately deployed services or independently deployed frontends only for a clear ownership, deployment, scaling, isolation, or technical need.
- Apply DRY thoughtfully. Share stable concepts with the same semantics; keep divergent feature behavior separate, even when some implementation is duplicated. Avoid growing catch-all `shared`, `common`, or `utils` modules.
- Prefer object-oriented design to a purely functional style when it fits the domain and framework. Use classes for cohesive stateful responsibilities; do not force classes for simple stateless transformations.

## Next.js and Frontend

- Keep this application statically exportable. Do not introduce server-only runtime requirements, dynamic server features, or database access into the frontend.
- Prefer Tailwind CSS utility classes for styling. Import Iconify icon data locally and pass it to the shared `Icon` component's `icon` prop; do not rely on a remote icon API at runtime.
- Prefer `@actocodes/next-components` for shared UI primitives; retain native semantic elements for navigation and content.
- Treat `tokens.css` as a generated copy of the IDP design-system tokens. Do not edit it directly; use `copier update` to receive token updates and review the generated changes.
- Prefer semantic Tailwind token utilities such as `bg-surface-bg`, `text-text-primary`, `border-border-subtle`, and `bg-brand-primary` over hard-coded colors. Preserve light/dark behavior and use the status, spacing, radius, shadow, and motion tokens where applicable.
- Override the font through `--font-sans-override`; do not change the core font token for application-specific typography.

## Typography Rules

- Never combine raw `text-{size}` and `font-{weight}` utilities (for example `text-2xl font-bold` or `text-sm font-medium`) on headings, paragraphs, or labels.
- Use semantic HTML elements (`h1`–`h3`, `p`), the package `Text` component, or composite `type-*` utilities: `type-display`, `type-h1`, `type-h2`, `type-h3`, `type-body`, `type-body-sm`, `type-label`, and `type-caption`.
- Do not override a role's size, weight, line-height, or letter-spacing with additional utilities.
- The browser must never connect directly to a database. Put remote data access behind a clear API boundary; keep API clients separate from presentation components.
- Keep route and layout files under `src/app` focused on routing and composition. Put substantial feature UI and behavior in cohesive feature modules; keep truly generic visual primitives small and reusable.
- Respect React server/client component boundaries. Add client components only when interaction or browser APIs require them; keep secrets and server-only modules out of browser bundles.
- Use semantic, accessible HTML and preserve responsive behavior. Prefer framework and browser primitives before adding a UI or state-management dependency.
- Use TypeScript types to make data and states explicit. Avoid magic strings and broad or ambiguous types.

## Code and Quality

- Keep functions, components, classes, and modules focused. Prefer guard clauses and shallow control flow; extract a well-named helper when it clarifies a distinct operation.
- Let names and types explain what code does. Comment on non-obvious intent, business rules, constraints, or warnings—not routine implementation details.
- Handle failures explicitly. Do not hide errors behind broad catches, silent defaults, or success-shaped fallbacks. Validate untrusted data at system boundaries.
- Test business rules and failure paths at the appropriate level. Cover critical user journeys with end-to-end tests, organized around user goals rather than fragile page implementation details.
- Run the existing formatter, lint, type-check, tests, and build checks relevant to the change. Use the `Justfile` and `README.md` for project commands; do not claim checks passed unless they ran.

## Security and Operations

- Never commit secrets or expose them in examples, browser bundles, logs, or test output. Grant components only the access they need.
- Keep internal diagnostics and stack traces out of user-facing errors. Use safe error messages and a correlation identifier when appropriate.
- Log deliberately and redact credentials, tokens, payment data, and sensitive personal information. Shared structured logs use `timestamp`, `level`, `message`, `trace_id`, and `span_id`; send application logs to stdout.
- Keep application telemetry disabled in development. Browser telemetry must use a browser-compatible SDK; never import a Node.js telemetry package into a browser bundle or start telemetry collectors/receivers as part of development.
- Review the final diff for unintended behavior, unnecessary complexity, security exposure, and missing tests or documentation. Report what changed and which checks ran.

<!-- idp:file-structure:start -->
## IDP file structure

Treat tic-tac-toe-ui as a frontend-only static export that talks to a backend over HTTP.

Keep the source tree organized as follows, and create only layer folders a feature needs:

```text
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   └── <route>/page.tsx
├── features/<feature-name>/
│   ├── components/              # Feature-specific presentation
│   ├── hooks/                   # Client state and data hooks
│   ├── services/                # Framework-agnostic business rules and DTO mapping
│   ├── api/                     # Backend HTTP access
│   ├── schemas/                 # Boundary validation schemas
│   ├── types/                   # Domain and DTO types
│   ├── constants/
│   ├── __tests__/
│   └── index.ts                 # Feature public API
└── shared/
    ├── components/ui/           # Feature-agnostic UI primitives
    ├── lib/                     # HTTP client, logger, query client
    ├── hooks/
    ├── utils/
    ├── config/
    └── types/
```

Keep responsibilities and dependencies directional:
- Keep `app/` routes and layouts thin; compose feature public APIs and shared code only.
- Put feature UI in `features/<name>/components/`.
- Prefer TanStack Query in `features/<name>/hooks/` for server state and data; prefer Zustand there for client state.
- Keep framework-independent business rules and DTO-to-domain mapping in `features/<name>/services/`.
- Put all backend HTTP access in `features/<name>/api/`.
- Validate boundary data in `features/<name>/schemas/`.
- Define domain and DTO types in `features/<name>/types/`.
- Put feature-owned constants in `features/<name>/constants/`.
- Put feature-focused tests in `features/<name>/__tests__/`.
- Expose each feature's public API from `features/<name>/index.ts`.
- Promote code to `shared/` only when two or more features need the same feature-agnostic capability.

Within a feature, keep imports flowing `components -> hooks -> services -> api`; schemas, types, and constants may be imported by any layer and must import nothing from other layers. Allow features to import shared code, but never allow shared code to import from features or app. Allow app code to import shared code and feature `index.ts` files only. Never import another feature's internals; use its `index.ts`. Keep backend `fetch` calls and shared HTTP-client use in `api/` only.

Use the shared Axios client factory for HTTP calls from feature `api/` modules; pass the build-time backend URL from the query hook and configure common headers, timeouts, and retries in the client. Avoid duplicating request retry policies in query hooks.

### Never do this

- Never add Server Actions, `app/api/**` route handlers, or `middleware.ts`.
- Never use `cookies()`, `headers()`, ISR, `revalidate`, `redirects()`, or `rewrites()`.
- Never optimize images with `next/image`; keep `images: { unoptimized: true }`.
- Never remove `output: "export"` or add request-time data fetching.
- Fetch data through client hooks or at build time only, never at request time.
- Never add a dynamic route segment without `generateStaticParams`.
- Never read browser environment variables without the `NEXT_PUBLIC_` prefix; use `NEXT_PUBLIC_API_URL` for the backend base URL.
- Never add `server-only`; there is no server at runtime.

### Where does new code go?

- New UI -> `features/<name>/components/`.
- New backend call -> `features/<name>/api/`.
- New business rule -> `features/<name>/services/`.
- Shared primitive -> `shared/`, only when at least two features need it.
- New route -> a thin file in `app/` composing a feature.

Before finishing a task, run `pnpm run lint`, `pnpm run typecheck`, and `pnpm run build`.
<!-- idp:file-structure:end -->

## UI Content & Microcopy Standards

1. **Voice & Tone**: Write in a warm, conversational, Stripe-inspired voice. Use natural contractions (`you're`, `we've`, `didn't`). Keep copy concise and scannable. Never use exclamation marks in error or warning states.
2. **Sentence Case Everywhere**: Use sentence case for all page titles, section headers, buttons, tabs, badges, and form labels (`"Create new workspace"`, NOT `"Create New Workspace"`).
3. **Standardized CTA Verbs**:
   - Use **Save** / **Cancel** when updating existing data.
   - Use **Create** when generating a new resource; use **Add** / **Remove** when associating or unlinking items in a list.
   - Use **Delete** strictly for permanent, destructive actions (must trigger `ConfirmDialog`).
   - Use **Sign in** and **Sign out** (never *Log in* or *Log out*).
   - Button labels must be specific verb + noun phrases (`"Save changes"`, `"Delete project"`) rather than vague `"Submit"` or `"OK"`.
4. **Error & Empty State Formula**:
   - Every error message must follow **[What happened] + [How to fix it]** in plain language. Never expose raw HTTP status codes, database errors, or technical jargon to users.
   - Empty states must explain what belongs in the view and provide a single clear next action.
5. **Numbers & Dates**: Use numerals for all counts (`"3 team members"`, `"0 results"`). Format dates cleanly (`"Nov 27, 2026"`) and use locale-aware currency formatting.

## Component API Documentation

Before writing or changing UI code, read `node_modules/@actocodes/next-components/COMPONENTS.md`. Use it as the source of truth for exported component and pattern names, supported variant props, and usage APIs; don't guess or invent them.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
