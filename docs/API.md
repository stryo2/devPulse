# DevPulse — API Reference

Base URL is `${API_BASE_URL}/api`. Authenticated routes expect
`Authorization: Bearer <token>`. Responses follow a `{ success, ... }` envelope; errors return
`{ success: false, message }`.

## Auth

| Method | Endpoint | Auth | Description |
|---|---|:--:|---|
| `POST` | `/api/auth/register` | — | Create an account. Returns a JWT. Password min 6 chars. |
| `POST` | `/api/auth/login` | — | Sign in. Returns a JWT valid for 7 days. |
| `GET` | `/api/auth/me` | ✅ | Current user from the database: `{ user: { id, email, githubUsername } }`. `githubUsername` is `null` without a GitHub connection. 401 if the account no longer exists. |
| `GET` | `/api/auth/github` | — | Start **Sign in with GitHub**. 302 to GitHub's authorize page (same app, scope and callback as connect). |

## Platforms

| Method | Endpoint | Auth | Description |
|---|---|:--:|---|
| `GET` | `/api/platforms` | ✅ | Connected platforms with sync status — see below. |
| `GET` | `/api/platforms/github/connect` | ✅ | Returns a GitHub `authorizationUrl` to redirect to. |
| `GET` | `/api/platforms/github/callback` | — | OAuth callback for both connect and sign-in. Public by necessity; the signed `state` says which flow and, for connect, which user. |
| `POST` | `/api/platforms/leetcode/connect` | ✅ | Body `{ username }`. Validates against LeetCode before saving. |
| `POST` | `/api/platforms/codeforces/connect` | ✅ | Body `{ username }`. Validates the handle before saving. |

## Sync

| Method | Endpoint | Auth | Description |
|---|---|:--:|---|
| `POST` | `/api/sync/trigger` | ✅ JWT | Enqueue a sync for the current user. Returns `{ jobId }` immediately. |
| `GET` | `/api/sync/status?jobId=` | ✅ JWT | Job state plus per-platform sync status — see below. |
| `POST` | `/api/sync/run-all` | ✅ `CRON_SECRET` | Fan out one sync job per connected user. Returns `{ users, submitted }` without waiting for them to finish. |

`/api/sync/run-all` is guarded by a shared secret rather than a JWT, because the caller is a
scheduler with no user. It sends `Authorization: Bearer <CRON_SECRET>` (or `X-Cron-Secret`) and is
compared in constant time. If `CRON_SECRET` is unset the endpoint refuses every request rather than
running open.

## Sign in with GitHub

1. The browser navigates to `GET /api/auth/github`, which redirects to GitHub with a 10-minute
   signed `state` of `{ purpose: "login" }`. (Connect's state carries `purpose: "connect"`; a state
   with no purpose is treated as connect.)
2. GitHub returns to `/api/platforms/github/callback`. For a login state the API exchanges the code
   and reads `/user` and `/user/emails`:
   - a GitHub connection with that GitHub user id exists → sign in as its user (its stored token
     and username are refreshed);
   - otherwise, if the primary verified email already belongs to an account → **no merge**,
     redirect to `${FRONTEND_URL}/login?error=email_exists`;
   - otherwise create a passwordless account with that email plus the GitHub connection.
3. Success redirects to `${FRONTEND_URL}/auth/callback#token=<jwt>` (fragment, so the token never
   reaches server logs). Failures redirect to `/login?error=github_denied` (user cancelled on
   GitHub) or `/login?error=github_failed` (anything else, including a GitHub account with no
   verified primary email).

Passwordless accounts can't use `POST /api/auth/login`; it returns the same generic 401 as a wrong
password.

## Data

| Method | Endpoint | Auth | Description |
|---|---|:--:|---|
| `GET` | `/api/activity?limit=50` | ✅ | Recent activity, newest first. `limit` caps at 100. Rows: `{ id, date, platform, type, title, repo, count }`; `repo` is `null` outside GitHub. |
| `GET` | `/api/analytics/summary?days=30` | ✅ | Full analytics summary. `days` accepts 1–365, defaults to 30. |
| `GET` | `/api/analytics/platform/:platform?days=30` | ✅ | Detail view for `github`, `leetcode` or `codeforces`. Same `days` validation as the summary; unknown platform is 400. |

## Health

| Method | Endpoint | Auth | Description |
|---|---|:--:|---|
| `GET` | `/health` | — | Liveness. Performs **no** I/O — see [DEPLOYMENT.md](DEPLOYMENT.md). |
| `GET` | `/health/ready` | — | Readiness. Checks Postgres and Redis, returns 503 with a per-dependency breakdown when either is down. |

---

## Example — `GET /api/analytics/summary?days=30`

```jsonc
{
  "success": true,
  "data": {
    "window": { "days": 30, "from": "…", "to": "…", "timezone": "UTC" },
    "connectedPlatforms": ["github", "leetcode"],

    "github": {
      "model": "event",
      "totalEvents": 42,
      "byType": { "push": 31, "pull_request": 6, "issue": 3, "star": 2 },
      "daily": [{ "date": "2026-07-01", "count": 3 }], // zero-filled, exactly `days` entries
      "repos": [{ "repo": "owner/name", "count": 12 }], // sorted desc, capped at 100
      "reposTruncated": false,
    },

    "leetcode": {
      "model": "snapshot",
      "current": { "All": 160, "Easy": 76, "Medium": 82, "Hard": 2 },
      "solvedInWindow": { "All": 12, "Easy": 5, "Medium": 7, "Hard": 0 },
      "partialWindow": false,
      "asOf": "2026-07-27T19:51:23.818Z",
    },

    "codeforces": null, // null means NOT CONNECTED — never "connected but empty"
  },
}
```

`null` for a platform means **not connected**. A connected platform that has never synced returns a
zeroed block with `asOf: null`. See [ARCHITECTURE.md](ARCHITECTURE.md) for the reasoning.

## Example — `GET /api/platforms`

```jsonc
{
  "success": true,
  "data": [
    {
      "platform": "github",
      "username": "octocat",
      "connectedAt": "2026-07-01T10:00:00.000Z",
      "lastSyncedAt": "2026-12-08T06:00:12.000Z", // null until the first successful sync
      "lastSyncError": null // short user-safe message when the last sync of this platform failed
    }
  ]
}
```

A failed sync keeps the previous `details` and `lastSyncedAt` and only sets `lastSyncError`; the next
successful sync clears it.

## Example — `GET /api/sync/status?jobId=42`

```jsonc
{
  "success": true,
  "data": {
    // BullMQ state: waiting | active | completed | failed | delayed | ...
    // null when jobId is missing, unknown, expired, or belongs to another user.
    "job": { "id": "42", "state": "completed" },
    "platforms": [/* same rows as GET /api/platforms */]
  }
}
```

## Example — `GET /api/analytics/platform/:platform?days=30`

Common envelope:

```jsonc
{
  "success": true,
  "data": {
    "platform": "github",
    "window": { "days": 30, "from": "…", "to": "…" }, // UTC days, same window as the summary
    "connected": true,
    "lastSyncedAt": "…", // null if never synced
    "lastSyncError": null,
    "details": { … } // null if not connected or never synced successfully
  }
}
```

`details` for **github**:

```jsonc
{
  "username": "octocat",
  "avatarUrl": "https://avatars.githubusercontent.com/u/…",
  "profile": { "followers": 10, "following": 2, "publicRepos": 8 },
  // Up to 100 owned repos, most recently pushed first.
  // eventsInWindow counts synced events whose repo is "owner/name" or "name".
  "repos": [
    { "name": "devpulse", "language": "JavaScript", "stars": 3, "forks": 0,
      "pushedAt": "2026-12-07T…", "eventsInWindow": 14 }
  ],
  "languages": [{ "language": "JavaScript", "repos": 5 }], // repos per language, desc, nulls excluded
  "byTypeDaily": [ // zero-filled, exactly `days` entries
    { "date": "2026-11-09", "push": 2, "pull_request": 0, "issue": 0, "star": 1 }
  ]
}
```

`details` for **leetcode**:

```jsonc
{
  "username": "someone",
  "ranking": 123456,
  "recent": [ // last 20 accepted submissions, newest first
    { "id": "1234567890", "title": "Two Sum", "titleSlug": "two-sum", "timestamp": "2026-12-06T16:00:04.000Z" }
  ],
  "calendar": [{ "date": "2026-11-09", "count": 3 }], // all submissions per UTC day, zero-filled
  "submissionsInWindow": 41,
  "activeDaysInWindow": 12
}
```

LeetCode's calendar only covers roughly the last year, so long windows show zeros before that.

`details` for **codeforces**:

```jsonc
{
  "username": "tourist",
  "rating": 3408, "maxRating": 4009,
  "rank": "legendary grandmaster", "maxRank": "tourist", // null for unrated accounts
  "contests": [ // full rated history, ascending by date
    { "contestId": 2279, "contestName": "…", "rank": 1, "oldRating": 3390, "newRating": 3408, "date": "2026-…" }
  ],
  "contestsInWindow": 2,
  "problems": { // aggregated server-side from all submissions; raw submissions are never stored
    "solved": 3021,   // unique problems with an OK verdict
    "attempted": 3150, // unique problems with any submission
    "byRating": [{ "rating": 800, "count": 40 }], // solved, by problem rating in buckets of 100, ascending; unrated problems excluded
    "topTags": [{ "tag": "greedy", "count": 900 }], // top 10 tags among solved problems
    "verdicts": { "OK": 4000, "WRONG_ANSWER": 900 } // every submission, by verdict
  }
}
```

