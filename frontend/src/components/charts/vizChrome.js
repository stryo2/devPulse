/*
 * Shared chart chrome. Colours are CSS custom properties, which work in SVG
 * presentation attributes, so charts follow the design tokens without JS.
 */

export const GRID_PROPS = {
  stroke: "var(--viz-grid)",
  strokeDasharray: "2 4",
  vertical: false
}

export const AXIS_PROPS = {
  stroke: "var(--viz-axis)",
  tick: { fill: "var(--viz-muted)", fontSize: 11 },
  tickLine: false,
  axisLine: false,
  tickMargin: 8
}

export const MAX_BAR_SIZE = 28

export const BAR_RADIUS_HORIZONTAL = [0, 3, 3, 0]
export const BAR_RADIUS_VERTICAL = [3, 3, 0, 0]

export const CURSOR_FILL = { fill: "rgba(255, 255, 255, 0.04)" }
export const CURSOR_LINE = { stroke: "var(--border-strong)", strokeWidth: 1 }

/** Parse a YYYY-MM-DD key as UTC so a local timezone can't shift the day. */
export const parseUtcDate = (key) => new Date(`${key}T00:00:00Z`)

export const formatDayShort = (key) =>
  parseUtcDate(key).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC"
  })

export const formatMonth = (key) =>
  parseUtcDate(key).toLocaleDateString(undefined, { month: "short", timeZone: "UTC" })

export const formatDayLong = (key) =>
  parseUtcDate(key).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC"
  })

export const formatWeekOf = (key) => `Week of ${formatDayShort(key)}`

/** Y-axis numbers: 1.2k rather than 1200 so the axis stays narrow. */
export const formatAxisNumber = (value) =>
  Math.abs(value) >= 1000
    ? `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`
    : String(value)
