import { describe, expect, it } from "vitest"
import { parseRange } from "./range"
import { displayNameFor, formatRelative, formatSigned } from "./format"
import { joinRepos, splitRepoName } from "./repos"
import { splitSolved } from "./leetcode"

describe("parseRange", () => {
  it("maps known values and falls back to 30 days", () => {
    expect(parseRange("7d").days).toBe(7)
    expect(parseRange("1y").days).toBe(365)
    expect(parseRange("bogus").days).toBe(30)
    expect(parseRange(null).days).toBe(30)
  })
})

describe("formatting", () => {
  it("signs deltas and never fakes a zero", () => {
    expect(formatSigned(12)).toBe("+12")
    expect(formatSigned(-7)).toBe("−7")
    expect(formatSigned(0)).toBe("±0")
    expect(formatSigned(null)).toBe("—")
  })

  it("formats relative times", () => {
    const now = Date.parse("2026-12-08T12:00:00Z")
    expect(formatRelative("2026-12-08T11:59:40Z", now)).toBe("just now")
    expect(formatRelative("2026-12-08T11:45:00Z", now)).toMatch(/15 minutes ago/)
    expect(formatRelative(null, now)).toBeNull()
  })

  it("prefers the GitHub login for the display name", () => {
    expect(displayNameFor({ email: "ada@example.com", githubUsername: "ada" })).toBe("ada")
    expect(displayNameFor({ email: "grace@example.com" })).toBe("grace")
    expect(displayNameFor({ id: "x" })).toBeNull()
  })
})

describe("repos", () => {
  it("splits owner/name", () => {
    expect(splitRepoName("octo/hello")).toEqual({ owner: "octo", name: "hello" })
    expect(splitRepoName("hello")).toEqual({ owner: null, name: "hello" })
  })

  it("joins event counts with metadata by full or bare name", () => {
    const joined = joinRepos(
      [
        { repo: "octo/hello", count: 5 },
        { repo: "octo/unknown", count: 1 }
      ],
      [{ name: "hello", language: "Go", stars: 3 }]
    )

    expect(joined).toEqual([
      { repo: "octo/hello", count: 5, language: "Go", stars: 3 },
      { repo: "octo/unknown", count: 1, language: null, stars: null }
    ])
  })
})

describe("splitSolved", () => {
  it("uses the API total and orders difficulties", () => {
    expect(splitSolved({ All: 10, Hard: 1, Easy: 5, Medium: 4 })).toEqual({
      total: 10,
      byDifficulty: [
        { difficulty: "Easy", count: 5 },
        { difficulty: "Medium", count: 4 },
        { difficulty: "Hard", count: 1 }
      ]
    })
  })
})
