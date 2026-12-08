import { useMemo } from "react"
import { Link } from "react-router-dom"
import Card from "../../components/ui/Card"
import Icon from "../../components/ui/Icon"
import PlatformIcon from "../../components/ui/PlatformIcon"
import { EmptyState, ErrorState } from "../../components/ui/StateViews"
import PageHeader from "../../components/dashboard/PageHeader"
import MetricCard from "../../components/dashboard/MetricCard"
import ActivityFeed from "../../components/dashboard/ActivityFeed"
import PlatformBreakdown from "../../components/dashboard/PlatformBreakdown"
import RepoInsights from "../../components/dashboard/RepoInsights"
import ChartCard from "../../components/charts/ChartCard"
import ChartLegend from "../../components/charts/ChartLegend"
import ContributionHeatmap from "../../components/charts/ContributionHeatmap"
import TimeSeriesChart from "../../components/charts/TimeSeriesChart"
import { useDashboard } from "../../context/dashboard"
import { useActivity } from "../../hooks/useActivity"
import { usePlatformDetails } from "../../hooks/usePlatformDetails"
import { useYearActivity } from "../../hooks/useYearActivity"
import { activityStats, isAllZero, lastDays, ratingSeries, seriesForRange, sumBy } from "../../lib/derive"
import { capitalize, displayNameFor, formatNumber, greetingFor, pluralize } from "../../lib/format"
import { splitSolved } from "../../lib/leetcode"
import { PLATFORM_COLOR, PLATFORM_LABEL } from "../../lib/platforms"
import { joinRepos } from "../../lib/repos"

const DAILY_SERIES = {
  github: { key: "github", label: "GitHub events", color: PLATFORM_COLOR.github },
  leetcode: { key: "leetcode", label: "LeetCode submissions", color: PLATFORM_COLOR.leetcode }
}

function Onboarding({ basePath, rangeValue, demo }) {
  return (
    <Card>
      <EmptyState
        icon="plug"
        title="Connect your first platform"
        action={
          <Link
            to={demo ? "/register" : `${basePath}/settings?range=${rangeValue}`}
            className="btn btn--primary"
          >
            <Icon name="plug" />
            Connect platforms
          </Link>
        }
      >
        DevPulse brings together GitHub, LeetCode and Codeforces. Connect at least one
        and your dashboard fills in after the first sync.
      </EmptyState>
    </Card>
  )
}

function Overview() {
  const {
    basePath,
    range,
    days,
    demo,
    me,
    summary,
    connections,
    connectionsReady,
    isConnected
  } = useDashboard()

  const year = useYearActivity()
  const github = usePlatformDetails("github")
  const codeforces = usePlatformDetails("codeforces")
  const activity = useActivity(20)

  const data = summary.data
  const settingsLink = `${basePath}/settings?range=${range.value}`
  const pageLink = (path) => `${basePath}/${path}?range=${range.value}`

  const rangeRows = useMemo(() => lastDays(year.rows, days), [year.rows, days])
  const stats = useMemo(() => activityStats(rangeRows), [rangeRows])
  const dailySeries = useMemo(() => seriesForRange(rangeRows, days), [rangeRows, days])

  const leetcodeInRange = sumBy(rangeRows, "leetcode")
  const cfContests = codeforces.data?.details?.contestsInWindow ?? null

  const breakdownCounts = {
    ...(isConnected("github") ? { github: data?.github?.totalEvents ?? 0 } : {}),
    ...(isConnected("leetcode") ? { leetcode: leetcodeInRange } : {}),
    ...(isConnected("codeforces") && cfContests !== null ? { codeforces: cfContests } : {})
  }
  const rangeTotal = Object.values(breakdownCounts).reduce((sum, value) => sum + value, 0)

  const repos = useMemo(
    () => joinRepos(data?.github?.repos, github.data?.details?.repos),
    [data, github.data]
  )

  const cfSpark = useMemo(
    () => ratingSeries(codeforces.data?.details?.contests).slice(-24),
    [codeforces.data]
  )

  const name = displayNameFor(me)
  const greeting = `${greetingFor()}${name ? `, ${name}` : ""}`
  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric"
  })

  const header = (
    <PageHeader eyebrow={today} title={greeting}>
      <div className="overview-head__meta">
        {data && connections.length ? (
          <span>
            {pluralize(rangeTotal, "activity", "activities")} across{" "}
            {pluralize(connections.length, "platform")} · {range.long.toLowerCase()}
          </span>
        ) : (
          <span>Your coding activity across GitHub, LeetCode and Codeforces.</span>
        )}
        {connections.length ? (
          <span className="overview-head__chips">
            {connections.map((entry) => (
              <span className="badge" key={entry.platform}>
                <PlatformIcon platform={entry.platform} size={11} />
                {PLATFORM_LABEL[entry.platform]}
              </span>
            ))}
          </span>
        ) : null}
      </div>
    </PageHeader>
  )

  if (summary.error && !data) {
    return (
      <>
        {header}
        <Card>
          <ErrorState message={summary.error} onRetry={summary.refetch} />
        </Card>
      </>
    )
  }

  if (connectionsReady && !connections.length) {
    return (
      <>
        {header}
        <Onboarding basePath={basePath} rangeValue={range.value} demo={demo} />
      </>
    )
  }

  const loading = summary.isInitialLoad
  const lc = data?.leetcode
  const lcSolved = lc ? splitSolved(lc.current) : null
  const lcWindow = lc ? splitSolved(lc.solvedInWindow) : null
  const cf = data?.codeforces
  const hasDaily = year.platforms.length > 0

  const dailyKeys = year.platforms.filter((platform) => DAILY_SERIES[platform])

  return (
    <>
      {header}

      {/* ---- Metrics ---- */}
      <div className="grid grid--metrics">
        <div className="span-3">
          <MetricCard
            id="contrib"
            loading={loading}
            label="GitHub events"
            icon={<PlatformIcon platform="github" size={13} />}
            value={isConnected("github") && data?.github ? formatNumber(data.github.totalEvents) : null}
            meta={data?.github ? `pushes, PRs, issues & stars` : null}
            spark={data?.github ? seriesForRange(data.github.daily, days).rows : null}
            sparkColor="var(--accent)"
            connectTo={demo ? "/register" : settingsLink}
            connectLabel="Connect GitHub"
          />
        </div>
        <div className="span-3">
          <MetricCard
            id="solved"
            loading={loading}
            label="Problems solved"
            icon={<PlatformIcon platform="leetcode" size={13} />}
            value={lc && lc.asOf ? formatNumber(lcSolved.total) : null}
            emptyText={lc && !lc.asOf ? "Awaiting first sync" : undefined}
            delta={lc && lc.asOf ? lcWindow.total : undefined}
            deltaLabel={lc?.partialWindow ? "since tracking began" : "in range"}
            meta={lc?.asOf ? `${lcSolved.byDifficulty.map((d) => `${d.count} ${d.difficulty.toLowerCase()}`).join(" · ")}` : null}
            connectTo={lc ? undefined : demo ? "/register" : settingsLink}
            connectLabel="Connect LeetCode"
          />
        </div>
        <div className="span-3">
          <MetricCard
            id="rating"
            loading={loading}
            label="Codeforces rating"
            icon={<PlatformIcon platform="codeforces" size={13} />}
            value={cf && cf.asOf ? String(cf.current.rating) : null}
            emptyText={cf && !cf.asOf ? "Awaiting first sync" : undefined}
            delta={cf?.asOf ? cf.ratingChangeInWindow ?? undefined : undefined}
            deltaLabel="in range"
            meta={cf?.asOf ? `${capitalize(cf.current.rank ?? "unrated")} · max ${cf.current.maxRating}` : null}
            spark={cfSpark}
            sparkKey="rating"
            sparkColor={PLATFORM_COLOR.codeforces}
            connectTo={cf ? undefined : demo ? "/register" : settingsLink}
            connectLabel="Connect Codeforces"
          />
        </div>
        <div className="span-3">
          <MetricCard
            id="active"
            loading={loading || year.loading}
            label="Active days"
            icon={<Icon name="flame" />}
            value={hasDaily ? formatNumber(stats.activeDays) : null}
            unit={hasDaily ? `/ ${days}` : undefined}
            meta={
              hasDaily
                ? stats.currentStreak
                  ? `${pluralize(stats.currentStreak, "day")} current streak`
                  : "No current streak"
                : null
            }
            emptyText="Needs GitHub or LeetCode"
            spark={hasDaily ? dailySeries.rows : null}
            sparkKey="total"
            sparkColor="var(--success)"
            connectTo={demo ? "/register" : settingsLink}
            connectLabel="Connect a platform"
          />
        </div>
      </div>

      {/* ---- Heatmap ---- */}
      <div className="grid">
        <ChartCard
          className="span-12"
          title="Contribution activity"
          subtitle={
            hasDaily
              ? `${pluralize(sumBy(year.rows, "total"), "activity", "activities")} in the last 12 months`
              : "Last 12 months"
          }
          actions={
            <Link to={pageLink("contributions")} className="card-link">
              Details <Icon name="arrowRight" />
            </Link>
          }
          loading={year.loading}
          refreshing={year.refreshing}
          height={150}
          empty={!hasDaily || isAllZero(year.rows, ["total"])}
          emptyIcon="contributions"
          emptyTitle={hasDaily ? "No activity in the last 12 months" : "No daily activity source"}
          emptyBody={
            hasDaily
              ? "Once a sync picks up GitHub events or LeetCode submissions, they appear here."
              : "The calendar uses GitHub events and LeetCode submissions. Connect either to fill it in."
          }
          legend={
            year.platforms.length > 1 ? (
              <ChartLegend
                items={year.platforms.map((platform) => ({
                  label: DAILY_SERIES[platform].label,
                  color: PLATFORM_COLOR[platform]
                }))}
              />
            ) : null
          }
        >
          <ContributionHeatmap rows={year.rows} platforms={year.platforms} />
        </ChartCard>
      </div>

      {/* ---- Daily chart + breakdown ---- */}
      <div className="grid">
        <ChartCard
          className="span-8"
          title="Daily activity"
          subtitle={`${dailySeries.granularity === "week" ? "Weekly totals" : "Per day"} · ${range.long.toLowerCase()}`}
          loading={year.loading}
          refreshing={year.refreshing}
          height={260}
          empty={!hasDaily || isAllZero(dailySeries.rows, dailyKeys)}
          emptyTitle={hasDaily ? "No activity in this range" : "No daily activity source"}
          emptyBody={
            hasDaily
              ? "Try a longer range, or sync to fetch your latest activity."
              : "Connect GitHub or LeetCode to see activity per day."
          }
          legend={
            <ChartLegend
              items={dailyKeys.map((key) => ({
                label: DAILY_SERIES[key].label,
                color: DAILY_SERIES[key].color,
                value: formatNumber(sumBy(rangeRows, key))
              }))}
            />
          }
          table={{
            columns: ["Date", ...dailyKeys.map((key) => DAILY_SERIES[key].label)],
            rows: dailySeries.rows
              .slice()
              .reverse()
              .map((row) => [row.date, ...dailyKeys.map((key) => row[key] ?? 0)])
          }}
        >
          <TimeSeriesChart
            data={dailySeries.rows}
            granularity={dailySeries.granularity}
            series={dailyKeys.map((key) => DAILY_SERIES[key])}
            height={260}
          />
        </ChartCard>

        <Card
          className="span-4"
          title="Platform breakdown"
          subtitle={range.long}
        >
          {loading ? (
            <div className="skeleton-stack">
              <div className="skeleton" style={{ height: 28, width: "40%" }} />
              <div className="skeleton" style={{ height: 8 }} />
              <div className="skeleton" style={{ height: 14 }} />
              <div className="skeleton" style={{ height: 14 }} />
            </div>
          ) : (
            <PlatformBreakdown
              counts={breakdownCounts}
              units={{ github: "events", leetcode: "submissions", codeforces: "contests" }}
            />
          )}
        </Card>
      </div>

      {/* ---- Feed + repos ---- */}
      <div className="grid">
        <Card
          className="span-6"
          title="Recent activity"
          flush
          actions={
            <Link to={pageLink("contributions")} className="card-link">
              View all <Icon name="arrowRight" />
            </Link>
          }
        >
          <ActivityFeed
            rows={activity.data}
            loading={activity.isInitialLoad}
            error={activity.error}
            onRetry={activity.refetch}
            limit={7}
          />
        </Card>

        <Card
          className="span-6"
          title="Repository insights"
          subtitle={`Most active · ${range.long.toLowerCase()}`}
          flush
          actions={
            <Link to={pageLink("repositories")} className="card-link">
              View all <Icon name="arrowRight" />
            </Link>
          }
        >
          {isConnected("github") ? (
            <RepoInsights repos={repos} loading={loading} limit={6} />
          ) : (
            <EmptyState
              icon="repo"
              title="GitHub not connected"
              compact
              action={
                <Link to={demo ? "/register" : settingsLink} className="btn btn--sm">
                  Connect GitHub
                </Link>
              }
            >
              Repository insights come from your GitHub activity.
            </EmptyState>
          )}
        </Card>
      </div>
    </>
  )
}

export default Overview
