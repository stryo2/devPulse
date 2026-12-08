import { fetchPlatformDetails } from "../api/platforms"
import { buildDemoPlatformDetails } from "../lib/demo"
import { useDashboard } from "../context/dashboard"
import { useResource } from "./useResource"

/**
 * Per-platform details for the current range (or an explicit `days`).
 * Skips the request entirely when the platform isn't connected.
 */
export const usePlatformDetails = (platform, { days: daysOverride, enabled = true } = {}) => {
  const { demo, days: rangeDays, refreshKey, isConnected } = useDashboard()
  const days = daysOverride ?? rangeDays
  const active = enabled && isConnected(platform)

  return useResource(
    active ? `platform:${platform}:${demo ? "demo" : "live"}:${days}:${refreshKey}` : null,
    (signal) =>
      demo
        ? Promise.resolve(buildDemoPlatformDetails(platform, days))
        : fetchPlatformDetails(platform, days, { signal }),
    { errorMessage: `Failed to load ${platform} data` }
  )
}
