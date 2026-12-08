import { useState } from "react"
import Card from "../ui/Card"
import { ChartSkeleton, EmptyState, ErrorState } from "../ui/StateViews"

/**
 * A card that owns a chart's lifecycle: loading skeleton, error with retry,
 * an informative empty state instead of a flat chart, a dimmed refresh, and
 * a "Show values" table so a tooltip is never the only way to read a value.
 */
function ChartCard({
  title,
  subtitle,
  actions,
  legend,
  loading = false,
  refreshing = false,
  error,
  onRetry,
  empty = false,
  emptyTitle = "No data in this range",
  emptyBody,
  emptyIcon = "analytics",
  emptyAction,
  height = 240,
  table,
  note,
  className = "",
  children
}) {
  const [showTable, setShowTable] = useState(false)
  const hasTable = Boolean(table?.columns?.length && table?.rows?.length) && !loading && !empty

  let body

  if (loading) {
    body = <ChartSkeleton height={height} />
  } else if (error) {
    body = (
      <div style={{ minHeight: height, display: "grid", placeItems: "center" }}>
        <ErrorState message={error} onRetry={onRetry} compact />
      </div>
    )
  } else if (empty) {
    body = (
      <div style={{ minHeight: height, display: "grid", placeItems: "center" }}>
        <EmptyState icon={emptyIcon} title={emptyTitle} action={emptyAction} compact>
          {emptyBody}
        </EmptyState>
      </div>
    )
  } else {
    body = (
      <>
        {legend}
        <div className={refreshing ? "is-refreshing" : undefined}>{children}</div>
      </>
    )
  }

  return (
    <Card
      title={title}
      subtitle={subtitle}
      className={className}
      note={note}
      actions={
        <>
          {actions}
          {hasTable ? (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              aria-expanded={showTable}
              onClick={() => setShowTable((open) => !open)}
            >
              {showTable ? "Hide values" : "Values"}
            </button>
          ) : null}
        </>
      }
    >
      {body}

      {hasTable && showTable ? (
        <div className="table-wrap chart-card__table">
          <table className="table">
            <thead>
              <tr>
                {table.columns.map((column, index) => (
                  <th key={column} className={index > 0 ? "num" : undefined} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className={cellIndex > 0 ? "num" : "strong"}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </Card>
  )
}

export default ChartCard
