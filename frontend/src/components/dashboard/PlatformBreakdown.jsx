import PlatformIcon from "../ui/PlatformIcon"
import { EmptyState } from "../ui/StateViews"
import { formatNumber } from "../../lib/format"
import { PLATFORM_COLOR, PLATFORM_LABEL } from "../../lib/platforms"
import { platformShare } from "../../lib/derive"

/**
 * Share of activity per platform in the range. Units differ per platform, so
 * each row states its own unit and the footnote says how they're combined.
 */
function PlatformBreakdown({ counts, units }) {
  const { total, parts } = platformShare(counts)

  if (!total) {
    return (
      <EmptyState icon="activity" title="No activity in this range" compact>
        Try a longer range, or run a sync to fetch recent activity.
      </EmptyState>
    )
  }

  return (
    <div>
      <div className="breakdown__total">
        <strong>{formatNumber(total)}</strong>
        <span>activities</span>
      </div>

      <div className="breakdown__bar" role="img" aria-label="Activity share by platform">
        {parts.map((part) => (
          <span
            key={part.platform}
            style={{ width: `${part.share * 100}%`, background: PLATFORM_COLOR[part.platform] }}
          />
        ))}
      </div>

      {parts.map((part) => (
        <div className="breakdown__row" key={part.platform}>
          <span className="breakdown__name">
            <PlatformIcon platform={part.platform} size={14} />
            {PLATFORM_LABEL[part.platform]}
            <span className="text-muted" style={{ fontSize: "var(--fs-xs)" }}>
              {units[part.platform]}
            </span>
          </span>
          <span className="breakdown__value">{formatNumber(part.value)}</span>
          <span className="breakdown__share">{Math.round(part.share * 100)}%</span>
        </div>
      ))}

      <p className="breakdown__footnote">
        Each GitHub event, LeetCode submission or rated Codeforces contest counts as one activity.
      </p>
    </div>
  )
}

export default PlatformBreakdown
