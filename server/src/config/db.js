const mysql = require("mysql2/promise");
const { db } = require("./env");
const pool = mysql.createPool({
  ...db,
  waitForConnections: true,
  connectionLimit: 10,
  charset: "utf8mb4",
  decimalNumbers: true, // DECIMAL columns (price, total, amount) come back as numbers
  timezone: "Z",
});
// Every connection works in UTC so timestamps are consistent everywhere.
pool.pool.on("connection", (c) => c.query("SET time_zone = '+00:00'"));
module.exports = pool;
