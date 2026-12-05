const app = require("./src/app");
const env = require("./src/config/env");
const db = require("./src/config/db");
const { expirePendingOrders } = require("./src/services/orderService");

(async () => {
  try {
    await db.query("SELECT 1");
  } catch (e) {
    console.error("Cannot connect to the database:", e.message, "\nCheck server/.env and run: npm run db:init");
    process.exit(1);
  }
  app.listen(env.port, () => console.log(`Bookstore API running on port ${env.port}`));
  expirePendingOrders().catch(() => {});
  setInterval(() => expirePendingOrders().catch((e) => console.error("expire:", e.message)), 5 * 60 * 1000).unref();
})();
