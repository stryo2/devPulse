const number = new Intl.NumberFormat()

/**
 * Tooltip with a header and one row per series (swatch, name, value).
 * Rows with a zero value are kept so stacked totals stay legible.
 */
function VizTooltip({ active, payload, label, labelFormatter, valueSuffix, showTotal }) {
  if (!active || !payload?.length) {
    return null
  }

  const rows = payload.filter((entry) => entry.value !== undefined && entry.value !== null)
  const total = rows.reduce((sum, entry) => sum + (Number(entry.value) || 0), 0)

  return (
    <div className="viz-tooltip">
      <div className="viz-tooltip__label">
        {labelFormatter ? labelFormatter(label, payload) : label}
      </div>
      {rows.map((entry) => (
        <div className="viz-tooltip__row" key={entry.dataKey ?? entry.name}>
          <span
            className="viz-tooltip__swatch"
            style={{ background: entry.color ?? entry.payload?.fill }}
            aria-hidden="true"
          />
          <span className="viz-tooltip__name">{entry.name}</span>
          <span className="viz-tooltip__value">
            {number.format(entry.value)}
            {valueSuffix && rows.length === 1 ? ` ${valueSuffix}` : ""}
          </span>
        </div>
      ))}
      {showTotal && rows.length > 1 ? (
        <div className="viz-tooltip__row viz-tooltip__row--total">
          <span className="viz-tooltip__name">Total</span>
          <span className="viz-tooltip__value">
            {number.format(total)}
            {valueSuffix ? ` ${valueSuffix}` : ""}
          </span>
        </div>
      ) : null}
    </div>
  )
}

export default VizTooltip
