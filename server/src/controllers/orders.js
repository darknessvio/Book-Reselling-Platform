const db = require("../config/db");
const env = require("../config/env");
const payment = require("../services/payment");
const orderService = require("../services/orderService");
const { HttpError, asyncHandler } = require("../utils/httpError");
const { validateShipping, str } = require("../utils/validators");
const { readCart } = require("./cart");
const { pageParam, paged, SIZE } = require("../utils/pagination");

const METHODS = [
  { value: "COD", label: "Cash on Delivery" },
  { value: env.ONLINE_METHOD, label: "Online Payment" },
];

// GET /api/orders/checkout/summary  (REQ-24, REQ-25): books, total, pre-filled shipping, payment methods
exports.summary = asyncHandler(async (req, res) => {
  const cart = await readCart(req.user.id);
  const [[u]] = await db.query("SELECT name, address, phone FROM users WHERE id = ?", [req.user.id]);
  res.json({
    items: cart.items.filter((i) => i.available),
    unavailable: cart.items.filter((i) => !i.available), // excluded from checkout (REQ-23)
    total: cart.total,
    shipping: { ship_name: u.name, ship_address: u.address, ship_city: "", ship_phone: u.phone },
    payment_methods: METHODS,
  });
});

// POST /api/orders/checkout  (REQ-24 to REQ-31)
// body: ship_name, ship_address, ship_city, ship_phone, payment_method ("COD" | "SIMULATED"), book_ids? (the books shown in the summary)
exports.checkout = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const { errors, data: shipping } = validateShipping(b);
  const method = str(b.payment_method);
  if (!method) errors.payment_method = "Choose a payment method";
  else if (!METHODS.some((m) => m.value === method)) errors.payment_method = "Payment method must be COD or " + env.ONLINE_METHOD;
  let bookIds = null;
  if (b.book_ids !== undefined) {
    if (!Array.isArray(b.book_ids) || !b.book_ids.length || !b.book_ids.every((x) => Number.isInteger(x) && x > 0))
      errors.book_ids = "book_ids must be a list of book ids";
    else bookIds = [...new Set(b.book_ids)];
  }
  if (Object.keys(errors).length) throw new HttpError(400, "Validation failed", errors);

  await orderService.expirePendingOrders().catch(() => {}); // unpaid online orders release their books

  if (method === "COD") {
    const order = await orderService.placeCodOrder(req.user.id, bookIds, shipping);
    return res.status(201).json({ ...order, message: "Order placed" });
  }
  const order = await orderService.placePendingOrder(req.user.id, bookIds, shipping);
  try {
    const pay = await payment.createPayment({ orderId: order.order_id, amount: order.total, currency: env.currency });
    res.status(201).json({ ...order, payment_url: pay.payment_url, message: "Redirect the user to payment_url to pay" });
  } catch (err) {
    console.error("payment gateway error:", err.message);
    await orderService.failPendingOrder(order.order_id);
    throw new HttpError(502, "The payment gateway is not available. Please try again later");
  }
});

// GET /api/orders?page=  (REQ-32, REQ-34): own orders, newest first. Failed online payments are not listed.
exports.list = asyncHandler(async (req, res) => {
  const page = pageParam(req);
  const w = "WHERE o.buyer_id = ? AND o.status <> 'Payment Failed'";
  const [[{ n }]] = await db.query(`SELECT COUNT(*) AS n FROM orders o ${w}`, [req.user.id]);
  const [items] = await db.query(
    `SELECT o.id, o.created_at, (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count, o.total, o.status
     FROM orders o ${w} ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?`,
    [req.user.id, SIZE.orders, (page - 1) * SIZE.orders]);
  res.json(paged(items, n, page, SIZE.orders));
});

// GET /api/orders/:id  (REQ-33, REQ-34): somebody else's order is "not found"
exports.detail = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [[o]] = Number.isInteger(id) && id > 0
    ? await db.query(
      `SELECT id, created_at, status, total, payment_method, ship_name, ship_address, ship_city, ship_phone
       FROM orders WHERE id = ? AND buyer_id = ?`, [id, req.user.id]) : [[]];
  if (!o) throw new HttpError(404, "Order not found");
  const [items] = await db.query(
    `SELECT oi.book_id, b.title, b.image, oi.price_at_purchase, oi.seller_id, u.name AS seller_name
     FROM order_items oi JOIN books b ON b.id = oi.book_id JOIN users u ON u.id = oi.seller_id
     WHERE oi.order_id = ? ORDER BY oi.id`, [id]);
  res.json({ ...o, items });
});

// GET /api/orders/sales?page=  (REQ-41, REQ-42, REQ-43): only the seller of the book sees the buyer's details
exports.sales = asyncHandler(async (req, res) => {
  const page = pageParam(req);
  const w = "WHERE oi.seller_id = ? AND o.status = 'Placed'";
  const [[{ n }]] = await db.query(
    `SELECT COUNT(*) AS n FROM order_items oi JOIN orders o ON o.id = oi.order_id ${w}`, [req.user.id]);
  const [items] = await db.query(
    `SELECT o.id AS order_id, oi.book_id, b.title, oi.price_at_purchase AS price, o.created_at AS sale_date,
            o.ship_name AS buyer_name, o.ship_phone AS buyer_phone, o.ship_address, o.ship_city
     FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN books b ON b.id = oi.book_id
     ${w} ORDER BY o.created_at DESC, oi.id DESC LIMIT ? OFFSET ?`,
    [req.user.id, SIZE.sales, (page - 1) * SIZE.sales]);
  res.json(paged(items, n, page, SIZE.sales));
});
