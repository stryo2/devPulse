import http from "./http"

/** POST /sync/trigger → enqueues a sync job; returns its id. */
export const triggerSync = async () => {
  const response = await http.post("/sync/trigger", {})
  return response.data.jobId ?? null
}

/** GET /sync/status?jobId= → { job: { id, state } | null, platforms: [...] } */
export const fetchSyncStatus = async (jobId, { signal } = {}) => {
  const response = await http.get("/sync/status", {
    params: jobId ? { jobId } : {},
    signal
  })
  return response.data.data
}
