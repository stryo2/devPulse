import { http } from "../utils/http.js"
import prisma from "../lib/prisma.js"

export const exchangeGithubCodeForToken = async (code, redirectUri) => {
  try {
    if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
      throw new Error("GitHub credentials not configured")
    }

    if (!code) {
      throw new Error("Authorization code is required")
    }

    if (!redirectUri) {
      throw new Error("Redirect URI is required")
    }

    console.log("Exchanging GitHub code for access token...")

    const response = await http.post(
      "https://github.com/login/oauth/access_token",
      {
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code: code,
        redirect_uri: redirectUri
      },
      {
        headers: {
          Accept: "application/json"
        }
      }
    )

    if (response.data.error) {
      throw new Error(`GitHub error: ${response.data.error_description}`)
    }

    if (!response.data.access_token) {
      throw new Error("No access token received from GitHub")
    }

    console.log("Access token obtained successfully")
    return response.data.access_token
  } catch (error) {
    console.error("Token exchange failed:", error.message)
    throw error
  }
}

export const fetchGithubAuthenticatedUser = async (accessToken) => {
  try {
    if (!accessToken) {
      throw new Error("Access token is required")
    }

    console.log("Fetching GitHub user profile...")

    const response = await http.get(
      "https://api.github.com/user",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "X-GitHub-Api-Version": "2022-11-28"
        }
      }
    )

    if (!response.data || !response.data.id) {
      throw new Error("Failed to fetch GitHub user profile")
    }

    console.log("GitHub user profile fetched successfully")
    return response.data
  } catch (error) {
    console.error("User profile fetch failed:", error.message)
    throw error
  }
}

export const githubRedirectUri = () =>
  `${process.env.API_BASE_URL || "http://localhost:3000"}/api/platforms/github/callback`

export const frontendUrl = () =>
  process.env.FRONTEND_URL || "http://localhost:5173"

// One OAuth app, one callback, one scope for both connect and sign-in; the
// signed `state` says which flow the callback is finishing.
export const buildGithubAuthorizeUrl = (state) =>
  `https://github.com/login/oauth/authorize` +
  `?client_id=${process.env.GITHUB_CLIENT_ID}` +
  `&redirect_uri=${encodeURIComponent(githubRedirectUri())}` +
  `&scope=${encodeURIComponent("read:user user:email")}` +
  `&state=${encodeURIComponent(state)}`

export const fetchGithubPrimaryVerifiedEmail = async (accessToken) => {
  const response = await http.get("https://api.github.com/user/emails", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "X-GitHub-Api-Version": "2022-11-28"
    }
  })

  const primary = (Array.isArray(response.data) ? response.data : []).find(
    (entry) => entry.primary && entry.verified
  )

  return primary?.email?.toLowerCase() ?? null
}

/**
 * The connection list shared by GET /api/platforms and GET /api/sync/status.
 */
export const listConnectedPlatforms = async (userId) => {
  const connections = await prisma.connectedPlatform.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: {
      platform: true,
      username: true,
      createdAt: true,
      lastSyncedAt: true,
      lastSyncError: true
    }
  })

  return connections.map((connection) => ({
    platform: connection.platform,
    username: connection.username,
    connectedAt: connection.createdAt,
    lastSyncedAt: connection.lastSyncedAt ?? null,
    lastSyncError: connection.lastSyncError ?? null
  }))
}
