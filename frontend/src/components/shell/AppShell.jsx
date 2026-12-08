import { useEffect, useState } from "react"
import { Outlet, useLocation } from "react-router-dom"
import Sidebar from "./Sidebar"
import TopBar from "./TopBar"
import Toaster from "./Toaster"

const TITLES = {
  "": "Overview",
  analytics: "Analytics",
  contributions: "Contributions",
  repositories: "Repositories",
  github: "GitHub",
  leetcode: "LeetCode",
  codeforces: "Codeforces",
  settings: "Settings"
}

// Pages whose data doesn't depend on the date range.
const NO_RANGE = new Set(["settings", "contributions"])

function AppShell() {
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const segment = location.pathname.split("/")[2] ?? ""
  const title = TITLES[segment] ?? "Overview"

  useEffect(() => {
    document.title = `${title} · DevPulse`
  }, [title])

  // Escape closes the mobile drawer.
  useEffect(() => {
    if (!menuOpen) return undefined
    const onKey = (event) => event.key === "Escape" && setMenuOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [menuOpen])

  return (
    <div className="shell">
      <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
      {menuOpen ? (
        <div className="shell__scrim" onClick={() => setMenuOpen(false)} aria-hidden="true" />
      ) : null}

      <div className="shell__main">
        <TopBar
          title={title}
          showRange={!NO_RANGE.has(segment)}
          onOpenMenu={() => setMenuOpen(true)}
        />
        <main className="shell__content" id="main">
          <Outlet />
        </main>
      </div>

      <Toaster />
    </div>
  )
}

export default AppShell
