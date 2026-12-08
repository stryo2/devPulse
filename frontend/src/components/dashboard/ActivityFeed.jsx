import Icon from "../ui/Icon"
import PlatformIcon from "../ui/PlatformIcon"
import { EmptyState, ErrorState, ListSkeleton } from "../ui/StateViews"
import { formatDateTime, formatRelative } from "../../lib/format"
import { PLATFORM_LABEL } from "../../lib/platforms"

const TYPE_ICON = {
  push: "commit",
  pull_request: "pullRequest",
  issue: "issue",
  star: "star",
  solved: "checkCircle",
  contest_profile: "trophy"
}

const TYPE_TEXT = {
  push: "Pushed commits",
  pull_request: "Pull request",
  issue: "Issue",
  star: "Starred a repository",
  solved: "Solved count updated",
  contest_profile: "Contest profile updated"
}

const describe = (row) => {
  if (row.platform === "leetcode" && row.type === "solved") {
    return `Solved total reached ${row.count}`
  }

  return row.title || TYPE_TEXT[row.type] || row.type.replace(/_/g, " ")
}

/** Recent activity as a compact list: icon, what happened, where, when. */
function ActivityFeed({ rows, loading, error, onRetry, limit, emptyAction }) {
  if (loading) {
    return <ListSkeleton rows={Math.min(limit ?? 6, 6)} />
  }

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} compact />
  }

  const list = limit ? (rows ?? []).slice(0, limit) : rows ?? []

  if (!list.length) {
    return (
      <EmptyState icon="activity" title="No activity yet" action={emptyAction} compact>
        Activity appears here after your first sync.
      </EmptyState>
    )
  }

  return (
    <ul className="list">
      {list.map((row) => (
        <li className="list__item" key={row.id}>
          <span className="list__icon">
            <Icon name={TYPE_ICON[row.type] ?? "activity"} />
          </span>
          <div className="list__main">
            <div className="list__title">{describe(row)}</div>
            <div className="list__meta">
              <PlatformIcon platform={row.platform} size={11} />
              <span>{PLATFORM_LABEL[row.platform] ?? row.platform}</span>
              {row.repo ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="mono" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                    {row.repo}
                  </span>
                </>
              ) : null}
            </div>
          </div>
          <time className="list__aside" dateTime={row.date} title={formatDateTime(row.date)}>
            {formatRelative(row.date)}
          </time>
        </li>
      ))}
    </ul>
  )
}

export default ActivityFeed
