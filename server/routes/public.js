const router = require('express').Router();
const { db } = require('../db'), { wrap, validate, cartSchema, branchSchema, insertOrder, withItems, HttpError, z } = require('../util');
const { CATEGORIES, BRANCHES, addonsFor } = require('../catalog');
const { requireRole } = require('../security');

// Public menu; "available" says whether there is enough stock to make one more
router.get('/menu', wrap((_req, res) => {
  const items = db.prepare('SELECT id,name,blurb,price,theme,slug,category FROM menu_items WHERE active=1 ORDER BY id').all().map(m => {
    const short = db.prepare('SELECT 1 FROM recipes r JOIN ingredients i ON i.id=r.ingredient_id WHERE r.item_id=? AND i.stock<r.amount').get(m.id);
    return { ...m, available: !short, image: m.slug ? '/assets/menu/' + m.slug + '.webp' : '/assets/cup-final.png', addons: addonsFor(m.category) };
  });
  res.json({ items, categories: CATEGORIES });
}));
router.get('/branches', (_req, res) => res.json({ branches: BRANCHES }));

const orderSchema = z.object({
  mode: z.enum(['Pickup', 'Delivery']), items: cartSchema, branch: branchSchema.default(BRANCHES[0].id),
  name: z.string().trim().min(2).max(60), phone: z.string().trim().regex(/^[0-9+()\- ]{7,20}$/, 'Enter a valid mobile number.'),
  address: z.string().trim().max(200).optional().default(''),
}).refine(o => o.mode !== 'Delivery' || o.address.length >= 6, { message: 'Add a delivery address.', path: ['address'] });

router.post('/orders', requireRole('customer', 'staff', 'admin'), validate(orderSchema), wrap((req, res) => {
  const b = req.body;
  const out = db.transaction(() => insertOrder({ userId: req.user.id, mode: b.mode, status: 0, who: b.name, phone: b.phone, address: b.mode === 'Delivery' ? b.address : '', cart: b.items, branch: b.branch }))();
  res.status(201).json(out);
}));
router.get('/orders/mine', requireRole('customer', 'staff', 'admin'), wrap((req, res) =>
  res.json({ orders: withItems(db.prepare('SELECT id,mode,status,total,branch,created_at FROM orders WHERE user_id=? ORDER BY id DESC LIMIT 50').all(req.user.id)) })));

const bookSchema = z.object({
  name: z.string().trim().min(2).max(60), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a date.'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Pick a time.'), guests: z.number().int().min(1, 'At least 1 guest.').max(12, 'For more than 12 guests, please ask the staff.'),
}).refine(b => b.date >= new Date().toISOString().slice(0, 10), { message: 'Pick a date that has not passed.', path: ['date'] });
router.post('/bookings', requireRole('customer', 'staff', 'admin'), validate(bookSchema), wrap((req, res) => {
  const b = req.body;
  const id = db.prepare('INSERT INTO bookings(user_id,name,date,time,guests) VALUES(?,?,?,?,?)').run(req.user.id, b.name, b.date, b.time, b.guests).lastInsertRowid;
  res.status(201).json({ id });
}));
router.get('/bookings/mine', requireRole('customer', 'staff', 'admin'), wrap((req, res) =>
  res.json({ bookings: db.prepare('SELECT id,name,date,time,guests,status FROM bookings WHERE user_id=? ORDER BY date DESC,time DESC LIMIT 50').all(req.user.id) })));
module.exports = router;
