// Payment gateway callbacks (SRS 3.4: the server verifies every confirmation with a signed webhook).
const db = require("../config/db");
const env = require("../config/env");
const payment = require("../services/payment");
const orderService = require("../services/orderService");
const { HttpError, asyncHandler } = require("../utils/httpError");

// POST /api/payments/webhook  (no login: it is called by the gateway; the signature is the proof)
exports.webhook = asyncHandler(async (req, res) => {
  let msg;
  try {
    msg = payment.verifyWebhook(req.body, req.headers);
  } catch {
    throw new HttpError(400, "Invalid signature or message");
  }
  const r = msg.status === "paid"
    ? await orderService.confirmPaidOrder(msg.order_id)
    : await orderService.failPendingOrder(msg.order_id);
  res.json({ received: true, order_id: msg.order_id, result: r.result });
});

// ---- Sandbox gateway pages (only when PAYMENT_PROVIDER=mock) ----
const page = (body) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sandbox payment gateway</title><style>body{font-family:system-ui,sans-serif;max-width:420px;margin:40px auto;padding:0 16px}
button{font:inherit;padding:10px 16px;margin:6px 6px 0 0;cursor:pointer}.note{color:#666;font-size:.9rem}</style></head><body>${body}</body></html>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

async function pendingOrder(orderId, sig) {
  if (!sig || sig !== payment.pageSig(orderId)) throw new HttpError(403, "Invalid payment link");
  const [[o]] = await db.query("SELECT id, total, status FROM orders WHERE id = ?", [orderId]);
  if (!o) throw new HttpError(404, "Order not found");
  return o;
}
exports.mockPage = asyncHandler(async (req, res) => {
  const orderId = Number(req.params.orderId);
  const o = await pendingOrder(orderId, req.query.sig);
  if (o.status !== "Pending Payment")
    return res.send(page(`<h2>Sandbox payment gateway</h2><p>This payment is already closed (order status: ${esc(o.status)}).</p>`));
  res.send(page(`<h2>Sandbox payment gateway</h2>
    <p>Order <b>#${o.id}</b><br>Amount: <b>${o.total.toFixed(2)} ${env.currency}</b></p>
    <form method="post" action="${env.publicApiUrl}/api/payments/mock/${o.id}/complete">
      <input type="hidden" name="sig" value="${esc(req.query.sig)}">
      <button name="outcome" value="paid">Pay now</button>
      <button name="outcome" value="failed">Simulate a failed payment</button>
      <button name="outcome" value="cancelled">Cancel</button>
    </form>
    <p class="note">Demo gateway: no card data is entered or stored.</p>`));
});
exports.mockComplete = asyncHandler(async (req, res) => {
  const orderId = Number(req.params.orderId);
  await pendingOrder(orderId, req.body && req.body.sig);
  const outcome = ["paid", "failed", "cancelled"].includes(req.body.outcome) ? req.body.outcome : "cancelled";
  // like a real gateway: tell the server through a signed webhook
  const body = JSON.stringify({ order_id: orderId, status: outcome, reference: `MOCK-${orderId}` });
  const r = await fetch(`${env.publicApiUrl}/api/payments/webhook`, {
    method: "POST", body, headers: { "Content-Type": "application/json", "x-gateway-signature": payment.sign(body) },
  });
  if (!r.ok) throw new HttpError(502, "Could not reach the server");
  const status = outcome === "paid" ? "success" : outcome;
  res.redirect(303, `${env.frontendUrl[0]}/payment/result?order_id=${orderId}&status=${status}`);
});
