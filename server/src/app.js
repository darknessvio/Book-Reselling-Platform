const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const env = require("./config/env");
const { notFound, errorHandler } = require("./middleware/error");

const app = express();
app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } })); // images are shown by the React app on another port
app.use(cors({ origin: env.frontendUrl, methods: ["GET", "POST", "PUT", "DELETE"], allowedHeaders: ["Content-Type", "Authorization"] }));
app.use("/api/payments/webhook", express.raw({ type: "*/*", limit: "100kb" })); // raw body: the signature is checked on the exact bytes
app.use(express.json({ limit: "100kb" }));
app.use("/uploads", express.static(env.uploadDir, { index: false, setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff") }));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/books", require("./routes/books"));
app.use("/api/cart", require("./routes/cart"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/payments", require("./routes/payments"));
app.use("/api/admin", require("./routes/admin"));

app.use(notFound);
app.use(errorHandler);
module.exports = app;
