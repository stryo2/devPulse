import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import Logo from "../components/shell/Logo"
import { isTokenValid, setToken } from "../lib/session"

// Read once, at module evaluation per visit, before anything can rewrite the URL.
const readFragmentToken = () => new URLSearchParams(window.location.hash.slice(1)).get("token")

/**
 * Landing point for GitHub sign-in: the API redirects here with the session
 * token in the URL fragment (never sent to a server or in a Referer).
 */
function AuthCallback() {
  const navigate = useNavigate()
  const [failed] = useState(() => !isTokenValid(readFragmentToken()))

  useEffect(() => {
    const token = readFragmentToken()

    // Drop the token from the address bar and history either way.
    window.history.replaceState(null, "", window.location.pathname)

    if (isTokenValid(token)) {
      setToken(token)
      navigate("/dashboard", { replace: true })
    }
  }, [navigate])

  return (
    <div className="callback">
      <Logo />
      {failed ? (
        <>
          <p>That sign-in link is invalid or has expired.</p>
          <Link to="/login" className="btn btn--primary">
            Back to sign in
          </Link>
        </>
      ) : (
        <p>
          <span className="btn__spinner" /> Signing you in…
        </p>
      )}
    </div>
  )
}

export default AuthCallback
