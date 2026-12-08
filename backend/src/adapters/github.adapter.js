import { BaseAdapter } from "./base.adapter.js"
import { http } from "../utils/http.js"
import { withRetry } from "../utils/retry.js"

// GitHub's events feed tops out at 300 events (3 pages of 100).
const EVENTS_PER_PAGE = 100
const MAX_EVENT_PAGES = 3

const buildHeaders = (accessToken) => {
  const headers = {
    "X-GitHub-Api-Version": "2022-11-28"
  }

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }

  return headers
}

export class GithubAdapter extends BaseAdapter {
  async getProfile(username, accessToken) {
    const response = await withRetry(() =>
      http.get(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers: buildHeaders(accessToken)
      })
    )

    return {
      username: response.data.login,
      avatarUrl: response.data.avatar_url ?? null,
      followers: response.data.followers,
      following: response.data.following,
      publicRepos: response.data.public_repos
    }
  }

  async getRepos(username, accessToken) {
    const response = await withRetry(() =>
      http.get(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed`,
        { headers: buildHeaders(accessToken) }
      )
    )

    return response.data.map((repo) => ({
      name: repo.name,
      language: repo.language ?? null,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      pushedAt: repo.pushed_at ?? null
    }))
  }

  async getEvents(username, accessToken) {
    const events = []

    for (let page = 1; page <= MAX_EVENT_PAGES; page += 1) {
      let response

      try {
        response = await withRetry(() =>
          http.get(
            `https://api.github.com/users/${encodeURIComponent(username)}/events?per_page=${EVENTS_PER_PAGE}&page=${page}`,
            { headers: buildHeaders(accessToken) }
          )
        )
      } catch (error) {
        // Past the end of the feed GitHub answers 422; keep what we have.
        if (page > 1 && error.response?.status === 422) {
          break
        }

        throw error
      }

      const batch = Array.isArray(response.data) ? response.data : []

      for (const event of batch) {
        events.push({
          id: event.id,
          type: event.type,
          repo: event.repo?.name,
          createdAt: event.created_at
        })
      }

      if (batch.length < EVENTS_PER_PAGE) {
        break
      }
    }

    return events
  }

  async fetch(username, accessToken) {
    try {
      const [profile, repos, events] = await Promise.all([
        this.getProfile(username, accessToken),
        this.getRepos(username, accessToken),
        this.getEvents(username, accessToken)
      ])

      return {
        platform: "github",
        profile,
        repos,
        events
      }
    } catch (error) {
      console.error("GitHub fetch failed:", error.message)
      throw error
    }
  }
}
