import { Link } from "react-router-dom"
import Icon from "../ui/Icon"
import Segmented from "../ui/Segmented"
import SyncStatus from "./SyncStatus"
import { useDashboard } from "../../context/dashboard"
import { RANGES } from "../../lib/range"

function TopBar({ title, showRange = true, onOpenMenu }) {
  const { range, setRange, sync, demo, connections } = useDashboard()

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="btn btn--ghost btn--icon topbar__menu"
          onClick={onOpenMenu}
          aria-label="Open navigation"
        >
          <Icon name="menu" />
        </button>
        <div className="topbar__crumbs">
          <span className="topbar__crumb-root">{demo ? "Demo" : "Dashboard"}</span>
          <Icon name="chevronRight" className="topbar__crumb-sep" />
          <span className="topbar__crumb">{title}</span>
        </div>
      </div>

      <div className="topbar__right">
        {showRange ? (
          <Segmented
            label="Date range"
            value={range.value}
            onChange={setRange}
            options={RANGES.map((entry) => ({ value: entry.value, label: entry.label }))}
          />
        ) : null}

        {demo ? (
          <div className="topbar__auth">
            <Link to="/login" className="btn btn--ghost btn--sm">
              Log in
            </Link>
            <Link to="/register" className="btn btn--primary btn--sm">
              Sign up
            </Link>
          </div>
        ) : (
          <>
            <span className="topbar__sync-status">
              <SyncStatus />
            </span>
            <button
              type="button"
              className="btn btn--sm"
              onClick={sync.sync}
              disabled={sync.isSyncing || !connections.length}
              title={connections.length ? "Fetch the latest activity" : "Connect a platform first"}
            >
              <Icon name="refresh" className={sync.isSyncing ? "is-spinning" : undefined} />
              {sync.isSyncing ? "Syncing" : "Sync now"}
            </button>
          </>
        )}
      </div>
    </header>
  )
}

export default TopBar
