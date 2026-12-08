import { useMemo } from "react"
import Card from "../../components/ui/Card"
import Icon from "../../components/ui/Icon"
import { EmptyState } from "../../components/ui/StateViews"
import PlatformPage from "../../components/dashboard/PlatformPage"
import StatStrip from "../../components/dashboard/StatStrip"
import ChartCard from "../../components/charts/ChartCard"
import TimeSeriesChart from "../../components/charts/TimeSeriesChart"
import { useDashboard } from "../../context/dashboard"
import { activityStats, isAllZero, seriesForRange } from "../../lib/derive"
import { formatDateTime, formatNumber, formatRelative, formatSigned } from "../../lib/format"
import { splitSolved } from "../../lib/leetcode"

const DIFFICULTY_COLOR = {
  Easy: "var(--viz-easy)",
  Medium: "var(--viz-medium)",
  Hard: "var(--viz-hard)"
}

function LeetcodeContent({ details }) {
  const { days, range, summary } = useDashboard()
  const lc = summary.data?.leetcode

  const solved = splitSolved(lc?.current)
  const inWindow = splitSolved(lc?.solvedInWindow)
  const windowByDifficulty = Object.fromEntries(
    inWindow.byDifficulty.map((entry) => [entry.difficulty, entry.count])
  )

  const trend = useMemo(() => seriesForRange(details.calendar, days), [details.calendar, days])
  const stats = useMemo(() => activityStats(details.calendar, "count"), [details.calendar])

  return (
    <>
      <StatStrip
        items={[
          { label: "Problems solved", value: formatNumber(solved.total), meta: "All time" },
          {
            label: "Solved in range",
            value: lc?.asOf ? formatSigned(inWindow.total) : "—",
            meta: lc?.partialWindow ? "Since tracking began" : range.long
          },
          { label: "Submissions", value: formatNumber(details.submissionsInWindow), meta: range.long },
          {
            label: "Active days",
            value: formatNumber(details.activeDaysInWindow),
            meta: `of ${days} · ${stats.longestStreak}-day best streak`
          },
          {
            label: "Global ranking",
            value: details.ranking ? `#${formatNumber(details.ranking)}` : "—"
          }
        ]}
      />

      <div className="grid" style={{ marginTop: "var(--space-4)" }}>
        <Card className="span-4" title="Difficulty breakdown" subtitle="Accepted problems, all time">
          {solved.byDifficulty.length ? (
            <div className="difficulty">
              {solved.byDifficulty.map((entry) => (
                <div className="difficulty__row" key={entry.difficulty}>
                  <span className="difficulty__name">
                    <span className="dot" style={{ background: DIFFICULTY_COLOR[entry.difficulty] }} />
                    {entry.difficulty}
                  </span>
                  <div className="meter">
                    <span
                      className="meter__fill"
                      style={{
                        width: `${solved.total ? (entry.count / solved.total) * 100 : 0}%`,
                        background: DIFFICULTY_COLOR[entry.difficulty]
                      }}
                    />
                  </div>
                  <span className="difficulty__count">
                    {formatNumber(entry.count)}
                    {lc?.asOf && windowByDifficulty[entry.difficulty] ? (
                      <small>+{windowByDifficulty[entry.difficulty]} in range</small>
                    ) : (
                      <small>{solved.total ? Math.round((entry.count / solved.total) * 100) : 0}%</small>
                    )}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon="code" title="No solved problems yet" compact />
          )}
        </Card>

        <ChartCard
          className="span-8"
          title="Submission activity"
          subtitle={`${trend.granularity === "week" ? "Weekly" : "Daily"} submissions · ${range.long.toLowerCase()}`}
          height={240}
          empty={isAllZero(trend.rows)}
          emptyTitle="No submissions in this range"
          emptyBody="LeetCode reports every submission, accepted or not. Try a longer range."
          note="From LeetCode's submission calendar, which counts all submissions — not just accepted ones."
          table={{
            columns: ["Date", "Submissions"],
            rows: trend.rows.slice().reverse().map((row) => [row.date, row.count])
          }}
        >
          <TimeSeriesChart
            data={trend.rows}
            granularity={trend.granularity}
            series={[{ key: "count", label: "Submissions", color: "var(--platform-leetcode)" }]}
            stacked={false}
            height={240}
          />
        </ChartCard>
      </div>

      <div className="grid">
        <Card className="span-12" title="Recently solved" subtitle="Latest accepted submissions" flush>
          {details.recent?.length ? (
            <ul className="list">
              {details.recent.map((problem) => (
                <li className="list__item" key={problem.id}>
                  <span className="list__icon">
                    <Icon name="checkCircle" />
                  </span>
                  <div className="list__main">
                    <a
                      className="list__title"
                      href={`https://leetcode.com/problems/${problem.titleSlug}/`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ display: "block" }}
                    >
                      {problem.title}
                    </a>
                  </div>
                  <time
                    className="list__aside"
                    dateTime={problem.timestamp}
                    title={formatDateTime(problem.timestamp)}
                  >
                    {formatRelative(problem.timestamp)}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="code" title="No recent accepted submissions" compact>
              LeetCode only exposes your most recent accepted submissions.
            </EmptyState>
          )}
        </Card>
      </div>
    </>
  )
}

function LeetcodePage() {
  return (
    <PlatformPage
      platform="leetcode"
      description="Solved problems by difficulty, submission activity and your latest accepted solutions."
    >
      {(details) => <LeetcodeContent details={details} />}
    </PlatformPage>
  )
}

export default LeetcodePage
