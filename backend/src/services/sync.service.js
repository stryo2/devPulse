import prisma from "../lib/prisma.js"
import { GithubAdapter } from "../adapters/github.adapter.js"
import { LeetcodeAdapter } from "../adapters/leetcode.adapter.js"
import { CodeforcesAdapter } from "../adapters/codeforces.adapter.js"
import { normalizeGithubActivities } from "../normalizers/github.normalizer.js"
import { normalizeLeetcodeActivities } from "../normalizers/leetcode.normalizer.js"
import { normalizeCodeforcesActivities } from "../normalizers/codeforces.normalizer.js"
import { decryptStoredToken } from "../utils/crypto.js"
import syncQueue from "../queues/sync.queue.js"

const DEFAULT_FANOUT_BATCH_SIZE = 500

const fanoutBatchSize = () => {
  const configured = Number(process.env.SYNC_FANOUT_BATCH_SIZE)

  return Number.isInteger(configured) && configured > 0
    ? configured
    : DEFAULT_FANOUT_BATCH_SIZE
}

/**
 * Fans a scheduled tick out into one sync job per user with a connected
 * platform. The deduplication key caps each user at one active plus one waiting
 * job, so a slow sync can never overlap its own next run.
 */
export const enqueueScheduledSyncs = async () => {
  const connections = await prisma.connectedPlatform.findMany({
    distinct: ["userId"],
    select: { userId: true }
  })

  const batchSize = fanoutBatchSize()
  let submitted = 0

  for (let start = 0; start < connections.length; start += batchSize) {
    const batch = connections.slice(start, start + batchSize).map(({ userId }) => ({
      name: "sync-user",
      data: { userId, scheduled: true },
      opts: {
        deduplication: {
          id: `sync-user:${userId}`,
          keepLastIfActive: true
        }
      }
    }))

    await syncQueue.addBulk(batch)

    submitted += batch.length
  }

  // `submitted` is what was handed to the queue, not what it accepted —
  // deduplication silently collapses jobs for users who already have one pending.
  return { users: connections.length, submitted }
}

const github = new GithubAdapter()
const leetcode = new LeetcodeAdapter()
const codeforces = new CodeforcesAdapter()

const PLATFORM_LABELS = {
  github: "GitHub",
  leetcode: "LeetCode",
  codeforces: "Codeforces"
}

const NETWORK_ERROR_CODES = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ETIMEDOUT",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EPIPE",
  "ECONNABORTED"
])

/**
 * Maps an adapter failure to a short message that is safe to show the user —
 * never upstream bodies, tokens or stack details.
 */
export const describeSyncError = (platform, error) => {
  const label = PLATFORM_LABELS[platform] ?? platform
  const status = error?.statusCode ?? error?.response?.status

  if (status === 404) {
    return `${label} account not found`
  }

  if (platform === "github" && status === 401) {
    return "GitHub authorization expired, reconnect GitHub"
  }

  if (
    status === 429 ||
    (status === 403 && error?.response?.headers?.["x-ratelimit-remaining"] === "0") ||
    /call limit exceeded/i.test(error?.message ?? "")
  ) {
    return `${label} rate limit reached, try again later`
  }

  if (status === 403) {
    return `${label} denied access`
  }

  if (
    (typeof status === "number" && status >= 500) ||
    NETWORK_ERROR_CODES.has(error?.code)
  ) {
    return `${label} is unreachable right now`
  }

  return `${label} sync failed`
}

// What is persisted on ConnectedPlatform.details. Window-relative figures are
// computed at read time, so only window-independent data is kept here.
const buildDetails = (platform, data) => {
  if (platform === "github") {
    return {
      username: data.profile.username,
      avatarUrl: data.profile.avatarUrl ?? null,
      profile: {
        followers: data.profile.followers ?? 0,
        following: data.profile.following ?? 0,
        publicRepos: data.profile.publicRepos ?? 0
      },
      repos: data.repos
    }
  }

  if (platform === "leetcode") {
    return {
      username: data.profile.username,
      ranking: data.profile.ranking ?? null,
      recent: data.recent ?? [],
      // { "<epoch seconds at UTC midnight>": count }
      submissionCalendar: data.submissionCalendar ?? {}
    }
  }

  if (platform === "codeforces") {
    return {
      username: data.profile.username,
      rating: data.profile.rating ?? null,
      maxRating: data.profile.maxRating ?? null,
      rank: data.profile.rank ?? null,
      maxRank: data.profile.maxRank ?? null,
      contests: data.contests ?? [],
      problems: data.problems ?? {
        solved: 0,
        attempted: 0,
        byRating: [],
        topTags: [],
        verdicts: {}
      }
    }
  }

  return null
}

export const syncUserActivity = async (userId) => {
  try {
    if (!userId) {
      throw new Error("User id is required")
    }

    const connections = await prisma.connectedPlatform.findMany({
      where: { userId }
    })

    const results = await Promise.allSettled(
      connections.map(async (connection) => {
        if (connection.platform === "github") {
          const accessToken = decryptStoredToken(connection.accessToken)

          if (!accessToken) {
            console.warn(
              `No usable GitHub token for user ${userId}, falling back to unauthenticated request`
            )
          }

          return {
            platform: "github",
            data: await github.fetch(connection.username, accessToken)
          }
        }

        if (connection.platform === "leetcode") {
          return {
            platform: "leetcode",
            data: await leetcode.fetch(connection.username)
          }
        }

        if (connection.platform === "codeforces") {
          return {
            platform: "codeforces",
            data: await codeforces.fetch(connection.username, {
              includeHistory: true
            })
          }
        }

        return null
      })
    )

    const activities = []

    for (const result of results) {
      if (result.status !== "fulfilled" || !result.value) {
        continue
      }

      const { platform, data } = result.value

      if (platform === "github") {
        activities.push(
          ...normalizeGithubActivities(data).map((activity) => ({
            ...activity,
            userId
          }))
        )
      }

      if (platform === "leetcode") {
        activities.push(
          ...normalizeLeetcodeActivities(data).map((activity) => ({
            ...activity,
            userId
          }))
        )
      }

      if (platform === "codeforces") {
        activities.push(
          ...normalizeCodeforcesActivities(data).map((activity) => ({
            ...activity,
            userId
          }))
        )
      }
    }

    if (activities.length > 0) {
      await prisma.activitySnapshot.createMany({
        data: activities,
        skipDuplicates: true
      })
    }

    // After the activity write, so `lastSyncedAt` never runs ahead of the rows
    // the analytics read. updateMany tolerates a connection removed mid-sync.
    const syncedAt = new Date()

    await Promise.all(
      results.map((result, index) => {
        const connection = connections[index]

        if (result.status === "fulfilled") {
          if (!result.value) {
            return null
          }

          return prisma.connectedPlatform.updateMany({
            where: { id: connection.id },
            data: {
              details: buildDetails(result.value.platform, result.value.data),
              lastSyncedAt: syncedAt,
              lastSyncError: null
            }
          })
        }

        return prisma.connectedPlatform.updateMany({
          where: { id: connection.id },
          data: {
            lastSyncError: describeSyncError(connection.platform, result.reason)
          }
        })
      })
    )

    return {
      success: true,
      totalActivities: activities.length,
      activities
    }
  } catch (error) {
    console.error("Sync failed:", error.message)
    throw error
  }
}
