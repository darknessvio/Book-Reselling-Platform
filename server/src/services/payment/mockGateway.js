// Built-in sandbox payment gateway for the demo. It behaves like a real hosted gateway:
//  1) the server asks it to create a payment -> gets a payment_url,
//  2) the user is redirected to that page and pays or cancels (no card data is ever typed here),
//  3) the gateway calls the server's webhook with a signed message,
//  4) the server verifies the signature before it trusts the result.
// To use a real gateway, add a file with the same three functions and set PAYMENT_PROVIDER.
const crypto = require("crypto");
const env = require("../../config/env");

const hmac = (data) => crypto.createHmac("sha256", env.webhookSecret).update(data).digest("hex");
const pageSig = (orderId) => hmac("mock-page:" + orderId).slice(0, 32);

async function createPayment({ orderId }) {
  return {
    payment_url: `${env.publicApiUrl}/api/payments/mock/${orderId}?sig=${pageSig(orderId)}`,
    reference: `MOCK-${orderId}`,
  };
}
// body: raw Buffer of the request, headers: request headers. Throws if the signature is wrong.
function verifyWebhook(body, headers) {
  const given = String(headers["x-gateway-signature"] || "");
  const expected = hmac(body);
  const a = Buffer.from(given), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new Error("Invalid signature");
  const msg = JSON.parse(body.toString("utf8"));
  if (!["paid", "failed", "cancelled"].includes(msg.status)) throw new Error("Invalid status");
  if (!Number.isInteger(Number(msg.order_id)) || Number(msg.order_id) < 1) throw new Error("Invalid order id");
  return { order_id: Number(msg.order_id), status: msg.status, reference: String(msg.reference || "") };
}
const sign = (body) => hmac(body);
module.exports = { createPayment, verifyWebhook, pageSig, sign };
