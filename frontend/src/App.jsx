import { Navigate, Route, Routes } from "react-router-dom"
import Landing from "./pages/Landing"
import Login from "./pages/Login"
import Register from "./pages/Register"
import AuthCallback from "./pages/AuthCallback"
import ProtectedRoute from "./components/ProtectedRoute"
import DashboardProvider from "./context/DashboardProvider"
import AppShell from "./components/shell/AppShell"
import Overview from "./pages/dashboard/Overview"
import Analytics from "./pages/dashboard/Analytics"
import Contributions from "./pages/dashboard/Contributions"
import Repositories from "./pages/dashboard/Repositories"
import GithubPage from "./pages/dashboard/GithubPage"
import LeetcodePage from "./pages/dashboard/LeetcodePage"
import CodeforcesPage from "./pages/dashboard/CodeforcesPage"
import Settings from "./pages/dashboard/Settings"

// The same page tree serves the signed-in dashboard and the public demo.
const dashboardPages = (
  <>
    <Route index element={<Overview />} />
    <Route path="analytics" element={<Analytics />} />
    <Route path="contributions" element={<Contributions />} />
    <Route path="repositories" element={<Repositories />} />
    <Route path="github" element={<GithubPage />} />
    <Route path="leetcode" element={<LeetcodePage />} />
    <Route path="codeforces" element={<CodeforcesPage />} />
    <Route path="settings" element={<Settings />} />
  </>
)

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/auth/callback" element={<AuthCallback />} />

      {/* Public: the real dashboard on sample data, no session or API calls. */}
      <Route
        path="/demo"
        element={
          <DashboardProvider demo>
            <AppShell />
          </DashboardProvider>
        }
      >
        {dashboardPages}
      </Route>

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardProvider>
              <AppShell />
            </DashboardProvider>
          </ProtectedRoute>
        }
      >
        {dashboardPages}
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
