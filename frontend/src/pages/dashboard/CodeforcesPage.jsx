import { useMemo } from "react"
import Card from "../../components/ui/Card"
import { EmptyState } from "../../components/ui/StateViews"
import PlatformPage from "../../components/dashboard/PlatformPage"
import StatStrip from "../../components/dashboard/StatStrip"
import ChartCard from "../../components/charts/ChartCard"
import BarListChart from "../../components/charts/BarListChart"
import RatingChart from "../../components/charts/RatingChart"
import { useDashboard } from "../../context/dashboard"
import { ratingSeries } from "../../lib/derive"
import { capitalize, formatDate, formatNumber, formatSigned } from "../../lib/format"

const VERDICT_LABEL = {
  OK: "Accepted",
  WRONG_ANSWER: "Wrong answer",
  TIME_LIMIT_EXCEEDED: "Time limit",
  MEMORY_LIMIT_EXCEEDED: "Memory limit",
  RUNTIME_ERROR: "Runtime error",
  COMPILATION_ERROR: "Compilation error",
  IDLENESS_LIMIT_EXCEEDED: "Idleness limit",
  CHALLENGED: "Hacked",
  SKIPPED: "Skipped"
}

const VERDICT_COLOR = {
  OK: "var(--success)",
  WRONG_ANSWER: "var(--danger)",
  TIME_LIMIT_EXCEEDED: "var(--warning)",
  MEMORY_LIMIT_EXCEEDED: "#e88c4a",
  RUNTIME_ERROR: "#d16fd1"
}

function CodeforcesContent({ details }) {
  const { range, summary } = useDashboard()
  const cf = summary.data?.codeforces

  const series = useMemo(() => ratingSeries(details.contests), [details.contests])
  const from = summary.data?.window?.from ? new Date(summary.data.window.from).getTime() : 0
  const contestsInRange = series.filter((point) => point.t >= from).reverse()
  const problems = details.problems

  const verdicts = useMemo(() => {
    const entries = Object.entries(problems?.verdicts ?? {}).sort((a, b) => b[1] - a[1])
    const total = entries.reduce((sum, [, value]) => sum + value, 0)
    return { total, entries }
  }, [problems])

  const acceptance = verdicts.total ? Math.round(((problems?.verdicts?.OK ?? 0) / verdicts.total) * 100) : null

  return (
    <>
      <StatStrip
        items={[
          {
            label: "Rating",
            value: formatNumber(details.rating),
            meta: cf?.ratingChangeInWindow !== null && cf?.ratingChangeInWindow !== undefined
              ? `${formatSigned(cf.ratingChangeInWindow)} · ${range.long.toLowerCase()}`
              : capitalize(details.rank ?? "unrated")
          },
          { label: "Max rating", value: formatNumber(details.maxRating), meta: capitalize(details.maxRank ?? "") },
          { label: "Rank", value: capitalize(details.rank ?? "Unrated") },
          {
            label: "Rated contests",
            value: formatNumber(series.length),
            meta: `${details.contestsInWindow ?? contestsInRange.length} in range`
          },
          {
            label: "Problems solved",
            value: formatNumber(problems?.solved),
            meta: problems?.attempted ? `of ${formatNumber(problems.attempted)} attempted` : null
          }
        ]}
      />

      <div className="grid" style={{ marginTop: "var(--space-4)" }}>
        <ChartCard
          className="span-12"
          title="Rating progression"
          subtitle={`All time · ${series.length} rated contests · bands show rank thresholds`}
          height={300}
          empty={series.length < 1}
          emptyIcon="trophy"
          emptyTitle="No rated contests yet"
          emptyBody="Your rating history will appear after your first rated contest."
          table={{
            columns: ["Contest", "Date", "Rank", "Change", "Rating"],
            rows: series
              .slice()
              .reverse()
              .map((point) => [point.contestName, formatDate(point.date), point.rank, formatSigned(point.delta), point.rating])
          }}
        >
          <RatingChart data={series} height={300} />
        </ChartCard>
      </div>

      <div className="grid">
        <Card
          className="span-7"
          title="Contest history"
          subtitle={range.long}
          flush
        >
          {contestsInRange.length ? (
            <div className="table-wrap" style={{ maxHeight: 360 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Contest</th>
                    <th scope="col">Date</th>
                    <th scope="col" className="num">Rank</th>
                    <th scope="col" className="num">Change</th>
                    <th scope="col" className="num">Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {contestsInRange.map((point) => (
                    <tr key={`${point.t}-${point.contestName}`}>
                      <td className="strong" style={{ whiteSpace: "normal", minWidth: 200 }}>
                        {point.contestName}
                      </td>
                      <td>{formatDate(point.date)}</td>
                      <td className="num">#{formatNumber(point.rank)}</td>
                      <td
                        className="num"
                        style={{ color: point.delta > 0 ? "var(--success)" : point.delta < 0 ? "var(--danger)" : undefined }}
                      >
                        {formatSigned(point.delta)}
                      </td>
                      <td className="num strong">{point.rating}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon="trophy" title="No rated contests in this range" compact>
              {series.length
                ? `Your last rated contest was ${formatDate(series[series.length - 1].date)}. Try a longer range.`
                : "Contests appear here once you've competed in a rated round."}
            </EmptyState>
          )}
        </Card>

        <Card className="span-5" title="Submission verdicts" subtitle="All time">
          {verdicts.total ? (
            <>
              <div className="breakdown__total">
                <strong>{acceptance}%</strong>
                <span>acceptance across {formatNumber(verdicts.total)} submissions</span>
              </div>
              <div className="breakdown__bar">
                {verdicts.entries.map(([verdict, count]) => (
                  <span
                    key={verdict}
                    style={{
                      width: `${(count / verdicts.total) * 100}%`,
                      background: VERDICT_COLOR[verdict] ?? "var(--border-strong)"
                    }}
                  />
                ))}
              </div>
              {verdicts.entries.slice(0, 6).map(([verdict, count]) => (
                <div className="breakdown__row" key={verdict}>
                  <span className="breakdown__name">
                    <span className="dot" style={{ background: VERDICT_COLOR[verdict] ?? "var(--border-strong)" }} />
                    {VERDICT_LABEL[verdict] ?? capitalize(verdict.toLowerCase().replace(/_/g, " "))}
                  </span>
                  <span className="breakdown__value">{formatNumber(count)}</span>
                  <span className="breakdown__share">{Math.round((count / verdicts.total) * 100)}%</span>
                </div>
              ))}
            </>
          ) : (
            <EmptyState icon="code" title="No submissions yet" compact />
          )}
        </Card>
      </div>

      <div className="grid">
        <ChartCard
          className="span-7"
          title="Solved by problem rating"
          subtitle="Unique accepted problems · all time"
          height={260}
          empty={!problems?.byRating?.length}
          emptyBody="Solved problems with a difficulty rating will appear here."
          table={{
            columns: ["Problem rating", "Solved"],
            rows: (problems?.byRating ?? []).map((row) => [row.rating, row.count])
          }}
        >
          <BarListChart
            data={(problems?.byRating ?? []).map((row) => ({ label: String(row.rating), value: row.count }))}
            color="var(--platform-codeforces)"
            valueName="Solved"
            height={260}
          />
        </ChartCard>

        <Card className="span-5" title="Top tags" subtitle="Among solved problems · all time">
          {problems?.topTags?.length ? (
            <div className="chips">
              {problems.topTags.map((tag) => (
                <span className="chip" key={tag.tag}>
                  {tag.tag}
                  <strong>{formatNumber(tag.count)}</strong>
                </span>
              ))}
            </div>
          ) : (
            <EmptyState icon="code" title="No tags yet" compact />
          )}
        </Card>
      </div>
    </>
  )
}

function CodeforcesPage() {
  return (
    <PlatformPage
      platform="codeforces"
      description="Rating, contest history and problem-solving statistics from Codeforces."
    >
      {(details) => <CodeforcesContent details={details} />}
    </PlatformPage>
  )
}

export default CodeforcesPage
