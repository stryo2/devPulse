import { useMemo } from "react"
import { Link } from "react-router-dom"
import Card from "../../components/ui/Card"
import Icon from "../../components/ui/Icon"
import { EmptyState } from "../../components/ui/StateViews"
import PageHeader from "../../components/dashboard/PageHeader"
import StatStrip from "../../components/dashboard/StatStrip"
import ChartCard from "../../components/charts/ChartCard"
import ChartLegend from "../../components/charts/ChartLegend"
import TimeSeriesChart from "../../components/charts/TimeSeriesChart"
import BarListChart from "../../components/charts/BarListChart"
import { useDashboard } from "../../context/dashboard"
import { usePlatformDetails } from "../../hooks/usePlatformDetails"
import { useYearActivity } from "../../hooks/useYearActivity"
import { activityStats, isAllZero, lastDays, seriesForRange, sumBy, weekdayTotals } from "../../lib/derive"
import { formatNumber, pluralize } from "../../lib/format"
import { PLATFORM_COLOR } from "../../lib/platforms"
import { formatDayLong } from "../../components/charts/vizChrome"

const TYPES = [
  { key: "push", label: "Pushes", color: "var(--viz-push)" },
  { key: "pull_request", label: "Pull requests", color: "var(--viz-pr)" },
  { key: "issue", label: "Issues", color: "var(--viz-issue)" },
  { key: "star", label: "Stars given", color: "var(--viz-star)" }
]

const SOURCES = {
  github: { key: "github", label: "GitHub events", color: PLATFORM_COLOR.github },
  leetcode: { key: "leetcode", label: "LeetCode submissions", color: PLATFORM_COLOR.leetcode }
}

function Analytics() {
  const { days, range, basePath, demo, isConnected } = useDashboard()
  const year = useYearActivity()
  const github = usePlatformDetails("github")
  const rows = useMemo(() => lastDays(year.rows, days), [year.rows, days])
  const stats = useMemo(() => activityStats(rows), [rows])
  const total = sumBy(rows, "total")
  const keys = year.platforms.filter((platform) => SOURCES[platform])

  const comparison = useMemo(() => seriesForRange(rows, days, 45), [rows, days])
  const weekdays = useMemo(() => weekdayTotals(rows, ["total"]), [rows])
  const typeSeries = useMemo(
    () => seriesForRange(github.data?.details?.byTypeDaily ?? [], days),
    [github.data, days]
  )

  if (!year.loading && !keys.length) {
    return (
      <>
        <PageHeader title="Analytics" description="Patterns in your activity across platforms." />
        <Card>
          <EmptyState
            icon="analytics"
            title="Nothing to analyse yet"
            action={
              <Link to={demo ? "/register" : `${basePath}/settings?range=${range.value}`} className="btn btn--primary">
                <Icon name="plug" />
                Connect platforms
              </Link>
            }
          >
            Analytics are built from dated activity: GitHub events and LeetCode submissions.
          </EmptyState>
        </Card>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Analytics"
        description={`Patterns in your activity across platforms · ${range.long.toLowerCase()}.`}
      />

      <StatStrip
        items={[
          { label: "Total activity", value: formatNumber(total), meta: keys.map((key) => SOURCES[key].label).join(" + ") },
          { label: "Active days", value: `${formatNumber(stats.activeDays)} / ${days}`, meta: `${Math.round((stats.activeDays / days) * 100)}% of days` },
          { label: "Daily average", value: (total / days).toFixed(1), meta: "activities per day" },
          { label: "Longest streak", value: pluralize(stats.longestStreak, "day"), meta: "in this range" },
          {
            label: "Busiest day",
            value: stats.busiestDay ? formatNumber(stats.busiestDay.count) : "—",
            meta: stats.busiestDay ? formatDayLong(stats.busiestDay.date) : "No activity"
          }
        ]}
      />

      <div className="grid" style={{ marginTop: "var(--space-4)" }}>
        <ChartCard
          className="span-8"
          title="Platform comparison"
          subtitle={`${comparison.granularity === "week" ? "Weekly" : "Daily"} activity per platform`}
          loading={year.loading}
          refreshing={year.refreshing}
          height={280}
          empty={isAllZero(comparison.rows, keys)}
          emptyBody="No activity in this range. Try a longer range."
          legend={
            <ChartLegend
              items={keys.map((key) => ({
                label: SOURCES[key].label,
                color: SOURCES[key].color,
                value: formatNumber(sumBy(rows, key))
              }))}
            />
          }
          table={{
            columns: ["Date", ...keys.map((key) => SOURCES[key].label)],
            rows: comparison.rows.slice().reverse().map((row) => [row.date, ...keys.map((key) => row[key] ?? 0)])
          }}
        >
          <TimeSeriesChart
            type="area"
            stacked={false}
            data={comparison.rows}
            granularity={comparison.granularity}
            series={keys.map((key) => SOURCES[key])}
            height={280}
          />
        </ChartCard>

        <ChartCard
          className="span-4"
          title="By day of week"
          subtitle="Total activity per weekday"
          loading={year.loading}
          height={280}
          empty={!total}
          emptyBody="No activity in this range."
          table={{ columns: ["Weekday", "Activity"], rows: weekdays.map((row) => [row.label, row.total]) }}
        >
          <BarListChart
            data={weekdays.map((row) => ({ label: row.label, value: row.total }))}
            valueName="Activity"
            height={280}
          />
        </ChartCard>
      </div>

      <div className="grid">
        <ChartCard
          className="span-12"
          title="GitHub events by type"
          subtitle={`Stacked ${typeSeries.granularity === "week" ? "weekly" : "daily"} totals`}
          loading={isConnected("github") && github.isInitialLoad}
          refreshing={github.isRefreshing}
          error={github.error && !github.data ? github.error : ""}
          onRetry={github.refetch}
          height={260}
          empty={!isConnected("github") || !github.data?.details || isAllZero(typeSeries.rows, TYPES.map((type) => type.key))}
          emptyTitle={isConnected("github") ? "No GitHub events in this range" : "GitHub not connected"}
          emptyBody={
            isConnected("github")
              ? "Pushes, pull requests, issues and stars will appear after a sync."
              : "Connect GitHub to break your activity down by event type."
          }
          legend={
            <ChartLegend
              items={TYPES.map((type) => ({
                label: type.label,
                color: type.color,
                value: formatNumber(sumBy(typeSeries.rows, type.key))
              }))}
            />
          }
        >
          <TimeSeriesChart
            data={typeSeries.rows}
            granularity={typeSeries.granularity}
            series={TYPES}
            height={260}
          />
        </ChartCard>
      </div>
    </>
  )
}

export default Analytics
