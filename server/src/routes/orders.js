const router = require("express").Router();
const c = require("../controllers/orders");
const { requireUser } = require("../middleware/auth");
router.use(requireUser);
router.get("/checkout/summary", c.summary);
router.post("/checkout", c.checkout);
router.get("/sales", c.sales); // before /:id
router.get("/", c.list);
router.get("/:id", c.detail);
module.exports = router;
