// Admin accounts are created by the developers only (BR-6).   node scripts/createAdmin.js <username> <password>
const bcrypt = require("bcryptjs");
const db = require("../src/config/db");

async function createAdmin(username, password) {
  if (!username || !password || password.length < 8) throw new Error("Username and a password of at least 8 characters are required");
  const [[u]] = await db.query("SELECT id FROM users WHERE login_id = ?", [username]);
  if (u) throw new Error("That name is already used as a user login ID");
  await db.query("INSERT INTO admins (username, password_hash) VALUES (?, ?)", [username, await bcrypt.hash(password, 10)]);
}
module.exports = { createAdmin };
if (require.main === module) {
  const [u, p] = process.argv.slice(2);
  createAdmin(u, p)
    .then(() => console.log(`Admin "${u}" created`))
    .catch((e) => { console.error(e.code === "ER_DUP_ENTRY" ? "That admin already exists" : e.message || "Usage: node scripts/createAdmin.js <username> <password>"); process.exitCode = 1; })
    .finally(() => db.end());
}
