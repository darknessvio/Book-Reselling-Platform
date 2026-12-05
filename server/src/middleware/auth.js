// Signed login tokens (REQ-7, REQ-9, REQ-10, REQ-11). Role comes from the table that stores the account.
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const env = require("../config/env");
const { HttpError } = require("../utils/httpError");

// Tokens ended by Logout (jti -> expiry seconds). Kept in memory: a server restart clears it,
// but tokens still expire by themselves after JWT_EXPIRES_IN (2 hours by default).
const ended = new Map();
setInterval(() => {
  const now = Date.now() / 1000;
  for (const [jti, exp] of ended) if (exp < now) ended.delete(jti);
}, 10 * 60 * 1000).unref();

function signToken({ id, name, role }) {
  return jwt.sign({ id, name, role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn, jwtid: crypto.randomUUID() });
}
function requireAuth(req, res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return next(new HttpError(401, "Login required"));
  try {
    const p = jwt.verify(token, env.jwtSecret);
    if (ended.has(p.jti)) return next(new HttpError(401, "Session ended. Please log in again"));
    req.user = { id: p.id, name: p.name, role: p.role, jti: p.jti, exp: p.exp };
    next();
  } catch {
    next(new HttpError(401, "Invalid or expired token. Please log in again"));
  }
}
const needRole = (role, msg) => (req, res, next) =>
  req.user.role === role ? next() : next(new HttpError(403, msg));
// Users: browse, buy, sell (BR-1). Admin: monitoring only (BR-6).
const requireUser = [requireAuth, needRole("user", "This action is only available to users")];
const requireAdmin = [requireAuth, needRole("admin", "Admin only")];
const endSession = (user) => ended.set(user.jti, user.exp);
module.exports = { signToken, requireAuth, requireUser, requireAdmin, endSession };
