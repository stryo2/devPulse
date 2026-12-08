const numberFormat = new Intl.NumberFormat()
const compactFormat = new Intl.NumberFormat(undefined, {
  notation: "compact",
  maximumFractionDigits: 1
})

/** Thousands-separated, or "—" for missing values (never a fake 0). */
export const formatNumber = (value) =>
  value === null || value === undefined || Number.isNaN(value)
    ? "—"
    : numberFormat.format(value)

/** Compact above 10k (12.4K). Ratings and ranks should use formatNumber. */
export const formatCompact = (value) => {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—"
  }

  return Math.abs(value) >= 10000 ? compactFormat.format(value) : numberFormat.format(value)
}

export const formatSigned = (value) => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "—"
  }

  if (value === 0) {
    return "±0"
  }

  return `${value > 0 ? "+" : "−"}${numberFormat.format(Math.abs(value))}`
}

export const pluralize = (count, singular, plural = `${singular}s`) =>
  `${formatNumber(count)} ${count === 1 ? singular : plural}`

const RELATIVE = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" })

const UNITS = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60]
]

/** "3 minutes ago", "yesterday", "just now". */
export const formatRelative = (input, now = Date.now()) => {
  if (!input) {
    return null
  }

  const then = new Date(input).getTime()

  if (Number.isNaN(then)) {
    return null
  }

  const seconds = Math.round((then - now) / 1000)

  if (Math.abs(seconds) < 45) {
    return "just now"
  }

  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) {
      return RELATIVE.format(Math.round(seconds / size), unit)
    }
  }

  return RELATIVE.format(Math.round(seconds / 60), "minute")
}

export const formatDateTime = (input) =>
  new Date(input).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  })

export const formatDate = (input) =>
  new Date(input).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  })

export const greetingFor = (date = new Date()) => {
  const hour = date.getHours()

  if (hour < 5) return "Working late"
  if (hour < 12) return "Good morning"
  if (hour < 18) return "Good afternoon"
  return "Good evening"
}

/** Display name: GitHub login first, else the email's local part. */
export const displayNameFor = (me) => {
  if (!me) {
    return null
  }

  if (me.githubUsername) {
    return me.githubUsername
  }

  if (me.email) {
    return me.email.split("@")[0]
  }

  return null
}

export const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : value
