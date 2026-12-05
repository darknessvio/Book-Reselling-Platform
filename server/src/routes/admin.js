const router = require("express").Router();
const c = require("../controllers/admin");
const books = require("../controllers/books");
const { requireAdmin } = require("../middleware/auth");

router.use(requireAdmin);
const readOnly = (what) => (req, res) =>
  res.status(405).set("Allow", "GET").json({ error: `${what} are read-only` });
router.get("/dashboard", c.dashboard);
router.get("/books", c.books);
router.delete("/books/:id", books.removeAsAdmin); // REQ-46 (same rules as a seller's delete)
router.get("/users", c.users);
router.all("/users", readOnly("Users"));
router.get("/transactions", c.transactions);
router.all("/transactions", readOnly("Transactions")); // REQ-49: no edit, no delete
module.exports = router;
