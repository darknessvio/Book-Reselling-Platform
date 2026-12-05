// End-to-end tests against a RUNNING server and a seeded database:
//   terminal 1: npm run dev        terminal 2: npm test
// Needs the admin created by "npm run db:seed" (admin / Admin1234). Safe to run again.
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const BASE = process.env.TEST_BASE_URL || "http://localhost:5000";
const ADMIN = { login_id: process.env.ADMIN_LOGIN || "admin", password: process.env.ADMIN_PASSWORD || "Admin1234" };
const SECRET = process.env.PAYMENT_WEBHOOK_SECRET || "dev-only-webhook-secret";
const PNG = fs.readFileSync(path.join(__dirname, "..", "seed-assets", "cover1.png"));
const R = Math.random().toString(36).slice(2, 8);

async function call(method, url, { token, body, form, raw, headers = {}, redirect } = {}) {
  const h = { ...headers };
  if (token) h.Authorization = "Bearer " + token;
  let payload;
  if (form) payload = form;
  else if (raw !== undefined) payload = raw;
  else if (body !== undefined) { h["Content-Type"] = "application/json"; payload = JSON.stringify(body); }
  const res = await fetch(BASE + url, { method, headers: h, body: payload, redirect: redirect || "follow" });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, res };
}
const bookForm = (over = {}, image = PNG, filename = "cover.png", type = "image/png") => {
  const f = new FormData();
  const v = { title: "Test Book " + R, author: "Some Author", category_id: "1", book_condition: "Good", price: "99.50", isbn: "9780132350884", description: "desc", ...over };
  for (const [k, val] of Object.entries(v)) if (val !== null) f.append(k, val);
  if (image) f.append("image", new Blob([image], { type }), filename);
  return f;
};
const sign = (s) => crypto.createHmac("sha256", SECRET).update(s).digest("hex");
const webhook = (order_id, status, sig) => {
  const raw = JSON.stringify({ order_id, status, reference: "T" + order_id });
  return call("POST", "/api/payments/webhook", { raw, headers: { "Content-Type": "application/json", "x-gateway-signature": sig === undefined ? sign(raw) : sig } });
};
const ship = { ship_name: "Test Receiver", ship_address: "1 Test Street", ship_city: "Cairo", ship_phone: "01012345678" };
const S = {}; // shared state

async function newUser(tag) {
  const u = { name: "User " + tag, email: `${tag}${R}@example.com`, login_id: `${tag}_${R}`, password: "Passw0rd!", confirm_password: "Passw0rd!", phone: "01011112222", address: "10 Some Road, Cairo" };
  const r = await call("POST", "/api/auth/register", { body: u });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  const l = await call("POST", "/api/auth/login", { body: { login_id: u.login_id, password: u.password } });
  assert.equal(l.status, 200);
  return { ...u, token: l.data.token, id: l.data.user.id };
}
async function newBook(seller, over) {
  const r = await call("POST", "/api/books", { token: seller.token, form: bookForm({ title: "B" + Math.random().toString(36).slice(2, 7) + " " + R, ...over }) });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return r.data.id;
}

test("4.1 registration: validation (REQ-2, REQ-4)", async () => {
  let r = await call("POST", "/api/auth/register", { body: {} });
  assert.equal(r.status, 400);
  for (const k of ["name", "email", "login_id", "password", "confirm_password", "phone", "address"]) assert.ok(r.data.fields[k], "missing error for " + k);
  const base = { name: "A B", email: "a@b.co", login_id: "ab_" + R, password: "Passw0rd1", confirm_password: "Passw0rd1", phone: "0100000000", address: "x" };
  r = await call("POST", "/api/auth/register", { body: { ...base, email: "not-an-email" } }); assert.ok(r.data.fields.email);
  r = await call("POST", "/api/auth/register", { body: { ...base, phone: "abc" } }); assert.ok(r.data.fields.phone);
  r = await call("POST", "/api/auth/register", { body: { ...base, password: "short1", confirm_password: "short1" } }); assert.ok(r.data.fields.password);
  r = await call("POST", "/api/auth/register", { body: { ...base, password: "onlyletters", confirm_password: "onlyletters" } }); assert.ok(r.data.fields.password);
  r = await call("POST", "/api/auth/register", { body: { ...base, password: "12345678", confirm_password: "12345678" } }); assert.ok(r.data.fields.password);
  r = await call("POST", "/api/auth/register", { body: { ...base, confirm_password: "Different1" } }); assert.ok(r.data.fields.confirm_password);
});
test("4.1 registration: success, duplicates, admin name, hash only (REQ-3, REQ-5, REQ-6)", async () => {
  S.seller = await newUser("seller"); S.buyer = await newUser("buyer"); S.buyer2 = await newUser("buyerb");
  let r = await call("POST", "/api/auth/register", { body: { name: "X", email: S.seller.email, login_id: "other_" + R, password: "Passw0rd1", confirm_password: "Passw0rd1", phone: "0100000000", address: "x" } });
  assert.equal(r.status, 409); assert.ok(r.data.fields.email);
  r = await call("POST", "/api/auth/register", { body: { name: "X", email: "z" + R + "@e.com", login_id: S.seller.login_id.toUpperCase(), password: "Passw0rd1", confirm_password: "Passw0rd1", phone: "0100000000", address: "x" } });
  assert.equal(r.status, 409); assert.ok(r.data.fields.login_id);
  r = await call("POST", "/api/auth/register", { body: { name: "X", email: "q" + R + "@e.com", login_id: ADMIN.login_id, password: "Passw0rd1", confirm_password: "Passw0rd1", phone: "0100000000", address: "x" } });
  assert.equal(r.status, 409, "a login ID equal to an admin username must be rejected");
  r = await call("POST", "/api/auth/register", { body: { name: "X", email: "r" + R + "@e.com", login_id: "role_" + R, role: "admin", password: "Passw0rd1", confirm_password: "Passw0rd1", phone: "0100000000", address: "x" } });
  assert.equal(r.status, 201);
  const l = await call("POST", "/api/auth/login", { body: { login_id: "role_" + R, password: "Passw0rd1" } });
  assert.equal(l.data.user.role, "user", "self-registered accounts are always users");
});
test("4.2 login: generic error, roles, token (REQ-7, REQ-8, REQ-9, REQ-10)", async () => {
  const wrongPw = await call("POST", "/api/auth/login", { body: { login_id: S.seller.login_id, password: "WrongPass1" } });
  const wrongId = await call("POST", "/api/auth/login", { body: { login_id: "nobody_" + R, password: "WrongPass1" } });
  assert.equal(wrongPw.status, 401); assert.equal(wrongId.status, 401);
  assert.equal(wrongPw.data.error, "Invalid login ID or password");
  assert.equal(wrongId.data.error, wrongPw.data.error, "same message for both failures");
  const a = await call("POST", "/api/auth/login", { body: ADMIN });
  assert.equal(a.status, 200, "admin login through the same endpoint"); assert.equal(a.data.user.role, "admin");
  S.admin = a.data.token;
  assert.equal((await call("GET", "/api/books")).status, 401, "login required");
  assert.equal((await call("GET", "/api/books", { token: "garbage" })).status, 401);
  assert.equal((await call("GET", "/api/admin/users", { token: S.seller.token })).status, 403, "user on an admin API");
  assert.equal((await call("GET", "/api/books", { token: S.admin })).status, 403, "admin cannot use user APIs (BR-6)");
  assert.equal((await call("POST", "/api/cart", { token: S.admin, body: { book_id: 1 } })).status, 403);
  const me = await call("GET", "/api/auth/me", { token: S.seller.token });
  assert.equal(me.data.login_id, S.seller.login_id); assert.equal(me.data.password_hash, undefined);
});
test("4.7 sell a book: validation and image rules (REQ-35 to REQ-38)", async () => {
  const t = S.seller.token;
  let r = await call("POST", "/api/books", { token: t, form: bookForm({ title: null, author: null, price: null, book_condition: null, category_id: null }, null) });
  assert.equal(r.status, 400);
  for (const k of ["title", "author", "price", "book_condition", "category_id", "image"]) assert.ok(r.data.fields[k], "missing error for " + k);
  for (const p of ["0", "-5", "12.345", "abc", "1e3"]) { r = await call("POST", "/api/books", { token: t, form: bookForm({ price: p }) }); assert.ok(r.data.fields && r.data.fields.price, "price " + p); }
  r = await call("POST", "/api/books", { token: t, form: bookForm({ book_condition: "Broken" }) }); assert.ok(r.data.fields.book_condition);
  r = await call("POST", "/api/books", { token: t, form: bookForm({ category_id: "9999" }) }); assert.ok(r.data.fields.category_id);
  r = await call("POST", "/api/books", { token: t, form: bookForm({}, Buffer.from("just text"), "a.txt", "text/plain") }); assert.ok(r.data.fields.image, "text file rejected");
  r = await call("POST", "/api/books", { token: t, form: bookForm({}, Buffer.from("not a png at all"), "fake.png", "image/png") }); assert.ok(r.data.fields.image, "type is checked on the real bytes");
  r = await call("POST", "/api/books", { token: t, form: bookForm({}, Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024)]), "big.png") }); assert.equal(r.status, 400); assert.ok(r.data.fields.image, "over 2 MB rejected");
  S.book = await newBook(S.seller, { title: "Searchable Zebra Book " + R, price: "150.00", category_id: "4" });
  const d = await call("GET", "/api/books/" + S.book, { token: S.buyer.token });
  assert.equal(d.status, 200); assert.equal(d.data.status, "Available"); assert.equal(d.data.seller_name, S.seller.name);
  assert.ok(d.data.image.startsWith("/uploads/")); assert.equal(d.data.isbn, "9780132350884"); assert.equal(d.data.category_name, "Technology");
  const img = await fetch(BASE + d.data.image); assert.equal(img.status, 200); assert.equal(img.headers.get("content-type"), "image/png");
});
test("4.3 browse, search, filter, sort, details (REQ-12 to REQ-17)", async () => {
  const t = S.buyer.token;
  let r = await call("GET", "/api/books", { token: t });
  assert.equal(r.status, 200); assert.ok(r.data.items.length <= 12); assert.ok(r.data.total >= 9); assert.ok(r.data.pages >= 1);
  assert.ok(r.data.items.every((b) => b.status === "Available" && b.image && b.title && b.author && b.book_condition !== undefined && typeof b.price === "number"));
  const dates = r.data.items.map((b) => new Date(b.created_at).getTime());
  assert.deepEqual(dates, [...dates].sort((a, b) => b - a), "newest first");
  r = await call("GET", "/api/books?search=zEBRa%20bo", { token: t }); assert.ok(r.data.items.some((b) => b.id === S.book), "partial, case-insensitive");
  r = await call("GET", "/api/books?search=some%20author&category_id=4", { token: t }); assert.ok(r.data.items.every((b) => b.category_id === 4));
  r = await call("GET", "/api/books?search=technology", { token: t }); assert.ok(r.data.total > 0, "search matches category name");
  r = await call("GET", "/api/books?search=%25", { token: t }); assert.equal(r.data.total, 0, "% is matched literally");
  r = await call("GET", "/api/books?search=nothing-matches-" + R, { token: t }); assert.equal(r.data.total, 0); assert.equal(r.data.message, "No books found");
  r = await call("GET", "/api/books?sort=price_asc", { token: t }); const p = r.data.items.map((b) => b.price); assert.deepEqual(p, [...p].sort((a, b) => a - b));
  r = await call("GET", "/api/books?sort=price_desc", { token: t }); const q = r.data.items.map((b) => b.price); assert.deepEqual(q, [...q].sort((a, b) => b - a));
  assert.equal((await call("GET", "/api/books?sort=bad", { token: t })).status, 400);
  r = await call("GET", "/api/books/categories", { token: t }); assert.ok(r.data.length >= 8 && r.data[0].id && r.data[0].name);
  assert.equal((await call("GET", "/api/books/999999", { token: t })).status, 404);
});
test("4.4 cart rules (REQ-18 to REQ-23)", async () => {
  const t = S.buyer.token;
  assert.equal((await call("POST", "/api/cart", { token: S.seller.token, body: { book_id: S.book } })).status, 403, "own book");
  let r = await call("POST", "/api/cart", { token: t, body: { book_id: S.book } });
  assert.equal(r.status, 201); assert.equal(r.data.count, 1);
  assert.equal((await call("POST", "/api/cart", { token: t, body: { book_id: S.book } })).status, 409, "no duplicates");
  assert.equal((await call("POST", "/api/cart", { token: t, body: { book_id: 999999 } })).status, 404);
  assert.equal((await call("POST", "/api/cart", { token: t, body: {} })).status, 400);
  r = await call("GET", "/api/cart", { token: t });
  assert.equal(r.data.items.length, 1); assert.equal(r.data.total, 150); assert.equal(r.data.items[0].available, true);
  assert.ok(r.data.items[0].title && r.data.items[0].image && r.data.items[0].price);
  r = await call("DELETE", "/api/cart/" + S.book, { token: t }); assert.equal(r.data.total, 0);
  assert.equal((await call("DELETE", "/api/cart/" + S.book, { token: t })).status, 404);
  await call("POST", "/api/cart", { token: t, body: { book_id: S.book } });
});
test("4.5 checkout with Cash on Delivery (REQ-24 to REQ-31)", async () => {
  const t = S.buyer.token;
  let r = await call("GET", "/api/orders/checkout/summary", { token: t });
  assert.equal(r.data.total, 150); assert.equal(r.data.items.length, 1); assert.equal(r.data.shipping.ship_phone, S.buyer.phone);
  assert.deepEqual(r.data.payment_methods.map((m) => m.value), ["COD", "SIMULATED"]);
  r = await call("POST", "/api/orders/checkout", { token: t, body: { payment_method: "COD" } }); assert.equal(r.status, 400); assert.ok(r.data.fields.ship_name);
  r = await call("POST", "/api/orders/checkout", { token: t, body: { ...ship, payment_method: "CARD" } }); assert.ok(r.data.fields.payment_method);
  r = await call("POST", "/api/orders/checkout", { token: S.buyer2.token, body: { ...ship, payment_method: "COD" } }); assert.equal(r.status, 400, "empty cart");
  r = await call("POST", "/api/orders/checkout", { token: t, body: { ...ship, payment_method: "COD" } });
  assert.equal(r.status, 201, JSON.stringify(r.data)); assert.equal(r.data.status, "Placed"); assert.equal(r.data.total, 150);
  S.order = r.data.order_id;
  assert.equal((await call("GET", "/api/books/" + S.book, { token: t })).data.error, "This book is no longer available");
  assert.equal((await call("GET", "/api/cart", { token: t })).data.count, 0, "cart emptied");
  assert.equal((await call("POST", "/api/cart", { token: S.buyer2.token, body: { book_id: S.book } })).status, 404, "sold book cannot be added");
});
test("4.6 / 4.8 orders and sales (REQ-32 to REQ-34, REQ-41 to REQ-43)", async () => {
  let r = await call("GET", "/api/orders", { token: S.buyer.token });
  assert.equal(r.data.items[0].id, S.order); assert.equal(r.data.items[0].item_count, 1); assert.equal(r.data.items[0].total, 150);
  r = await call("GET", "/api/orders/" + S.order, { token: S.buyer.token });
  assert.equal(r.data.payment_method, "COD"); assert.equal(r.data.ship_city, "Cairo"); assert.equal(r.data.items[0].book_id, S.book);
  assert.equal(r.data.items[0].seller_name, S.seller.name); assert.equal(r.data.items[0].price_at_purchase, 150);
  assert.equal((await call("GET", "/api/orders/" + S.order, { token: S.buyer2.token })).status, 404, "only own orders");
  assert.equal((await call("GET", "/api/orders/" + S.order, { token: S.seller.token })).status, 404);
  r = await call("GET", "/api/orders/sales", { token: S.seller.token });
  const sale = r.data.items.find((x) => x.book_id === S.book);
  assert.ok(sale); assert.equal(sale.buyer_name, ship.ship_name); assert.equal(sale.buyer_phone, ship.ship_phone); assert.equal(sale.ship_address, ship.ship_address);
  assert.equal(sale.order_id, S.order); assert.equal(sale.price, 150); assert.ok(sale.sale_date);
  assert.equal((await call("GET", "/api/orders/sales", { token: S.buyer.token })).data.items.length, 0, "buyer is not the seller");
  r = await call("GET", "/api/books/mine", { token: S.seller.token });
  assert.equal(r.data.items.find((b) => b.id === S.book).status, "Sold");
});
test("4.7 edit and delete rules (REQ-40, BR-4, B.2.4)", async () => {
  const t = S.seller.token;
  assert.equal((await call("PUT", "/api/books/" + S.book, { token: t, form: bookForm() })).status, 409, "sold book cannot be modified");
  assert.equal((await call("DELETE", "/api/books/" + S.book, { token: t })).status, 409);
  const id = await newBook(S.seller, { title: "Edit me " + R, price: "10" });
  assert.equal((await call("PUT", "/api/books/" + id, { token: S.buyer.token, form: bookForm() })).status, 403, "not the owner");
  assert.equal((await call("DELETE", "/api/books/" + id, { token: S.buyer.token })).status, 403);
  let r = await call("PUT", "/api/books/" + id, { token: t, form: bookForm({ title: "Edited " + R, price: "12.5" }, null) });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal((await call("GET", "/api/books/" + id, { token: t })).data.title, "Edited " + R);
  await call("POST", "/api/cart", { token: S.buyer.token, body: { book_id: id } });
  r = await call("DELETE", "/api/books/" + id, { token: t });
  assert.equal(r.status, 200, "delete removes the book from carts first");
  assert.equal((await call("GET", "/api/cart", { token: S.buyer.token })).data.count, 0);
  assert.equal((await call("GET", "/api/books/" + id, { token: t })).status, 404);
});
test("4.5 two buyers, one book: only one wins (REQ-29, BR-3)", async () => {
  const id = await newBook(S.seller, { title: "Race " + R, price: "20" });
  await call("POST", "/api/cart", { token: S.buyer.token, body: { book_id: id } });
  await call("POST", "/api/cart", { token: S.buyer2.token, body: { book_id: id } });
  const rs = await Promise.all([S.buyer, S.buyer2].map((u) => call("POST", "/api/orders/checkout", { token: u.token, body: { ...ship, payment_method: "COD" } })));
  assert.deepEqual(rs.map((x) => x.status).sort(), [201, 409], JSON.stringify(rs.map((x) => x.data)));
  const loser = rs.find((x) => x.status === 409); assert.deepEqual(loser.data.unavailable, [id]);
  const tr = await call("GET", "/api/admin/transactions?page=1", { token: S.admin });
  assert.equal(tr.data.items.filter((x) => x.book_title === "Race " + R).length, 1, "exactly one transaction");
});
test("4.5 checkout rules: own book, unavailable books (REQ-23, REQ-27, BR-2)", async () => {
  const a = await newBook(S.seller, { title: "Keep " + R, price: "30" });
  const b = await newBook(S.seller, { title: "Goes " + R, price: "40" });
  await call("POST", "/api/cart", { token: S.buyer.token, body: { book_id: a } });
  await call("POST", "/api/cart", { token: S.buyer.token, body: { book_id: b } });
  await call("POST", "/api/cart", { token: S.buyer2.token, body: { book_id: b } });
  assert.equal((await call("POST", "/api/orders/checkout", { token: S.buyer2.token, body: { ...ship, payment_method: "COD", book_ids: [b] } })).status, 201);
  let r = await call("GET", "/api/cart", { token: S.buyer.token });
  assert.equal(r.data.items.find((i) => i.book_id === b).available, false, "marked unavailable"); assert.equal(r.data.total, 30, "excluded from the total");
  r = await call("GET", "/api/orders/checkout/summary", { token: S.buyer.token });
  assert.equal(r.data.items.length, 1); assert.equal(r.data.unavailable.length, 1);
  r = await call("POST", "/api/orders/checkout", { token: S.buyer.token, body: { ...ship, payment_method: "COD" } });
  assert.equal(r.status, 409); assert.deepEqual(r.data.unavailable, [b]);
  assert.equal((await call("GET", "/api/cart", { token: S.buyer.token })).data.count, 2, "nothing saved, cart kept");
  r = await call("POST", "/api/orders/checkout", { token: S.buyer.token, body: { ...ship, payment_method: "COD", book_ids: [a] } });
  assert.equal(r.status, 201); assert.equal(r.data.total, 30);
});
test("4.5 online payment: gateway flow, webhook signature, failure, retry (SRS 3.3, 3.4, 4.5.2)", async () => {
  const id = await newBook(S.seller, { title: "Online " + R, price: "75.25" });
  await call("POST", "/api/cart", { token: S.buyer.token, body: { book_id: id } });
  await call("POST", "/api/cart", { token: S.buyer2.token, body: { book_id: id } });
  let r = await call("POST", "/api/orders/checkout", { token: S.buyer.token, body: { ...ship, payment_method: "SIMULATED" } });
  assert.equal(r.status, 201, JSON.stringify(r.data)); assert.equal(r.data.status, "Pending Payment"); assert.ok(r.data.payment_url);
  const o1 = r.data.order_id;
  assert.equal((await call("GET", "/api/books/" + id, { token: S.buyer.token })).data.status, "Available", "not sold before payment");
  assert.equal((await call("GET", "/api/cart", { token: S.buyer.token })).data.count, 1, "cart kept until paid");
  assert.equal((await call("POST", "/api/orders/checkout", { token: S.buyer2.token, body: { ...ship, payment_method: "COD", book_ids: [id] } })).status, 409, "book is held while the payment is open");
  assert.equal((await webhook(o1, "paid", "bad-signature")).status, 400, "unsigned/forged webhook rejected");
  assert.equal((await webhook(o1, "paid", "0".repeat(64))).status, 400);
  assert.equal((await call("GET", "/api/orders/" + o1, { token: S.buyer.token })).data.status, "Pending Payment", "forged webhook changed nothing");
  const page = await fetch(r.data.payment_url); const html = await page.text();
  assert.equal(page.status, 200); assert.ok(html.includes("Pay now")); assert.ok(!/card number/i.test(html));
  assert.equal((await fetch(r.data.payment_url.replace(/sig=\w+/, "sig=bad"))).status, 403, "gateway page needs the signed link");
  // the user cancels on the gateway page
  const url = new URL(r.data.payment_url);
  let c = await fetch(`${url.origin}/api/payments/mock/${o1}/complete`, { method: "POST", redirect: "manual", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `sig=${url.searchParams.get("sig")}&outcome=cancelled` });
  assert.equal(c.status, 303); assert.ok(c.headers.get("location").includes(`/payment/result?order_id=${o1}&status=cancelled`));
  r = await call("GET", "/api/orders/" + o1, { token: S.buyer.token });
  assert.equal(r.data.status, "Payment Failed"); assert.equal(r.data.items.length, 0);
  assert.equal((await call("GET", "/api/books/" + id, { token: S.buyer.token })).data.status, "Available", "book stays available");
  assert.ok(!(await call("GET", "/api/orders", { token: S.buyer.token })).data.items.some((x) => x.id === o1), "failed payments are not in the order list");
  // try again and pay
  r = await call("POST", "/api/orders/checkout", { token: S.buyer.token, body: { ...ship, payment_method: "SIMULATED" } });
  assert.equal(r.status, 201); const o2 = r.data.order_id;
  const u2 = new URL(r.data.payment_url);
  c = await fetch(`${u2.origin}/api/payments/mock/${o2}/complete`, { method: "POST", redirect: "manual", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `sig=${u2.searchParams.get("sig")}&outcome=paid` });
  assert.equal(c.status, 303); assert.ok(c.headers.get("location").includes("status=success"));
  r = await call("GET", "/api/orders/" + o2, { token: S.buyer.token });
  assert.equal(r.data.status, "Placed"); assert.equal(r.data.payment_method, "SIMULATED"); assert.equal(r.data.total, 75.25);
  assert.equal((await call("GET", "/api/books/" + id, { token: S.buyer.token })).data.error, "This book is no longer available");
  assert.equal((await call("GET", "/api/cart", { token: S.buyer.token })).data.count, 0, "cart emptied after confirmation");
  assert.equal((await webhook(o2, "paid")).data.result, "already_confirmed", "webhook is idempotent");
  assert.equal((await webhook(o2, "failed")).data.result, "ignored", "a late failure cannot undo a paid order");
  const tr = await call("GET", "/api/admin/transactions", { token: S.admin });
  const row = tr.data.items.find((x) => x.book_title === "Online " + R);
  assert.ok(row); assert.equal(row.amount, 75.25); assert.equal(row.payment_method, "SIMULATED");
  assert.equal((await call("GET", "/api/orders/sales", { token: S.seller.token })).data.items.filter((x) => x.order_id === o2).length, 1);
});
test("webhook with a valid signature but a bad order id is rejected", async () => {
  const raw = JSON.stringify({ order_id: "abc", status: "paid" });
  const r = await call("POST", "/api/payments/webhook", { raw, headers: { "Content-Type": "application/json", "x-gateway-signature": sign(raw) } });
  assert.equal(r.status, 400);
});
test("4.5 a failed payment keeps the books and the cart", async () => {
  const id = await newBook(S.seller, { title: "Fail " + R, price: "11" });
  await call("POST", "/api/cart", { token: S.buyer2.token, body: { book_id: id } });
  const r = await call("POST", "/api/orders/checkout", { token: S.buyer2.token, body: { ...ship, payment_method: "SIMULATED", book_ids: [id] } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal((await webhook(r.data.order_id, "failed")).data.result, "failed");
  assert.equal((await call("GET", "/api/orders/" + r.data.order_id, { token: S.buyer2.token })).data.status, "Payment Failed");
  assert.equal((await call("GET", "/api/books/" + id, { token: S.buyer2.token })).data.status, "Available");
  assert.ok((await call("GET", "/api/cart", { token: S.buyer2.token })).data.items.some((i) => i.book_id === id), "cart kept");
  assert.equal((await call("DELETE", "/api/books/" + id, { token: S.seller.token })).status, 200, "book is not locked any more");
});
test("4.9 - 4.11 admin: dashboard, books, users, transactions (REQ-44 to REQ-52)", async () => {
  const t = S.admin;
  let r = await call("GET", "/api/admin/dashboard", { token: t });
  for (const k of ["users", "books", "available_books", "sold_books", "transactions"]) assert.equal(typeof r.data[k], "number", k);
  assert.equal(r.data.books, r.data.available_books + r.data.sold_books);
  r = await call("GET", "/api/admin/books?status=Sold", { token: t }); assert.ok(r.data.items.length && r.data.items.every((b) => b.status === "Sold" && b.seller_name));
  r = await call("GET", "/api/admin/books?search=zebra%20book&status=Sold", { token: t }); assert.ok(r.data.items.some((b) => b.id === S.book));
  assert.equal((await call("GET", "/api/admin/books?status=Nope", { token: t })).status, 400);
  r = await call("GET", "/api/admin/users?search=" + S.seller.login_id, { token: t });
  assert.equal(r.data.items.length, 1); assert.equal(r.data.items[0].email, S.seller.email);
  assert.equal(JSON.stringify(r.data).includes("password"), false, "no password or hash (REQ-51)");
  r = await call("GET", "/api/admin/users?search=" + encodeURIComponent(S.seller.name), { token: t }); assert.ok(r.data.items.length >= 1, "search by name");
  const today = new Date().toISOString().slice(0, 10);
  r = await call("GET", `/api/admin/transactions?from=${today}&to=${today}`, { token: t });
  assert.ok(r.data.items.length > 0); const f = r.data.items[0];
  for (const k of ["id", "order_id", "created_at", "buyer_name", "seller_name", "book_title", "amount", "payment_method"]) assert.ok(f[k] !== undefined, k);
  const ts = r.data.items.map((x) => new Date(x.created_at).getTime()); assert.deepEqual(ts, [...ts].sort((a, b) => b - a), "newest first");
  r = await call("GET", "/api/admin/transactions?from=2000-01-01&to=2000-01-02", { token: t }); assert.equal(r.data.total, 0);
  assert.equal((await call("GET", "/api/admin/transactions?from=yesterday", { token: t })).status, 400);
  for (const m of ["POST", "PUT", "DELETE"]) assert.equal((await call(m, "/api/admin/transactions", { token: t, body: {} })).status, 405, m + " on transactions");
  const id = await newBook(S.seller, { title: "Bad listing " + R });
  assert.equal((await call("DELETE", "/api/admin/books/" + id, { token: S.seller.token })).status, 403, "a user cannot use the admin delete");
  assert.equal((await call("DELETE", "/api/admin/books/" + id, { token: t })).status, 200, "admin removes a listing (REQ-46)");
  assert.equal((await call("DELETE", "/api/admin/books/" + S.book, { token: t })).status, 409, "a book that is part of an order cannot be deleted");
});
test("4.2 logout ends the session (REQ-11)", async () => {
  const u = await newUser("logout");
  assert.equal((await call("GET", "/api/cart", { token: u.token })).status, 200);
  assert.equal((await call("POST", "/api/auth/logout", { token: u.token })).status, 200);
  assert.equal((await call("GET", "/api/cart", { token: u.token })).status, 401);
});
test("robustness: bad input never crashes the server (SRS 5.4)", async () => {
  assert.equal((await call("POST", "/api/auth/login", { raw: "{bad json", headers: { "Content-Type": "application/json" } })).status, 400);
  assert.equal((await call("GET", "/api/nope")).status, 404);
  assert.equal((await call("GET", "/api/books/abc", { token: S.buyer.token })).status, 404);
  assert.equal((await call("GET", "/api/books?page=-3&category_id=x", { token: S.buyer.token })).status, 400);
  assert.equal((await call("GET", "/api/books?page=-3", { token: S.buyer.token })).data.page, 1);
  assert.equal((await call("GET", "/api/health")).status, 200);
});
