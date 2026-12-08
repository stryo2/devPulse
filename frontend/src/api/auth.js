import http, { API_BASE_URL } from "./http"

export const login = async (email, password) => {
  const response = await http.post("/auth/login", { email, password })
  return response.data.token
}

export const register = async (email, password) => {
  const response = await http.post("/auth/register", { email, password })
  return response.data.token
}

/** GET /auth/me → { id, email?, githubUsername? } */
export const fetchMe = async ({ signal } = {}) => {
  const response = await http.get("/auth/me", { signal })
  return response.data.user
}

/** Full-page navigation target for "Continue with GitHub". */
export const githubSignInUrl = `${API_BASE_URL}/auth/github`
