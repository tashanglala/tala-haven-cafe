const router = require('express').Router();
const bcrypt = require('bcryptjs'), { rateLimit } = require('express-rate-limit');
const { db, audit } = require('../db'), cfg = require('../config');
const { createSession, destroySession } = require('../security');
const { validate, wrap, ip, z } = require('../util');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts. Try again in a few minutes.' } });
const DUMMY = bcrypt.hashSync('not-a-real-password', cfg.bcryptCost); // equalises timing when the email doesn't exist
const pub = (u, csrf) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, csrf });

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email.').max(120),
  phone: z.string().trim().regex(/^[0-9+()\- ]{7,20}$/, 'Enter a valid mobile number.'),
  password: z.string().min(10, 'Use at least 10 characters.').max(72, 'Password is too long.')
    .refine(p => /[a-zA-Z]/.test(p) && /[0-9]/.test(p), 'Use letters and at least one number.'),
});
router.post('/register', limiter, validate(registerSchema), wrap((req, res) => {
  const { name, email, phone, password } = req.body;
  if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) return res.status(409).json({ error: 'That email already has an account. Try signing in.' });
  const id = db.prepare("INSERT INTO users(email,name,phone,password_hash,role) VALUES(?,?,?,?,'customer')").run(email, name, phone, bcrypt.hashSync(password, cfg.bcryptCost)).lastInsertRowid; // role is ALWAYS customer here
  audit(id, 'user.register', email, ip(req));
  res.status(201).json({ user: pub({ id, name, email, phone, role: 'customer' }, createSession(res, id)) });
}));

const loginSchema = z.object({ email: z.string().trim().toLowerCase().email().max(120), password: z.string().min(1).max(72) });
router.post('/login', limiter, validate(loginSchema), wrap((req, res) => {
  const { email, password } = req.body, u = db.prepare('SELECT * FROM users WHERE email=?').get(email);
  const fail = () => res.status(401).json({ error: 'Email or password is incorrect.' });
  if (u && u.locked_until > Date.now()) return res.status(429).json({ error: 'Too many wrong passwords. Try again in 15 minutes.' });
  const ok = bcrypt.compareSync(password, u ? u.password_hash : DUMMY);
  if (!u || !ok || !u.active) {
    if (u) { const n = u.failed_logins + 1; db.prepare('UPDATE users SET failed_logins=?,locked_until=? WHERE id=?').run(n >= 5 ? 0 : n, n >= 5 ? Date.now() + 15 * 60 * 1000 : 0, u.id); audit(u.id, 'login.fail', email, ip(req)); }
    return fail();
  }
  db.prepare('UPDATE users SET failed_logins=0,locked_until=0 WHERE id=?').run(u.id);
  audit(u.id, 'login.ok', email, ip(req));
  res.json({ user: pub(u, createSession(res, u.id)) });
}));
router.post('/logout', (req, res) => { if (req.user) audit(req.user.id, 'logout', req.user.email || '', ip(req)); destroySession(req, res); res.json({ ok: true }); });
router.get('/me', (req, res) => res.json({ user: req.user ? pub(req.user, req.user.csrf) : null }));
module.exports = router;