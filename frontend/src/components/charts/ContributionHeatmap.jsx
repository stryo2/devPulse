import { useEffect, useMemo, useRef, useState } from "react"
import { formatDayLong, parseUtcDate } from "./vizChrome"
import { PLATFORM_LABEL } from "../../lib/platforms"

const GAP = 3
const MIN_CELL = 8
const MAX_CELL = 20
const WEEKDAY_LABEL_WIDTH = 28
const MONTH_LABEL_HEIGHT = 18

const LEVELS = [
  "var(--viz-heat-0)",
  "var(--viz-heat-1)",
  "var(--viz-heat-2)",
  "var(--viz-heat-3)",
  "var(--viz-heat-4)"
]

// Bucketed against the window's own maximum so quiet periods still use the
// full ramp; level 0 stays neutral so "nothing" never reads as "a little".
const levelFor = (count, max) => {
  if (count <= 0) return 0
  if (max <= 1) return 4
  const ratio = count / max
  if (ratio <= 0.25) return 1
  if (ratio <= 0.5) return 2
  if (ratio <= 0.75) return 3
  return 4
}

const useWidth = () => {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const node = ref.current
    if (!node) return undefined

    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return [ref, width]
}

/**
 * Calendar heatmap: columns are weeks, rows are weekdays (Sun–Sat). Cells
 * scale to fill the card. `rows` is [{ date, total, [platform]: count }];
 * `platforms` names the per-platform keys shown in the tooltip.
 */
function ContributionHeatmap({ rows, platforms = [], unit = "activities", valueKey = "total" }) {
  const [containerRef, width] = useWidth()
  const [hover, setHover] = useState(null)

  const model = useMemo(() => {
    if (!rows?.length) {
      return null
    }

    const max = rows.reduce((peak, row) => Math.max(peak, row[valueKey] ?? 0), 0)
    const total = rows.reduce((sum, row) => sum + (row[valueKey] ?? 0), 0)
    const leading = parseUtcDate(rows[0].date).getUTCDay()
    const cells = [...Array.from({ length: leading }, () => null), ...rows]

    const weeks = []
    for (let index = 0; index < cells.length; index += 7) {
      weeks.push(cells.slice(index, index + 7))
    }

    const labels = []
    let lastMonth = null
    weeks.forEach((week, weekIndex) => {
      const first = week.find(Boolean)
      if (!first) return
      const date = parseUtcDate(first.date)
      if (date.getUTCMonth() !== lastMonth) {
        lastMonth = date.getUTCMonth()
        labels.push({
          column: weekIndex,
          text: date.toLocaleDateString(undefined, { month: "short", timeZone: "UTC" })
        })
      }
    })

    // A label needs ~3 columns of room; drop one that would collide or clip.
    const fitted = labels.filter((label, index) => {
      const next = labels[index + 1]
      return label.column <= weeks.length - 2 && (!next || next.column - label.column >= 3)
    })

    return { weeks, labels: fitted, max, total }
  }, [rows, valueKey])

  if (!model) {
    return null
  }

  const columns = model.weeks.length
  const available = Math.max(0, width - WEEKDAY_LABEL_WIDTH)
  const cell = width
    ? Math.max(MIN_CELL, Math.min(MAX_CELL, Math.floor(available / columns) - GAP))
    : MAX_CELL
  const step = cell + GAP
  const svgWidth = WEEKDAY_LABEL_WIDTH + columns * step
  const svgHeight = MONTH_LABEL_HEIGHT + 7 * step

  return (
    <div className="heatmap" ref={containerRef}>
      <div className="heatmap__scroll">
        <svg
          width={svgWidth}
          height={svgHeight}
          role="img"
          aria-label={`Activity calendar: ${model.total} ${unit} across ${rows.length} days`}
          onMouseLeave={() => setHover(null)}
        >
          {model.labels.map((label) => (
            <text
              key={`${label.text}-${label.column}`}
              x={WEEKDAY_LABEL_WIDTH + label.column * step}
              y={11}
              fontSize={11}
              fill="var(--viz-muted)"
            >
              {label.text}
            </text>
          ))}

          {["Mon", "Wed", "Fri"].map((day, index) => (
            <text
              key={day}
              x={0}
              y={MONTH_LABEL_HEIGHT + (index * 2 + 1) * step + cell - 2}
              fontSize={10.5}
              fill="var(--viz-muted)"
            >
              {day}
            </text>
          ))}

          {model.weeks.map((week, weekIndex) =>
            week.map((day, dayIndex) =>
              day ? (
                <rect
                  key={day.date}
                  x={WEEKDAY_LABEL_WIDTH + weekIndex * step}
                  y={MONTH_LABEL_HEIGHT + dayIndex * step}
                  width={cell}
                  height={cell}
                  rx={Math.max(2, cell / 5)}
                  fill={LEVELS[levelFor(day[valueKey] ?? 0, model.max)]}
                  className="heatmap__cell"
                  onMouseEnter={() =>
                    setHover({
                      day,
                      x: WEEKDAY_LABEL_WIDTH + weekIndex * step + cell / 2,
                      y: MONTH_LABEL_HEIGHT + dayIndex * step
                    })
                  }
                />
              ) : null
            )
          )}
        </svg>

        {hover ? (
          <div
            className="viz-tooltip heatmap__tooltip"
            style={{ left: hover.x, top: hover.y }}
            role="tooltip"
          >
            <div className="viz-tooltip__label">{formatDayLong(hover.day.date)}</div>
            <div className="viz-tooltip__row">
              <span className="viz-tooltip__name">Total</span>
              <span className="viz-tooltip__value">
                {hover.day[valueKey] ?? 0} {unit}
              </span>
            </div>
            {platforms.length > 1
              ? platforms.map((platform) => (
                  <div className="viz-tooltip__row" key={platform}>
                    <span
                      className="viz-tooltip__swatch"
                      style={{ background: `var(--platform-${platform})` }}
                      aria-hidden="true"
                    />
                    <span className="viz-tooltip__name">{PLATFORM_LABEL[platform]}</span>
                    <span className="viz-tooltip__value">{hover.day[platform] ?? 0}</span>
                  </div>
                ))
              : null}
          </div>
        ) : null}
      </div>

      <div className="heatmap__legend">
        <span>Less</span>
        {LEVELS.map((level, index) => (
          <span key={index} className="heatmap__swatch" style={{ background: level }} aria-hidden="true" />
        ))}
        <span>More</span>
      </div>
    </div>
  )
}

export default ContributionHeatmap
