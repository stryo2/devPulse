import { BaseAdapter } from "./base.adapter.js"

import { http } from "../utils/http.js"

import { withRetry } from "../utils/retry.js"

const RECENT_LIMIT = 20

// `submissionCalendar` is a JSON string of { "<epoch seconds>": count }, keyed
// by UTC midnight and covering roughly the last year.
const parseSubmissionCalendar = (raw) => {
  if (!raw) {
    return {}
  }

  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw
    const calendar = {}

    for (const [epochSeconds, count] of Object.entries(parsed ?? {})) {
      const seconds = Number(epochSeconds)
      const value = Number(count)

      if (Number.isFinite(seconds) && Number.isFinite(value) && value > 0) {
        calendar[String(seconds)] = value
      }
    }

    return calendar
  } catch (error) {
    console.error("LeetCode submission calendar could not be parsed:", error.message)
    return {}
  }
}

export class LeetcodeAdapter extends BaseAdapter {

  async fetch(username) {
    const normalizedUsername = username?.trim()

    if (!normalizedUsername) {
      throw new Error("LeetCode username is required")
    }

    const query = `
query userProfile($username: String!, $limit: Int!) {
  matchedUser(username: $username) {
    username

    submitStats {
      acSubmissionNum {
        difficulty
        count
      }
    }

    profile {
      ranking
      reputation
    }

    submissionCalendar
  }

  recentAcSubmissionList(username: $username, limit: $limit) {
    id
    title
    titleSlug
    timestamp
  }
}
`
    try {
      const response = await withRetry(() =>
        http.post(
          "https://leetcode.com/graphql",
          {
            query,
            variables: {
              username: normalizedUsername,
              limit: RECENT_LIMIT
            }
          }
        )
      )

      const errors = response.data?.errors
      const user = response.data?.data?.matchedUser

      if (errors?.length) {
        const message = errors.map((error) => error.message).join(", ")

        const graphqlError = new Error(message)

        // LeetCode reports an unknown username as a GraphQL error over HTTP 200,
        // so it must be re-classified as a client error.
        if (/does not exist|not found/i.test(message)) {
          graphqlError.statusCode = 404
        }

        throw graphqlError
      }

      if (!user) {
        const notFound = new Error(
          `LeetCode user "${normalizedUsername}" was not found`
        )

        notFound.statusCode = 404

        throw notFound
      }

      const recent = (response.data?.data?.recentAcSubmissionList ?? [])
        .map((submission) => {
          const seconds = Number(submission.timestamp)

          return {
            id: String(submission.id),
            title: submission.title,
            titleSlug: submission.titleSlug,
            timestamp: Number.isFinite(seconds)
              ? new Date(seconds * 1000).toISOString()
              : null
          }
        })
        .filter((submission) => submission.timestamp)

      return {

        platform: "leetcode",

        profile: {

          username: user.username,

          ranking: user.profile?.ranking ?? null,

          reputation: user.profile?.reputation ?? null,

        },

        solvedStats: user.submitStats?.acSubmissionNum ?? [],

        recent,

        submissionCalendar: parseSubmissionCalendar(user.submissionCalendar)
      }
    } catch (error) {
      console.error("LeetCode fetch failed:", error.message)
      throw error
    }
  }
}
