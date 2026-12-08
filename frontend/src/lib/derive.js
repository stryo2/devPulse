/*
 * Pure derivations from backend data. Everything here is computed from what
 * the API returned — nothing is estimated or invented — and is unit tested.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000

export const toDateKey = (date) => date.toISOString().slice(0, 10)

export const parseDateKey = (key) => new Date(`${key}T00:00:00Z`)

/** Every UTC date key from `from` to `to` inclusive. */
export const dateKeysBetween = (fromKey, toKey) => {
  const keys = []
  const end = parseDateKey(toKey).getTime()

  for (let t = parseDateKey(fromKey).getTime(); t <= end; t += MS_PER_DAY) {
    keys.push(toDateKey(new Date(t)))
  }

  return keys
}

/**
 * Merges per-day series from several platforms into one row per date:
 * { date, github, leetcode, total }. Missing series contribute nothing — they
 * are not zero-filled into existence, so `sources` records which were present.
 *
 * `series` is { github: [{date,count}] | null, leetcode: [{date,count}] | null }.
 */
export const mergeDailySeries = (series) => {
  const sources = Object.entries(series).filter(([, rows]) => Array.isArray(rows))
  const byDate = new Map()

  for (const [platform, rows] of sources) {
    for (const row of rows) {
      const entry = byDate.get(row.date) ?? { date: row.date, total: 0 }
      entry[platform] = (entry[platform] ?? 0) + row.count
      entry.total += row.count
      byDate.set(row.date, entry)
    }
  }

  const platforms = sources.map(([platform]) => platform)

  const rows = [...byDate.values()]
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((row) => {
      for (const platform of platforms) {
        row[platform] = row[platform] ?? 0
      }
      return row
    })

  return { rows, platforms }
}

/** Trailing `days` rows of a date-sorted series. */
export const lastDays = (rows, days) => (rows ? rows.slice(-days) : [])

export const sumBy = (rows, key = "count") =>
  (rows ?? []).reduce((total, row) => total + (row[key] ?? 0), 0)

export const isAllZero = (rows, keys = ["count"]) =>
  !rows?.length || rows.every((row) => keys.every((key) => !row[key]))

/** Days with any activity, longest and current streak, busiest day. */
export const activityStats = (rows, key = "total") => {
  let active = 0
  let longest = 0
  let run = 0
  let best = null

  for (const row of rows ?? []) {
    const value = row[key] ?? 0

    if (value > 0) {
      active += 1
      run += 1
      longest = Math.max(longest, run)

      if (!best || value > best[key]) {
        best = row
      }
    } else {
      run = 0
    }
  }

  // A streak isn't broken by today being empty yet: count back from the
  // last day with activity if that is today or yesterday.
  let current = 0
  const list = rows ?? []
  let index = list.length - 1

  if (index >= 0 && !(list[index][key] > 0)) {
    index -= 1
  }

  while (index >= 0 && list[index][key] > 0) {
    current += 1
    index -= 1
  }

  return {
    activeDays: active,
    totalDays: list.length,
    longestStreak: longest,
    currentStreak: current,
    busiestDay: best ? { date: best.date, count: best[key] } : null
  }
}

/** Activity per weekday (Mon..Sun) across a daily series. */
export const weekdayTotals = (rows, keys = ["total"]) => {
  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
  const totals = labels.map((label) => {
    const entry = { label }
    for (const key of keys) entry[key] = 0
    return entry
  })

  for (const row of rows ?? []) {
    // getUTCDay: 0 = Sunday → index 6.
    const index = (parseDateKey(row.date).getUTCDay() + 6) % 7

    for (const key of keys) {
      totals[index][key] += row[key] ?? 0
    }
  }

  return totals
}

/** Language share by repository count, with a capped "Other" tail. */
export const languageShare = (languages, limit = 6) => {
  const list = (languages ?? []).filter((entry) => entry.language && entry.repos > 0)
  const total = sumBy(list, "repos")

  if (!total) {
    return []
  }

  const head = list.slice(0, limit)
  const tailCount = sumBy(list.slice(limit), "repos")

  const result = head.map((entry) => ({
    language: entry.language,
    repos: entry.repos,
    share: entry.repos / total
  }))

  if (tailCount > 0) {
    result.push({ language: "Other", repos: tailCount, share: tailCount / total })
  }

  return result
}

/** Rating series for a contest history, ascending by date. */
export const ratingSeries = (contests) =>
  (contests ?? [])
    .slice()
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map((contest) => ({
      date: contest.date,
      t: new Date(contest.date).getTime(),
      rating: contest.newRating,
      delta: contest.newRating - contest.oldRating,
      contestName: contest.contestName,
      rank: contest.rank
    }))

/** Activity share between platforms for a breakdown bar; zero entries dropped. */
export const platformShare = (counts) => {
  const entries = Object.entries(counts).filter(([, value]) => value > 0)
  const total = entries.reduce((sum, [, value]) => sum + value, 0)

  return {
    total,
    parts: entries
      .sort((a, b) => b[1] - a[1])
      .map(([platform, value]) => ({ platform, value, share: total ? value / total : 0 }))
  }
}

/**
 * Daily rows → weekly buckets (keyed by the Monday that starts each week) when
 * a range is too long for one bar per day. Numeric keys are summed.
 */
export const bucketWeekly = (rows) => {
  const buckets = new Map()

  for (const row of rows ?? []) {
    const date = parseDateKey(row.date)
    const monday = new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * MS_PER_DAY)
    const key = toDateKey(monday)
    const bucket = buckets.get(key) ?? { date: key, days: 0 }

    for (const [field, value] of Object.entries(row)) {
      if (field !== "date" && typeof value === "number") {
        bucket[field] = (bucket[field] ?? 0) + value
      }
    }

    bucket.days += 1
    buckets.set(key, bucket)
  }

  return [...buckets.values()]
}

/** Daily for short ranges, weekly beyond `threshold` days. */
export const seriesForRange = (rows, days, threshold = 120) =>
  days > threshold
    ? { rows: bucketWeekly(rows), granularity: "week" }
    : { rows: rows ?? [], granularity: "day" }
