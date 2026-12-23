// Runs automatically on startup. Creates menu, ingredients and the first admin ONLY if they don't exist yet.
const bcrypt = require('bcryptjs'), crypto = require('crypto');
const { db, audit } = require('./db'), cfg = require('./config');
const { INGREDIENTS, ITEMS } = require('./catalog');

// Adds the catalogue once. Items you already have keep their names, prices and stock.
const seedCatalog = db.transaction(() => {
  if (db.prepare('PRAGMA user_version').get().user_version >= 2) return;
  for (const [key, name, unit, full] of INGREDIENTS) {
    const old = db.prepare('SELECT full FROM ingredients WHERE key=?').get(key);
    if (!old) db.prepare('INSERT INTO ingredients(key,name,unit,stock,full) VALUES(?,?,?,?,?)').run(key, name, unit, full, full);
    else if (full > old.full) db.prepare('UPDATE ingredients SET stock=stock+?, full=? WHERE key=?').run(full - old.full, full, key); // bigger shelf for a bigger menu
  }
  const rIns = db.prepare('INSERT OR IGNORE INTO recipes(item_id,ingredient_id,amount) VALUES(?,(SELECT id FROM ingredients WHERE key=?),?)');
  ITEMS.forEach(([slug, name, blurb, price, category, recipe], i) => {
    const old = db.prepare('SELECT id FROM menu_items WHERE lower(name)=lower(?)').get(name);
    if (old) return db.prepare('UPDATE menu_items SET slug=?,category=? WHERE id=?').run(slug, category, old.id);
    const id = db.prepare('INSERT INTO menu_items(name,blurb,price,theme,slug,category) VALUES(?,?,?,?,?,?)').run(name, blurb, price, i % 4, slug, category).lastInsertRowid;
    for (const [k, a] of Object.entries(recipe)) rIns.run(id, k, a);
  });
  db.exec('PRAGMA user_version = 2');
});

function seed() {
  seedCatalog();
  const wantEmail = cfg.admin.email, wantPw = cfg.admin.password;
  if (wantEmail && wantPw && !db.prepare('SELECT 1 FROM users WHERE email=?').get(wantEmail)) {
    // the owner's account from .env is created even if another admin already exists
    const id = db.prepare("INSERT INTO users(email,name,password_hash,role) VALUES(?,?,?,'admin')").run(wantEmail, cfg.admin.name, bcrypt.hashSync(wantPw, cfg.bcryptCost)).lastInsertRowid;
    audit(id, 'admin.created', wantEmail); console.log('\n  Admin account ready -> ' + wantEmail + '\n');
  } else if (!db.prepare("SELECT 1 FROM users WHERE role='admin' LIMIT 1").get()) {
    const email = wantEmail || 'admin@tala-haven.local';
    let pw = wantPw, generated = false;
    if (!pw) { pw = crypto.randomBytes(9).toString('base64url'); generated = true; }
    const id = db.prepare("INSERT INTO users(email,name,password_hash,role) VALUES(?,?,?,'admin')").run(email, cfg.admin.name, bcrypt.hashSync(pw, cfg.bcryptCost)).lastInsertRowid;
    audit(id, 'admin.created', email);
    console.log('\n  First admin created -> ' + email + (generated ? '\n  Temporary password (shown once, change it): ' + pw : '') + '\n');
  }
  if (wantPw && wantPw.length < 10) console.log('  Warning: ADMIN_PASSWORD is shorter than 10 characters. Use a longer one before publishing.');
}

// npm run reset-admin: make ADMIN_EMAIL / ADMIN_PASSWORD from .env the working admin login (fixes forgotten passwords and lockouts)
function resetAdmin() {
  const { email, password, name } = cfg.admin;
  if (!email || !password) { console.log('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first.'); process.exit(1); }
  const hash = bcrypt.hashSync(password, cfg.bcryptCost), u = db.prepare('SELECT id FROM users WHERE email=?').get(email);
  if (u) { db.prepare("UPDATE users SET password_hash=?,role='admin',active=1,failed_logins=0,locked_until=0 WHERE id=?").run(hash, u.id); db.prepare('DELETE FROM sessions WHERE user_id=?').run(u.id); audit(u.id, 'admin.reset', email); }
  else audit(db.prepare("INSERT INTO users(email,name,password_hash,role) VALUES(?,?,?,'admin')").run(email, name, hash).lastInsertRowid, 'admin.created', email);
  console.log('Done. You can now sign in as ' + email + ' with the ADMIN_PASSWORD in your .env.');
}
module.exports = seed;
if (require.main === module) { seed(); if (process.argv.includes('--reset-admin')) resetAdmin(); else console.log('Seed complete.'); }