import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import Card from "../../components/ui/Card"
import Icon from "../../components/ui/Icon"
import PlatformIcon from "../../components/ui/PlatformIcon"
import { Alert } from "../../components/ui/StateViews"
import PageHeader from "../../components/dashboard/PageHeader"
import { useDashboard } from "../../context/dashboard"
import { connectCodeforces, connectLeetcode, startGithubConnect } from "../../api/platforms"
import { clearToken } from "../../lib/session"
import { formatDate, formatDateTime, formatRelative } from "../../lib/format"
import { PLATFORM_LABEL, PLATFORM_URL } from "../../lib/platforms"

const DESCRIPTION = {
  github: "OAuth · pushes, pull requests, issues, stars, repositories",
  leetcode: "Username · solved problems, submissions, recent solutions",
  codeforces: "Handle · rating, contests, problem statistics"
}

function StatusBadge({ connection }) {
  if (!connection) return <span className="badge">Not connected</span>
  if (connection.lastSyncError) return <span className="badge badge--danger">Sync failed</span>
  if (!connection.lastSyncedAt) return <span className="badge badge--warning">Awaiting sync</span>
  return <span className="badge badge--success">Connected</span>
}

function ConnectionRow({ platform }) {
  const { demo, connectionFor, refresh, notify, sync } = useDashboard()
  const connection = connectionFor(platform)
  const [editing, setEditing] = useState(false)
  const [username, setUsername] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const showForm = platform !== "github" && (!connection || editing)

  const connectGithub = async () => {
    setBusy(true)
    setError("")
    try {
      window.location.href = await startGithubConnect()
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Couldn't start the GitHub connection")
      setBusy(false)
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    const value = username.trim()

    if (!value) {
      setError(`Enter your ${PLATFORM_LABEL[platform]} ${platform === "codeforces" ? "handle" : "username"}`)
      return
    }

    setBusy(true)
    setError("")

    try {
      await (platform === "leetcode" ? connectLeetcode(value) : connectCodeforces(value))
      setUsername("")
      setEditing(false)
      refresh()
      notify({
        tone: "success",
        title: `${PLATFORM_LABEL[platform]} connected`,
        body: "Run a sync to fetch your data now."
      })
    } catch (requestError) {
      setError(requestError.response?.data?.message || `Couldn't connect ${PLATFORM_LABEL[platform]}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="connection">
      <span className="connection__icon">
        <PlatformIcon platform={platform} size={18} />
      </span>

      <div className="connection__main">
        <div className="connection__name">
          {PLATFORM_LABEL[platform]}
          <StatusBadge connection={connection} />
        </div>
        <div className="connection__meta">
          {connection ? (
            <>
              {connection.username ? (
                <a href={PLATFORM_URL[platform](connection.username)} target="_blank" rel="noreferrer">
                  @{connection.username}
                </a>
              ) : null}
              {connection.username ? " · " : null}
              <span title={connection.lastSyncedAt ? formatDateTime(connection.lastSyncedAt) : undefined}>
                {connection.lastSyncedAt ? `Synced ${formatRelative(connection.lastSyncedAt)}` : "Never synced"}
              </span>
              {connection.connectedAt ? ` · Connected ${formatDate(connection.connectedAt)}` : null}
            </>
          ) : (
            DESCRIPTION[platform]
          )}
        </div>
        {connection?.lastSyncError ? (
          <div className="connection__error">Last sync failed: {connection.lastSyncError}</div>
        ) : null}
        {error ? (
          <div className="connection__error" role="alert">
            {error}
          </div>
        ) : null}
      </div>

      {platform === "github" ? (
        <button
          type="button"
          className={`btn${connection ? "" : " btn--primary"}`}
          onClick={connectGithub}
          disabled={busy || demo}
        >
          {busy ? <span className="btn__spinner" /> : <PlatformIcon platform="github" mono size={14} />}
          {connection ? "Reconnect" : "Connect GitHub"}
        </button>
      ) : showForm ? (
        <form className="connection__form" onSubmit={submit} noValidate>
          <input
            className="input"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder={platform === "codeforces" ? "Codeforces handle" : "LeetCode username"}
            aria-label={`${PLATFORM_LABEL[platform]} ${platform === "codeforces" ? "handle" : "username"}`}
            aria-invalid={Boolean(error)}
            autoComplete="off"
            spellCheck={false}
            disabled={busy || demo}
          />
          <button type="submit" className="btn btn--primary" disabled={busy || demo}>
            {busy ? <span className="btn__spinner" /> : null}
            {connection ? "Save" : "Connect"}
          </button>
          {editing ? (
            <button type="button" className="btn btn--ghost" onClick={() => setEditing(false)}>
              Cancel
            </button>
          ) : null}
        </form>
      ) : (
        <div className="connection__form">
          {!connection.lastSyncedAt ? (
            <button type="button" className="btn" onClick={sync.sync} disabled={sync.isSyncing || demo}>
              <Icon name="refresh" className={sync.isSyncing ? "is-spinning" : undefined} />
              Sync now
            </button>
          ) : null}
          <button type="button" className="btn btn--ghost" onClick={() => setEditing(true)} disabled={demo}>
            Change
          </button>
        </div>
      )}
    </div>
  )
}

function Settings() {
  const { demo, me, connectionsError, refresh } = useDashboard()
  const navigate = useNavigate()

  const signOut = () => {
    clearToken()
    navigate("/login", { replace: true })
  }

  return (
    <>
      <PageHeader title="Settings" description="Manage connected platforms and your account." />

      {demo ? (
        <div style={{ marginBottom: "var(--space-6)" }}>
          <Alert
            tone="info"
            title="Settings are read-only in the demo"
            action={
              <Link to="/register" className="btn btn--primary btn--sm">
                Create account
              </Link>
            }
          >
            Create a free account to connect your own profiles.
          </Alert>
        </div>
      ) : null}

      {connectionsError ? (
        <div style={{ marginBottom: "var(--space-6)" }}>
          <Alert
            title="Couldn't load your connections"
            action={
              <button type="button" className="btn btn--sm" onClick={refresh}>
                Try again
              </button>
            }
          >
            {connectionsError}
          </Alert>
        </div>
      ) : null}

      <section className="settings-section">
        <div className="settings-section__intro">
          <h2>Connected platforms</h2>
          <p>DevPulse syncs these automatically every few hours. You can also sync manually from the top bar.</p>
        </div>
        <Card flush>
          {["github", "leetcode", "codeforces"].map((platform) => (
            <ConnectionRow key={platform} platform={platform} />
          ))}
        </Card>
      </section>

      <section className="settings-section">
        <div className="settings-section__intro">
          <h2>Account</h2>
          <p>Your DevPulse sign-in details.</p>
        </div>
        <Card flush>
          <div className="account-row">
            <span className="account-row__label">Email</span>
            <span className="account-row__value">{me?.email ?? "—"}</span>
          </div>
          {me?.githubUsername ? (
            <div className="account-row">
              <span className="account-row__label">GitHub</span>
              <span className="account-row__value">@{me.githubUsername}</span>
            </div>
          ) : null}
          <div className="account-row">
            <span className="account-row__label">Session</span>
            <button type="button" className="btn" onClick={signOut} disabled={demo}>
              <Icon name="logout" />
              Sign out
            </button>
          </div>
        </Card>
      </section>
    </>
  )
}

export default Settings
