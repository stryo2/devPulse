/** The date ranges the whole dashboard filters by. Backend accepts 1–365 days. */
export const RANGES = [
  { value: "7d", days: 7, label: "7D", long: "Last 7 days" },
  { value: "30d", days: 30, label: "30D", long: "Last 30 days" },
  { value: "90d", days: 90, label: "90D", long: "Last 90 days" },
  { value: "1y", days: 365, label: "1Y", long: "Last 12 months" }
]

export const DEFAULT_RANGE = "30d"

/** Parses `?range=` into a known range; anything unknown falls back to 30d. */
export const parseRange = (value) =>
  RANGES.find((range) => range.value === value) ??
  RANGES.find((range) => range.value === DEFAULT_RANGE)

export const rangeForDays = (days) =>
  RANGES.find((range) => range.days === days) ?? parseRange(DEFAULT_RANGE)
