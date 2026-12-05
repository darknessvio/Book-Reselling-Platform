// Checkout core (SRS 4.5, B.2.4). Every change of an order happens in ONE database transaction.
const db = require("../config/db");
const env = require("../config/env");
const { HttpError } = require("../utils/httpError");

async function inTransaction(fn) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}
const money = (n) => Math.round(n * 100) / 100;

// Lock the cart books of this user and check every rule before an order is made.
async function lockCartBooks(conn, userId, bookIds) {
  let sql = `SELECT b.id, b.price, b.status, b.seller_id
             FROM cart_items c JOIN books b ON b.id = c.book_id WHERE c.user_id = ?`;
  const params = [userId];
  if (bookIds) { sql += " AND b.id IN (?)"; params.push(bookIds); }
  const [books] = await conn.query(sql + " ORDER BY b.id FOR UPDATE", params);
  if (bookIds && books.length !== bookIds.length)
    throw new HttpError(400, "Some of the selected books are not in your cart");
  if (!books.length) throw new HttpError(400, "Your cart is empty");
  if (books.some((b) => b.seller_id === userId)) throw new HttpError(403, "You cannot buy your own book"); // BR-2, again at checkout
  // a book that already sits in an order (sold, or waiting for an online payment) is not available
  const [taken] = await conn.query("SELECT book_id FROM order_items WHERE book_id IN (?) FOR UPDATE", [books.map((b) => b.id)]);
  const takenIds = new Set(taken.map((t) => t.book_id));
  const unavailable = books.filter((b) => b.status !== "Available" || takenIds.has(b.id)).map((b) => b.id);
  if (unavailable.length)
    throw new HttpError(409, "Some books are no longer available", undefined, { unavailable }); // REQ-27: nothing is saved
  return books;
}

async function createOrder(conn, userId, books, shipping, method, status) {
  const total = money(books.reduce((s, b) => s + b.price, 0));
  const [r] = await conn.query(
    `INSERT INTO orders (buyer_id, ship_name, ship_address, ship_city, ship_phone, payment_method, total, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [userId, shipping.ship_name, shipping.ship_address, shipping.ship_city, shipping.ship_phone, method, total, status]
  );
  await conn.query("INSERT INTO order_items (order_id, book_id, seller_id, price_at_purchase) VALUES ?",
    [books.map((b) => [r.insertId, b.id, b.seller_id, b.price])]);
  return { orderId: r.insertId, total };
}

// Sold + one transaction row per book + empty the cart (REQ-29, REQ-30, REQ-31)
async function completeSale(conn, orderId, buyerId, method, books) {
  await conn.query(
    "INSERT INTO transactions (order_id, book_id, buyer_id, seller_id, amount, payment_method) VALUES ?",
    [books.map((b) => [orderId, b.id, buyerId, b.seller_id, b.price, method])]
  );
  const [u] = await conn.query("UPDATE books SET status = 'Sold' WHERE id IN (?) AND status = 'Available'", [books.map((b) => b.id)]);
  if (u.affectedRows !== books.length) throw new HttpError(409, "Some books are no longer available");
  await conn.query("DELETE FROM cart_items WHERE user_id = ?", [buyerId]);
}

const isDuplicate = (e) => e && (e.code === "ER_DUP_ENTRY" || e.errno === 1062);

// Cash on Delivery: the order is final at once.
async function placeCodOrder(userId, bookIds, shipping) {
  try {
    return await inTransaction(async (conn) => {
      const books = await lockCartBooks(conn, userId, bookIds);
      const { orderId, total } = await createOrder(conn, userId, books, shipping, "COD", "Placed");
      await completeSale(conn, orderId, userId, "COD", books);
      return { order_id: orderId, status: "Placed", total, payment_method: "COD" };
    });
  } catch (e) {
    if (isDuplicate(e)) throw new HttpError(409, "Some books are no longer available");
    throw e;
  }
}
// Online payment, step 1: save the order as "Pending Payment". The books are NOT sold yet; the
// unique order_items.book_id keeps another buyer from taking them while the payment is open.
async function placePendingOrder(userId, bookIds, shipping) {
  try {
    return await inTransaction(async (conn) => {
      const books = await lockCartBooks(conn, userId, bookIds);
      const { orderId, total } = await createOrder(conn, userId, books, shipping, env.ONLINE_METHOD, "Pending Payment");
      return { order_id: orderId, status: "Pending Payment", total, payment_method: env.ONLINE_METHOD };
    });
  } catch (e) {
    if (isDuplicate(e)) throw new HttpError(409, "Some books are no longer available");
    throw e;
  }
}
// Online payment, step 2: the gateway confirmed (verified webhook) -> finish the sale.
async function confirmPaidOrder(orderId) {
  return inTransaction(async (conn) => {
    const [[order]] = await conn.query("SELECT * FROM orders WHERE id = ? FOR UPDATE", [orderId]);
    if (!order) return { result: "unknown_order" };
    if (order.status === "Placed") return { result: "already_confirmed" };
    if (order.status !== "Pending Payment") return { result: "ignored", status: order.status };
    const [books] = await conn.query(
      `SELECT b.id, b.status, oi.seller_id, oi.price_at_purchase AS price
       FROM order_items oi JOIN books b ON b.id = oi.book_id WHERE oi.order_id = ? ORDER BY b.id FOR UPDATE`, [orderId]);
    if (!books.length || books.some((b) => b.status !== "Available")) {
      await conn.query("DELETE FROM order_items WHERE order_id = ?", [orderId]);
      await conn.query("UPDATE orders SET status = 'Payment Failed' WHERE id = ?", [orderId]);
      return { result: "books_unavailable" }; // refunds are out of scope (SRS 1.4); the team handles it manually
    }
    await conn.query("UPDATE orders SET status = 'Placed' WHERE id = ?", [orderId]);
    await completeSale(conn, orderId, order.buyer_id, order.payment_method, books);
    return { result: "confirmed" };
  });
}
// Payment failed / cancelled / expired: nothing is sold, the books are free again, the cart is kept.
async function failPendingOrder(orderId) {
  return inTransaction(async (conn) => {
    const [[order]] = await conn.query("SELECT id, status FROM orders WHERE id = ? FOR UPDATE", [orderId]);
    if (!order) return { result: "unknown_order" };
    if (order.status !== "Pending Payment") return { result: "ignored", status: order.status };
    await conn.query("DELETE FROM order_items WHERE order_id = ?", [orderId]);
    await conn.query("UPDATE orders SET status = 'Payment Failed' WHERE id = ?", [orderId]);
    return { result: "failed" };
  });
}
async function expirePendingOrders() {
  const [rows] = await db.query(
    "SELECT id FROM orders WHERE status = 'Pending Payment' AND created_at < (NOW() - INTERVAL ? MINUTE)", [env.pendingMinutes]);
  for (const r of rows) await failPendingOrder(r.id).catch((e) => console.error("expire order", r.id, e.message));
}
module.exports = { placeCodOrder, placePendingOrder, confirmPaidOrder, failPendingOrder, expirePendingOrders };
