const router = require("express").Router();
const rateLimit = require("express-rate-limit");
const c = require("../controllers/auth");
const env = require("../config/env");
const { requireAuth } = require("../middleware/auth");

// slows down password guessing (SRS 5.3)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: env.loginMaxAttempts, skipSuccessfulRequests: true,
  standardHeaders: true, legacyHeaders: false, message: { error: "Too many login attempts. Please try again later" },
});
router.post("/register", c.register);
router.post("/login", loginLimiter, c.login);
router.post("/logout", requireAuth, c.logout);
router.get("/me", requireAuth, c.me);
module.exports = router;
