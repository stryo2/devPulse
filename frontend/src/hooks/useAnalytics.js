import { fetchSummary } from "../api/analytics"
import { fetchDemoSummary } from "../lib/demo"
import { useResource } from "./useResource"

/**
 * The analytics summary for a trailing window. `demo` swaps the API for local
 * sample data with the identical shape.
 */
export const useAnalytics = (days, refreshKey = 0, { demo = false, enabled = true } = {}) =>
  useResource(
    enabled ? `summary:${demo ? "demo" : "live"}:${days}:${refreshKey}` : null,
    (signal) => (demo ? fetchDemoSummary(days) : fetchSummary(days, { signal })),
    { errorMessage: "Failed to load analytics" }
  )
