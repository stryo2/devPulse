import Card from "../ui/Card"
import Icon from "../ui/Icon"
import PlatformIcon from "../ui/PlatformIcon"
import { ChartSkeleton, ErrorState, Skeleton } from "../ui/StateViews"
import { ConnectHero, NeverSynced, SyncErrorBanner } from "./PlatformGate"
import { useDashboard } from "../../context/dashboard"
import { usePlatformDetails } from "../../hooks/usePlatformDetails"
import { formatDateTime, formatRelative } from "../../lib/format"
import { PLATFORM_LABEL, PLATFORM_URL } from "../../lib/platforms"

function PageSkeleton() {
  return (
    <>
      <div className="stat-strip" style={{ marginBottom: "var(--space-4)" }}>
        {[0, 1, 2, 3].map((index) => (
          <div className="stat-strip__item" key={index}>
            <Skeleton width="50%" />
            <Skeleton width="40%" height={20} style={{ marginTop: 10 }} />
          </div>
        ))}
      </div>
      <div className="grid">
        <Card className="span-8" title=" ">
          <ChartSkeleton height={260} />
        </Card>
        <Card className="span-4" title=" ">
          <ChartSkeleton height={260} bars={6} />
        </Card>
      </div>
    </>
  )
}

/**
 * Shared template for the GitHub / LeetCode / Codeforces pages: header with
 * identity and sync time, then exactly one of not-connected, loading, error,
 * first-sync-pending, or the page's own content via `children(details)`.
 */
function PlatformPage({ platform, description, children }) {
  const { connectionFor, connectionsReady, connectionsError, refresh } = useDashboard()
  const connection = connectionFor(platform)
  const resource = usePlatformDetails(platform)
  const details = resource.data?.details ?? null
  const lastSyncedAt = resource.data?.lastSyncedAt ?? connection?.lastSyncedAt ?? null
  const username = details?.username ?? connection?.username ?? null
  const avatar = details?.avatarUrl

  const header = (
    <div className="page-header">
      <div>
        <div className="platform-head">
          <span className="platform-head__icon">
            {avatar ? <img src={avatar} alt="" /> : <PlatformIcon platform={platform} size={22} />}
          </span>
          <div>
            <h1>{PLATFORM_LABEL[platform]}</h1>
            <div className="platform-head__meta">
              {connection ? (
                <>
                  {username ? (
                    <a href={PLATFORM_URL[platform](username)} target="_blank" rel="noreferrer">
                      @{username}
                      <Icon name="external" />
                    </a>
                  ) : null}
                  <span title={lastSyncedAt ? formatDateTime(lastSyncedAt) : undefined}>
                    {lastSyncedAt ? `Synced ${formatRelative(lastSyncedAt)}` : "Not synced yet"}
                  </span>
                </>
              ) : (
                <span>Not connected</span>
              )}
            </div>
          </div>
        </div>
        {connection && description ? (
          <p className="page-header__description" style={{ marginTop: "var(--space-4)" }}>
            {description}
          </p>
        ) : null}
      </div>
    </div>
  )

  let body

  if (connectionsError) {
    body = (
      <Card>
        <ErrorState message={connectionsError} onRetry={refresh} />
      </Card>
    )
  } else if (!connectionsReady) {
    body = <PageSkeleton />
  } else if (!connection) {
    body = <ConnectHero platform={platform} />
  } else if (resource.isInitialLoad) {
    body = <PageSkeleton />
  } else if (resource.error && !resource.data) {
    body = (
      <Card>
        <ErrorState message={resource.error} onRetry={resource.refetch} />
      </Card>
    )
  } else if (!details) {
    body = <NeverSynced platform={platform} />
  } else {
    body = (
      <div className={resource.isRefreshing ? "is-refreshing" : undefined}>
        <SyncErrorBanner connection={{ lastSyncError: resource.data?.lastSyncError ?? connection.lastSyncError }} />
        {children(details, resource.data)}
      </div>
    )
  }

  return (
    <>
      {header}
      {body}
    </>
  )
}

export default PlatformPage
