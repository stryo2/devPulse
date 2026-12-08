import Icon from "../ui/Icon"
import { EmptyState, ListSkeleton } from "../ui/StateViews"
import { formatNumber } from "../../lib/format"
import { languageColor } from "../../lib/languages"
import { splitRepoName } from "../../lib/repos"

function RepoInsights({ repos, loading, limit = 5 }) {
  if (loading) {
    return <ListSkeleton rows={limit} />
  }

  const list = (repos ?? []).slice(0, limit)

  if (!list.length) {
    return (
      <EmptyState icon="repo" title="No repository activity" compact>
        Pushes, pull requests and issues on your repositories will show up here.
      </EmptyState>
    )
  }

  const max = Math.max(...list.map((repo) => repo.count))

  return (
    <ul className="list">
      {list.map((repo) => {
        const { owner, name } = splitRepoName(repo.repo)

        return (
          <li className="list__item" key={repo.repo}>
            <span className="list__icon">
              <Icon name="repo" />
            </span>
            <div className="list__main">
              <div className="list__title">
                {owner ? <span className="repo-name__owner">{owner}/</span> : null}
                {name}
              </div>
              <div className="list__meta">
                {repo.language ? (
                  <span className="lang">
                    <span className="lang__dot" style={{ background: languageColor(repo.language) }} />
                    {repo.language}
                  </span>
                ) : null}
                {repo.stars !== null ? (
                  <span className="inline-meta">
                    <Icon name="star" />
                    {formatNumber(repo.stars)}
                  </span>
                ) : null}
              </div>
            </div>
            <div className="repo-bar" aria-hidden="true">
              <span style={{ width: `${(repo.count / max) * 100}%` }} />
            </div>
            <span className="list__aside" style={{ width: 64, textAlign: "right" }}>
              {formatNumber(repo.count)} events
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export default RepoInsights
