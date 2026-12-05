# Online Book Reselling: back end and database

Node.js + Express + MySQL, written to **SRS 2.0** (Online Book Reselling).
It exposes a JSON REST API; the React front end only has to call it.

| Folder | What is in it |
|---|---|
| `db/schema.sql` | The database: the 8 tables of SRS Appendix B.2 and the starting categories |
| `server/` | The API (`src/` code, `scripts/`, `tests/`) |
| `docs/API.md` | **For the front-end developer:** every endpoint, request, response and message |
| `docs/SRS-COMPLIANCE.md` | Every SRS requirement mapped to its endpoint, and the decisions taken where the SRS is unclear |

## Run it (5 minutes)
1. Install **Node.js 20 or newer** and **MySQL 8** (MariaDB 10.6+ also works).
2. In `server/`: `npm install`
3. Copy `server/.env.example` to `server/.env` and set `DB_USER`, `DB_PASSWORD` and a long random `JWT_SECRET`.
4. Create the database: `npm run db:init`
   (to wipe everything and start again: `npm run db:init -- --reset`)
5. Add the initial data (admin account, sample books): `npm run db:seed`
6. Start the API: `npm run dev` (it listens on http://localhost:5000, check http://localhost:5000/api/health)

Accounts created by `db:seed` (demo only, change the admin password for real use):

| Role | Login ID | Password |
|---|---|---|
| Admin | `admin` | `Admin1234` |
| User (seller) | `demo_seller1`, `demo_seller2` | `Demo1234` |
| User (buyer) | `demo_buyer` | `Demo1234` |

Another admin: `npm run admin:create -- <username> <password>`.

## Connect the React app
- The React app runs on `http://localhost:5173` (set `FRONTEND_URL` in `.env` if it differs; CORS is limited to it).
- With the Vite proxy from the project skeleton (`/api` and `/uploads` forwarded to port 5000) the front end can call `/api/...` directly and show images with the `image` path it receives (for example `/uploads/abc.jpg`).
- Send the login token as `Authorization: Bearer <token>`. Read `docs/API.md` first.

## Payments
Online payment follows the gateway flow of SRS 3.3, 3.4 and 4.5.2: the user is redirected to the gateway, the gateway confirms with a **signed webhook**, the server verifies it, then marks the books sold. For the demo the server includes a **sandbox gateway** (`PAYMENT_PROVIDER=mock`): `payment_url` opens a page with "Pay now / Simulate a failed payment / Cancel" buttons and no card data. A real provider is one file in `server/src/services/payment/` (see `mockGateway.js` for the 2 functions it needs). Details: `docs/SRS-COMPLIANCE.md`.

## Tests
With the server running and the database seeded: `npm test` (17 end-to-end tests: every feature of SRS section 4, the payment flow, two buyers racing for one book, roles, validation and the admin area).

## Before a demonstration (SRS 5.2)
Export the database: `mysqldump -u root -p bookstore > backup.sql`

## Production notes
Set `NODE_ENV=production`, a real `JWT_SECRET` and `PAYMENT_WEBHOOK_SECRET`, serve the site over HTTPS (SRS 5.3), and run the API behind a reverse proxy.
