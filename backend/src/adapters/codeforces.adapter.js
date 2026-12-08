import { BaseAdapter } from "./base.adapter.js"

import { http } from "../utils/http.js"

import { withRetry } from "../utils/retry.js"

const API = "https://codeforces.com/api"

// Codeforces allows one call per two seconds per client.
const CALL_SPACING_MS = 2100

// Prolific accounts have tens of thousands of submissions.
const STATUS_TIMEOUT_MS = 30000

const TOP_TAGS = 10

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const notFoundError = (error, handle) => {
  const notFound = new Error(
    error?.response?.data?.comment ||
    `Codeforces user "${handle}" was not found`
  )

  notFound.statusCode = 404

  return notFound
}

// Codeforces wraps every answer in { status, comment, result }.
// `user.info` takes `handles`; the other user.* methods take `handle`.
const callApi = async (method, handle, options = {}) => {
  const param = method === "user.info" ? "handles" : "handle"

  try {
    const response = await withRetry(() =>
      http.get(`${API}/${method}?${param}=${encodeURIComponent(handle)}`, options)
    )

    if (response.data?.status !== "OK") {
      const failed = new Error(
        response.data?.comment || `Codeforces ${method} failed`
      )

      if (/not found/i.test(response.data?.comment ?? "")) {
        failed.statusCode = 404
      }

      throw failed
    }

    return response.data.result
  } catch (error) {
    // Codeforces answers an unknown handle with HTTP 400, so axios rejects
    // before the status check above can run.
    if (error.response?.status === 400) {
      throw notFoundError(error, handle)
    }

    throw error
  }
}

const problemKey = (problem) =>
  `${problem?.contestId ?? problem?.problemsetName ?? "?"}-${problem?.index ?? "?"}`

/**
 * Reduces the full submission list to aggregates so raw submissions are never
 * stored.
 */
export const aggregateSubmissions = (submissions) => {
  const attempted = new Set()
  const solved = new Map()
  const verdicts = {}

  for (const submission of submissions ?? []) {
    const key = problemKey(submission.problem)

    attempted.add(key)

    if (submission.verdict) {
      verdicts[submission.verdict] = (verdicts[submission.verdict] ?? 0) + 1
    }

    if (submission.verdict === "OK" && !solved.has(key)) {
      solved.set(key, submission.problem)
    }
  }

  const ratingCounts = new Map()
  const tagCounts = new Map()

  for (const problem of solved.values()) {
    if (Number.isFinite(problem?.rating)) {
      const bucket = Math.floor(problem.rating / 100) * 100
      ratingCounts.set(bucket, (ratingCounts.get(bucket) ?? 0) + 1)
    }

    for (const tag of problem?.tags ?? []) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
    }
  }

  return {
    solved: solved.size,
    attempted: attempted.size,
    byRating: [...ratingCounts.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([rating, count]) => ({ rating, count })),
    topTags: [...tagCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, TOP_TAGS)
      .map(([tag, count]) => ({ tag, count })),
    verdicts
  }
}

export class CodeforcesAdapter extends BaseAdapter {

  /**
   * Profile only by default (used to validate a handle on connect). With
   * `includeHistory`, also fetches contest history and aggregated problem
   * stats — the calls are spaced out to respect Codeforces' rate limit.
   */
  async fetch(username, { includeHistory = false } = {}) {
    const normalizedUsername = username?.trim()

    if (!normalizedUsername) {
      throw new Error("Codeforces username is required")
    }

    try {
      const infoResult = await callApi("user.info", normalizedUsername)

      const user = infoResult?.[0]

      if (!user) {
        throw notFoundError(null, normalizedUsername)
      }

      const result = {

        platform: "codeforces",

        profile: {

          username: user.handle,

          rank: user.rank,

          rating: user.rating,

          maxRating: user.maxRating,

          maxRank: user.maxRank,

          contribution: user.contribution,

        }

      }

      if (!includeHistory) {
        return result
      }

      await sleep(CALL_SPACING_MS)

      const ratingChanges = await callApi("user.rating", user.handle)

      await sleep(CALL_SPACING_MS)

      const submissions = await callApi("user.status", user.handle, {
        timeout: STATUS_TIMEOUT_MS
      })

      result.contests = (ratingChanges ?? [])
        .map((change) => ({
          contestId: change.contestId,
          contestName: change.contestName,
          rank: change.rank,
          oldRating: change.oldRating,
          newRating: change.newRating,
          date: new Date(change.ratingUpdateTimeSeconds * 1000).toISOString()
        }))
        .sort((a, b) => a.date.localeCompare(b.date))

      result.problems = aggregateSubmissions(submissions)

      return result

    } catch (error) {

      if (error.statusCode === 404) {
        console.log(error.message)
      } else {
        console.error("Codeforces fetch failed:", error.message)
      }

      throw error

    }
  }
}
