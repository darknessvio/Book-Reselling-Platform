# Online Book Reselling

Online Book Reselling is a full-stack web marketplace where registered users buy and resell second-hand books. Each listing is a single physical copy: once it is sold, it is gone. Administrators monitor books, users and transactions through a read-only dashboard but cannot buy or sell.

The project was built by a team of 7 for a university course. It follows a written Software Requirements Specification (SRS), and every requirement is mapped to an API endpoint in `docs/SRS-COMPLIANCE.md`.

## Features

Users
- Register and log in
- Browse, search and filter books by category, with pagination
- Add books to a cart and check out with Cash on Delivery or online payment
- Manage their own listings (edit or delete while a book is available)
- View their orders and their sales, including the buyer's delivery details

Administrators
- Dashboard with totals for users, books, sold books and transactions
- Read-only views of all books, users and transactions
- Removal of listings that break the rules

## Security

- Passwords hashed with bcrypt (bcryptjs)
- JWT sessions with an expiry time, sent as `Authorization: Bearer <token>`
- Role-based access control enforced on the server
- Rate limiting on the login endpoint to slow brute-force attacks
- Helmet security headers and CORS restricted to the front-end origin
- Parameterised SQL queries
- Upload validation on file type and size
- Payment confirmations accepted only through a webhook verified with an HMAC-SHA256 signature
- Secrets kept in `.env`, which is excluded from version control

## Data integrity

Checkout runs inside a database transaction, and UNIQUE constraints on sold items guarantee that one copy can only be sold once. An automated end-to-end test has two buyers race for the same book to prove it.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Axios, React Router 7 |
| Backend | Node.js, Express |
| Database | MySQL 8 (InnoDB, utf8mb4) through mysql2 |
| Security | bcryptjs, jsonwebtoken, helmet, express-rate-limit, multer |

## How to run it

Prerequisites: Node.js 20 or newer, and MySQL 8 (MariaDB 10.6+ also works).

1. Clone the repository

```bash
git clone https://github.com/darknessvio/Book-Reselling-Platform.git
cd Book-Reselling-Platform
```

2. Set up the back end

```bash
cd server
npm install
cp .env.example .env
```

Open `server/.env` and set `DB_USER`, `DB_PASSWORD` and a long random `JWT_SECRET`.

3. Create and seed the database

```bash
npm run db:init      # creates the database from db/schema.sql
npm run db:seed      # admin account and sample books
```

To wipe everything and start again: `npm run db:init -- --reset`

4. Start the API

```bash
npm run dev
```

The API listens on http://localhost:5000. Check http://localhost:5000/api/health.

5. Start the front end (in a second terminal)

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` and `/uploads` to port 5000. If the front end runs on a different address, set `FRONTEND_URL` in `server/.env`.

The seed script creates demo accounts for testing only. Change the admin password before any real use.

## Tests

With the server running and the database seeded:

```bash
cd server
npm test
```

17 end-to-end tests cover every feature in SRS section 4, the payment flow, role checks, validation, the admin area, and two buyers racing for one book.

## Documentation

| File | Contents |
|---|---|
| `docs/API.md` | Every endpoint, request, response and error message |
| `docs/SRS-COMPLIANCE.md` | Each SRS requirement mapped to its endpoint, plus decisions where the SRS was unclear |
| `docs/BACKEND.md` | Back-end and database handoff notes |
| `db/schema.sql` | The 8 tables of SRS Appendix B.2 and the starting categories |

## Roadmap

- Deploy to a hosted server
- Connect a real payment provider (the gateway is behind an adapter, and the sandbox provider is used for the demo)
- Ratings, reviews, order cancellation and refunds

## Team

Built by a team of 7. Maintained by Omar.
