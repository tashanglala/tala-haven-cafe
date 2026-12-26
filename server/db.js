const { DatabaseSync } = require('node:sqlite'); // built into Node 22.13+ (no compiler needed)
const fs = require('fs'), path = require('path');
const cfg = require('./config');
fs.mkdirSync(path.dirname(cfg.dbPath), { recursive: true });
const raw = new DatabaseSync(cfg.dbPath);
raw.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
const db = {
  prepare: sql => raw.prepare(sql), exec: sql => raw.exec(sql),
  // all-or-nothing: if anything throws inside, every change in it is undone
  transaction: fn => (...args) => { raw.exec('BEGIN IMMEDIATE'); try { const r = fn(...args); raw.exec('COMMIT'); return r; } catch (e) { raw.exec('ROLLBACK'); throw e; } },
};

db.exec(`
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL, phone TEXT DEFAULT '',
  password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN('customer','staff','admin')) DEFAULT 'customer',
  active INTEGER NOT NULL DEFAULT 1, failed_logins INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS sessions(
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL, expires_at INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS ingredients(
  id INTEGER PRIMARY KEY, key TEXT NOT NULL UNIQUE, name TEXT NOT NULL, unit TEXT NOT NULL,
  stock REAL NOT NULL DEFAULT 0 CHECK(stock>=0), full REAL NOT NULL);
CREATE TABLE IF NOT EXISTS menu_items(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, blurb TEXT NOT NULL DEFAULT '', price INTEGER NOT NULL CHECK(price>0),
  theme INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS recipes(
  item_id INTEGER NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  ingredient_id INTEGER NOT NULL REFERENCES ingredients(id), amount REAL NOT NULL, PRIMARY KEY(item_id,ingredient_id));
CREATE TABLE IF NOT EXISTS orders(
  id INTEGER PRIMARY KEY, user_id INTEGER REFERENCES users(id), mode TEXT NOT NULL CHECK(mode IN('Pickup','Delivery','Counter')),
  status INTEGER NOT NULL DEFAULT 0 CHECK(status BETWEEN 0 AND 3), total INTEGER NOT NULL,
  who TEXT DEFAULT '', phone TEXT DEFAULT '', address TEXT DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')), paid_at TEXT);
CREATE TABLE IF NOT EXISTS order_items(
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE, item_id INTEGER NOT NULL REFERENCES menu_items(id),
  name TEXT NOT NULL, qty INTEGER NOT NULL, price INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS bookings(
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), name TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL,
  guests INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','confirmed','declined')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS audit(
  id INTEGER PRIMARY KEY, user_id INTEGER, action TEXT NOT NULL, detail TEXT DEFAULT '', ip TEXT DEFAULT '', at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id); CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
`);

// columns added in the multi-branch POS update (safe to run on an existing database)
for (const [table, col, type] of [['menu_items', 'slug', "TEXT NOT NULL DEFAULT ''"], ['menu_items', 'category', "TEXT NOT NULL DEFAULT 'coffee'"],
  ['orders', 'branch', "TEXT NOT NULL DEFAULT ''"], ['orders', 'service', "TEXT NOT NULL DEFAULT ''"], ['orders', 'payment', "TEXT NOT NULL DEFAULT ''"],
  ['orders', 'discount', 'REAL NOT NULL DEFAULT 0'], ['orders', 'discount_id', "TEXT NOT NULL DEFAULT ''"], ['order_items', 'note', "TEXT NOT NULL DEFAULT ''"]]) {
  if (!raw.prepare(`PRAGMA table_info(${table})`).all().some(c => c.name === col)) raw.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${type}`);
}

// activity is kept for 7 days only
const purgeAudit = () => db.prepare("DELETE FROM audit WHERE at < datetime('now','-7 days')").run();
purgeAudit();
setInterval(purgeAudit, 60 * 60 * 1000).unref();
const audit = (userId, action, detail = '', ip = '') => db.prepare('INSERT INTO audit(user_id,action,detail,ip) VALUES(?,?,?,?)').run(userId || null, action, String(detail).slice(0, 300), ip);
module.exports = { db, audit };