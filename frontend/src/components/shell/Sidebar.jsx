import { Link, NavLink, useNavigate } from "react-router-dom"
import Icon from "../ui/Icon"
import PlatformIcon from "../ui/PlatformIcon"
import Logo from "./Logo"
import { useDashboard } from "../../context/dashboard"
import { clearToken } from "../../lib/session"
import { displayNameFor } from "../../lib/format"

const MAIN_NAV = [
  { to: "", label: "Overview", icon: "overview", end: true },
  { to: "/analytics", label: "Analytics", icon: "analytics" },
  { to: "/contributions", label: "Contributions", icon: "contributions" },
  { to: "/repositories", label: "Repositories", icon: "repo" }
]

const PLATFORM_NAV = [
  { to: "/github", label: "GitHub", platform: "github" },
  { to: "/leetcode", label: "LeetCode", platform: "leetcode" },
  { to: "/codeforces", label: "Codeforces", platform: "codeforces" }
]

function statusFor(connection) {
  if (!connection) return { dot: "dot--muted", label: "Not connected" }
  if (connection.lastSyncError) return { dot: "dot--danger", label: "Last sync failed" }
  if (!connection.lastSyncedAt) return { dot: "dot--warning", label: "Waiting for first sync" }
  return { dot: "dot--success", label: "Connected" }
}

function Sidebar({ open, onNavigate }) {
  const { basePath, range, demo, me, connectionFor } = useDashboard()
  const navigate = useNavigate()
  const search = `?range=${range.value}`
  const name = displayNameFor(me)

  const signOut = () => {
    clearToken()
    navigate("/login", { replace: true })
  }

  const link = (item) => (
    <NavLink
      key={item.label}
      to={`${basePath}${item.to}${search}`}
      end={item.end}
      className="nav__item"
      onClick={onNavigate}
    >
      {item.platform ? (
        <PlatformIcon platform={item.platform} size={15} mono />
      ) : (
        <Icon name={item.icon} />
      )}
      <span className="nav__label">{item.label}</span>
      {item.platform
        ? (() => {
            const status = statusFor(connectionFor(item.platform))
            return (
              <span
                className={`dot ${status.dot} nav__status`}
                title={status.label}
                aria-label={status.label}
                role="img"
              />
            )
          })()
        : null}
    </NavLink>
  )

  return (
    <aside className={`sidebar${open ? " is-open" : ""}`} aria-label="Primary">
      <div className="sidebar__brand">
        <Link to={`${basePath}${search}`} className="sidebar__logo" onClick={onNavigate}>
          <Logo />
        </Link>
        {demo ? <span className="badge badge--accent">Demo</span> : null}
      </div>

      <nav className="sidebar__nav">
        <div className="nav__group">{MAIN_NAV.map(link)}</div>

        <div className="nav__group">
          <div className="nav__heading">Platforms</div>
          {PLATFORM_NAV.map(link)}
        </div>
      </nav>

      <div className="sidebar__footer">
        {link({ to: "/settings", label: "Settings", icon: "settings" })}

        {demo ? (
          <div className="sidebar__cta">
            <div className="sidebar__cta-title">Viewing sample data</div>
            <p>Connect your own profiles in under a minute.</p>
            <Link to="/register" className="btn btn--primary btn--sm btn--block">
              Create free account
            </Link>
          </div>
        ) : (
          <div className="sidebar__user">
            <span className="avatar" aria-hidden="true">
              {(name ?? "?").charAt(0).toUpperCase()}
            </span>
            <div className="sidebar__user-text">
              <div className="sidebar__user-name">{name ?? "Your account"}</div>
              {me?.email ? <div className="sidebar__user-meta">{me.email}</div> : null}
            </div>
            <button
              type="button"
              className="btn btn--ghost btn--icon btn--sm"
              onClick={signOut}
              aria-label="Sign out"
              title="Sign out"
            >
              <Icon name="logout" />
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}

export default Sidebar
