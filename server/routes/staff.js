const router = require('express').Router();
const { db, audit } = require('../db'), { wrap, validate, cartSchema, branchSchema, insertOrder, branchName, withItems, HttpError, ip, z } = require('../util');
const { BRANCHES } = require('../catalog');
const { requireRole } = require('../security');
router.use(requireRole('staff', 'admin'));

router.get('/orders', wrap((_req, res) => res.json({ orders: withItems(db.prepare('SELECT id,mode,status,total,who,phone,address,branch,created_at FROM orders WHERE status<3 ORDER BY id').all()) })));
router.post('/orders/:id/advance', wrap((req, res) => {
  const r = db.prepare('UPDATE orders SET status=status+1, paid_at=CASE WHEN status+1=3 THEN datetime(\'now\') ELSE paid_at END WHERE id=? AND status<3').run(+req.params.id);
  if (!r.changes) throw new HttpError(404, 'That order is already finished or does not exist.');
  res.json({ ok: true });
}));
const posSchema = z.object({
  items: cartSchema, cash: z.number().min(0).max(1e6).default(0), branch: branchSchema.default(BRANCHES[0].id),
  service: z.enum(['Dine-in', 'Take-out']).default('Dine-in'), payment: z.enum(['Cash', 'GCash', 'Maya', 'Card']).default('Cash'),
  discountId: z.string().trim().max(30).default(''), senior: z.boolean().default(false),
}).refine(b => !b.senior || b.discountId.length >= 4, { message: 'Enter the Senior / PWD ID number.' });
router.post('/pos', validate(posSchema), wrap((req, res) => {
  const b = req.body;
  const out = db.transaction(() => {
    const o = insertOrder({ userId: req.user.id, mode: 'Counter', status: 3, who: 'Counter sale', cart: b.items, branch: b.branch, service: b.service, payment: b.payment, discountId: b.senior ? b.discountId : '' });
    const cash = b.payment === 'Cash' ? b.cash : o.total; // GCash / Maya / card are collected on their own terminal, for the exact amount
    if (cash < o.total) throw new HttpError(400, 'Cash received is less than the total (₱' + o.total.toFixed(2) + ').');
    return { ...o, cash, change: Math.round((cash - o.total) * 100) / 100, branchName: branchName(b.branch), service: b.service, payment: b.payment };
  })();
  res.status(201).json(out);
}));
router.get('/ingredients', wrap((_req, res) => res.json({ ingredients: db.prepare('SELECT id,name,unit,stock,full FROM ingredients ORDER BY id').all() })));
router.post('/ingredients/:id/restock', wrap((req, res) => {
  const r = db.prepare('UPDATE ingredients SET stock=MIN(full,stock+full/2) WHERE id=?').run(+req.params.id);
  if (!r.changes) throw new HttpError(404, 'Ingredient not found.');
  audit(req.user.id, 'stock.restock', req.params.id, ip(req)); res.json({ ok: true });
}));
router.get('/bookings', wrap((_req, res) => res.json({ bookings: db.prepare("SELECT id,name,date,time,guests,status FROM bookings WHERE date>=date('now','-1 day') ORDER BY date,time").all() })));
router.post('/bookings/:id/:action(confirm|decline)', wrap((req, res) => {
  const r = db.prepare('UPDATE bookings SET status=? WHERE id=?').run(req.params.action === 'confirm' ? 'confirmed' : 'declined', +req.params.id);
  if (!r.changes) throw new HttpError(404, 'Booking not found.'); res.json({ ok: true });
}));
module.exports = router;
