import jwt from "jsonwebtoken"
import {
  registerUser,
  loginUser,
  getCurrentUser,
  signInWithGithub
} from "../services/auth.service.js"
import {
  buildGithubAuthorizeUrl,
  exchangeGithubCodeForToken,
  fetchGithubAuthenticatedUser,
  fetchGithubPrimaryVerifiedEmail,
  githubRedirectUri,
  frontendUrl
} from "../services/platform.service.js"
import { encrypt } from "../utils/crypto.js"
import { loginSchema, registerSchema } from "../validators/auth.validator.js"

export const register = async (req, res) => {
  try {
    registerSchema.parse(req.body)
    const { email, password } = req.body

    const result = await registerUser(email, password)

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      ...result
    })
  } catch (error) {
    console.error("Register endpoint error:", error.message)
    
    if (error.name === "ZodError") {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: error.errors
      })
    }

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Email already exists"
      })
    }

    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

export const login = async (req, res) => {
  try {
    loginSchema.parse(req.body)
    const { email, password } = req.body

    const result = await loginUser(email, password)

    res.status(200).json({
      success: true,
      message: "Login successful",
      ...result
    })
  } catch (error) {
    console.error("Login endpoint error:", error.message)

    if (error.name === "ZodError") {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: error.errors
      })
    }
    
    res.status(401).json({
      success: false,
      message: error.message
    })
  }
}

export const me = async (req, res) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated"
      })
    }

    const user = await getCurrentUser(req.user.id)

    // A valid token for a deleted account is as good as no token.
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found"
      })
    }

    res.status(200).json({
      success: true,
      user
    })
  } catch (error) {
    console.error("Me endpoint error:", error.message)
    
    res.status(500).json({
      success: false,
      message: "Failed to get user info"
    })
  }
}

// Public: starts "Sign in with GitHub". Same OAuth app, scope and callback as
// connect; the `purpose` in the signed state routes the callback.
export const githubLogin = (req, res) => {
  if (!process.env.GITHUB_CLIENT_ID || !process.env.JWT_SECRET) {
    return res.redirect(`${frontendUrl()}/login?error=github_failed`)
  }

  const state = jwt.sign(
    { purpose: "login" },
    process.env.JWT_SECRET,
    { expiresIn: "10m" }
  )

  return res.redirect(302, buildGithubAuthorizeUrl(state))
}

/**
 * Finishes the sign-in branch of /api/platforms/github/callback. Every outcome
 * is a browser redirect to the frontend; the session token travels in the URL
 * fragment so it never reaches server logs or Referer headers.
 */
export const githubLoginCallback = async (req, res) => {
  const fail = (code) => res.redirect(`${frontendUrl()}/login?error=${code}`)

  try {
    const { code, state, error } = req.query

    if (error) {
      return fail(error === "access_denied" ? "github_denied" : "github_failed")
    }

    let decodedState

    try {
      decodedState = jwt.verify(state, process.env.JWT_SECRET)
    } catch {
      return fail("github_failed")
    }

    if (decodedState.purpose !== "login" || typeof code !== "string" || !code) {
      return fail("github_failed")
    }

    const accessToken = await exchangeGithubCodeForToken(code, githubRedirectUri())

    const [githubUser, email] = await Promise.all([
      fetchGithubAuthenticatedUser(accessToken),
      fetchGithubPrimaryVerifiedEmail(accessToken)
    ])

    const { token } = await signInWithGithub({
      githubUser,
      email,
      encryptedToken: JSON.stringify(encrypt(accessToken))
    })

    return res.redirect(`${frontendUrl()}/auth/callback#token=${encodeURIComponent(token)}`)
  } catch (error) {
    if (error.loginCode) {
      return fail(error.loginCode)
    }

    console.error("GitHub login error:", error.message)

    return fail("github_failed")
  }
}
