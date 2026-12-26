<p align="center"><img src="docs/banner.png" alt="Tala Haven Cafe: picture menu, counter POS and reservations" width="100%"></p>

<p align="center">
  <a href="#run-it"><img alt="Run the app" src="https://img.shields.io/badge/Run_the_app-2f4a26?style=for-the-badge"></a>
  <a href="#how-to-use-it"><img alt="How to use it" src="https://img.shields.io/badge/How_to_use_it-486a34?style=for-the-badge"></a>
  <a href="#roles"><img alt="Roles" src="https://img.shields.io/badge/Roles-486a34?style=for-the-badge"></a>
  <a href="#developer-guide"><img alt="Developer guide" src="https://img.shields.io/badge/Developer_guide-486a34?style=for-the-badge"></a>
</p>

<p align="center">
  <img alt="Node 22.13 or newer" src="https://img.shields.io/badge/Node-22.13%2B-2f4a26"> <img alt="Express 4" src="https://img.shields.io/badge/Express-4-2f4a26"> <img alt="SQLite, built in" src="https://img.shields.io/badge/SQLite-built_in-2f4a26"> <img alt="Currency: PHP" src="https://img.shields.io/badge/currency-PHP-2f4a26">
</p>

**Tala Haven Cafe** is one app for running a cafe. Customers browse a picture menu, order pickup or delivery and reserve a table. Staff run the counter, the order queue and the stock. The owner watches sales, prices, the team and attendance.

## The journey of an order

<p align="center"><img src="docs/journey.png" alt="Browse, order, prepare, ready, paid" width="100%"></p>

## How to use it

| I want to | Go to | Sign in? |
|---|---|---|
| See the menu and stores | `/order`, `/stores` | No |
| Order for pickup | `/order` | No, pay at the counter |
| Order for delivery | `/order` | Yes |
| Reserve a table | **Reserve a table** on the menu or home page | Yes |
| Sell at the counter | Staff portal, **Counter** | Staff or admin |
| Check attendance | Admin portal, **Activity** | Admin |

Staff should call the customer to confirm each delivery and reservation. Sign-in does not verify a person's identity.

## Roles

| Role | Created by | Can do |
|---|---|---|
| **Customer** | Registers at `/login?mode=register` | Order, reserve a table, track orders |
| **Staff** | Admin, under **Team** | Dashboard, counter POS, order queue, ingredients, bookings |
| **Admin** | `.env` on first start | Sales, menu and prices, ingredients, team, activity and attendance |

Activity and attendance records are deleted after **7 days**. Export or back up anything needed for payroll.

## Run it

```bash
npm install
cp .env.example .env      # set ADMIN_EMAIL and ADMIN_PASSWORD
npm start                 # http://localhost:3000
```

To test, start the server, then run this in a second terminal. Use a test database, because the tests create accounts and orders.

```bash
BASE=http://localhost:3000 ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=yourpassword npm test
```

## Developer guide

### Menu, POS and branches
- The menu and branch list are in `server/catalog.js`. Change names and prices in **Admin → Menu**.
- Pictures are in `public/assets/menu/`. Replace a file with your own photo of the same name (4:3, about 800×600).
- Counter payments by GCash, Maya and card are only *recorded*. No online payment is connected.
- Ingredient stock is shared by all branches. The printed slip is not a BIR official receipt.

### Security

| Old single file | Now |
|---|---|
| "Sign in" = pick a role, no password | Real accounts: bcrypt-hashed passwords, 7-day httpOnly session cookie, lockout after 5 wrong passwords, rate limits |
| Anyone could open DevTools and become Admin | Role checked on **every** API call; the Admin/Staff pages *and their JavaScript* are never sent to the wrong role |
| Prices, totals and stock calculated in the browser | Calculated by the server inside a database transaction; tampered prices are ignored |
| Everything (data, logic, 29 MB of images) in one file | `public/` (site + assets) · `server/` (API, never downloadable) · `data/` (SQLite file) |
| No protection against injected scripts | Strict Content-Security-Policy (no inline scripts or styles), escaped output, validated input (zod), parameterised SQL |
| No CSRF protection | SameSite=Strict cookie + per-session CSRF token + same-origin check |

Also: audit log of sign-ins, price changes and team changes; stack traces never leak; customers can only register as `customer` (staff/admin are created by an admin).

## Deploying (checklist)
1. Host with HTTPS (Render, Railway, Fly.io, a VPS + Nginx/Caddy). Set `NODE_ENV=production` and `TRUST_PROXY=1` behind a proxy.
2. Put `DB_PATH` on a **persistent disk** (SQLite is a file; free tiers that wipe the disk will lose orders).
3. Set a strong `ADMIN_PASSWORD` in the host's environment settings, never in the code. Never commit `.env`.
4. Back up `data/haven.db` regularly.

## Layout
```
public/    index.html (3D homepage) · login.html · css/ · js/ · assets/ (cup frames, fonts) · vendor/three.min.js
server/    index.js · db.js · security.js · seed.js · routes/ (auth, public, staff, admin) · private/ (portal pages, role-gated)
test/      smoke.js
```