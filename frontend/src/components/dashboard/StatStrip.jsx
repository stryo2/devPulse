/** A row of compact secondary numbers. items: [{ label, value, meta? }] */
function StatStrip({ items }) {
  return (
    <div className="stat-strip">
      {items.map((item) => (
        <div className="stat-strip__item" key={item.label}>
          <div className="stat-strip__label">{item.label}</div>
          <div className="stat-strip__value">{item.value}</div>
          {item.meta ? <div className="stat-strip__meta">{item.meta}</div> : null}
        </div>
      ))}
    </div>
  )
}

export default StatStrip
