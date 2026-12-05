// Cover image upload (REQ-35 to REQ-37): JPG/PNG only, max 2 MB, generated file names.
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const env = require("../config/env");
const { HttpError } = require("../utils/httpError");

const MAX = 2 * 1024 * 1024;
const parser = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX, files: 1, fields: 20 } }).single("image");

function parseImage(req, res, next) {
  parser(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") return next(new HttpError(400, "Validation failed", { image: "Image must be 2 MB or smaller" }));
    if (err.code === "LIMIT_UNEXPECTED_FILE") return next(new HttpError(400, "Validation failed", { image: "Upload the image in the field named image" }));
    next(new HttpError(400, "Invalid upload"));
  });
}
// The real type is read from the file's first bytes, not from the name the browser sends.
function imageExt(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return ".jpg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ".png";
  return null;
}
function checkImage(file) {
  if (!file) return "Cover image is required";
  if (!imageExt(file.buffer)) return "Only JPG or PNG images are accepted";
  return null;
}
function saveImage(file) {
  fs.mkdirSync(env.uploadDir, { recursive: true });
  const name = crypto.randomUUID() + imageExt(file.buffer);
  fs.writeFileSync(path.join(env.uploadDir, name), file.buffer);
  return "/uploads/" + name;
}
function deleteImage(imagePath) {
  if (!imagePath || !imagePath.startsWith("/uploads/")) return;
  fs.unlink(path.join(env.uploadDir, path.basename(imagePath)), () => {});
}
module.exports = { parseImage, checkImage, saveImage, deleteImage };
