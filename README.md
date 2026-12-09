<div align="center">

# DevPulse

**Your developer activity across GitHub, LeetCode and Codeforces — in one dashboard.**

Your work as a developer is scattered. Commits live on GitHub, problem-solving lives on LeetCode,
competitive results live on Codeforces. DevPulse pulls all three into a single account, keeps a
historical record, and turns it into analytics you can actually read.

[**Live app**](https://dev-pulse-lake.vercel.app) · [**Try the demo**](https://dev-pulse-lake.vercel.app/demo) · [Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Deployment](docs/DEPLOYMENT.md)

[![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)](https://postgresql.org)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)](https://prisma.io)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)](https://redis.io)
[![BullMQ](https://img.shields.io/badge/BullMQ-5-E5533D)](https://docs.bullmq.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

</div>

---

## What DevPulse does

DevPulse is a dashboard for your coding life. Sign in with GitHub (or email), add your LeetCode
username and Codeforces handle, and it keeps syncing all three in the background. Instead of
checking three sites, you open one page and see:

- **How active you've been** — events per day, active days, streaks and your busiest day, over the
  last 7, 30, 90 or 365 days
- **Where your time goes** — a year-long contribution calendar that combines GitHub events with
  LeetCode submissions, plus a per-platform breakdown
- **Your GitHub work** — pushes, pull requests, issues and stars, the repositories you're most
  active in, and your language mix
- **Your problem solving** — LeetCode totals by difficulty, your submission calendar and recently
  accepted problems
- **Your competitive record** — Codeforces rating over time against rank bands, contest history with
  rating deltas, and submission verdicts

Don't want to sign up? **[Try the demo](https://dev-pulse-lake.vercel.app/demo)** — it's the real
dashboard running on sample data, with no account and no API calls.

---

## Screenshots

![Overview](docs/screenshots/overview.png)
**Overview** — Headline numbers per platform, the combined contribution calendar, daily activity and
the platform breakdown. The range picker (7D / 30D / 90D / 1Y) lives in the URL, so views are
shareable.

|  |  |
| --- | --- |
| ![Analytics](docs/screenshots/analytics.png) | ![Repositories](docs/screenshots/repositories.png) |
| **Analytics** — Active days, daily average, longest streak, busiest day, platform comparison and activity by weekday. | **Repositories** — Every public repo with language, events in range, stars, forks and last push. Sortable and filterable. |
| ![GitHub](docs/screenshots/github.png) | ![LeetCode](docs/screenshots/leetcode.png) |
| **GitHub** — Contribution trend by event type, repository activity and language distribution. | **LeetCode** — Difficulty breakdown, submission activity and recently solved problems. |
| ![Codeforces](docs/screenshots/codeforces.png) | ![Sign in](docs/screenshots/login.png) |
| **Codeforces** — Rating progression over rank bands, contest history and submission verdicts. | **Sign in** — Continue with GitHub or email, next to a live preview of the dashboard. |

![Landing page](docs/screenshots/landing.png)
**Landing page** — What DevPulse tracks and how it works, with a preview built from the real dashboard components.

---

## Features

**🔗 Three-platform integration** — GitHub via OAuth, LeetCode via its public GraphQL API, and
Codeforces via its public API (profile, rating history and submissions). Each platform is fetched by
a dedicated adapter and passed through a normalizer before it touches the database.

**🔐 GitHub sign-in + JWT auth** — Sign in with GitHub or an email/password account (bcrypt). GitHub
access tokens are encrypted at rest with AES-256-CBC, and the OAuth `state` parameter is itself a
signed JWT — it identifies the user across the public callback *and* serves as the CSRF check.
GitHub sign-in never silently merges into an existing email account.

**🧭 A full app, not one page** — A sidebar shell with Overview, Analytics, Contributions,
Repositories, a dedicated page per platform, and Settings for managing connections.

**🧪 No-login demo** — `/demo` mounts the same page tree on seeded sample data, so the numbers stay
stable between visits and nothing hits the network.

**🕓 Historical activity tracking** — Every sync writes immutable rows keyed by
`(userId, platform, sourceKey)`, so repeated syncs are idempotent and the record grows into a real
timeline.

**⚙️ Background sync with BullMQ + Redis** — Syncs never block a request. The API enqueues a job and
returns; a worker does the fetching, with exponential backoff and three attempts. **Sync now** polls
the job's status, and each platform records `lastSyncedAt` and its last error, so a stalled worker
is visible instead of looking like inactivity.

**⏰ Scheduled synchronization** — A cron tick fans out into one sync job per connected user.
Deduplication keys guarantee a slow sync can never overlap its own next run.

**📈 Charts you can actually read** — Recharts plus a hand-rolled SVG contribution heatmap, with
shared tooltips and legends. Every chart has a **Values** toggle that shows the data as a table, and
every view has proper loading, empty and error states.

**🌑 Dark-first design system** — Geist type, a token-driven dark theme, a contrast-checked chart
palette, responsive layouts, and respect for `prefers-reduced-motion`.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19 · Vite 8 · React Router 7 · Recharts 3 · Axios · Geist · plain CSS design system |
| **Backend** | Node.js (ESM) · Express 5 · Prisma 6 · Zod 4 · Axios |
| **Database** | PostgreSQL — 16 locally via Docker, 18.4 on Neon in production · Prisma Migrate |
| **Jobs** | BullMQ 5 · Redis (ioredis) |
| **Auth** | jsonwebtoken · bcrypt · Node `crypto` (AES-256-CBC) · GitHub OAuth |
| **Infra** | Docker Compose (local) · Vercel · Render · Neon · Upstash · GitHub Actions |
| **Tooling** | ESLint 10 · Vitest · nodemon |

---

## Architecture

DevPulse separates **reading** from **fetching**. An HTTP request never waits on a third-party API:
the API enqueues work and returns immediately, a worker performs the fetch, and the dashboard reads
whatever has landed in the database.

```
User → OAuth → API → Queue → Worker → Database → Analytics → Dashboard
```

The one design decision worth knowing up front:

| Platform | What a row means | Valid for |
|---|---|---|
| **GitHub** | one discrete event | time series, per-day charts, calendars |
| **LeetCode** | a cumulative counter changed | totals, windowed deltas, growth |
| **Codeforces** | profile state changed | current state, rating movement |

GitHub is **event-based**; LeetCode and Codeforces are **snapshot-based**. That is not an incomplete
integration — those APIs expose cumulative state, not history, and the analytics engine reports each
platform under the model it actually uses.

📖 **[Full architecture](docs/ARCHITECTURE.md)** — diagrams, project structure, the analytics engine,
background jobs and the security model.

---

## Running locally

### Prerequisites

- **Node.js 22** (`>=22 <23`, enforced by `engines`)
- **Docker** — or your own PostgreSQL 14+ and Redis 6+
- A **GitHub OAuth App** ([create one](https://github.com/settings/developers)) with the callback
  URL set to `http://localhost:3000/api/platforms/github/callback`

### 1. Clone and configure

```bash
git clone https://github.com/stryo2/devPulse.git
cd devPulse

cp backend/.env.example backend/.env   # then fill in the six required values
```

Every variable is documented in
[docs/DEPLOYMENT.md § Environment variables](docs/DEPLOYMENT.md#environment-variables).

### 2. Start the stack

```bash
docker compose up --build                            # postgres, redis, api, worker
docker compose exec api npx prisma migrate deploy    # first run only
```

Host ports: API `3000`, Postgres `5433`, Redis `6380`.

### 3. Start the frontend

```bash
cd frontend && npm install && npm run dev            # http://localhost:5173
```

<details>
<summary><b>Without Docker</b></summary>

Run PostgreSQL and Redis yourself, then in separate terminals:

```bash
cd backend && npm install
npx prisma migrate deploy
npm run dev              # API   — http://localhost:3000
npm run worker:dev       # worker — required, or nothing ever syncs
```

</details>

---

## Testing

```bash
cd frontend && npm test          # Vitest unit tests for the data helpers
```

Coverage is still thin — the frontend's data-shaping helpers (`lib/derive`, formatting, ranges) are
tested; the backend has no automated tests yet.

What runs on every pull request via GitHub Actions:

```bash
cd frontend && npm run lint && npm run build    # ESLint + production build
cd backend  && npx prisma validate              # schema validity + a syntax check of src/
```

Manual verification is scripted as a checklist in
[docs/DEPLOYMENT.md § Pre-deploy smoke test](docs/DEPLOYMENT.md#pre-deploy-smoke-test), covering
boot validation, health probes, auth, CORS, and the queue end to end.

---

## Deployment

DevPulse runs in production on a fully free-tier stack:

| Component | Host |
|---|---|
| Frontend | [Vercel](https://dev-pulse-lake.vercel.app) |
| API + worker | [Render](https://devpulse-api-ly4m.onrender.com) |
| PostgreSQL | Neon |
| Redis | Upstash |
| CI + scheduling | GitHub Actions |

Render's free tier has no background-worker service and no cron, so the BullMQ worker runs inside
the API process and a scheduled workflow drives the periodic fan-out.

📖 **[Deployment guide](docs/DEPLOYMENT.md)** — environment matrix, runbook, rollback procedures,
monitoring and free-tier limits.

---

## Project status

**Working end to end in production.** Three platforms sync on a schedule, analytics aggregate in
SQL, and the dashboard renders live data.

Completed:

- [x] Three-platform integration with adapters and normalizers
- [x] GitHub sign-in and GitHub OAuth with encrypted token storage
- [x] Analytics engine with event/snapshot models
- [x] Background sync via BullMQ with scheduled fan-out
- [x] Per-platform sync status (`lastSyncedAt`, last error) and a job status endpoint
- [x] Multi-page dashboard with dedicated GitHub, LeetCode and Codeforces pages
- [x] Public landing page and no-login demo
- [x] Dockerized local development
- [x] Production deployment with environment-driven config
- [x] CI pipeline — lint, build and schema checks on every pull request

Planned:

- [ ] **Backend tests** — unit coverage for the analytics functions and adapter normalizers, and
      running the Vitest suite in CI
- [ ] **Growth curves from snapshot history** — historical rows are currently discarded in favour of
      the latest value; those rows *are* the growth curve
- [ ] **Activity retention** — snapshots grow unbounded against a 0.5 GB free-tier cap
- [ ] **Structured logging** — replace `console.*` with a real logger and request ids
- [ ] **Token refresh** — re-authorize an expired GitHub connection from the UI
- [ ] **Additional platforms** — GitLab, HackerRank, Stack Overflow

---

## Contributing

1. Fork and branch: `git checkout -b feat/your-feature`
2. Keep to the existing structure — adapters stay platform-shaped, normalizers stay database-shaped
3. Run `npm run lint`, `npm test` and `npm run build` in `frontend/`
4. Commit using [Conventional Commits](https://www.conventionalcommits.org/)
5. Open a pull request. CI must pass before it can be merged

**Two conventions worth knowing:**

- **The event/snapshot distinction is intentional.** Before proposing that LeetCode or Codeforces
  adopt submission-history APIs, read the [integration model](docs/ARCHITECTURE.md#the-integration-model).
- **The chart palette is validated.** The `--viz-*` tokens in
  [`frontend/src/styles/charts.css`](frontend/src/styles/charts.css) were checked for contrast
  and colour-vision separation against the dark surfaces. Re-run that validation before
  changing them.

---

## License

Released under the [MIT License](LICENSE).

---

<div align="center">

**Built by [stryo2](https://github.com/stryo2)**

If DevPulse is useful to you, a ⭐ is appreciated.

</div>
