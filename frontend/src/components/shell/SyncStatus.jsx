import { useEffect, useState } from "react"
import { useDashboard } from "../../context/dashboard"
import { formatDateTime, formatRelative } from "../../lib/format"

/** "Synced 14 minutes ago" — re-renders every 30s so the label stays true. */
function SyncStatus() {
  const { lastSyncedAt, sync, connections, connectionsReady } = useDashboard()
  const [, tick] = useState(0)

  useEffect(() => {
    const id = setInterval(() => tick((value) => value + 1), 30000)
    return () => clearInterval(id)
  }, [])

  const failed = connections.some((entry) => entry.lastSyncError)

  let dot = "dot--success"
  let text

  if (sync.isSyncing) {
    dot = "dot--accent dot--pulse"
    text = sync.phase === "queued" ? "Sync queued…" : "Syncing…"
  } else if (!connectionsReady) {
    return null
  } else if (!connections.length) {
    dot = "dot--muted"
    text = "No platforms connected"
  } else if (!lastSyncedAt) {
    dot = "dot--warning"
    text = "Never synced"
  } else {
    if (failed) dot = "dot--danger"
    text = `Synced ${formatRelative(lastSyncedAt)}`
  }

  return (
    <div
      className="sync-status"
      role="status"
      title={lastSyncedAt ? `Last synced ${formatDateTime(lastSyncedAt)}` : undefined}
    >
      <span className={`dot ${dot}`} aria-hidden="true" />
      <span>{text}</span>
    </div>
  )
}

export default SyncStatus
