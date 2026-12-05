const router = require("express").Router();
const express = require("express");
const c = require("../controllers/payments");
const env = require("../config/env");
router.post("/webhook", c.webhook); // raw body is set in app.js
if (env.paymentProvider === "mock") {
  router.get("/mock/:orderId", c.mockPage);
  router.post("/mock/:orderId/complete", express.urlencoded({ extended: false }), c.mockComplete);
}
module.exports = router;
