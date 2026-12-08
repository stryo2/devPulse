import http from "./http"

/** GET /activity?limit= → [{ id, date, platform, type, count, title?, repo? }], newest first. */
export const fetchActivity = async (limit = 50, { signal } = {}) => {
  const response = await http.get("/activity", { params: { limit }, signal })
  return response.data.data
}
