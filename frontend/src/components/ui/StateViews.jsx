import Icon from "./Icon"

export function Skeleton({ width = "100%", height = 10, radius, className = "", style }) {
  return (
    <div
      className={`skeleton ${className}`.trim()}
      style={{ width, height, borderRadius: radius, ...style }}
      aria-hidden="true"
    />
  )
}

/** Chart-shaped placeholder: faint bars at the chart's real height. */
export function ChartSkeleton({ height = 240, bars = 24 }) {
  const heights = Array.from({ length: bars }, (_, index) => 25 + ((index * 37) % 60))

  return (
    <div
      className="chart-skeleton"
      style={{ height }}
      role="status"
      aria-label="Loading chart"
    >
      {heights.map((value, index) => (
        <Skeleton key={index} height={`${value}%`} radius={3} />
      ))}
    </div>
  )
}

export function ListSkeleton({ rows = 5 }) {
  return (
    <div role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <div className="list__item" key={index}>
          <Skeleton width={28} height={28} radius={6} />
          <div className="list__main skeleton-stack" style={{ gap: 6 }}>
            <Skeleton width={`${55 + ((index * 17) % 35)}%`} />
            <Skeleton width="30%" height={8} />
          </div>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ icon = "inbox", title, children, action, compact = false }) {
  return (
    <div className={`state${compact ? " state--compact" : ""}`}>
      <div className="state__icon">
        <Icon name={icon} />
      </div>
      {title ? <div className="state__title">{title}</div> : null}
      {children ? <div className="state__body">{children}</div> : null}
      {action ? <div className="state__action">{action}</div> : null}
    </div>
  )
}

export function ErrorState({ message, onRetry, compact = false }) {
  return (
    <div className={`state state--error${compact ? " state--compact" : ""}`} role="alert">
      <div className="state__icon">
        <Icon name="alert" />
      </div>
      <div className="state__title">Couldn&apos;t load this</div>
      <div className="state__body">{message}</div>
      {onRetry ? (
        <div className="state__action">
          <button type="button" className="btn btn--sm" onClick={onRetry}>
            <Icon name="refresh" />
            Try again
          </button>
        </div>
      ) : null}
    </div>
  )
}

export function Alert({ tone = "danger", title, children, action }) {
  const icon = tone === "info" ? "sparkles" : "alert"

  return (
    <div className={`alert${tone === "danger" ? "" : ` alert--${tone}`}`} role="alert">
      <Icon name={icon} />
      <div className="alert__body">
        {title ? <div className="alert__title">{title}</div> : null}
        {children}
      </div>
      {action}
    </div>
  )
}
