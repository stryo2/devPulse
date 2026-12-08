import { useCallback, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { DashboardContext } from "./dashboard"
import { useAnalytics } from "../hooks/useAnalytics"
import { useResource } from "../hooks/useResource"
import { useSync } from "../hooks/useSync"
import { fetchMe } from "../api/auth"
import { listPlatforms } from "../api/platforms"
import { buildDemoMe, buildDemoPlatforms } from "../lib/demo"
import { parseRange } from "../lib/range"

let toastId = 0

/**
 * Everything the dashboard pages share: the selected range (kept in the URL
 * so it survives reloads and navigation), the summary for that range, the
 * signed-in user, platform connections, sync, and toasts.
 */
function DashboardProvider({ demo = false, children }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const range = parseRange(searchParams.get("range"))
  const days = range.days

  const [refreshKey, setRefreshKey] = useState(0)
  const [toasts, setToasts] = useState([])

  const summary = useAnalytics(days, refreshKey, { demo })

  const me = useResource(`me:${demo}`, (signal) =>
    demo ? Promise.resolve(buildDemoMe()) : fetchMe({ signal })
  )

  const platforms = useResource(
    `platforms:${demo}:${refreshKey}`,
    (signal) => (demo ? Promise.resolve(buildDemoPlatforms()) : listPlatforms({ signal })),
    { errorMessage: "Failed to load connections" }
  )

  const setRange = useCallback(
    (value) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous)
          next.set("range", value)
          return next
        },
        { replace: true }
      )
    },
    [setSearchParams]
  )

  const refresh = useCallback(() => setRefreshKey((value) => value + 1), [])

  const dismissToast = useCallback(
    (id) => setToasts((list) => list.filter((toast) => toast.id !== id)),
    []
  )

  const notify = useCallback(
    (toast) => {
      toastId += 1
      const id = toastId
      setToasts((list) => [...list.slice(-2), { ...toast, id }])
      setTimeout(() => dismissToast(id), toast.tone === "error" ? 8000 : 4000)
    },
    [dismissToast]
  )

  const sync = useSync({ onSettled: refresh, notify })

  // Connections come from /platforms; if that endpoint isn't available, fall
  // back to the summary's connectedPlatforms so the UI still knows what's linked.
  const connections = useMemo(() => {
    if (platforms.data) {
      return platforms.data
    }

    return (summary.data?.connectedPlatforms ?? []).map((platform) => ({
      platform,
      username: null,
      connectedAt: null,
      lastSyncedAt: summary.data?.[platform]?.asOf ?? null,
      lastSyncError: null
    }))
  }, [platforms.data, summary.data])

  const connectionFor = useCallback(
    (platform) => connections.find((entry) => entry.platform === platform) ?? null,
    [connections]
  )

  const isConnected = useCallback((platform) => Boolean(connectionFor(platform)), [connectionFor])

  const lastSyncedAt = useMemo(() => {
    const times = connections
      .map((entry) => entry.lastSyncedAt)
      .filter(Boolean)
      .map((value) => new Date(value).getTime())

    return times.length ? new Date(Math.max(...times)) : null
  }, [connections])

  const connectionsReady = Boolean(platforms.data || summary.data)
  // Both sources of "what's connected" failed: pages show an error, not a
  // skeleton that never resolves.
  const connectionsError =
    !connectionsReady && platforms.error && summary.error ? summary.error : ""

  const value = useMemo(
    () => ({
      demo,
      basePath: demo ? "/demo" : "/dashboard",
      range,
      days,
      setRange,
      refreshKey,
      refresh,
      summary,
      me: me.data,
      connections,
      connectionsReady,
      connectionsError,
      connectionFor,
      isConnected,
      lastSyncedAt,
      sync,
      notify,
      toasts,
      dismissToast
    }),
    [
      demo,
      range,
      days,
      setRange,
      refreshKey,
      refresh,
      summary,
      me.data,
      connections,
      connectionsReady,
      connectionsError,
      connectionFor,
      isConnected,
      lastSyncedAt,
      sync,
      notify,
      toasts,
      dismissToast
    ]
  )

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>
}

export default DashboardProvider
