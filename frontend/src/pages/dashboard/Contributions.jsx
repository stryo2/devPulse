import { useMemo, useState } from "react"
import Card from "../../components/ui/Card"
import Segmented from "../../components/ui/Segmented"
import PageHeader from "../../components/dashboard/PageHeader"
import StatStrip from "../../components/dashboard/StatStrip"
import ActivityFeed from "../../components/dashboard/ActivityFeed"
import ChartCard from "../../components/charts/ChartCard"
import ChartLegend from "../../components/charts/ChartLegend"
import ContributionHeatmap from "../../components/charts/ContributionHeatmap"
import { useActivity } from "../../hooks/useActivity"
import { useYearActivity } from "../../hooks/useYearActivity"
import { activityStats, isAllZero, sumBy } from "../../lib/derive"
import { formatNumber, pluralize } from "../../lib/format"
import { PLATFORM_COLOR, PLATFORM_LABEL } from "../../lib/platforms"
import { formatDayLong } from "../../components/charts/vizChrome"

const PAGE_SIZE = 15

const FILTERS = [
  { value: "all", label: "All" },
  { value: "github", label: "GitHub" },
  { value: "leetcode", label: "LeetCode" },
  { value: "codeforces", label: "Codeforces" }
]

function Contributions() {
  const year = useYearActivity()
  const activity = useActivity(100)
  const [filter, setFilter] = useState("all")
  const [page, setPage] = useState(0)

  const stats = useMemo(() => activityStats(year.rows), [year.rows])
  const total = sumBy(year.rows, "total")

  const filtered = useMemo(
    () => (activity.data ?? []).filter((row) => filter === "all" || row.platform === filter),
    [activity.data, filter]
  )
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const visible = filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)

  return (
    <>
      <PageHeader
        title="Contributions"
        description="Your activity calendar for the last 12 months, with streaks and the full activity log."
      />

      <StatStrip
        items={[
          { label: "Last 12 months", value: formatNumber(total), meta: "activities" },
          { label: "Active days", value: formatNumber(stats.activeDays), meta: `of ${stats.totalDays || 365}` },
          { label: "Current streak", value: pluralize(stats.currentStreak, "day") },
          { label: "Longest streak", value: pluralize(stats.longestStreak, "day") },
          {
            label: "Busiest day",
            value: stats.busiestDay ? formatNumber(stats.busiestDay.count) : "—",
            meta: stats.busiestDay ? formatDayLong(stats.busiestDay.date) : null
          }
        ]}
      />

      <div className="grid" style={{ marginTop: "var(--space-4)" }}>
        <ChartCard
          className="span-12"
          title="Activity calendar"
          subtitle={
            year.platforms.length
              ? `${year.platforms.map((p) => (p === "github" ? "GitHub events" : "LeetCode submissions")).join(" and ")} per day`
              : "Last 12 months"
          }
          loading={year.loading}
          refreshing={year.refreshing}
          height={170}
          empty={!year.platforms.length || isAllZero(year.rows, ["total"])}
          emptyIcon="contributions"
          emptyTitle={year.platforms.length ? "No activity in the last 12 months" : "No daily activity source"}
          emptyBody="Connect GitHub or LeetCode and sync to fill in your calendar."
          legend={
            year.platforms.length > 1 ? (
              <ChartLegend
                items={year.platforms.map((platform) => ({
                  label: PLATFORM_LABEL[platform],
                  color: PLATFORM_COLOR[platform],
                  value: formatNumber(sumBy(year.rows, platform))
                }))}
              />
            ) : null
          }
        >
          <ContributionHeatmap rows={year.rows} platforms={year.platforms} />
        </ChartCard>
      </div>

      <div className="grid">
        <Card
          className="span-12"
          title="Activity log"
          subtitle={`${formatNumber(filtered.length)} most recent entries`}
          flush
          actions={
            <Segmented
              label="Filter by platform"
              value={filter}
              onChange={(value) => {
                setFilter(value)
                setPage(0)
              }}
              options={FILTERS}
            />
          }
          footer={
            filtered.length > PAGE_SIZE ? (
              <div className="toolbar">
                <span>
                  Page {current + 1} of {pages}
                </span>
                <span style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn--sm"
                    disabled={current === 0}
                    onClick={() => setPage(current - 1)}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn--sm"
                    disabled={current >= pages - 1}
                    onClick={() => setPage(current + 1)}
                  >
                    Next
                  </button>
                </span>
              </div>
            ) : null
          }
        >
          <ActivityFeed
            rows={visible}
            loading={activity.isInitialLoad}
            error={activity.error}
            onRetry={activity.refetch}
          />
        </Card>
      </div>
    </>
  )
}

export default Contributions
