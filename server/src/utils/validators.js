const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LOGIN_ID = /^[A-Za-z0-9._-]{3,50}$/;
const PRICE = /^\d{1,8}(\.\d{1,2})?$/;
const ISBN = /^[0-9Xx\- ]{10,20}$/;
const CONDITIONS = ["New", "Like New", "Good", "Acceptable"];

const str = (v) => (v === undefined || v === null ? "" : String(v).trim());
function validPhone(v) {
  const p = v.replace(/[\s\-()]/g, "");
  return /^\+?\d{7,15}$/.test(p);
}
// returns { value, error } for a required text field
function text(body, key, label, max, errors) {
  const v = str(body[key]);
  if (!v) errors[key] = `${label} is required`;
  else if (v.length > max) errors[key] = `${label} must be at most ${max} characters`;
  return v;
}
function validateRegistration(b) {
  const errors = {};
  const name = text(b, "name", "Full name", 100, errors);
  const email = text(b, "email", "E-mail", 150, errors);
  if (email && !errors.email && !EMAIL.test(email)) errors.email = "Invalid e-mail format";
  const login_id = text(b, "login_id", "Login ID", 50, errors);
  if (login_id && !errors.login_id && !LOGIN_ID.test(login_id))
    errors.login_id = "Login ID must be 3 to 50 characters: letters, digits, dot, underscore or hyphen";
  const password = b.password === undefined || b.password === null ? "" : String(b.password);
  if (!password) errors.password = "Password is required";
  else if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password))
    errors.password = "Password must be at least 8 characters with at least one letter and one digit";
  else if (password.length > 72) errors.password = "Password must be at most 72 characters";
  const confirm = b.confirm_password === undefined || b.confirm_password === null ? "" : String(b.confirm_password);
  if (!confirm) errors.confirm_password = "Please confirm the password";
  else if (confirm !== password) errors.confirm_password = "Passwords do not match";
  const phone = text(b, "phone", "Phone number", 30, errors);
  if (phone && !errors.phone && !validPhone(phone)) errors.phone = "Invalid phone number";
  const address = text(b, "address", "Address", 255, errors);
  return { errors, data: { name, email, login_id, password, phone, address } };
}
function validateBook(b, db) {
  const errors = {};
  const title = text(b, "title", "Title", 200, errors);
  const author = text(b, "author", "Author", 150, errors);
  const category_id = Number(b.category_id);
  if (!str(b.category_id)) errors.category_id = "Category is required";
  else if (!Number.isInteger(category_id) || category_id < 1) errors.category_id = "Invalid category";
  const book_condition = str(b.book_condition);
  if (!book_condition) errors.book_condition = "Condition is required";
  else if (!CONDITIONS.includes(book_condition)) errors.book_condition = `Condition must be one of: ${CONDITIONS.join(", ")}`;
  const priceText = str(b.price);
  let price = null;
  if (!priceText) errors.price = "Price is required";
  else if (!PRICE.test(priceText) || Number(priceText) <= 0)
    errors.price = "Price must be a positive number with at most two decimals";
  else price = Number(priceText);
  const isbn = str(b.isbn);
  if (isbn && !ISBN.test(isbn)) errors.isbn = "Invalid ISBN";
  const description = str(b.description);
  if (description.length > 5000) errors.description = "Description must be at most 5000 characters";
  return { errors, data: { title, author, category_id, book_condition, price, isbn: isbn || null, description: description || null } };
}
function validateShipping(b) {
  const errors = {};
  const ship_name = text(b, "ship_name", "Recipient name", 100, errors);
  const ship_address = text(b, "ship_address", "Address", 255, errors);
  const ship_city = text(b, "ship_city", "City", 80, errors);
  const ship_phone = text(b, "ship_phone", "Phone", 30, errors);
  if (ship_phone && !errors.ship_phone && !validPhone(ship_phone)) errors.ship_phone = "Invalid phone number";
  return { errors, data: { ship_name, ship_address, ship_city, ship_phone } };
}
// escape % _ \ so a search term is matched literally (partial match is added by the caller)
const likeTerm = (s) => `%${String(s).replace(/[\\%_]/g, "\\$&")}%`;
module.exports = { str, validateRegistration, validateBook, validateShipping, likeTerm, CONDITIONS };
