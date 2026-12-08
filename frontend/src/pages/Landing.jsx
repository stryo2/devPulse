import { Link, Navigate } from "react-router-dom"
import ThemeToggle from "../components/ThemeToggle"
import StatTile from "../components/analytics/StatTile"
import ContributionHeatmap from "../components/analytics/ContributionHeatmap"
import { buildDemoSummary } from "../lib/demo"
import { splitSolved } from "../lib/leetcode"
import { hasValidSession } from "../lib/session"
import "../styles/dashboard.css"
import "../styles/landing.css"

// Built once at import: the preview is sample data, not the visitor's.
const PREVIEW_DAYS = 182
const preview = buildDemoSummary(PREVIEW_DAYS)
const previewSolved = splitSolved(preview.leetcode.current)

const PLATFORMS = [
  {
    key: "github",
    name: "GitHub",
    how: "Connected with OAuth",
    body: "Pushes, pull requests, issues and stars, counted per day and per repository."
  },
  {
    key: "leetcode",
    name: "LeetCode",
    how: "Just your username",
    body: "Solved totals split by Easy, Medium and Hard, and how many you added this month."
  },
  {
    key: "codeforces",
    name: "Codeforces",
    how: "Just your handle",
    body: "Current rating, peak rating and rank, and how your rating moved over the range."
  }
]

const STEPS = [
  ["Create an account", "Email and password. Nothing else is needed to start."],
  ["Connect your platforms", "Authorise GitHub, then add your LeetCode and Codeforces names."],
  ["Read your dashboard", "DevPulse syncs in the background and keeps a history you can look back on."]
]

function Landing() {
  // A signed-in visitor wants their dashboard, not the pitch.
  if (hasValidSession()) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="landing">

      <header className="landing__nav">
        <Link to="/" className="landing__brand">
          <span className="landing__mark" aria-hidden="true" />
          DevPulse
        </Link>

        <nav className="landing__nav-actions" aria-label="Account">
          <ThemeToggle />
          <Link to="/login" className="btn btn--ghost">Log in</Link>
          <Link to="/register" className="btn btn--primary">Sign up</Link>
        </nav>
      </header>

      <main>

        <section className="landing__hero">
          <p className="landing__eyebrow">
            <span className="dot dot--github" aria-hidden="true" />
            <span className="dot dot--leetcode" aria-hidden="true" />
            <span className="dot dot--codeforces" aria-hidden="true" />
            GitHub · LeetCode · Codeforces
          </p>

          <h1 className="landing__title">
            All your coding activity, in one dashboard.
          </h1>

          <p className="landing__lede">
            Your commits live on GitHub, your problem solving on LeetCode, your
            contest results on Codeforces. DevPulse pulls them together, keeps
            the history, and shows you how you&apos;re actually doing.
          </p>

          <div className="landing__ctas">
            <Link to="/demo" className="btn btn--primary btn--lg">
              Try the live demo
            </Link>
            <Link to="/register" className="btn btn--lg">
              Create a free account
            </Link>
          </div>
          <p className="landing__fine">The demo uses sample data. No sign-up needed.</p>
        </section>

        <section className="landing__preview" aria-label="Dashboard preview">
          <div className="landing__window">
            <div className="landing__window-bar" aria-hidden="true">
              <span /><span /><span />
              <span className="landing__window-title">DevPulse — Dashboard</span>
            </div>

            <div className="landing__window-body">
              <div className="kpi-grid">
                <StatTile
                  label="GitHub"
                  accent="var(--viz-github)"
                  value={preview.github.totalEvents}
                  meta="events in the last 6 months"
                />
                <StatTile
                  label="LeetCode"
                  accent="var(--viz-leetcode)"
                  value={previewSolved.total}
                  meta="problems solved"
                />
                <StatTile
                  label="Codeforces"
                  accent="var(--viz-codeforces)"
                  value={preview.codeforces.current.rating}
                  exact
                  meta={`${preview.codeforces.current.rank} · peak ${preview.codeforces.current.maxRating}`}
                />
              </div>

              <section className="card stack-sm">
                <div className="card__head">
                  <div>
                    <h3 className="card__title">Contribution calendar</h3>
                    <div className="card__subtitle">
                      {preview.github.totalEvents} events over 6 months
                    </div>
                  </div>
                  <Link to="/demo" className="btn btn--ghost btn--sm">
                    Open demo →
                  </Link>
                </div>
                <ContributionHeatmap daily={preview.github.daily} />
              </section>
            </div>
          </div>
        </section>

        <section className="landing__section">
          <h2 className="landing__section-title">What it tracks</h2>

          <div className="landing__grid">
            {PLATFORMS.map((platform) => (
              <article className="card" key={platform.key}>
                <div className="connect-card__head">
                  <span className={`stat__dot dot--${platform.key}`} aria-hidden="true" />
                  <h3 className="card__title">{platform.name}</h3>
                </div>
                <div className="card__subtitle">{platform.how}</div>
                <p className="landing__card-body">{platform.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing__section">
          <h2 className="landing__section-title">How it works</h2>

          <ol className="landing__steps">
            {STEPS.map(([title, body], index) => (
              <li key={title}>
                <span className="landing__step-num">{index + 1}</span>
                <div>
                  <h3 className="landing__step-title">{title}</h3>
                  <p>{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="landing__closing">
          <h2>See it with real numbers.</h2>
          <p>Connect your accounts and your dashboard fills in after the first sync.</p>
          <div className="landing__ctas">
            <Link to="/register" className="btn btn--primary btn--lg">
              Create a free account
            </Link>
            <Link to="/demo" className="btn btn--lg">Try the demo first</Link>
          </div>
        </section>

      </main>

      <footer className="landing__footer">
        <span>DevPulse</span>
        <span>Open source · MIT licensed</span>
      </footer>
    </div>
  )
}

export default Landing
