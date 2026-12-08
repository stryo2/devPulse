import { useMemo } from "react"
import { useDashboard } from "../context/dashboard"
import { useAnalytics } from "./useAnalytics"
import { usePlatformDetails } from "./usePlatformDetails"
import { mergeDailySeries } from "../lib/derive"

/**
 * Twelve months of daily activity across platforms that report dated
 * activity: GitHub events and LeetCode submissions. Codeforces has no daily
 * series (only contests), so it isn't part of the calendar.
 */
export const useYearActivity = () => {
  const { demo, days, summary, refreshKey, isConnected } = useDashboard()

  // Reuse the range summary when the range already is a year.
  const own = useAnalytics(365, refreshKey, { demo, enabled: days !== 365 })
  const year = days === 365 ? summary : own
  const leetcode = usePlatformDetails("leetcode", { days: 365 })

  const githubDaily = isConnected("github") ? year.data?.github?.daily ?? null : null
  const leetcodeDaily = leetcode.data?.details?.calendar ?? null

  const merged = useMemo(
    () => mergeDailySeries({ github: githubDaily, leetcode: leetcodeDaily }),
    [githubDaily, leetcodeDaily]
  )

  return {
    ...merged,
    loading: year.isInitialLoad || leetcode.isInitialLoad,
    refreshing: year.isRefreshing || leetcode.isRefreshing,
    error: year.error,
    refetch: () => {
      year.refetch()
      leetcode.refetch()
    }
  }
}
