import { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import Icon from "../ui/Icon"
import PlatformIcon from "../ui/PlatformIcon"
import { Alert } from "../ui/StateViews"
import { githubSignInUrl, login, register } from "../../api/auth"
import { clearToken, setToken } from "../../lib/session"

const OAUTH_ERRORS = {
  email_exists:
    "An account with this email already exists. Sign in with your password, then connect GitHub from Settings.",
  github_denied: "GitHub sign-in was cancelled.",
  github_failed: "GitHub sign-in didn't complete. Please try again."
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Shared sign-in / sign-up form. `mode` is "login" or "register". */
function AuthForm({ mode }) {
  const isLogin = mode === "login"
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [redirecting, setRedirecting] = useState(false)
  const [error, setError] = useState(OAUTH_ERRORS[searchParams.get("error")] ?? "")
  const [fieldErrors, setFieldErrors] = useState({})

  const validate = () => {
    const errors = {}
    if (!EMAIL_PATTERN.test(email.trim())) errors.email = "Enter a valid email address"
    if (!password) errors.password = "Enter your password"
    else if (!isLogin && password.length < 6) errors.password = "Use at least 6 characters"
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError("")

    if (!validate()) {
      return
    }

    setLoading(true)

    try {
      // Drop any previous session first so a failure can't leave it in place.
      clearToken()
      const token = await (isLogin ? login : register)(email.trim(), password)
      setToken(token)
      navigate(isLogin ? "/dashboard" : "/dashboard/settings", { replace: true })
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          (requestError.response ? (isLogin ? "Sign in failed" : "Sign up failed") : "Can't reach the server. Check your connection.")
      )
    } finally {
      setLoading(false)
    }
  }

  const continueWithGithub = () => {
    setRedirecting(true)
    clearToken()
    window.location.href = githubSignInUrl
  }

  return (
    <div className="auth-form">
      <div className="auth-form__head">
        <h1>{isLogin ? "Welcome back" : "Create your account"}</h1>
        <p>
          {isLogin
            ? "Sign in to see your latest activity."
            : "Free forever. Connect your platforms in under a minute."}
        </p>
      </div>

      <button
        type="button"
        className="btn btn--light btn--lg btn--block"
        onClick={continueWithGithub}
        disabled={redirecting}
      >
        {redirecting ? <span className="btn__spinner" /> : <PlatformIcon platform="github" mono size={17} />}
        Continue with GitHub
      </button>

      <div className="divider-or">or {isLogin ? "sign in" : "sign up"} with email</div>

      {error ? <Alert>{error}</Alert> : null}

      <form className="auth-form__fields" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label className="field__label" htmlFor={`${mode}-email`}>
            Email
          </label>
          <input
            id={`${mode}-email`}
            className="input input--lg"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? `${mode}-email-error` : undefined}
            autoFocus
          />
          {fieldErrors.email ? (
            <span className="field__error" id={`${mode}-email-error`}>
              {fieldErrors.email}
            </span>
          ) : null}
        </div>

        <div className="field">
          <div className="field__row">
            <label className="field__label" htmlFor={`${mode}-password`}>
              Password
            </label>
            {!isLogin ? <span className="field__hint">6+ characters</span> : null}
          </div>
          <div className="input-affix">
            <input
              id={`${mode}-password`}
              className="input input--lg"
              type={showPassword ? "text" : "password"}
              autoComplete={isLogin ? "current-password" : "new-password"}
              placeholder={isLogin ? "Your password" : "Create a password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? `${mode}-password-error` : undefined}
            />
            <button
              type="button"
              className="input-affix__btn"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              <Icon name={showPassword ? "eyeOff" : "eye"} />
            </button>
          </div>
          {fieldErrors.password ? (
            <span className="field__error" id={`${mode}-password-error`}>
              {fieldErrors.password}
            </span>
          ) : null}
        </div>

        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={loading}>
          {loading ? <span className="btn__spinner" /> : null}
          {loading
            ? isLogin
              ? "Signing in…"
              : "Creating account…"
            : isLogin
              ? "Sign in"
              : "Create account"}
        </button>
      </form>

      <p className="auth-form__switch">
        {isLogin ? "New to DevPulse? " : "Already have an account? "}
        <Link to={isLogin ? "/register" : "/login"}>{isLogin ? "Create an account" : "Sign in"}</Link>
      </p>
    </div>
  )
}

export default AuthForm
