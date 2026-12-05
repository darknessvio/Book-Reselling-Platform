// Error with an HTTP status. "fields" = per-field messages; "extra" = extra JSON keys.
class HttpError extends Error {
  constructor(status, message, fields, extra) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.extra = extra;
  }
}
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
module.exports = { HttpError, asyncHandler };
