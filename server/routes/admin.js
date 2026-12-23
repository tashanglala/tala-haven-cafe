const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { db, audit } = require('../db'), cfg = require('../config');
const { wrap, validate, withItems, branchName, HttpError, ip, z } = require('../util');
const { requireRole } = require('../security');
router.use(requireRole('admin'));

router.get('/sales', wrap((_req, res) => {
  const sum = w => db.prepare(`SELECT COUNT(*) n, COALESCE(SUM(total),0) t FROM orders WHERE status=3 ${w}`).get();
  const today = sum("AND date(paid_at,'localtime')=date('now','localtime')"), all = sum('');
  const byDrink = db.prepare(`SELECT oi.name, SUM(oi.qty) qty FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE o.status=3 GROUP BY oi.name ORDER BY qty DESC`).all();
  const recent = withItems(db.prepare('SELECT id,mode,status,total,branch,paid_at FROM orders WHERE status=3 ORDER BY id DESC LIMIT 9').all());
  const group = col => db.prepare(`SELECT ${col} k, COUNT(*) n, SUM(total) t FROM orders WHERE status=3 GROUP BY ${col} ORDER BY t DESC`).all();
  res.json({ today, all, byDrink, recent, byBranch: group('branch').map(r => ({ ...r, k: branchName(r.k) || 'Not recorded' })), byPayment: group('payment').map(r => ({ ...r, k: r.k || 'Pay on pickup / delivery' })) });
}));

const menuSchema = z.object({ name: z.string().trim().min(2).max(60), blurb: z.string().trim().max(80).default(''), price: z.number().int().min(1).max(5000), active: z.boolean().default(true) });
router.get('/menu', wrap((_req, res) => res.json({ categories: require('../catalog').CATEGORIES, items: db.prepare('SELECT id,name,blurb,price,active,slug,category FROM menu_items ORDER BY id').all() })));
router.patch('/menu/:id', validate(menuSchema), wrap((req, res) => {
  const b = req.body, r = db.prepare('UPDATE menu_items SET name=?,blurb=?,price=?,active=? WHERE id=?').run(b.name, b.blurb, b.price, +b.active, +req.params.id);
  if (!r.changes) throw new HttpError(404, 'Item not found.');
  audit(req.user.id, 'menu.update', req.params.id + ' ' + b.name + ' P' + b.price, ip(req)); res.json({ ok: true });
}));

router.get('/team', wrap((_req, res) => res.json({ team: db.prepare("SELECT id,name,email,role,active,created_at FROM users WHERE role IN('staff','admin') ORDER BY id").all() })));
const teamSchema = z.object({ name: z.string().trim().min(2).max(60), email: z.string().trim().toLowerCase().email().max(120), role: z.enum(['staff', 'admin']),
  password: z.string().min(10, 'Use at least 10 characters.').max(72) });
router.post('/team', validate(teamSchema), wrap((req, res) => {
  const b = req.body; if (db.prepare('SELECT 1 FROM users WHERE email=?').get(b.email)) throw new HttpError(409, 'That email is already registered.');
  const id = db.prepare('INSERT INTO users(email,name,password_hash,role) VALUES(?,?,?,?)').run(b.email, b.name, bcrypt.hashSync(b.password, cfg.bcryptCost), b.role).lastInsertRowid;
  audit(req.user.id, 'team.create', b.email + ' as ' + b.role, ip(req)); res.status(201).json({ id });
}));
router.patch('/team/:id', validate(z.object({ active: z.boolean().optional(), password: z.string().min(10).max(72).optional() })), wrap((req, res) => {
  const id = +req.params.id, u = db.prepare("SELECT id FROM users WHERE id=? AND role IN('staff','admin')").get(id);
  if (!u) throw new HttpError(404, 'Team member not found.');
  if (id === req.user.id && req.body.active === false) throw new HttpError(400, 'You cannot disable your own account.');
  if (req.body.active !== undefined) db.prepare('UPDATE users SET active=? WHERE id=?').run(+req.body.active, id);
  if (req.body.password) db.prepare('UPDATE users SET password_hash=?,failed_logins=0,locked_until=0 WHERE id=?').run(bcrypt.hashSync(req.body.password, cfg.bcryptCost), id);
  if (req.body.active === false || req.body.password) db.prepare('DELETE FROM sessions WHERE user_id=?').run(id); // kick them out immediately
  audit(req.user.id, 'team.update', id + ' ' + JSON.stringify({ active: req.body.active, pw: !!req.body.password }), ip(req)); res.json({ ok: true });
}));
router.get('/audit', wrap((_req, res) => res.json({ log: db.prepare('SELECT a.at,a.action,a.detail,a.ip,u.email FROM audit a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 40').all() })));
module.exports = router;
