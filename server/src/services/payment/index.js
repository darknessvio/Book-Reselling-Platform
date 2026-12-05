// Payment gateway wrapper (SRS 3.3). Only this folder talks to the gateway.
//   createPayment({ orderId, amount, currency }) -> { payment_url, reference }
//   verifyWebhook(rawBodyBuffer, headers)        -> { order_id, status: paid|failed|cancelled, reference }
const env = require("../../config/env");
const providers = { mock: () => require("./mockGateway") };
if (!providers[env.paymentProvider]) throw new Error(`Unknown PAYMENT_PROVIDER "${env.paymentProvider}"`);
module.exports = providers[env.paymentProvider]();
