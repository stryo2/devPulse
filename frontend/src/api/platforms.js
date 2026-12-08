import http from "./http"

/** GET /platforms → [{ platform, username, connectedAt, lastSyncedAt, lastSyncError }] */
export const listPlatforms = async ({ signal } = {}) => {
  const response = await http.get("/platforms", { signal })
  return response.data.data
}

/** Starts the GitHub connect OAuth flow (needs a session). Returns the authorize URL. */
export const startGithubConnect = async () => {
  const response = await http.get("/platforms/github/connect")
  return response.data.authorizationUrl
}

export const connectLeetcode = (username) =>
  http.post("/platforms/leetcode/connect", { username })

export const connectCodeforces = (username) =>
  http.post("/platforms/codeforces/connect", { username })

/**
 * GET /analytics/platform/:platform?days= →
 * { platform, window, connected, lastSyncedAt, lastSyncError, details | null }
 */
export const fetchPlatformDetails = async (platform, days, { signal } = {}) => {
  const response = await http.get(`/analytics/platform/${platform}`, {
    params: { days },
    signal
  })
  return response.data.data
}
