const { HttpError } = require("../utils/httpError");
const notFound = (req, res) => res.status(404).json({ error: "Not found" });
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    const body = { error: err.message };
    if (err.fields) body.fields = err.fields;
    return res.status(err.status).json({ ...body, ...(err.extra || {}) });
  }
  if (err && err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON body" });
  if (err && err.type === "entity.too.large") return res.status(413).json({ error: "Request too large" });
  console.error(err);
  res.status(500).json({ error: "Server error" }); // friendly message, never crashes the app (SRS 5.4)
}
module.exports = { notFound, errorHandler };
