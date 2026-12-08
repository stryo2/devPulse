import { useMemo } from "react"
import Card from "../../components/ui/Card"
import { EmptyState } from "../../components/ui/StateViews"
import PlatformPage from "../../components/dashboard/PlatformPage"
import StatStrip from "../../components/dashboard/StatStrip"
import ChartCard from "../../components/charts/ChartCard"
import ChartLegend from "../../components/charts/ChartLegend"
import TimeSeriesChart from "../../components/charts/TimeSeriesChart"
import BarListChart from "../../components/charts/BarListChart"
import { useDashboard } from "../../context/dashboard"
import { isAllZero, languageShare, seriesForRange, sumBy } from "../../lib/derive"
import { formatNumber } from "../../lib/format"
import { languageColor } from "../../lib/languages"
import { splitRepoName } from "../../lib/repos"

const TYPES = [
  { key: "push", label: "Pushes", color: "var(--viz-push)" },
  { key: "pull_request", label: "Pull requests", color: "var(--viz-pr)" },
  { key: "issue", label: "Issues", color: "var(--viz-issue)" },
  { key: "star", label: "Stars given", color: "var(--viz-star)" }
]

function GithubContent({ details }) {
  const { days, range, summary } = useDashboard()
  const github = summary.data?.github

  const trend = useMemo(() => seriesForRange(details.byTypeDaily, days), [details.byTypeDaily, days])
  const typeTotals = useMemo(
    () => Object.fromEntries(TYPES.map((type) => [type.key, sumBy(details.byTypeDaily, type.key)])),
    [details.byTypeDaily]
  )
  const totalEvents = Object.values(typeTotals).reduce((a, b) => a + b, 0)

  // Summary repos are counted from stored events — the source of truth for
  // "activity in range". Fall back to the details endpoint's own counts.
  const repoBars = useMemo(() => {
    const source = github?.repos?.length
      ? github.repos.map((repo) => ({ name: repo.repo, value: repo.count }))
      : (details.repos ?? [])
          .filter((repo) => repo.eventsInWindow > 0)
          .map((repo) => ({ name: repo.name, value: repo.eventsInWindow }))
          .sort((a, b) => b.value - a.value)

    return source.slice(0, 8).map((repo) => ({
      label: splitRepoName(repo.name).name,
      value: repo.value
    }))
  }, [github, details.repos])

  const languages = useMemo(() => languageShare(details.languages), [details.languages])
  const activeRepos = (details.repos ?? []).filter((repo) => repo.eventsInWindow > 0).length

  return (
    <>
      <StatStrip
        items={[
          { label: "Events", value: formatNumber(totalEvents), meta: range.long },
          { label: "Pushes", value: formatNumber(typeTotals.push) },
          { label: "Pull requests", value: formatNumber(typeTotals.pull_request) },
          { label: "Issues", value: formatNumber(typeTotals.issue) },
          {
            label: "Public repositories",
            value: formatNumber(details.profile?.publicRepos),
            meta: `${activeRepos} active in range`
          },
          { label: "Followers", value: formatNumber(details.profile?.followers) }
        ]}
      />

      <div className="grid" style={{ marginTop: "var(--space-4)" }}>
        <ChartCard
          className="span-8"
          title="Contribution trend"
          subtitle={`Events by type · ${trend.granularity === "week" ? "weekly" : "daily"}`}
          height={280}
          empty={isAllZero(trend.rows, TYPES.map((type) => type.key))}
          emptyBody="No pushes, pull requests, issues or stars were recorded in this range."
          legend={
            <ChartLegend
              items={TYPES.map((type) => ({
                label: type.label,
                color: type.color,
                value: formatNumber(typeTotals[type.key])
              }))}
            />
          }
          table={{
            columns: ["Date", ...TYPES.map((type) => type.label)],
            rows: trend.rows
              .slice()
              .reverse()
              .map((row) => [row.date, ...TYPES.map((type) => row[type.key] ?? 0)])
          }}
        >
          <TimeSeriesChart
            data={trend.rows}
            granularity={trend.granularity}
            series={TYPES}
            height={280}
          />
        </ChartCard>

        <ChartCard
          className="span-4"
          title="Events by type"
          subtitle={range.long}
          height={280}
          empty={!totalEvents}
          emptyBody="No events in this range."
        >
          <BarListChart
            orientation="horizontal"
            data={TYPES.map((type) => ({
              label: type.label,
              value: typeTotals[type.key],
              color: type.color
            }))}
            valueName="Events"
            height={280}
            labelWidth={96}
          />
        </ChartCard>
      </div>

      <div className="grid">
        <ChartCard
          className="span-7"
          title="Repository activity"
          subtitle={`Top repositories by events · ${range.long.toLowerCase()}`}
          height={300}
          empty={!repoBars.length}
          emptyIcon="repo"
          emptyBody="None of your repositories had recorded events in this range."
          note={
            github?.reposTruncated
              ? "Only the 100 most active repositories are included."
              : "GitHub's public events feed covers roughly the last 90 days per sync; history accumulates across syncs."
          }
          table={{ columns: ["Repository", "Events"], rows: repoBars.map((repo) => [repo.label, repo.value]) }}
        >
          <BarListChart
            orientation="horizontal"
            data={repoBars}
            valueName="Events"
            height={Math.max(160, repoBars.length * 34)}
            labelWidth={140}
          />
        </ChartCard>

        <Card
          className="span-5"
          title="Language distribution"
          subtitle="Primary language, by repository count"
        >
          {languages.length ? (
            <>
              <div className="meter" style={{ height: 8, marginBottom: "var(--space-5)" }}>
                {languages.map((entry) => (
                  <span
                    key={entry.language}
                    className="meter__fill"
                    style={{ width: `${entry.share * 100}%`, background: languageColor(entry.language) }}
                    title={`${entry.language}: ${entry.repos}`}
                  />
                ))}
              </div>
              {languages.map((entry) => (
                <div className="breakdown__row" key={entry.language}>
                  <span className="breakdown__name">
                    <span className="lang__dot" style={{ background: languageColor(entry.language) }} />
                    {entry.language}
                  </span>
                  <span className="breakdown__value">
                    {formatNumber(entry.repos)}{" "}
                    <span className="text-muted" style={{ fontWeight: 400 }}>
                      {entry.repos === 1 ? "repo" : "repos"}
                    </span>
                  </span>
                  <span className="breakdown__share">{Math.round(entry.share * 100)}%</span>
                </div>
              ))}
            </>
          ) : (
            <EmptyState icon="code" title="No language data" compact>
              None of your public repositories report a primary language.
            </EmptyState>
          )}
        </Card>
      </div>
    </>
  )
}

function GithubPage() {
  return (
    <PlatformPage
      platform="github"
      description="Pushes, pull requests, issues and stars from your public GitHub activity."
    >
      {(details) => <GithubContent details={details} />}
    </PlatformPage>
  )
}

export default GithubPage
