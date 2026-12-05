const bcrypt = require("bcryptjs");
const db = require("../config/db");
const env = require("../config/env");
const { HttpError, asyncHandler } = require("../utils/httpError");
const { validateRegistration, str } = require("../utils/validators");
const { signToken, endSession } = require("../middleware/auth");

const GENERIC = "Invalid login ID or password"; // REQ-8: never says which one was wrong
const DUMMY_HASH = bcrypt.hashSync("dummy-password-1", 10); // keeps timing equal when the ID does not exist

// POST /api/auth/register  (REQ-1 to REQ-6)
exports.register = asyncHandler(async (req, res) => {
  const { errors, data } = validateRegistration(req.body || {});
  if (Object.keys(errors).length) throw new HttpError(400, "Validation failed", errors);
  const [[emailRow]] = await db.query("SELECT COUNT(*) AS n FROM users WHERE email = ?", [data.email]);
  const [[loginRow]] = await db.query(
    "SELECT (SELECT COUNT(*) FROM users WHERE login_id = ?) + (SELECT COUNT(*) FROM admins WHERE username = ?) AS n",
    [data.login_id, data.login_id]); // a login ID equal to an admin username is rejected (REQ-3, REQ-6)
  const dup = {};
  if (emailRow.n) dup.email = "This e-mail already exists";
  if (loginRow.n) dup.login_id = "This login ID already exists";
  if (Object.keys(dup).length) throw new HttpError(409, "Validation failed", dup);
  const hash = await bcrypt.hash(data.password, 10); // REQ-5: only the hash is stored
  try {
    await db.query("INSERT INTO users (name, email, login_id, password_hash, phone, address) VALUES (?, ?, ?, ?, ?, ?)",
      [data.name, data.email, data.login_id, hash, data.phone, data.address]); // role = User (REQ-6)
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY") throw new HttpError(409, "Validation failed", { login_id: "This login ID or e-mail already exists" });
    throw e;
  }
  res.status(201).json({ message: "Registration successful. Please log in." });
});

// POST /api/auth/login  (REQ-7, REQ-8): looks in admins, then in users
exports.login = asyncHandler(async (req, res) => {
  const login_id = str((req.body || {}).login_id);
  const password = (req.body || {}).password === undefined ? "" : String((req.body || {}).password);
  if (!login_id || !password) {
    const fields = {};
    if (!login_id) fields.login_id = "Login ID is required";
    if (!password) fields.password = "Password is required";
    throw new HttpError(400, "Validation failed", fields);
  }
  let account = null, role = null;
  const [[admin]] = await db.query("SELECT id, username AS name, password_hash FROM admins WHERE username = ?", [login_id]);
  if (admin) { account = admin; role = "admin"; }
  else {
    const [[user]] = await db.query("SELECT id, name, password_hash FROM users WHERE login_id = ?", [login_id]);
    if (user) { account = user; role = "user"; }
  }
  const ok = await bcrypt.compare(password, account ? account.password_hash : DUMMY_HASH);
  if (!account || !ok) throw new HttpError(401, GENERIC);
  const user = { id: account.id, name: account.name, role };
  res.json({ token: signToken(user), user, expires_in: env.jwtExpiresIn });
});

// POST /api/auth/logout  (REQ-11): the token stops working at once
exports.logout = (req, res) => { endSession(req.user); res.json({ message: "Logged out" }); };

// GET /api/auth/me: current account; users also get their profile (used to pre-fill forms)
exports.me = asyncHandler(async (req, res) => {
  if (req.user.role === "admin") return res.json({ id: req.user.id, name: req.user.name, role: "admin" });
  const [[u]] = await db.query("SELECT id, name, login_id, email, phone, address, created_at FROM users WHERE id = ?", [req.user.id]);
  if (!u) throw new HttpError(401, "Account not found");
  res.json({ ...u, role: "user" });
});
