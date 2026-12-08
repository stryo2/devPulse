// Sample data for the public demo (/demo) and the landing-page preview. Shaped
// exactly like GET /analytics/summary and GET /activity, so the real dashboard
// components render it unchanged. Nothing here touches the network.

const MS_PER_DAY = 24 * 60 * 60 * 1000
const HISTORY_DAYS = 365

const toDateKey = (date) => date.toISOString().slice(0, 10)

const startOfUtcDay = (date) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))

// Seeded PRNG (mulberry32): the demo shows the same numbers on every visit, so
// a refresh never looks like the data changed.
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// Weekdays busier than weekends, with occasional quiet days and bursts.
const buildHistory = () => {
  const random = seeded(20261208)
  const today = startOfUtcDay(new Date())
  const history = []

  for (let offset = HISTORY_DAYS - 1; offset >= 0; offset -= 1) {
    const date = new Date(today.getTime() - offset * MS_PER_DAY)
    const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6
    const roll = random()

    let count = 0

    if (roll > (weekend ? 0.55 : 0.18)) {
      count = Math.round((weekend ? 1 : 2) + random() * (weekend ? 4 : 9))

      if (random() > 0.93) {
        count += Math.round(6 + random() * 10)
      }
    }

    history.push({ date: toDateKey(date), count })
  }

  return history
}

const HISTORY = buildHistory()

const TYPE_SHARE = { pull_request: 0.16, issue: 0.09, star: 0.05 }

const REPO_SHARE = [
  ["devpulse-demo/api-gateway", 0.31],
  ["devpulse-demo/web-client", 0.24],
  ["devpulse-demo/algorithms", 0.17],
  ["devpulse-demo/infra", 0.11],
  ["devpulse-demo/dotfiles", 0.07],
  ["devpulse-demo/cli-tools", 0.05]
]

// Remainders land on the first bucket so every breakdown sums to the total.
const split = (total, shares) => {
  const parts = shares.map(([key, share]) => [key, Math.floor(total * share)])
  const assigned = parts.reduce((sum, [, value]) => sum + value, 0)

  parts[0][1] += total - assigned

  return parts
}

const LEETCODE_CURRENT = { All: 412, Easy: 168, Medium: 201, Hard: 43 }

const LEETCODE_IN_WINDOW = {
  7: { All: 6, Easy: 1, Medium: 4, Hard: 1 },
  30: { All: 23, Easy: 5, Medium: 15, Hard: 3 },
  90: { All: 64, Easy: 17, Medium: 39, Hard: 8 },
  365: { All: 187, Easy: 61, Medium: 104, Hard: 22 }
}

const CODEFORCES_CHANGE = { 7: 14, 30: 41, 90: 108, 365: 287 }

const nearestWindow = (days, table) => {
  const keys = Object.keys(table).map(Number)
  const key = keys.reduce((best, k) =>
    Math.abs(k - days) < Math.abs(best - days) ? k : best
  )

  return table[key]
}

/** Same shape as GET /analytics/summary's `data`. */
export const buildDemoSummary = (days) => {
  const now = new Date()
  const daily = HISTORY.slice(-days)
  const totalEvents = daily.reduce((sum, day) => sum + day.count, 0)

  const typeParts = split(totalEvents, [
    ["push", 1 - Object.values(TYPE_SHARE).reduce((a, b) => a + b, 0)],
    ...Object.entries(TYPE_SHARE)
  ])

  const repos = split(totalEvents, REPO_SHARE)
    .filter(([, count]) => count > 0)
    .map(([repo, count]) => ({ repo, count }))
    .sort((a, b) => b.count - a.count)

  return {
    window: {
      days,
      from: new Date(`${daily[0].date}T00:00:00Z`),
      to: now,
      timezone: "UTC"
    },
    connectedPlatforms: ["github", "leetcode", "codeforces"],
    github: {
      model: "event",
      totalEvents,
      byType: Object.fromEntries(typeParts),
      daily,
      repos,
      reposTruncated: false
    },
    leetcode: {
      model: "snapshot",
      current: LEETCODE_CURRENT,
      solvedInWindow: nearestWindow(days, LEETCODE_IN_WINDOW),
      partialWindow: false,
      asOf: now
    },
    codeforces: {
      model: "snapshot",
      current: {
        rating: 1642,
        maxRating: 1688,
        rank: "expert",
        contribution: 12
      },
      ratingChangeInWindow: nearestWindow(days, CODEFORCES_CHANGE),
      partialWindow: false,
      asOf: now
    }
  }
}

/** Resolves like api/analytics.fetchSummary, so useAnalytics can swap it in. */
export const fetchDemoSummary = (days) =>
  Promise.resolve(buildDemoSummary(days))

/** Same shape as GET /activity's `data`, newest first. */
export const buildDemoActivities = (limit = 50) => {
  const random = seeded(42)
  const githubTypes = ["push", "push", "push", "pull_request", "issue", "star"]
  const rows = []

  for (let i = HISTORY.length - 1; i >= 0 && rows.length < limit; i -= 1) {
    const day = HISTORY[i]

    if (day.count === 0) {
      continue
    }

    const base = new Date(`${day.date}T00:00:00Z`).getTime()
    // Clamped so today's rows never carry a time later than now.
    const at = (hour) =>
      new Date(
        Math.min(base + hour * 60 * 60 * 1000, Date.now() - 10 * 60 * 1000)
      ).toISOString()

    rows.push({
      id: `demo-gh-${day.date}`,
      date: at(17 + Math.floor(random() * 5)),
      platform: "github",
      type: githubTypes[Math.floor(random() * githubTypes.length)],
      count: 1
    })

    // Snapshot platforms sync daily; show them every few days to keep the
    // feed mixed without flooding it.
    if (i % 3 === 0) {
      rows.push({
        id: `demo-lc-${day.date}`,
        date: at(9),
        platform: "leetcode",
        type: "solved",
        count: LEETCODE_CURRENT.All - Math.floor((HISTORY.length - 1 - i) / 2)
      })
    }

    if (i % 7 === 0) {
      rows.push({
        id: `demo-cf-${day.date}`,
        date: at(8),
        platform: "codeforces",
        type: "contest_profile",
        count: 1
      })
    }
  }

  return rows.slice(0, limit)
}
