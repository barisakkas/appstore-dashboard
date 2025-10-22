-------------- NextJ template ----------------
This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/basic-features/font-optimization) to automatically optimize and load Inter, a custom Google Font.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.

-----------NextJ template End -----------------------

Added general information + personal notes on scaffolding / frameworks & approaches used below.

## Mini Dashboard Notes (Challenge)

### What this app does

- Dashboard to moderate app submissions.
- Server pagination with search and status filter.
- Actions: Approve, Reject, Flag (optimistic UX via React Query).

### Run locally

```bash
npm install
npm run dev
# http://localhost:3000
```

### Mock API Endpoints

- `GET /api/apps?page=1&pageSize=10&search=&status=` → returns `{ data, page, pageSize, total }`
- `PATCH /api/apps/:id` with `{ action: 'approve'|'reject'|'flag' }` → returns updated item

### Frontend Data Layer

- TanStack Query v5 with `placeholderData: keepPreviousData` for smooth pagination.
- MUI DataGrid in server pagination mode; query key: `['apps', { page, pageSize, search, status }]`.
- Filter prefs persisted to `localStorage`.

**Notes**: We typically pair a NestJS backend with React Query and Redux in our production apps—React Query (via custom hooks) manages server state, while Redux handles cross-page UI state and event-driven workflows. For this challenge, there’s no need for global event orchestration or complex shared state, so simple useQuery/useMutation hooks were sufficient.

### CORS (documentation)

- This app is same-origin by default. If exposing APIs to another origin:
  - Allow only the known origin (not `*`). Example: `Access-Control-Allow-Origin: https://dashboard.example.com`.
  - Restrict methods to `GET, PATCH, OPTIONS` and allow only required headers (e.g., `Content-Type`).
  - Avoid credentials unless required; if needed, set `Access-Control-Allow-Credentials: true` and a specific origin (never `*`).
  - In Next.js, set headers in `next.config.mjs` or per route response.

**Notes**:
Our product is also single domain at work and we don't have CORS enabled, but can be configured via known domains as described above

### XSS and CSRF (documentation)

- XSS:
  - React escapes by default; do not use `dangerouslySetInnerHTML` on untrusted input.
  - If HTML must render, sanitize (e.g., DOMPurify) and prefer a strict CSP.
  - Suggested CSP: `default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'`.
- CSRF:
  - Current API uses JSON fetch without cookies, so CSRF risk is low.
  - If cookies/session are introduced: use `SameSite=Lax/Strict`, per-request CSRF tokens, validate `Origin/Referer`, and accept only `application/json`.

**Notes**:
In our NestJS backend we use Helmet to add security headers (CSP, X-Content-Type-Options, etc.). Input validation/sanitization is enforced via Nest pipes (e.g., `class-validator`/`class-transformer`) and by avoiding rendering untrusted HTML.
For CSRF, we use Auth0-issued access tokens sent in the `Authorization: Bearer` header (no cookies). Because browsers don’t send Authorization headers cross-site automatically, this design is not susceptible to CSRF.

### Security headers

- Configured globally in `next.config.mjs`:
  - `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`.
- API logging + request id via `src/middleware.ts`.

**Notes**:

- Backend (authoritative):
  - Protect NestJS endpoints with a Guard that calls Casbin (`enforcer.enforce(subject, resource, action)`).
  - Subject = user/role from JWT; resource = route or domain object; action = HTTP method.
  - Deny-by-default; return 403 on deny.
- Frontend (UX gating):
  - Gate routes/components by user claims. In Next.js, use `middleware.ts` for basic redirects and client checks for conditional UI.
  - Always handle 401/403 from the API gracefully.
- Complements, not replaces, headers/CORS/CSRF/XSS protections.

### Performance considerations

- Server-side pagination minimizes payloads and memory.
- Debounced client search; React Query caching and placeholder data avoid UI flicker.
- Potential future improvements: row virtualization (`@tanstack/react-virtual`), query-side sorting, and ETag/conditional requests.

**Notes**:

- DTOs + Validation: define DTOs per endpoint; use `ValidationPipe` (whitelist, forbidNonWhitelisted, transform) with `class-validator`/`class-transformer`.
- ORM: use TypeORM entities/repositories; manage schema with migrations; use transactions for multi-step writes.
- Indexing: add DB indexes on frequently filtered fields (e.g., `status`, `name`).
- Layering: keep controllers thin; put business logic in services; encapsulate data access in repositories.
- API design: version routes (e.g., `/v1`), validate inputs with Zod or pipes, return typed DTOs.
- Docs/testing: expose OpenAPI (SwaggerModule); integration tests with Jenkins pipelines and unit tests for services (Jest).

### Infrastructure & Observability (what’s needed to productionize)

- API: move mock data to a DB (PostgreSQL), add schema, run migrations.
- Use TypeORM with migrations, connection pooling, and proper isolation levels; seed dev data via dedicated scripts.
- Deploy: Vercel/Netlify for frontend, managed DB; set env separation (dev/staging/prod).
- Observability: structured logs (pino), metrics/traces (OpenTelemetry + exporter), error tracking (Sentry), uptime alerts.
- Rate limiting: CDN-level (e.g., Vercel Edge) or Redis-based token bucket for mutation endpoints.

### LLM Usage Disclosure

- Assisted by an LLM to scaffold and implement:
  - React Query provider, mock API routes, types/validation, dashboard page, middleware, README structure.
- Prompts used (abridged):
  - "Read this .md file for a challenge i have for an interview. Read it and wrrite your thoughts on how you think it's best to implement it, which frameworks/methods would be the best to use and what would be the simplest & best way to show this basic features including pagination, security and also mock data, both for frontend and backend"
  - "Yes go ahead and scaffold the project here"
  - "ok go ahead" (install deps and wire providers)
  - "Yes add a short README file covering those"

I have created the project like this (it worked instantly) and either manually added or asked it to modify readme accordingly.

**Notes**: I've let AI (Cursor) to implement it with the tech stack it offered since they either looked familiar or I thought it is best (since I am more familiar witn Nest backends rather than Next lately). Used React Query in FE as it is common to me (and asked in this project) and built it in a monorepo structure which I think suits best bor Nextjs projects. For data side I would go with Postgres but Zod has done the job for simplicity (never used before). Implemented basic APIs (which are common in all backends i think), and paging. Sorting also can be applied. I have tried to add comments as I see related in the above sections regarding what else can be used or how to improve in above sections.
