import PlatformIcon from "../ui/PlatformIcon"
import Icon from "../ui/Icon"
import Logo from "../shell/Logo"
import MetricCard from "../dashboard/MetricCard"
import ContributionHeatmap from "../charts/ContributionHeatmap"
import TimeSeriesChart from "../charts/TimeSeriesChart"
import { buildDemoPlatformDetails, buildDemoSummary } from "../../lib/demo"
import { mergeDailySeries } from "../../lib/derive"
import { formatNumber } from "../../lib/format"
import { splitSolved } from "../../lib/leetcode"
import { PLATFORM_COLOR } from "../../lib/platforms"

// Built once: this is sample data rendered by the real dashboard components.
const summary = buildDemoSummary(182)
const leetcode = buildDemoPlatformDetails("leetcode", 182)
const merged = mergeDailySeries({
  github: summary.github.daily,
  leetcode: leetcode.details.calendar
})
const recent = merged.rows.slice(-30)
const solved = splitSolved(summary.leetcode.current)

/**
 * A static, scaled-down render of the actual dashboard for the auth pages'
 * branding panel. Decorative and inert: hidden from assistive tech, no focus.
 */
function ProductPreview() {
  return (
    <div className="preview" aria-hidden="true" inert>
      <div className="preview__window">
        <div className="preview__sidebar">
          <Logo size={18} />
          <div className="preview__nav">
            {[
              ["overview", "Overview", true],
              ["analytics", "Analytics"],
              ["contributions", "Contributions"],
              ["repo", "Repositories"]
            ].map(([icon, label, active]) => (
              <span key={label} className={`preview__nav-item${active ? " is-active" : ""}`}>
                <Icon name={icon} size={12} />
                {label}
              </span>
            ))}
            <span className="preview__nav-heading">Platforms</span>
            {["github", "leetcode", "codeforces"].map((platform) => (
              <span key={platform} className="preview__nav-item">
                <PlatformIcon platform={platform} size={11} mono />
                {platform === "github" ? "GitHub" : platform === "leetcode" ? "LeetCode" : "Codeforces"}
              </span>
            ))}
          </div>
        </div>

        <div className="preview__main">
          <div className="preview__title">Good evening, devpulse-demo</div>
          <div className="preview__metrics">
            <MetricCard
              id="pv-gh"
              label="GitHub events"
              icon={<PlatformIcon platform="github" size={12} />}
              value={formatNumber(summary.github.totalEvents)}
              meta="last 6 months"
              spark={summary.github.daily.slice(-60)}
            />
            <MetricCard
              id="pv-lc"
              label="Problems solved"
              icon={<PlatformIcon platform="leetcode" size={12} />}
              value={formatNumber(solved.total)}
              delta={summary.leetcode.solvedInWindow.All}
              deltaLabel="in range"
            />
            <MetricCard
              id="pv-cf"
              label="Codeforces rating"
              icon={<PlatformIcon platform="codeforces" size={12} />}
              value={String(summary.codeforces.current.rating)}
              delta={summary.codeforces.ratingChangeInWindow}
              deltaLabel="in range"
            />
          </div>

          <div className="card preview__card">
            <div className="preview__card-title">Contribution activity</div>
            <ContributionHeatmap rows={merged.rows} platforms={merged.platforms} />
          </div>

          <div className="card preview__card">
            <div className="preview__card-title">Daily activity</div>
            <TimeSeriesChart
              data={recent}
              height={120}
              series={[
                { key: "github", label: "GitHub", color: PLATFORM_COLOR.github },
                { key: "leetcode", label: "LeetCode", color: PLATFORM_COLOR.leetcode }
              ]}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductPreview
