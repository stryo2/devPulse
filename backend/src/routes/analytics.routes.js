import express from "express"
import authenticate from "../middleware/auth.middleware.js"
import { getSummary, getPlatformDetails } from "../controllers/analytics.controller.js"

const router = express.Router()

router.get("/summary", authenticate, getSummary)
router.get("/platform/:platform", authenticate, getPlatformDetails)

export default router
