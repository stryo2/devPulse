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

const DEMO_TITLES = {
  push: "Pushed commits",
  pull_request: "Opened pull request",
  issue: "Opened issue",
  star: "Starred repository"
}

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

    const type = githubTypes[Math.floor(random() * githubTypes.length)]
    const repo = REPO_SHARE[Math.floor(random() * 4)][0]

    rows.push({
      id: `demo-gh-${day.date}`,
      date: at(17 + Math.floor(random() * 5)),
      platform: "github",
      type,
      count: 1,
      title: DEMO_TITLES[type],
      repo
    })

    // Snapshot platforms sync daily; show them every few days to keep the
    // feed mixed without flooding it.
    if (i % 3 === 0) {
      rows.push({
        id: `demo-lc-${day.date}`,
        date: at(9),
        platform: "leetcode",
        type: "solved",
        count: LEETCODE_CURRENT.All - Math.floor((HISTORY.length - 1 - i) / 2),
        title: "Solved count updated",
        repo: null
      })
    }

    if (i % 7 === 0) {
      rows.push({
        id: `demo-cf-${day.date}`,
        date: at(8),
        platform: "codeforces",
        type: "contest_profile",
        count: 1,
        title: "Contest profile updated",
        repo: null
      })
    }
  }

  return rows.slice(0, limit)
}

/* ---- Demo shapes for the redesign's additional endpoints ---- */

const DEMO_SYNCED_AT = () => new Date(Date.now() - 14 * 60 * 1000).toISOString()

/** Same shape as GET /auth/me's `user`. */
export const buildDemoMe = () => ({
  id: "demo",
  email: "demo@devpulse.dev",
  githubUsername: "devpulse-demo"
})

/** Same shape as GET /platforms's `data`. */
export const buildDemoPlatforms = () =>
  ["github", "leetcode", "codeforces"].map((platform) => ({
    platform,
    username: "devpulse-demo",
    connectedAt: new Date(Date.now() - 200 * MS_PER_DAY).toISOString(),
    lastSyncedAt: DEMO_SYNCED_AT(),
    lastSyncError: null
  }))

const DEMO_REPOS = [
  ["api-gateway", "Go", 48, 9],
  ["web-client", "TypeScript", 112, 21],
  ["algorithms", "C++", 34, 6],
  ["infra", "HCL", 7, 1],
  ["dotfiles", "Shell", 19, 3],
  ["cli-tools", "Rust", 61, 4],
  ["ml-notebooks", "Python", 12, 2],
  ["portfolio", "TypeScript", 5, 0],
  ["blog", "MDX", 3, 0],
  ["leetcode-solutions", "C++", 27, 8]
]

const LC_PROBLEMS = [
  ["Longest Substring Without Repeating Characters", "longest-substring-without-repeating-characters"],
  ["Merge k Sorted Lists", "merge-k-sorted-lists"],
  ["Trapping Rain Water", "trapping-rain-water"],
  ["Course Schedule II", "course-schedule-ii"],
  ["LRU Cache", "lru-cache"],
  ["Word Ladder", "word-ladder"],
  ["Coin Change", "coin-change"],
  ["Median of Two Sorted Arrays", "median-of-two-sorted-arrays"],
  ["Number of Islands", "number-of-islands"],
  ["Sliding Window Maximum", "sliding-window-maximum"]
]

const CF_CONTESTS = (() => {
  const random = seeded(77)
  const contests = []
  let rating = 1350
  const start = Date.now() - 360 * MS_PER_DAY

  for (let i = 0; i < 22; i += 1) {
    const delta = Math.round((random() - 0.36) * 90)
    const oldRating = rating
    rating = Math.max(1100, rating + delta)
    contests.push({
      contestId: 1900 + i * 7,
      contestName: `Codeforces Round ${880 + i * 3} (Div. ${i % 3 === 0 ? 1 : 2})`,
      rank: Math.round(400 + random() * 3200),
      oldRating,
      newRating: rating,
      date: new Date(start + i * 16 * MS_PER_DAY).toISOString()
    })
  }

  // Shift the whole history so it ends at the summary's current rating.
  const offset = 1642 - rating
  return contests.map((c) => ({
    ...c,
    oldRating: c.oldRating + offset,
    newRating: c.newRating + offset
  }))
})()

const windowStart = (days) => Date.now() - days * MS_PER_DAY

/** Same shape as GET /analytics/platform/:platform's `data`. */
export const buildDemoPlatformDetails = (platform, days) => {
  const now = new Date()
  const base = {
    platform,
    window: { days, from: new Date(windowStart(days)), to: now },
    connected: true,
    lastSyncedAt: DEMO_SYNCED_AT(),
    lastSyncError: null
  }

  if (platform === "github") {
    const daily = HISTORY.slice(-days)
    const random = seeded(days)
    const byTypeDaily = daily.map(({ date, count }) => {
      const [push, pr, issue, star] = split(count, [
        ["push", 0.7],
        ["pull_request", 0.16],
        ["issue", 0.09],
        ["star", 0.05]
      ]).map(([, value]) => value)
      return { date, push, pull_request: pr, issue, star }
    })
    const total = daily.reduce((sum, d) => sum + d.count, 0)
    const shares = [0.31, 0.24, 0.12, 0.08, 0.06, 0.1, 0.04, 0.03, 0.01, 0.01]

    const repos = DEMO_REPOS.map(([name, language, stars, forks], index) => ({
      name: `devpulse-demo/${name}`,
      language,
      stars,
      forks,
      pushedAt: new Date(Date.now() - Math.floor(random() * Math.min(days, 60)) * MS_PER_DAY).toISOString(),
      eventsInWindow: Math.round(total * shares[index])
    }))

    const languageCounts = {}
    for (const repo of repos) {
      languageCounts[repo.language] = (languageCounts[repo.language] ?? 0) + 1
    }

    return {
      ...base,
      details: {
        username: "devpulse-demo",
        avatarUrl: null,
        profile: { followers: 128, following: 41, publicRepos: repos.length },
        repos,
        languages: Object.entries(languageCounts)
          .map(([language, count]) => ({ language, repos: count }))
          .sort((a, b) => b.repos - a.repos),
        byTypeDaily
      }
    }
  }

  if (platform === "leetcode") {
    const random = seeded(311)
    const calendarFull = HISTORY.map(({ date }) => {
      const roll = random()
      return { date, count: roll > 0.55 ? Math.round(1 + random() * 6) : 0 }
    })
    const calendar = calendarFull.slice(-days)
    const recent = LC_PROBLEMS.map(([title, titleSlug], index) => ({
      id: `demo-lc-${index}`,
      title,
      titleSlug,
      timestamp: new Date(Date.now() - (index * 1.7 + 0.3) * MS_PER_DAY).toISOString()
    }))

    return {
      ...base,
      details: {
        username: "devpulse-demo",
        ranking: 84211,
        recent,
        calendar,
        submissionsInWindow: calendar.reduce((sum, d) => sum + d.count, 0),
        activeDaysInWindow: calendar.filter((d) => d.count > 0).length
      }
    }
  }

  if (platform === "codeforces") {
    const from = windowStart(days)
    return {
      ...base,
      details: {
        username: "devpulse-demo",
        rating: 1642,
        maxRating: 1688,
        rank: "expert",
        maxRank: "expert",
        contests: CF_CONTESTS,
        contestsInWindow: CF_CONTESTS.filter((c) => new Date(c.date).getTime() >= from).length,
        problems: {
          solved: 486,
          attempted: 531,
          byRating: [
            [800, 74], [900, 51], [1000, 58], [1100, 47], [1200, 52], [1300, 44],
            [1400, 39], [1500, 33], [1600, 29], [1700, 22], [1800, 16], [1900, 10],
            [2000, 7], [2100, 3], [2200, 1]
          ].map(([rating, count]) => ({ rating, count })),
          topTags: [
            ["greedy", 198], ["math", 171], ["implementation", 160], ["constructive algorithms", 104],
            ["brute force", 92], ["dp", 88], ["sortings", 79], ["binary search", 61],
            ["graphs", 38], ["number theory", 35]
          ].map(([tag, count]) => ({ tag, count })),
          verdicts: { OK: 742, WRONG_ANSWER: 388, TIME_LIMIT_EXCEEDED: 97, RUNTIME_ERROR: 31, MEMORY_LIMIT_EXCEEDED: 8, COMPILATION_ERROR: 14 }
        }
      }
    }
  }

  return { ...base, connected: false, details: null }
}
