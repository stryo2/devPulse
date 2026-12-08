import { Link } from "react-router-dom"
import Logo from "../shell/Logo"
import ProductPreview from "./ProductPreview"

function AuthLayout({ children }) {
  return (
    <div className="auth">
      <div className="auth__panel">
        <header className="auth__top">
          <Link to="/" className="auth__logo" aria-label="DevPulse home">
            <Logo />
          </Link>
          <Link to="/demo" className="card-link">
            View live demo
          </Link>
        </header>

        <main className="auth__form-wrap">{children}</main>

        <footer className="auth__foot">
          <span>© {new Date().getFullYear()} DevPulse</span>
          <span>GitHub · LeetCode · Codeforces</span>
        </footer>
      </div>

      <aside className="auth__showcase" aria-label="Product preview">
        <div className="auth__showcase-copy">
          <p className="auth__showcase-eyebrow">Developer analytics</p>
          <h2>Every commit, solve and contest. One timeline.</h2>
          <p>
            DevPulse syncs GitHub, LeetCode and Codeforces in the background and turns it
            into a dashboard you&apos;ll actually check.
          </p>
        </div>
        <ProductPreview />
        <p className="auth__showcase-caption">Preview rendered with sample data</p>
      </aside>
    </div>
  )
}

export default AuthLayout
