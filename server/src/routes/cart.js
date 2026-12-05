const router = require("express").Router();
const c = require("../controllers/cart");
const { requireUser } = require("../middleware/auth");
router.use(requireUser);
router.get("/", c.get);
router.post("/", c.add);
router.delete("/:book_id", c.remove);
module.exports = router;
