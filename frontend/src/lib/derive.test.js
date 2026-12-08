import { describe, expect, it } from "vitest"
import {
  activityStats,
  bucketWeekly,
  dateKeysBetween,
  isAllZero,
  languageShare,
  mergeDailySeries,
  platformShare,
  ratingSeries,
  seriesForRange,
  weekdayTotals
} from "./derive"

const day = (date, total) => ({ date, total })

describe("dateKeysBetween", () => {
  it("includes both ends and crosses month boundaries", () => {
    expect(dateKeysBetween("2026-01-30", "2026-02-02")).toEqual([
      "2026-01-30",
      "2026-01-31",
      "2026-02-01",
      "2026-02-02"
    ])
  })
})

describe("mergeDailySeries", () => {
  it("sums platforms per day and records which sources were present", () => {
    const { rows, platforms } = mergeDailySeries({
      github: [
        { date: "2026-01-01", count: 2 },
        { date: "2026-01-02", count: 0 }
      ],
      leetcode: [{ date: "2026-01-02", count: 3 }]
    })

    expect(platforms).toEqual(["github", "leetcode"])
    expect(rows).toEqual([
      { date: "2026-01-01", github: 2, leetcode: 0, total: 2 },
      { date: "2026-01-02", github: 0, leetcode: 3, total: 3 }
    ])
  })

  it("ignores missing (null) series instead of inventing zeros for them", () => {
    const { rows, platforms } = mergeDailySeries({
      github: [{ date: "2026-01-01", count: 1 }],
      leetcode: null
    })

    expect(platforms).toEqual(["github"])
    expect(rows[0]).not.toHaveProperty("leetcode")
  })

  it("returns nothing when no platform has data", () => {
    expect(mergeDailySeries({ github: null, leetcode: null })).toEqual({ rows: [], platforms: [] })
  })
})

describe("activityStats", () => {
  it("counts active days, longest and current streak, and busiest day", () => {
    const rows = [
      day("2026-01-01", 1),
      day("2026-01-02", 4),
      day("2026-01-03", 2),
      day("2026-01-04", 0),
      day("2026-01-05", 1),
      day("2026-01-06", 3)
    ]

    expect(activityStats(rows)).toEqual({
      activeDays: 5,
      totalDays: 6,
      longestStreak: 3,
      currentStreak: 2,
      busiestDay: { date: "2026-01-02", count: 4 }
    })
  })

  it("keeps the current streak alive when only today is still empty", () => {
    const rows = [day("2026-01-01", 1), day("2026-01-02", 1), day("2026-01-03", 0)]
    expect(activityStats(rows).currentStreak).toBe(2)
  })

  it("breaks the streak after two empty days", () => {
    const rows = [day("2026-01-01", 1), day("2026-01-02", 0), day("2026-01-03", 0)]
    expect(activityStats(rows).currentStreak).toBe(0)
  })

  it("handles empty input", () => {
    expect(activityStats([])).toMatchObject({ activeDays: 0, longestStreak: 0, currentStreak: 0, busiestDay: null })
  })
})

describe("weekdayTotals", () => {
  it("buckets by UTC weekday, Monday first", () => {
    // 2026-01-05 is a Monday, 2026-01-11 a Sunday.
    const totals = weekdayTotals([day("2026-01-05", 2), day("2026-01-11", 5), day("2026-01-12", 1)])
    expect(totals[0]).toEqual({ label: "Mon", total: 3 })
    expect(totals[6]).toEqual({ label: "Sun", total: 5 })
  })
})

describe("bucketWeekly / seriesForRange", () => {
  it("groups days into Monday-started weeks and sums numeric fields", () => {
    const rows = [
      { date: "2026-01-04", github: 1, leetcode: 0 }, // Sunday → week of Dec 29
      { date: "2026-01-05", github: 2, leetcode: 1 }, // Monday
      { date: "2026-01-06", github: 3, leetcode: 2 }
    ]

    expect(bucketWeekly(rows)).toEqual([
      { date: "2025-12-29", github: 1, leetcode: 0, days: 1 },
      { date: "2026-01-05", github: 5, leetcode: 3, days: 2 }
    ])
  })

  it("only buckets past the threshold", () => {
    const rows = [day("2026-01-05", 1)]
    expect(seriesForRange(rows, 30).granularity).toBe("day")
    expect(seriesForRange(rows, 365).granularity).toBe("week")
  })
})

describe("isAllZero", () => {
  it("treats empty and all-zero series as empty", () => {
    expect(isAllZero([])).toBe(true)
    expect(isAllZero([{ count: 0 }, { count: 0 }])).toBe(true)
    expect(isAllZero([{ a: 0, b: 1 }], ["a", "b"])).toBe(false)
  })
})

describe("languageShare", () => {
  it("drops null languages and folds the tail into Other", () => {
    const result = languageShare(
      [
        { language: "Go", repos: 4 },
        { language: null, repos: 3 },
        { language: "Rust", repos: 2 },
        { language: "C", repos: 1 },
        { language: "Zig", repos: 1 }
      ],
      2
    )

    expect(result.map((entry) => [entry.language, entry.repos])).toEqual([
      ["Go", 4],
      ["Rust", 2],
      ["Other", 2]
    ])
    expect(result.reduce((sum, entry) => sum + entry.share, 0)).toBeCloseTo(1)
  })
})

describe("ratingSeries", () => {
  it("sorts by date and computes deltas", () => {
    const series = ratingSeries([
      { contestName: "B", oldRating: 1500, newRating: 1450, rank: 9, date: "2026-02-01T00:00:00Z" },
      { contestName: "A", oldRating: 1400, newRating: 1500, rank: 3, date: "2026-01-01T00:00:00Z" }
    ])

    expect(series.map((point) => [point.contestName, point.rating, point.delta])).toEqual([
      ["A", 1500, 100],
      ["B", 1450, -50]
    ])
  })
})

describe("platformShare", () => {
  it("drops zero platforms and sorts by value", () => {
    expect(platformShare({ github: 30, leetcode: 10, codeforces: 0 })).toEqual({
      total: 40,
      parts: [
        { platform: "github", value: 30, share: 0.75 },
        { platform: "leetcode", value: 10, share: 0.25 }
      ]
    })
  })
})
