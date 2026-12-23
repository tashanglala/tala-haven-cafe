const { z } = require('zod'), { db } = require('./db');
const { BRANCHES, addonsFor } = require('./catalog');
const validate = schema => (req, res, next) => {
  const r = schema.safeParse(req.body);
  if (!r.success) return res.status(400).json({ error: r.error.issues[0].message });
  req.body = r.data; next();
};
const wrap = fn => (req, res, next) => { try { fn(req, res, next); } catch (e) { next(e); } };
const ip = req => req.ip || '';
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

const cartSchema = z.array(z.object({ id: z.number().int().positive(), qty: z.number().int().min(1).max(20), opts: z.array(z.string().max(20)).max(6).optional().default([]) }))
  .min(1, 'Add an item first.').max(40);
const branchSchema = z.enum(BRANCHES.map(b => b.id), { message: 'Choose a branch.' });
const round2 = n => Math.round(n * 100) / 100;

// Price, add-ons and stock are ALWAYS computed here on the server, never trusted from the browser.
function priceAndReserve(cart) {
  const items = []; let total = 0; const need = {};
  const ingredientId = key => db.prepare('SELECT id FROM ingredients WHERE key=?').get(key).id;
  const use = (id, amt) => { need[id] = (need[id] || 0) + amt; };
  for (const { id, qty, opts = [] } of cart) {
    const m = db.prepare('SELECT id,name,price,category FROM menu_items WHERE id=? AND active=1').get(id);
    if (!m) throw new HttpError(400, 'One of those items is no longer on the menu.');
    let price = m.price; const labels = [], chosen = new Set(opts);
    for (const group of addonsFor(m.category)) {
      const picked = group.choices.filter(c => chosen.delete(c[0]));
      if (!group.multi && picked.length > 1) throw new HttpError(400, 'Choose only one ' + group.label.toLowerCase() + '.');
      for (const [key, label, extra] of picked) { price += extra; if (key !== 'regular') labels.push(label); }
    }
    if (chosen.size) throw new HttpError(400, 'That add-on is not available for ' + m.name + '.');
    items.push({ ...m, price, qty, note: labels.join(', ') }); total += price * qty;
    const large = opts.includes('large'), oat = opts.includes('oat'), milk = ingredientId('milk'), cups = ingredientId('cups');
    for (const r of db.prepare('SELECT ingredient_id i, amount FROM recipes WHERE item_id=?').all(id)) {
      if (oat && r.i === milk) continue;
      use(r.i, r.amount * qty * (large && r.i !== cups ? 1.3 : 1));
    }
    if (opts.includes('shot')) use(ingredientId('beans'), 18 * qty);
    if (opts.includes('rice')) use(ingredientId('garlicrice'), 200 * qty);
    if (opts.includes('egg')) use(ingredientId('eggs'), qty);
  }
  for (const [iid, amt] of Object.entries(need)) {
    const ing = db.prepare('SELECT name,stock FROM ingredients WHERE id=?').get(+iid);
    if (ing.stock < amt) throw new HttpError(409, 'Not enough ' + ing.name.toLowerCase() + ' for that order.');
  }
  const dec = db.prepare('UPDATE ingredients SET stock=stock-? WHERE id=?');
  for (const [iid, amt] of Object.entries(need)) dec.run(amt, +iid);
  return { items, total };
}
function insertOrder({ userId, mode, status, who, phone, address, cart, branch, service, payment, discountId }) {
  const priced = priceAndReserve(cart), gross = priced.total;
  // Senior / PWD: remove 12% VAT, then take 20% off the VAT-exempt amount
  const total = discountId ? round2(gross / 1.12 * 0.8) : gross, discount = round2(gross - total);
  const id = db.prepare('INSERT INTO orders(user_id,mode,status,total,who,phone,address,paid_at,branch,service,payment,discount,discount_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(userId || null, mode, status, total, who || '', phone || '', address || '', status === 3 ? new Date().toISOString().replace('T', ' ').slice(0, 19) : null,
      branch, service || '', payment || '', discount, discountId || '').lastInsertRowid;
  const oi = db.prepare('INSERT INTO order_items(order_id,item_id,name,qty,price,note) VALUES(?,?,?,?,?,?)');
  for (const i of priced.items) oi.run(id, i.id, i.name, i.qty, i.price, i.note);
  return { id: Number(id), total, gross, discount, items: priced.items.map(({ name, qty, price, note }) => ({ name, qty, price, note })) };
}
const branchName = id => (BRANCHES.find(b => b.id === id) || {}).name || '';
const withItems = rows => rows.map(o => ({ ...o, branchName: branchName(o.branch), items: db.prepare('SELECT name,qty,price,note FROM order_items WHERE order_id=?').all(o.id) }));
module.exports = { validate, wrap, ip, HttpError, cartSchema, branchSchema, insertOrder, withItems, branchName, z };
