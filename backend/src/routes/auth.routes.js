import express from "express"
import { register } from "../controllers/auth.controller.js"
import { login } from "../controllers/auth.controller.js"
import authenticate from "../middleware/auth.middleware.js"
import { me, githubLogin } from "../controllers/auth.controller.js"

const router = express.Router()

router.post("/register", register)
router.post("/login", login)
router.get("/me", authenticate, me)

// Public: the browser navigates here to start "Sign in with GitHub".
router.get("/github", githubLogin)

export default router