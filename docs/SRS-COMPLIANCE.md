# SRS compliance (back end and database)

Written against SRS 2.0 ("lastver"). "Tested" = covered by `npm test` (17 end-to-end tests, all passing against MariaDB 10.11).
The user interface requirements (screens, messages shown to the user, confirmation dialogs) belong to the front end; section 3.1 items are listed at the end of `docs/API.md`.

## Decisions where the SRS contradicts itself or is silent
Please read these; two of them need a change in the SRS text so the document and the system say the same.

1. **Payment: real gateway or simulated?** The SRS says both. Sections 1.4 (goals), 2.2, 2.5, 2.7, 3.3, 3.4 and 4.5.1/4.5.2 describe a real third-party gateway with signed-webhook verification. But section 1.4 "Out of scope" still lists *real payment-gateway integration*, REQ-26 still says *Simulated Online Payment ... No real payment is processed*, TBD-5 asks about a simulated card form, and the data dictionary (Tables B.7 and B.9) allows only `COD` and `SIMULATED`. **I built the gateway flow of 4.5.2** (redirect, signed webhook, verification, failure and cancel handling) because it is described in the most places, and **kept the data dictionary exactly as written**: Online Payment is stored as `payment_method = 'SIMULATED'`. The gateway provider is not named in the SRS, so the project ships a **sandbox gateway** (`PAYMENT_PROVIDER=mock`) that behaves like a hosted gateway (hosted page, signed webhook) and never handles card data. A real provider = one new file in `server/src/services/payment/` with `createPayment` and `verifyWebhook` (needs a public HTTPS URL for the webhook, and its test mode for the demo).
   *To fix in the SRS:* remove "real payment-gateway integration" from the out-of-scope list, rewrite REQ-26 and TBD-5, and decide the stored value (`SIMULATED` today; `ONLINE` would be one `ALTER TABLE` and one constant, `ONLINE_METHOD` in `server/src/config/env.js`).
2. **No 9th table.** The SRS lists 8 tables and no place for a payment status or gateway reference, so none were added. The state of an online payment is the order status: `Placed`, `Pending Payment`, `Payment Failed` (the column is `VARCHAR(30)`, so no schema change).
3. **Open online order = books held.** While the payment is open the books stay `Available` (they are marked `Sold` only after the gateway confirms, as 4.5.2 says), but the order already holds them (`order_items.book_id` is unique, BR-3), so nobody else can buy them. An unpaid order is cancelled after 30 minutes (`PENDING_PAYMENT_MINUTES`), the books are released, and a failed or cancelled payment keeps the cart.
4. **Book sold to someone else while the payment is open** cannot happen because of point 3. If it ever did, the order becomes `Payment Failed`; refunds are out of scope (1.4), so that case would be handled by hand.
5. **Logout (REQ-11)** with signed tokens: the server remembers ended tokens until they expire. That list is in memory, so a server restart forgets it (tokens still expire after 2 hours; TBD-6).
6. **Admin and user areas are separate (BR-1, BR-6).** Browsing, cart, orders, selling are `403` for the admin; `/api/admin/*` is `403` for users.
7. **Checkout and unavailable books (REQ-23 vs REQ-27, activity diagram D.2.2).** The cart and summary mark sold books unavailable and leave them out. If a book is sold between the summary and the confirmation, the server saves nothing, answers `409` with the list, and the front end shows the summary again without them (send `book_ids`).
8. **Choices for details the SRS leaves open:** phone = 7-15 digits (optional `+`, spaces, dashes, brackets); login ID = 3-50 characters (letters, digits, `.` `_` `-`), not case-sensitive; ISBN = 10-20 characters of digits, `X`, `-`, space; page sizes 12 / 10 / 10 / 20; unpaid-order timeout 30 minutes; currency EGP (TBD-2 is resolved as EGP in BR-7; no maximum price is set beyond the column size); a sold book opened directly returns `404` with the SRS message.
9. **Small additions, no new tables:** `CHECK (price > 0)`, three indexes for the 5,000-book performance target, `GET /auth/me`, `POST /auth/logout`, `/api/health`.
10. **Class diagram D.1 does not match the data dictionary** (it has Address, CartItem quantity and price, Order.cancelOrder, and a Payment entity). The database follows Appendix B.2, the tables the SRS defines.

## Requirements
| Req | Implemented by | Tested |
|---|---|---|
| REQ-1 to REQ-3 registration form fields, required, e-mail and phone format, duplicate login ID or e-mail (also an admin username) | `POST /auth/register` | yes |
| REQ-4, REQ-5 password rule, bcrypt hash only | register; `users.password_hash` | yes |
| REQ-6 role "User" only, no admin through registration | `users` has no admin; admins only by `scripts/createAdmin.js` | yes |
| REQ-7, REQ-8 login (admins, then users), generic error | `POST /auth/login` | yes |
| REQ-9 login for everything except Register and Login | `requireAuth` on every other route; `401` | yes |
| REQ-10 role checks on the server | `requireUser`, `requireAdmin`; `403` | yes |
| REQ-11 session ends at logout and after 2 hours | `POST /auth/logout`, token expiry | yes (logout) |
| REQ-12 list Available books, 12 per page, newest first, cover/title/author/price/condition | `GET /books` | yes |
| REQ-13 details: title, author, category, description, condition, price, ISBN, seller, date | `GET /books/:id` | yes |
| REQ-14 to REQ-15 search (title, author, category), category filter, price sort | `GET /books?...` | yes |
| REQ-16 sold books never listed; sold book message | list; `GET /books/:id` | yes |
| REQ-17 "No books found" | `message` in the empty list | yes |
| REQ-18 to REQ-20 add to cart, quantity 1, no duplicate, not your own book | `POST /cart` | yes |
| REQ-21, REQ-22 cart items, remove, total, kept after logout | `GET`/`DELETE /cart`; table `cart_items` | yes |
| REQ-23 sold book marked unavailable and excluded from checkout | `available` flag, summary, total | yes |
| REQ-24, REQ-25 order summary; shipping form pre-filled and editable | `GET /orders/checkout/summary` | yes |
| REQ-26 two payment methods | `COD` and `SIMULATED` (Online Payment); see decision 1 | yes |
| REQ-27 re-check availability, tell the user | checkout `409` with `unavailable` | yes |
| REQ-28 order with number, buyer, date, shipping, payment method, total, status "Placed" | `POST /orders/checkout` | yes |
| REQ-29 Sold + order + transaction in one database transaction, no double sale | `orderService.js` (row locks, unique `book_id`) | yes (race test) |
| REQ-30 a transaction record for every order | one `transactions` row per sold book (together they are the order's record) | yes |
| REQ-31 cart emptied, confirmation | checkout response with `order_id` | yes |
| REQ-32 to REQ-34 My Orders, details, own orders only | `GET /orders`, `/orders/:id` | yes |
| REQ-35 to REQ-38 sell form, required fields, price rule, JPG/PNG up to 2 MB, seller, status Available | `POST /books` (checked on the real file bytes, generated file name) | yes |
| REQ-39, REQ-40 My Listings; edit and delete only while Available | `GET /books/mine`, `PUT`/`DELETE /books/:id` | yes |
| REQ-41 to REQ-43 My Sales, buyer name/phone/address, only the seller | `GET /orders/sales` | yes |
| REQ-44, REQ-45 admin: all books, search by title, status filter | `GET /admin/books` | yes |
| REQ-46 admin removes a listing | `DELETE /admin/books/:id` (same rules as the seller) | yes |
| REQ-47, REQ-48 transactions list, date range | `GET /admin/transactions` | yes |
| REQ-49 transactions read-only | any other method `405` | yes |
| REQ-50 to REQ-52 users list, no passwords, search by name or login ID | `GET /admin/users` | yes |

## Business rules and non-functional requirements
| Item | How |
|---|---|
| BR-1 only logged-in users | all user routes require a user token |
| BR-2 no buying your own book | checked when adding to the cart and again at checkout |
| BR-3 one copy, sold once | unique `order_items.book_id` and `transactions.book_id`, row locks, `UPDATE ... WHERE status='Available'` |
| BR-4 only the seller edits or deletes, only while Available | `403` / `409` |
| BR-5 buyer details only to the seller and the admin | `/orders/sales`, `/admin/transactions` |
| BR-6 admin monitors only, created by the developers | separate `admins` table, no buy/sell routes for admins |
| 5.1 performance, pagination | every list is paginated; indexes on `books(status, created_at)`, `orders`, `transactions` |
| 5.2 database transaction for orders, confirmation before delete, backup | `orderService.js`; the delete confirmation is a front-end dialog; `mysqldump` command in the README |
| 5.3 security | bcrypt, signed tokens with expiry, role checks on every route, parameterised SQL everywhere, validation on the server, uploads checked for type and size and stored under generated names, login attempts limited, security headers (helmet), no card data stored; HTTPS when deployed |
| 5.4 reliability | a global error handler answers `500 { error: "Server error" }` and never crashes the app |
| 6 initial data | `npm run db:seed`: one admin, the categories, 8 sample books with covers |
