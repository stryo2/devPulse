import { fetchActivity } from "../api/activity"
import { buildDemoActivities } from "../lib/demo"
import { useDashboard } from "../context/dashboard"
import { useResource } from "./useResource"

export const useActivity = (limit = 50) => {
  const { demo, refreshKey } = useDashboard()

  return useResource(
    `activity:${demo ? "demo" : "live"}:${limit}:${refreshKey}`,
    (signal) =>
      demo ? Promise.resolve(buildDemoActivities(limit)) : fetchActivity(limit, { signal }),
    { errorMessage: "Failed to load activity" }
  )
}
