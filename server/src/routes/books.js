const router = require("express").Router();
const c = require("../controllers/books");
const { requireUser } = require("../middleware/auth");
const { parseImage } = require("../middleware/upload");

router.use(requireUser);
router.get("/categories", c.categories); // fixed paths first, then /:id
router.get("/mine", c.mine);
router.get("/", c.list);
router.get("/:id", c.detail);
router.post("/", parseImage, c.create);
router.put("/:id", parseImage, c.update);
router.delete("/:id", c.remove);
module.exports = router;
