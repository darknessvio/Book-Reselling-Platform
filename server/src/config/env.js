require("dotenv").config();
const e = process.env;
const isProd = e.NODE_ENV === "production";
if (isProd && (!e.JWT_SECRET || !e.PAYMENT_WEBHOOK_SECRET)) {
  throw new Error("JWT_SECRET and PAYMENT_WEBHOOK_SECRET must be set in production");
}
const path = require("path");
module.exports = {
  port: Number(e.PORT) || 5000,
  db: {
    host: e.DB_HOST || "localhost",
    port: Number(e.DB_PORT) || 3306,
    user: e.DB_USER || "root",
    password: e.DB_PASSWORD || "",
    database: e.DB_NAME || "bookstore",
  },
  jwtSecret: e.JWT_SECRET || "dev-only-secret-change-me",
  jwtExpiresIn: e.JWT_EXPIRES_IN || "2h",
  frontendUrl: (e.FRONTEND_URL || "http://localhost:5173,http://localhost:5174").split(",").map((s) => s.trim()),
  publicApiUrl: (e.PUBLIC_API_URL || `http://localhost:${Number(e.PORT) || 5000}`).replace(/\/$/, ""),
  paymentProvider: e.PAYMENT_PROVIDER || "mock",
  webhookSecret: e.PAYMENT_WEBHOOK_SECRET || "dev-only-webhook-secret",
  pendingMinutes: Number(e.PENDING_PAYMENT_MINUTES) || 30,
  loginMaxAttempts: Number(e.LOGIN_MAX_ATTEMPTS) || 30,
  uploadDir: path.join(__dirname, "..", "..", "uploads"),
  currency: "EGP",
  // SRS data dictionary (Tables B.7, B.9): payment_method accepts only COD and SIMULATED.
  // Online payments through the gateway are stored with the value below.
  ONLINE_METHOD: "SIMULATED",
};
