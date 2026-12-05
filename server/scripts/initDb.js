// Creates the database and all tables from ../db/schema.sql.   npm run db:init          (first time)
//                                                               npm run db:init -- --reset (DROPS the database first)
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const { db } = require("../src/config/env");

(async () => {
  const conn = await mysql.createConnection({ host: db.host, port: db.port, user: db.user, password: db.password, multipleStatements: true });
  if (process.argv.includes("--reset")) await conn.query(`DROP DATABASE IF EXISTS \`${db.database}\``);
  const sql = fs.readFileSync(path.join(__dirname, "..", "..", "db", "schema.sql"), "utf8")
    .replace(/CREATE DATABASE IF NOT EXISTS bookstore/, `CREATE DATABASE IF NOT EXISTS \`${db.database}\``)
    .replace(/USE bookstore;/, `USE \`${db.database}\`;`);
  try {
    await conn.query(sql);
    console.log(`Database "${db.database}" is ready (8 tables + categories).`);
  } catch (e) {
    console.error(e.code === "ER_TABLE_EXISTS_ERROR" ? 'Tables already exist. Use "npm run db:init -- --reset" to start from scratch (deletes all data).' : e.message);
    process.exitCode = 1;
  }
  await conn.end();
})();
