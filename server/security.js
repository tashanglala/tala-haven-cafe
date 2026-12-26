const crypto = require('crypto');
const { db } = require('./db'), cfg = require('./config');
const COOKIE = cfg.prod ? '__Host-th_sid' : 'th_sid';
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const cookieOpts = () => ({ httpOnly: true, sameSite: 'strict', secure: cfg.prod, path: '/', maxAge: cfg.sessionDays * 864e5 });

function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url'), csrf = crypto.randomBytes(24).toString('base64url');
  db.prepare('INSERT INTO sessions(token_hash,user_id,csrf,expires_at) VALUES(?,?,?,?)').run(sha(token), userId, csrf, Date.now() + cfg.sessionDays * 864e5);
  res.cookie(COOKIE, token, cookieOpts());
  return csrf;
}
function destroySession(req, res) {
  const t = req.cookies[COOKIE]; if (t) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(sha(t));
  res.clearCookie(COOKIE, { ...cookieOpts(), maxAge: undefined });
}
// Attach req.user on every request (null if not signed in)
function loadUser(req, _res, next) {
  req.user = null; const t = req.cookies[COOKIE];
  if (t) {
    const row = db.prepare(`SELECT u.id,u.email,u.name,u.phone,u.role,u.active,s.csrf,s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?`).get(sha(t));
    if (row && row.expires_at > Date.now() && row.active) req.user = row;
    else if (row) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(sha(t));
  }
  next();
}
// Block cross-site writes: same-origin check + per-session CSRF token header
function csrfGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (origin && new URL(origin).host !== req.get('host')) return res.status(403).json({ error: 'Cross-site request blocked.' });
  if (req.path === '/auth/login' || req.path === '/auth/register') return next(); // no session yet; protected by origin check + SameSite + rate limit
  if (!req.user && req.path === '/orders') return next(); // guest pickup: origin check above, rate limit on the route
  if (!req.user || req.get('x-csrf-token') !== req.user.csrf) return res.status(403).json({ error: 'Session expired. Please refresh and try again.' });
  next();
}
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Please sign in.' });
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'You do not have access to that.' });
  next();
};
const page = (...roles) => (req, res, next) => {
  if (!req.user) return res.redirect('/login?next=' + encodeURIComponent(req.originalUrl));
  if (!roles.includes(req.user.role)) return res.status(403).send('Not allowed');
  next();
};
module.exports = { createSession, destroySession, loadUser, csrfGuard, requireRole, page };