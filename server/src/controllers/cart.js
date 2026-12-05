const db = require("../config/db");
const { HttpError, asyncHandler } = require("../utils/httpError");

// A book can be bought only while it is Available and not already inside an order (sold, or waiting for an online payment)
const CART_SQL = `SELECT b.id AS book_id, b.title, b.author, b.price, b.image, b.status, u.name AS seller_name,
    (b.status = 'Available' AND oi.id IS NULL) AS available, c.added_at
  FROM cart_items c JOIN books b ON b.id = c.book_id JOIN users u ON u.id = b.seller_id
  LEFT JOIN order_items oi ON oi.book_id = b.id
  WHERE c.user_id = ? ORDER BY c.added_at DESC, b.id DESC`;

async function readCart(userId) {
  const [rows] = await db.query(CART_SQL, [userId]);
  const items = rows.map((r) => ({ ...r, available: !!r.available }));
  const total = Math.round(items.filter((i) => i.available).reduce((s, i) => s + i.price, 0) * 100) / 100;
  return { items, count: items.length, total }; // total counts available books only (REQ-23)
}
exports.readCart = readCart;

// GET /api/cart  (REQ-21, REQ-22, REQ-23)
exports.get = asyncHandler(async (req, res) => res.json(await readCart(req.user.id)));

// POST /api/cart { book_id }  (REQ-18, REQ-19, REQ-20)
exports.add = asyncHandler(async (req, res) => {
  const book_id = Number((req.body || {}).book_id);
  if (!Number.isInteger(book_id) || book_id < 1) throw new HttpError(400, "Validation failed", { book_id: "book_id is required" });
  const [[b]] = await db.query("SELECT id, seller_id, status FROM books WHERE id = ?", [book_id]);
  if (!b || b.status !== "Available") throw new HttpError(404, "This book is no longer available");
  if (b.seller_id === req.user.id) throw new HttpError(403, "You cannot buy your own book");
  try {
    await db.query("INSERT INTO cart_items (user_id, book_id) VALUES (?, ?)", [req.user.id, book_id]); // quantity is always 1
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY") throw new HttpError(409, "This book is already in your cart");
    throw e;
  }
  const cart = await readCart(req.user.id);
  res.status(201).json({ message: "Added to cart", count: cart.count, total: cart.total });
});

// DELETE /api/cart/:book_id  (REQ-21)
exports.remove = asyncHandler(async (req, res) => {
  const book_id = Number(req.params.book_id);
  const [r] = await db.query("DELETE FROM cart_items WHERE user_id = ? AND book_id = ?", [req.user.id, book_id]);
  if (!r.affectedRows) throw new HttpError(404, "This book is not in your cart");
  const cart = await readCart(req.user.id);
  res.json({ message: "Removed from cart", count: cart.count, total: cart.total });
});
