const db = require("../config/db");
const { HttpError, asyncHandler } = require("../utils/httpError");
const { validateBook, likeTerm } = require("../utils/validators");
const { checkImage, saveImage, deleteImage } = require("../middleware/upload");
const { pageParam, paged, SIZE } = require("../utils/pagination");

const LIST_FIELDS = `b.id, b.title, b.author, b.price, b.image, b.book_condition, b.category_id, c.name AS category_name,
  b.seller_id, u.name AS seller_name, b.status, b.created_at`;
const FROM = "FROM books b JOIN categories c ON c.id = b.category_id JOIN users u ON u.id = b.seller_id";
const SORTS = { newest: "b.created_at DESC, b.id DESC", price_asc: "b.price ASC, b.id DESC", price_desc: "b.price DESC, b.id DESC" };

// GET /api/books?search=&category_id=&sort=newest|price_asc|price_desc&page=   (REQ-12, 14, 15, 16, 17)
exports.list = asyncHandler(async (req, res) => {
  const page = pageParam(req);
  const where = ["b.status = 'Available'"];
  const params = [];
  const search = String(req.query.search || "").trim();
  if (search) {
    where.push("(b.title LIKE ? OR b.author LIKE ? OR c.name LIKE ?)");
    const t = likeTerm(search);
    params.push(t, t, t);
  }
  if (req.query.category_id) {
    const cid = Number(req.query.category_id);
    if (!Number.isInteger(cid) || cid < 1) throw new HttpError(400, "Invalid category");
    where.push("b.category_id = ?");
    params.push(cid);
  }
  const sort = req.query.sort === undefined ? "newest" : String(req.query.sort);
  if (!SORTS[sort]) throw new HttpError(400, "sort must be newest, price_asc or price_desc");
  const w = "WHERE " + where.join(" AND ");
  const [[{ n }]] = await db.query(`SELECT COUNT(*) AS n ${FROM} ${w}`, params);
  const [items] = await db.query(`SELECT ${LIST_FIELDS} ${FROM} ${w} ORDER BY ${SORTS[sort]} LIMIT ? OFFSET ?`,
    [...params, SIZE.books, (page - 1) * SIZE.books]);
  const out = paged(items, n, page, SIZE.books);
  if (!n) out.message = "No books found"; // REQ-17
  res.json(out);
});

// GET /api/books/categories   (REQ-15, REQ-35)
exports.categories = asyncHandler(async (req, res) => {
  const [rows] = await db.query("SELECT id, name FROM categories ORDER BY name");
  res.json(rows);
});

// GET /api/books/mine?page=   (REQ-39): own listings, any status
exports.mine = asyncHandler(async (req, res) => {
  const page = pageParam(req);
  const [[{ n }]] = await db.query("SELECT COUNT(*) AS n FROM books WHERE seller_id = ?", [req.user.id]);
  const [items] = await db.query(
    `SELECT ${LIST_FIELDS} ${FROM} WHERE b.seller_id = ? ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?`,
    [req.user.id, SIZE.books, (page - 1) * SIZE.books]);
  res.json(paged(items, n, page, SIZE.books));
});

// GET /api/books/:id   (REQ-13, REQ-16)
exports.detail = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [[b]] = Number.isInteger(id) && id > 0
    ? await db.query(`SELECT ${LIST_FIELDS}, b.isbn, b.description ${FROM} WHERE b.id = ?`, [id]) : [[]];
  if (!b) throw new HttpError(404, "Book not found");
  if (b.status !== "Available") throw new HttpError(404, "This book is no longer available");
  res.json(b);
});

async function checkCategory(id, errors) {
  if (errors.category_id) return;
  const [[c]] = await db.query("SELECT id FROM categories WHERE id = ?", [id]);
  if (!c) errors.category_id = "Category does not exist";
}
// POST /api/books  multipart/form-data  (REQ-35 to REQ-38)
exports.create = asyncHandler(async (req, res) => {
  const { errors, data } = validateBook(req.body || {});
  const imgErr = checkImage(req.file);
  if (imgErr) errors.image = imgErr;
  await checkCategory(data.category_id, errors);
  if (Object.keys(errors).length) throw new HttpError(400, "Validation failed", errors);
  const image = saveImage(req.file);
  const [r] = await db.query(
    `INSERT INTO books (seller_id, category_id, title, author, isbn, description, book_condition, price, image, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Available')`, // seller = logged-in user, status Available (REQ-38)
    [req.user.id, data.category_id, data.title, data.author, data.isbn, data.description, data.book_condition, data.price, image]);
  res.status(201).json({ id: r.insertId, message: "Book listed for sale" });
});

// Loads a listing the user may change: owner only (403), only while Available (409)  (REQ-40, BR-4)
async function ownedAvailable(id, userId) {
  const [[b]] = Number.isInteger(id) && id > 0 ? await db.query("SELECT * FROM books WHERE id = ?", [id]) : [[]];
  if (!b) throw new HttpError(404, "Book not found");
  if (b.seller_id !== userId) throw new HttpError(403, "You can only change your own listings");
  if (b.status !== "Available") throw new HttpError(409, "Cannot modify a sold book");
  return b;
}
const inOrder = async (conn, id) => (await conn.query("SELECT 1 FROM order_items WHERE book_id = ? LIMIT 1", [id]))[0].length > 0;

// PUT /api/books/:id  multipart/form-data, image optional  (REQ-40)
exports.update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const book = await ownedAvailable(id, req.user.id);
  const { errors, data } = validateBook(req.body || {});
  if (req.file) { const e = checkImage(req.file); if (e) errors.image = e; }
  await checkCategory(data.category_id, errors);
  if (Object.keys(errors).length) throw new HttpError(400, "Validation failed", errors);
  if (await inOrder(db, id)) throw new HttpError(409, "This book is part of an order and cannot be changed");
  const image = req.file ? saveImage(req.file) : book.image;
  await db.query(
    `UPDATE books SET category_id = ?, title = ?, author = ?, isbn = ?, description = ?, book_condition = ?, price = ?, image = ?
     WHERE id = ? AND status = 'Available'`,
    [data.category_id, data.title, data.author, data.isbn, data.description, data.book_condition, data.price, image, id]);
  if (req.file) deleteImage(book.image);
  res.json({ message: "Listing updated" });
});

// The single delete operation used by the seller and by the admin (REQ-40, REQ-46, B.2.4):
// the book leaves every cart first; a book that is part of an order can never be deleted.
async function removeBook(id, { requireOwner }) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[b]] = Number.isInteger(id) && id > 0 ? await conn.query("SELECT * FROM books WHERE id = ? FOR UPDATE", [id]) : [[]];
    if (!b) throw new HttpError(404, "Book not found");
    if (requireOwner) {
      if (b.seller_id !== requireOwner) throw new HttpError(403, "You can only change your own listings");
      if (b.status !== "Available") throw new HttpError(409, "Cannot modify a sold book");
    }
    if (await inOrder(conn, id)) throw new HttpError(409, "This book is part of an order and cannot be deleted");
    await conn.query("DELETE FROM cart_items WHERE book_id = ?", [id]);
    await conn.query("DELETE FROM books WHERE id = ?", [id]);
    await conn.commit();
    deleteImage(b.image);
  } catch (e) {
    await conn.rollback().catch(() => {});
    if (e.code === "ER_ROW_IS_REFERENCED_2") throw new HttpError(409, "This book is part of an order and cannot be deleted");
    throw e;
  } finally {
    conn.release();
  }
}
exports.remove = asyncHandler(async (req, res) => {
  await removeBook(Number(req.params.id), { requireOwner: req.user.id });
  res.json({ message: "Listing deleted" });
});
exports.removeAsAdmin = asyncHandler(async (req, res) => {
  await removeBook(Number(req.params.id), { requireOwner: null });
  res.json({ message: "Listing removed" });
});
