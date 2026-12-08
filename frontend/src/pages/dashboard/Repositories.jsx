import { useMemo, useState } from "react"
import Card from "../../components/ui/Card"
import Icon from "../../components/ui/Icon"
import { ConnectHero, NeverSynced } from "../../components/dashboard/PlatformGate"
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/StateViews"
import PageHeader from "../../components/dashboard/PageHeader"
import StatStrip from "../../components/dashboard/StatStrip"
import { useDashboard } from "../../context/dashboard"
import { usePlatformDetails } from "../../hooks/usePlatformDetails"
import { formatDate, formatNumber, formatRelative } from "../../lib/format"
import { languageColor } from "../../lib/languages"
import { splitRepoName } from "../../lib/repos"

const COLUMNS = [
  { key: "name", label: "Repository", numeric: false },
  { key: "language", label: "Language", numeric: false },
  { key: "eventsInWindow", label: "Events", numeric: true },
  { key: "stars", label: "Stars", numeric: true },
  { key: "forks", label: "Forks", numeric: true },
  { key: "pushedAt", label: "Last push", numeric: true }
]

const compare = (key, direction) => (a, b) => {
  const left = a[key] ?? ""
  const right = b[key] ?? ""
  const result =
    key === "pushedAt"
      ? new Date(left || 0) - new Date(right || 0)
      : typeof left === "number" || typeof right === "number"
        ? (Number(left) || 0) - (Number(right) || 0)
        : String(left).localeCompare(String(right))
  return direction === "asc" ? result : -result
}

function Repositories() {
  const { range, connectionsReady, connectionsError, refresh, isConnected } = useDashboard()
  const github = usePlatformDetails("github")
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState({ key: "eventsInWindow", direction: "desc" })

  const repos = github.data?.details?.repos

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return (repos ?? [])
      .filter(
        (repo) =>
          !needle ||
          repo.name.toLowerCase().includes(needle) ||
          (repo.language ?? "").toLowerCase().includes(needle)
      )
      .sort(compare(sort.key, sort.direction))
  }, [repos, query, sort])

  const toggleSort = (key) =>
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
        : { key, direction: key === "name" || key === "language" ? "asc" : "desc" }
    )

  const header = (
    <PageHeader
      title="Repositories"
      description="Your public GitHub repositories with activity, popularity and recency."
    />
  )

  if (connectionsReady && !isConnected("github")) {
    return (
      <>
        {header}
        <ConnectHero platform="github" />
      </>
    )
  }

  if (connectionsError) {
    return (
      <>
        {header}
        <Card>
          <ErrorState message={connectionsError} onRetry={refresh} />
        </Card>
      </>
    )
  }

  if (github.error && !github.data) {
    return (
      <>
        {header}
        <Card>
          <ErrorState message={github.error} onRetry={github.refetch} />
        </Card>
      </>
    )
  }

  if (github.data && !github.data.details) {
    return (
      <>
        {header}
        <NeverSynced platform="github" />
      </>
    )
  }

  const loading = !github.data
  const all = repos ?? []
  const maxEvents = Math.max(1, ...all.map((repo) => repo.eventsInWindow ?? 0))

  return (
    <>
      {header}

      {!loading ? (
        <StatStrip
          items={[
            { label: "Repositories", value: formatNumber(all.length) },
            {
              label: "Active in range",
              value: formatNumber(all.filter((repo) => repo.eventsInWindow > 0).length),
              meta: range.long
            },
            { label: "Total stars", value: formatNumber(all.reduce((sum, repo) => sum + (repo.stars ?? 0), 0)) },
            { label: "Total forks", value: formatNumber(all.reduce((sum, repo) => sum + (repo.forks ?? 0), 0)) }
          ]}
        />
      ) : null}

      <div className="grid" style={{ marginTop: "var(--space-4)" }}>
        <Card
          className="span-12"
          title="All repositories"
          subtitle={loading ? " " : `${rows.length} of ${all.length}`}
          flush
          actions={
            <label className="input-group" style={{ width: 220 }}>
              <Icon name="search" />
              <span className="sr-only">Filter repositories</span>
              <input
                className="input"
                placeholder="Filter by name or language"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                style={{ height: 30 }}
              />
            </label>
          }
        >
          {loading ? (
            <ListSkeleton rows={8} />
          ) : rows.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    {COLUMNS.map((column) => (
                      <th
                        key={column.key}
                        scope="col"
                        className={column.numeric ? "num" : undefined}
                        aria-sort={
                          sort.key === column.key
                            ? sort.direction === "asc"
                              ? "ascending"
                              : "descending"
                            : "none"
                        }
                      >
                        <button
                          type="button"
                          className="table__sort"
                          data-active={sort.key === column.key}
                          onClick={() => toggleSort(column.key)}
                        >
                          {column.label}
                          {sort.key === column.key ? (
                            <Icon name={sort.direction === "asc" ? "sortUp" : "sortDown"} />
                          ) : null}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((repo) => {
                    const { owner, name } = splitRepoName(repo.name)
                    return (
                      <tr key={repo.name}>
                        <td>
                          <a
                            className="repo-name"
                            href={`https://github.com/${repo.name}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <span>
                              {owner ? <span className="repo-name__owner">{owner}/</span> : null}
                              {name}
                            </span>
                          </a>
                        </td>
                        <td>
                          {repo.language ? (
                            <span className="lang">
                              <span className="lang__dot" style={{ background: languageColor(repo.language) }} />
                              {repo.language}
                            </span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="num">
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                            <span className="repo-bar" aria-hidden="true" style={{ width: 56 }}>
                              <span style={{ width: `${((repo.eventsInWindow ?? 0) / maxEvents) * 100}%` }} />
                            </span>
                            <span className="strong" style={{ minWidth: 28 }}>
                              {formatNumber(repo.eventsInWindow ?? 0)}
                            </span>
                          </span>
                        </td>
                        <td className="num">{formatNumber(repo.stars)}</td>
                        <td className="num">{formatNumber(repo.forks)}</td>
                        <td className="num" title={repo.pushedAt ? formatDate(repo.pushedAt) : undefined}>
                          {repo.pushedAt ? formatRelative(repo.pushedAt) : "—"}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : all.length ? (
            <EmptyState icon="search" title="No matching repositories" compact>
              Nothing matches “{query}”.
            </EmptyState>
          ) : (
            <EmptyState icon="repo" title="No public repositories" compact>
              Repositories you own on GitHub appear here after a sync.{" "}
              <a href="https://github.com/new" target="_blank" rel="noreferrer">Create one on GitHub</a>.
            </EmptyState>
          )}
        </Card>
      </div>
    </>
  )
}

export default Repositories
