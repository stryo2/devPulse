import { Link } from "react-router-dom"
import Icon from "../ui/Icon"
import { Skeleton } from "../ui/StateViews"
import Sparkline from "../charts/Sparkline"
import { formatSigned } from "../../lib/format"

/**
 * One headline number. `value === null` with `connectTo` renders a "connect"
 * prompt rather than a zero — a missing connection is not a measurement.
 */
function MetricCard({
  label,
  icon,
  value,
  unit,
  delta,
  deltaLabel,
  meta,
  spark,
  sparkColor,
  sparkKey,
  loading = false,
  emptyText,
  connectTo,
  connectLabel,
  id
}) {
  if (loading) {
    return (
      <div className="metric" aria-busy="true">
        <Skeleton width="45%" />
        <Skeleton width="38%" height={26} style={{ marginTop: 16 }} />
        <Skeleton width="60%" height={8} style={{ marginTop: 12 }} />
        <Skeleton height={30} style={{ marginTop: "auto" }} />
      </div>
    )
  }

  const empty = value === null || value === undefined

  if (empty) {
    return (
      <div className="metric metric--empty">
        <div className="metric__label">
          {icon}
          {label}
        </div>
        <div className="metric__value">{emptyText ?? "Not connected"}</div>
        {connectTo ? (
          <Link to={connectTo} className="metric__connect">
            {connectLabel ?? "Connect"}
            <Icon name="arrowRight" />
          </Link>
        ) : null}
      </div>
    )
  }

  const hasDelta = typeof delta === "number" && Number.isFinite(delta)
  const tone = !hasDelta || delta === 0 ? "" : delta > 0 ? " metric__delta--up" : " metric__delta--down"

  return (
    <div className="metric">
      <div className="metric__label">
        {icon}
        {label}
      </div>
      <div className="metric__value">
        {value}
        {unit ? <span className="metric__unit">{unit}</span> : null}
      </div>
      {hasDelta || meta ? (
        <div className="metric__meta">
          {hasDelta ? <span className={`metric__delta${tone}`}>{formatSigned(delta)}</span> : null}
          {hasDelta && deltaLabel ? <span>{deltaLabel}</span> : null}
          {meta ? <span>{meta}</span> : null}
        </div>
      ) : null}
      <div className="metric__foot">
        <Sparkline data={spark} dataKey={sparkKey} color={sparkColor} id={id} />
      </div>
    </div>
  )
}

export default MetricCard
