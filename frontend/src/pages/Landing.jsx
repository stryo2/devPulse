import { useEffect } from "react"
import { Link, Navigate } from "react-router-dom"
import Icon from "../components/ui/Icon"
import PlatformIcon from "../components/ui/PlatformIcon"
import Logo from "../components/shell/Logo"
import ProductPreview from "../components/auth/ProductPreview"
import { hasValidSession } from "../lib/session"

const PLATFORMS = [
  {
    key: "github",
    name: "GitHub",
    how: "OAuth",
    points: ["Pushes, pull requests, issues and stars", "Per-repository activity", "Language distribution"]
  },
  {
    key: "leetcode",
    name: "LeetCode",
    how: "Username",
    points: ["Solved totals by difficulty", "Submission calendar", "Recently accepted problems"]
  },
  {
    key: "codeforces",
    name: "Codeforces",
    how: "Handle",
    points: ["Rating progression and rank", "Contest history with deltas", "Solved problems by rating and tag"]
  }
]

const STEPS = [
  ["Sign in", "Continue with GitHub, or use an email and password."],
  ["Connect platforms", "Add your LeetCode username and Codeforces handle."],
  ["Watch it fill in", "DevPulse syncs in the background and keeps the history."]
]

function Landing() {
  useEffect(() => {
    document.title = "DevPulse · Developer activity analytics"
  }, [])

  // A signed-in visitor wants their dashboard, not the pitch.
  if (hasValidSession()) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="landing">
      <header className="landing__nav">
        <Link to="/" aria-label="DevPulse home">
          <Logo />
        </Link>
        <nav className="landing__nav-actions" aria-label="Account">
          <Link to="/demo" className="btn btn--ghost">
            Demo
          </Link>
          <Link to="/login" className="btn btn--ghost">
            Log in
          </Link>
          <Link to="/register" className="btn btn--primary">
            Sign up
          </Link>
        </nav>
      </header>

      <main>
        <section className="landing__hero">
          <p className="landing__eyebrow">
            <PlatformIcon platform="github" size={13} />
            <PlatformIcon platform="leetcode" size={13} />
            <PlatformIcon platform="codeforces" size={13} />
            GitHub · LeetCode · Codeforces
          </p>

          <h1 className="landing__title">Your coding activity, in one place.</h1>

          <p className="landing__lede">
            Commits on GitHub, problems on LeetCode, contests on Codeforces. DevPulse
            syncs them, keeps the history, and shows you how you&apos;re actually doing.
          </p>

          <div className="landing__ctas">
            <Link to="/register" className="btn btn--primary btn--lg">
              Get started free
              <Icon name="arrowRight" />
            </Link>
            <Link to="/demo" className="btn btn--lg">
              Explore the live demo
            </Link>
          </div>
        </section>

        <section className="landing__preview" aria-label="Dashboard preview">
          <ProductPreview />
        </section>

        <section className="landing__section">
          <h2 className="landing__section-title">What it tracks</h2>
          <div className="landing__grid">
            {PLATFORMS.map((platform) => (
              <article className="card landing__card" key={platform.key}>
                <div className="landing__card-head">
                  <span className="connection__icon">
                    <PlatformIcon platform={platform.key} size={18} />
                  </span>
                  <div>
                    <h3>{platform.name}</h3>
                    <span className="landing__card-how">Connect with {platform.how.toLowerCase()}</span>
                  </div>
                </div>
                <ul className="landing__points">
                  {platform.points.map((point) => (
                    <li key={point}>
                      <Icon name="check" size={14} />
                      {point}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="landing__section">
          <h2 className="landing__section-title">How it works</h2>
          <ol className="landing__steps">
            {STEPS.map(([title, body], index) => (
              <li key={title}>
                <span className="landing__step-num">0{index + 1}</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="landing__closing">
          <h2>See it with your own numbers.</h2>
          <p>Connect your accounts and your dashboard fills in after the first sync.</p>
          <div className="landing__ctas">
            <Link to="/register" className="btn btn--primary btn--lg">
              Create a free account
            </Link>
            <Link to="/demo" className="btn btn--lg">
              Try the demo first
            </Link>
          </div>
        </section>
      </main>

      <footer className="landing__footer">
        <Logo size={18} />
        <span>Open source · MIT licensed</span>
      </footer>
    </div>
  )
}

export default Landing
