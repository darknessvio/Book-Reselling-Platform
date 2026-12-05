// Admin area (SRS 4.9 to 4.11): monitoring only. Everything here is read-only except the removal of a listing (REQ-46).
const db = require("../config/db");
const { HttpError, asyncHandler } = require("../utils/httpError");
const { likeTerm } = require("../utils/validators");
const { pageParam, paged, SIZE } = require("../utils/pagination");

exports.dashboard = asyncHandler(async (req, res) => {
  const [[r]] = await db.query(`SELECT
    (SELECT COUNT(*) FROM users) AS users,
    (SELECT COUNT(*) FROM books) AS books,
    (SELECT COUNT(*) FROM books WHERE status = 'Available') AS available_books,
    (SELECT COUNT(*) FROM books WHERE status = 'Sold') AS sold_books,
    (SELECT COUNT(*) FROM transactions) AS transactions`);
  res.json(r);
});

// GET /api/admin/books?search=&status=Available|Sold&page=  (REQ-44, REQ-45)
exports.books = asyncHandler(async (req, res) => {
  const page = pageParam(req);
  const where = [], params = [];
  const search = String(req.query.search || "").trim();
  if (search) { where.push("b.title LIKE ?"); params.push(likeTerm(search)); }
  if (req.query.status) {
    if (!["Available", "Sold"].includes(req.query.status)) throw new HttpError(400, "status must be Available or Sold");
    where.push("b.status = ?"); params.push(req.query.status);
  }
  const w = where.length ? "WHERE " + where.join(" AND ") : "";
  const [[{ n }]] = await db.query(`SELECT COUNT(*) AS n FROM books b ${w}`, params);
  const [items] = await db.query(
    `SELECT b.id, b.title, b.author, b.price, b.image, b.seller_id, u.name AS seller_name, b.status, b.created_at
     FROM books b JOIN users u ON u.id = b.seller_id ${w} ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?`,
    [...params, SIZE.admin, (page - 1) * SIZE.admin]);
  res.json(paged(items, n, page, SIZE.admin));
});

// GET /api/admin/users?search=&page=  (REQ-50, REQ-51, REQ-52): never the password hash
exports.users = asyncHandler(async (req, res) => {
  const page = pageParam(req);
  const params = [];
  let w = "";
  const search = String(req.query.search || "").trim();
  if (search) { w = "WHERE name LIKE ? OR login_id LIKE ?"; const t = likeTerm(search); params.push(t, t); }
  const [[{ n }]] = await db.query(`SELECT COUNT(*) AS n FROM users ${w}`, params);
  const [items] = await db.query(
    `SELECT id, name, login_id, email, phone, address, created_at FROM users ${w} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...params, SIZE.admin, (page - 1) * SIZE.admin]);
  res.json(paged(items, n, page, SIZE.admin));
});

// GET /api/admin/transactions?from=YYYY-MM-DD&to=YYYY-MM-DD&page=  (REQ-47, REQ-48, REQ-49)
exports.transactions = asyncHandler(async (req, res) => {
  const page = pageParam(req);
  const where = [], params = [];
  const date = /^\d{4}-\d{2}-\d{2}$/;
  for (const [key, op] of [["from", ">="], ["to", "<="]]) {
    if (req.query[key] === undefined || req.query[key] === "") continue;
    if (!date.test(req.query[key]) || isNaN(Date.parse(req.query[key]))) throw new HttpError(400, `${key} must be a date like 2026-11-30`);
    where.push(`DATE(t.created_at) ${op} ?`); params.push(req.query[key]);
  }
  const w = where.length ? "WHERE " + where.join(" AND ") : "";
  const [[{ n }]] = await db.query(`SELECT COUNT(*) AS n FROM transactions t ${w}`, params);
  const [items] = await db.query(
    `SELECT t.id, t.order_id, t.created_at, bu.name AS buyer_name, se.name AS seller_name, b.title AS book_title, t.amount, t.payment_method
     FROM transactions t JOIN users bu ON bu.id = t.buyer_id JOIN users se ON se.id = t.seller_id JOIN books b ON b.id = t.book_id
     ${w} ORDER BY t.created_at DESC, t.id DESC LIMIT ? OFFSET ?`, [...params, SIZE.admin, (page - 1) * SIZE.admin]);
  res.json(paged(items, n, page, SIZE.admin));
});
