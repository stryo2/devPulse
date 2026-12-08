import bcrypt from "bcrypt"
import prisma from "../lib/prisma.js"
import jwt from "jsonwebtoken"

export const registerUser = async (email, password) => {
  try {
    if (!email || !password) {
      throw new Error("Email and password are required")
    }

    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      // Mirrors Prisma's unique-violation code so the controller can map both
      // this and a race-lost insert to the same response.
      const error = new Error("Email already exists")
      error.code = "P2002"
      throw error
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword
      }
    })

    const token = generateToken(user.id)

    console.log("User registered successfully:", user.id)

    return {
      user: {
        id: user.id,
        email: user.email
      },
      token
    }
  } catch (error) {
    console.error("Registration error:", error.message)
    throw error
  }
}

export const generateToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET not configured")
  }

  const token = jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  )

  return token
}

export const loginUser = async (email, password) => {
  try {
    if (!email || !password) {
      throw new Error("Email and password are required")
    }

    const user = await prisma.user.findUnique({
      where: { email }
    })

    // Same message for unknown email, wrong password and a passwordless
    // (GitHub sign-in) account, so the response can't be used to enumerate
    // registered addresses or how they sign in.
    if (!user || !user.password) {
      throw new Error("Invalid credentials")
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    )

    if (!isPasswordCorrect) {
      throw new Error("Invalid credentials")
    }

    const token = generateToken(user.id)

    console.log("User logged in successfully:", user.id)

    return {
      token,
      user: {
        id: user.id,
        email: user.email
      }
    }
  } catch (error) {
    console.error("Login error:", error.message)
    throw error
  }
}

export const getCurrentUser = async (userId) => {
  if (!userId) {
    return null
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      connectedPlatforms: {
        where: { platform: "github" },
        select: { username: true }
      }
    }
  })

  if (!user) {
    return null
  }

  return {
    id: user.id,
    email: user.email,
    githubUsername: user.connectedPlatforms[0]?.username ?? null
  }
}

const loginError = (code) => {
  const error = new Error(code)
  error.loginCode = code
  return error
}

/**
 * Resolves a GitHub identity to a DevPulse user for sign-in.
 *
 * An existing GitHub connection wins. Otherwise a new passwordless account is
 * created from the primary verified email — but never merged into an existing
 * account with that email, since GitHub has not proven ownership of it to us.
 * Throws an error whose `loginCode` is the frontend's `?error=` value.
 */
export const signInWithGithub = async ({ githubUser, email, encryptedToken }) => {
  const platformUserId = githubUser.id.toString()

  const existing = await prisma.connectedPlatform.findFirst({
    where: { platform: "github", platformUserId },
    orderBy: { createdAt: "asc" }
  })

  if (existing) {
    // Fresh token and login, in case the old token was revoked or renamed.
    await prisma.connectedPlatform.update({
      where: { id: existing.id },
      data: {
        username: githubUser.login,
        accessToken: encryptedToken
      }
    })

    return { token: generateToken(existing.userId), userId: existing.userId, created: false }
  }

  if (!email) {
    throw loginError("github_failed")
  }

  const emailTaken = await prisma.user.findUnique({ where: { email } })

  if (emailTaken) {
    throw loginError("email_exists")
  }

  try {
    const user = await prisma.user.create({
      data: {
        email,
        password: null,
        connectedPlatforms: {
          create: {
            platform: "github",
            platformUserId,
            username: githubUser.login,
            accessToken: encryptedToken
          }
        }
      }
    })

    return { token: generateToken(user.id), userId: user.id, created: true }
  } catch (error) {
    // Lost a race with a registration for the same email.
    if (error.code === "P2002") {
      throw loginError("email_exists")
    }

    throw error
  }
}
