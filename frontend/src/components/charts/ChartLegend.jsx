/** Compact legend rendered outside the SVG so it wraps and stays accessible. */
function ChartLegend({ items }) {
  if (!items?.length) {
    return null
  }

  return (
    <ul className="chart-legend">
      {items.map((item) => (
        <li key={item.label}>
          <span
            className={`chart-legend__swatch${item.line ? " chart-legend__swatch--line" : ""}`}
            style={{ background: item.color }}
            aria-hidden="true"
          />
          {item.label}
          {item.value !== undefined ? (
            <span className="chart-legend__value">{item.value}</span>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

export default ChartLegend
