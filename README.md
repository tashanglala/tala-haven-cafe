# Tala Haven Cafe — full-stack site

Node.js (22.13 or newer) + Express + SQLite (built in, nothing to compile). The old single `index.html` is now a real app: a public 3D homepage, a login/registration page, and three portals (Customer, Staff, Admin) that are enforced **on the server**.

## Run it

```bash
npm install
cp .env.example .env      # set ADMIN_EMAIL and ADMIN_PASSWORD (or leave the password blank to get a random one printed once)
npm start                 # http://localhost:3000
npm test                  # with the server running: 23 security + feature checks
```

## Menu, POS and branches
- `/order` is the picture menu with a category sidebar and order panel. The staff **Counter** tab and the customer **Menu & order** tab use the same screen.
- Counter: dine-in or take-out, sizes and add-ons, Cash / GCash / Maya / Card, Senior/PWD discount with ID number, printable slip. GCash, Maya and card are only *recorded*; no online payment is connected.
- The menu and branch list are in `server/catalog.js`. Names and prices can be changed in Admin -> Menu (the catalogue is only added to the database once).
- Pictures are illustrations in `public/assets/menu/`. Replace any file with your own photo of the same name (4:3, about 800x600).
- Ingredient stock is shared by all branches. The printed slip is not a BIR official receipt.

## What changed and why it is safer

| Old single file | Now |
|---|---|
| "Sign in" = pick a role, no password | Real accounts: bcrypt-hashed passwords, 7-day httpOnly session cookie, lockout after 5 wrong passwords, rate limits |
| Anyone could open DevTools and become Admin | Role checked on **every** API call; the Admin/Staff pages *and their JavaScript* are never sent to the wrong role |
| Prices, totals and stock calculated in the browser | Calculated by the server inside a database transaction; tampered prices are ignored |
| Everything (data, logic, 29 MB of images) in one file | `public/` (site + assets) · `server/` (API, never downloadable) · `data/` (SQLite file) |
| No protection against injected scripts | Strict Content-Security-Policy (no inline scripts or styles), escaped output, validated input (zod), parameterised SQL |
| No CSRF protection | SameSite=Strict cookie + per-session CSRF token + same-origin check |

Also: audit log of sign-ins, price changes and team changes; stack traces never leak; customers can only register as `customer` (staff/admin are created by an admin).

## Accounts
- **Customer** — register on `/login?mode=register`: order ahead, book a table, track orders.
- **Staff** — created by an admin (Admin → Team): counter sales with change, order queue, ingredients, bookings.
- **Admin** — sales dashboard, edit menu & prices, ingredients, team accounts, activity log.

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
