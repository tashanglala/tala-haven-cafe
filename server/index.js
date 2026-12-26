const express = require('express'), helmet = require('helmet'), compression = require('compression'), cookieParser = require('cookie-parser');
const { rateLimit } = require('express-rate-limit'), path = require('path');
const cfg = require('./config');
require('./seed')();
const { loadUser, csrfGuard, page } = require('./security');

const app = express();
app.disable('x-powered-by');
if (cfg.trustProxy) app.set('trust proxy', cfg.trustProxy);

app.use(helmet({
  contentSecurityPolicy: { directives: {
    defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'"], imgSrc: ["'self'", 'data:', 'blob:'], fontSrc: ["'self'"],
    connectSrc: ["'self'"], objectSrc: ["'none'"], baseUri: ["'self'"], formAction: ["'self'"], frameAncestors: ["'none'"],
    upgradeInsecureRequests: cfg.prod ? [] : null } },
  hsts: cfg.prod ? { maxAge: 31536000, includeSubDomains: true } : false,
  crossOriginEmbedderPolicy: false,
}));
app.use(compression());
app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());
app.use(loadUser);

// ---- API ----
const api = express.Router();
api.use(rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false, message: { error: 'Slow down a little.' } }));
api.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
api.use(csrfGuard);
api.use('/auth', require('./routes/auth'));
api.use('/admin', require('./routes/admin'));
api.use('/staff', require('./routes/staff'));
api.use('/', require('./routes/public'));
api.use((_req, res) => res.status(404).json({ error: 'Not found.' }));
app.use('/api', api);

// ---- Portals: the HTML *and* the JavaScript are only sent to the right signed-in role ----
const priv = f => path.join(__dirname, 'private', f);
const ROLE_ALLOW = { customer: ['customer', 'staff', 'admin'], staff: ['staff', 'admin'], admin: ['admin'] };
app.get('/portal/:role(customer|staff|admin)', (req, res, next) => page(...ROLE_ALLOW[req.params.role])(req, res, next), (_req, res) => { res.set('Cache-Control', 'no-store'); res.sendFile(priv('portal.html')); });
app.get('/portal/js/:role(customer|staff|admin).js', (req, res, next) => page(...ROLE_ALLOW[req.params.role])(req, res, next), (req, res) => { res.set('Cache-Control', 'no-store'); res.sendFile(priv(req.params.role + '.js')); });

// ---- Public site (only /public is exposed; server code, DB and .env are never reachable) ----
app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'], index: 'index.html', maxAge: cfg.prod ? '7d' : 0, dotfiles: 'ignore' }));
app.use((_req, res) => res.status(404).sendFile(path.join(__dirname, '..', 'public', '404.html')));
app.use((err, _req, res, _next) => {
  if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message });
  console.error(err); res.status(500).json({ error: 'Something went wrong on our side. Please try again.' }); // never leak stack traces
});
module.exports = app; // used by api/index.js on Vercel
if (!process.env.VERCEL) app.listen(cfg.port, () => console.log('Tala Haven Cafe running on http://localhost:' + cfg.port));
