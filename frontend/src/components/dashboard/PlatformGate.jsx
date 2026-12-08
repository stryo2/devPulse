import { Link } from "react-router-dom"
import Icon from "../ui/Icon"
import PlatformIcon from "../ui/PlatformIcon"
import { Alert } from "../ui/StateViews"
import { useDashboard } from "../../context/dashboard"
import { PLATFORM_LABEL } from "../../lib/platforms"

const PITCH = {
  github: "Authorise with GitHub to track pushes, pull requests, issues, repositories and languages.",
  leetcode: "Add your LeetCode username to track solved problems, difficulty split and recent submissions.",
  codeforces: "Add your Codeforces handle to track your rating, contest history and problem stats."
}

/**
 * The three non-data states every platform page shares: not connected, never
 * synced, and last sync failed (shown above the data, not instead of it).
 */
export function ConnectHero({ platform }) {
  const { basePath, range, demo } = useDashboard()

  return (
    <div className="connect-hero">
      <div className="connect-hero__icon">
        <PlatformIcon platform={platform} size={24} />
      </div>
      <h2>Connect {PLATFORM_LABEL[platform]}</h2>
      <p>{PITCH[platform]}</p>
      <Link
        to={demo ? "/register" : `${basePath}/settings?range=${range.value}`}
        className="btn btn--primary"
      >
        <Icon name="plug" />
        {demo ? "Create an account" : `Connect ${PLATFORM_LABEL[platform]}`}
      </Link>
    </div>
  )
}

export function NeverSynced({ platform }) {
  const { sync } = useDashboard()

  return (
    <div className="connect-hero">
      <div className="connect-hero__icon">
        <Icon name="clock" size={22} />
      </div>
      <h2>First sync pending</h2>
      <p>
        {PLATFORM_LABEL[platform]} is connected, but nothing has been fetched yet. Syncs
        run automatically every few hours, or you can start one now.
      </p>
      <button type="button" className="btn btn--primary" onClick={sync.sync} disabled={sync.isSyncing}>
        <Icon name="refresh" className={sync.isSyncing ? "is-spinning" : undefined} />
        {sync.isSyncing ? "Syncing…" : "Sync now"}
      </button>
    </div>
  )
}

export function SyncErrorBanner({ connection }) {
  if (!connection?.lastSyncError) {
    return null
  }

  return (
    <div style={{ marginBottom: "var(--space-4)" }}>
      <Alert tone="warning" title="The last sync for this platform failed">
        {connection.lastSyncError}. Showing data from the last successful sync.
      </Alert>
    </div>
  )
}
