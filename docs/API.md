# API reference (for the front-end developer)

Base: `http://localhost:5000`, all paths start with `/api`. JSON in and out (images use `multipart/form-data`).
All JSON keys are `snake_case`. Money is a number in **EGP** (show it as `price.toFixed(2) + " EGP"`). Dates are ISO strings (UTC).
Images: `image` is a path such as `/uploads/abc.jpg`; use it directly as `<img src>`.

## Basics
**Login token.** After login send `Authorization: Bearer <token>` on every request except register and login. The token lasts 2 hours. Any `401` on a logged-in request means the session ended: clear the token and go to the Login page (REQ-9, REQ-11).

**Roles.** `user` can browse, buy and sell. `admin` can only use `/api/admin/*` and `/api/auth/*` (BR-6). A wrong role gets `403`.

**Errors** are always `{ "error": "message" }`. Validation errors add one message per field, show them next to the inputs:
```json
{ "error": "Validation failed", "fields": { "email": "Invalid e-mail format", "password": "Password must be at least 8 characters with at least one letter and one digit" } }
```
Status codes: `400` invalid input, `401` not logged in or wrong login, `403` not allowed, `404` not found, `409` conflict (duplicate, already sold, rule broken), `413`/`429` too large / too many login attempts, `500` `{ "error": "Server error" }`, `502` payment gateway not reachable.

**Lists** are paginated: `{ "items": [...], "page": 1, "pages": 3, "total": 30 }`, query `?page=2`. Page size: books 12, orders 10, sales 10, admin lists 20.

## Authentication
| Call | Body | Success | Notes |
|---|---|---|---|
| `POST /auth/register` | `name, email, login_id, password, confirm_password, phone, address` | `201 { message }` | Then go to Login with a success message. `409` with `fields.email` / `fields.login_id` when it already exists. Password: 8+ characters with a letter and a digit. login_id: 3-50 characters (letters, digits, `.` `_` `-`). |
| `POST /auth/login` | `login_id, password` | `200 { token, user: { id, name, role }, expires_in }` | One login for users **and** the admin; `role` is `"user"` or `"admin"`: go to Books (`/`) or to the Admin Dashboard. Failure: `401 { error: "Invalid login ID or password" }` (same text for both mistakes). |
| `POST /auth/logout` | none | `200 { message }` | The token stops working at once. Then clear it and go to Login. |
| `GET /auth/me` | none | user: `{ id, name, login_id, email, phone, address, created_at, role }`; admin: `{ id, name, role }` | |

## Books (role user)
**Book** (list item): `{ id, title, author, price, image, book_condition, category_id, category_name, seller_id, seller_name, status, created_at }`. The details call adds `isbn` and `description`. `book_condition` is `New`, `Like New`, `Good` or `Acceptable`. `status` is `Available` or `Sold`.

| Call | Notes |
|---|---|
| `GET /books?search=&category_id=&sort=&page=` | Only `Available` books, newest first. `sort`: `newest` (default), `price_asc`, `price_desc`. `search` is partial and case-insensitive over title, author and category. When nothing matches: `{ items: [], total: 0, message: "No books found" }`. |
| `GET /books/categories` | `[{ id, name }]` for the filter and the sell form. |
| `GET /books/mine?page=` | Own listings, any status (My Listings). |
| `GET /books/:id` | Details. A sold book: `404 { error: "This book is no longer available" }`. |
| `POST /books` | **multipart/form-data**: `title, author, category_id, book_condition, price` (required), `isbn, description` (optional) and the file in the field **`image`** (required, JPG or PNG, max 2 MB). `201 { id, message }`. Field errors in `fields` (including `fields.image`). |
| `PUT /books/:id` | Same fields (image optional). Only the owner (`403`), only while Available: sold book gives `409 "Cannot modify a sold book"`. |
| `DELETE /books/:id` | Same rules. The book also leaves every cart. A book that is part of an order: `409 "This book is part of an order and cannot be deleted"`. Ask for confirmation first (`window.confirm`). |

## Cart (role user)
Every book has quantity 1. The cart is kept on the server (it is still there after logout).
| Call | Success |
|---|---|
| `GET /cart` | `{ items: [{ book_id, title, author, price, image, status, seller_name, available, added_at }], count, total }`. `available: false` = sold to someone else, or held by another buyer's open payment: show it as unavailable. `total` counts available books only. |
| `POST /cart` `{ "book_id": 5 }` | `201 { message, count, total }` (use `count` for the cart counter). `403 "You cannot buy your own book"`, `409 "This book is already in your cart"`, `404 "This book is no longer available"`. |
| `DELETE /cart/:book_id` | `{ message, count, total }` |

## Checkout and orders (role user)
**1. Summary** `GET /orders/checkout/summary` -> `{ items, unavailable, total, shipping: { ship_name, ship_address, ship_city, ship_phone }, payment_methods: [{ value, label }] }`. `shipping` is pre-filled from the profile (the city is empty: the user types it). Show `items` and `total`; tell the user about `unavailable` books (they are left out of the order).

**2. Confirm** `POST /orders/checkout`
```json
{ "ship_name": "...", "ship_address": "...", "ship_city": "Cairo", "ship_phone": "0101234567",
  "payment_method": "COD", "book_ids": [5, 9] }
```
`payment_method` is `"COD"` (Cash on Delivery) or `"SIMULATED"` (= **Online Payment**, the value written in the SRS data dictionary). `book_ids` = the ids shown in the summary (recommended; without it all cart books are used).

* **Cash on Delivery** -> `201 { order_id, status: "Placed", total, payment_method: "COD", message }`. The books are sold, the cart is empty: show the confirmation page with the order number.
* **Online Payment** -> `201 { order_id, status: "Pending Payment", total, payment_method: "SIMULATED", payment_url }`. Do `window.location.href = payment_url`. The user pays (or cancels) on the gateway page, then the gateway sends the browser back to **`{FRONTEND_URL}/payment/result?order_id=12&status=success|failed|cancelled`**. On that page call `GET /orders/:id` and trust its `status`, not the URL:
  * `Placed` -> payment confirmed: show the order confirmation.
  * `Payment Failed` -> show "payment unsuccessful"; the books are still available and the cart is kept, so the user can go back and try again.
  * `Pending Payment` -> the confirmation has not arrived yet; ask again after a second or two.
  An unpaid online order is cancelled automatically after 30 minutes and its books are released.
* `409 { error: "Some books are no longer available", unavailable: [ids] }` -> nothing was saved. Tell the user, remove those books from the summary and let them confirm again with the rest.
* `403 "You cannot buy your own book"`, `400` for an empty cart, `400 + fields` for missing shipping data.

**3. History**
| Call | Success |
|---|---|
| `GET /orders?page=` | `{ items: [{ id, created_at, item_count, total, status }], ... }` newest first. Includes `Pending Payment`; failed payments are not listed. |
| `GET /orders/:id` | `{ id, created_at, status, total, payment_method, ship_name, ship_address, ship_city, ship_phone, items: [{ book_id, title, image, price_at_purchase, seller_id, seller_name }] }`. Someone else's order: `404`. |
| `GET /orders/sales?page=` | My Sales (View Buyer): `{ items: [{ order_id, book_id, title, price, sale_date, buyer_name, buyer_phone, ship_address, ship_city }] }`. Only the seller sees this. |

## Admin (role admin, read-only except removing a listing)
| Call | Success |
|---|---|
| `GET /admin/dashboard` | `{ users, books, available_books, sold_books, transactions }` |
| `GET /admin/books?search=&status=Available\|Sold&page=` | `{ items: [{ id, title, author, price, image, seller_id, seller_name, status, created_at }], ... }` (search by title) |
| `DELETE /admin/books/:id` | `{ message }`. Same rules as the seller's delete (a book in an order: `409`). |
| `GET /admin/users?search=&page=` | `{ items: [{ id, name, login_id, email, phone, address, created_at }], ... }` (search by name or login ID; never a password) |
| `GET /admin/transactions?from=YYYY-MM-DD&to=YYYY-MM-DD&page=` | `{ items: [{ id, order_id, created_at, buyer_name, seller_name, book_title, amount, payment_method }], ... }` newest first. Any other method gives `405` (read-only). |

## Payment gateway endpoints (not called by React)
`POST /payments/webhook` is called by the gateway with a signature in the `x-gateway-signature` header. With the sandbox gateway, `GET /payments/mock/:orderId?sig=...` is the page behind `payment_url`.

## Things the front end must do (SRS section 3.1 and 5.3)
Show only the navigation links of the current role and a Logout button; messages after every action; confirmation before deleting; escape user text when showing it (React does this, never use `dangerouslySetInnerHTML`); redirect to Login when a request returns `401`.
