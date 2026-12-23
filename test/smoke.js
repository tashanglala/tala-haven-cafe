// Run with the server up:  BASE=http://localhost:3000 ADMIN_EMAIL=.. ADMIN_PASSWORD=.. npm test
const BASE = process.env.BASE || 'http://localhost:3100';
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('  FAIL', m)); if (c) console.log('  ok  ', m); };
function jar() { let ck = '', csrf = ''; return {
  async call(method, url, body, opt = {}) {
    const r = await fetch(BASE + url, { method, redirect: 'manual', headers: { 'Content-Type': 'application/json', cookie: ck, ...(opt.noCsrf ? {} : { 'x-csrf-token': csrf }), ...(opt.origin ? { origin: opt.origin } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.getSetCookie?.() || []; if (sc.length) ck = sc.map(c => c.split(';')[0]).join('; ');
    const d = await r.json().catch(() => ({})); if (d.user && d.user.csrf) csrf = d.user.csrf; return { s: r.status, d, h: r.headers };
  }, get ck() { return ck; } }; }
(async () => {
  const anon = jar(), cust = jar(), admin = jar(), email = 'c' + Date.now() + '@test.dev';
  console.log('Access control');
  ok((await anon.call('GET', '/api/admin/sales')).s === 401, 'anonymous cannot read admin API');
  ok((await fetch(BASE + '/portal/admin', { redirect: 'manual' })).status === 302, 'anonymous is redirected away from /portal/admin');
  ok((await fetch(BASE + '/portal/js/admin.js', { redirect: 'manual' })).status === 302, 'admin JavaScript is not sent to anonymous visitors');
  ok((await fetch(BASE + '/server/db.js')).status === 404 && (await fetch(BASE + '/.env')).status === 404 && (await fetch(BASE + '/data/haven.db')).status === 404, 'server code, .env and database are not downloadable');
  console.log('Customer');
  const bad = await cust.call('POST', '/api/auth/register', { name: 'T', email, phone: '0917 000 0000', password: 'short' }); ok(bad.s === 400, 'weak password rejected');
  const reg = await cust.call('POST', '/api/auth/register', { name: 'Test Customer', email, phone: '0917 000 0000', password: 'Strong-pass-123', role: 'admin' });
  ok(reg.s === 201 && reg.d.user.role === 'customer', 'registering with role:"admin" still makes a customer');
  ok((await cust.call('GET', '/api/admin/sales')).s === 403, 'customer cannot use admin API');
  ok((await cust.call('POST', '/api/staff/pos', { items: [{ id: 1, qty: 1 }], cash: 999 })).s === 403, 'customer cannot use the counter API');
  ok((await fetch(BASE + '/portal/admin', { headers: { cookie: cust.ck }, redirect: 'manual' })).status === 403, 'customer is refused the admin page');
  ok((await cust.call('POST', '/api/orders', { mode: 'Pickup', items: [{ id: 1, qty: 1 }], name: 'T', phone: '0917 000 0000' }, { noCsrf: true })).s === 403, 'writes without the CSRF token are blocked');
  ok((await cust.call('POST', '/api/orders', { mode: 'Pickup', items: [{ id: 1, qty: 1 }], name: 'Test', phone: '0917 000 0000' }, { origin: 'https://evil.example' })).s === 403, 'cross-site origin is blocked');
  const o = await cust.call('POST', '/api/orders', { mode: 'Pickup', items: [{ id: 1, qty: 2, price: 1 }], name: 'Test', phone: '0917 000 0000', total: 1 });
  ok(o.s === 201 && o.d.total === 330, 'price is computed on the server (tampered price ignored): P' + o.d.total);
  ok((await cust.call('POST', '/api/orders', { mode: 'Pickup', items: [{ id: 1, qty: 999 }], name: 'Test', phone: '0917 000 0000' })).s === 400, 'absurd quantity rejected');
  ok((await cust.call('POST', '/api/orders', { mode: 'Pickup', items: [{ id: 1, qty: 1 }], name: "<img src=x onerror=alert(1)>", phone: '0917 000 0000' })).s === 201, 'markup in a name is stored as text (escaped on display)');
  ok((await cust.call('GET', '/api/orders/mine')).d.orders.length === 2, 'customer sees only their orders');
  console.log('Login protection');
  for (let i = 0; i < 5; i++) await anon.call('POST', '/api/auth/login', { email, password: 'wrong-password-' + i });
  const locked = await anon.call('POST', '/api/auth/login', { email, password: 'Strong-pass-123' });
  ok(locked.s === 429, 'account locks after 5 wrong passwords (even the right one is refused)');
  console.log('Admin & staff');
  const a = await admin.call('POST', '/api/auth/login', { email: process.env.ADMIN_EMAIL || 'admin@tala.test', password: process.env.ADMIN_PASSWORD || 'Haven-Admin-2026' });
  ok(a.s === 200 && a.d.user.role === 'admin', 'admin can sign in');
  ok((await fetch(BASE + '/portal/js/admin.js', { headers: { cookie: admin.ck } })).status === 200, 'admin receives the admin script');
  const t = await admin.call('POST', '/api/admin/team', { name: 'Barista Bea', email: 'bea' + Date.now() + '@test.dev', password: 'Temp-pass-12345', role: 'staff' }); ok(t.s === 201, 'admin creates a staff account');
  const sale = await admin.call('POST', '/api/staff/pos', { items: [{ id: 4, qty: 1 }], cash: 200 }); ok(sale.s === 201 && sale.d.change === 90, 'counter sale gives correct change');
  ok((await admin.call('POST', '/api/staff/pos', { items: [{ id: 4, qty: 1 }], cash: 50 })).s === 400, 'insufficient cash refused');
  const stock = (await admin.call('GET', '/api/staff/ingredients')).d.ingredients.find(i => i.name.startsWith('Cups'));
  ok(stock && stock.stock === 496, 'cups were deducted from stock automatically (' + (stock && stock.stock) + ' left)');
  console.log('POS');
  const menu = (await anon.call('GET', '/api/menu')).d.items;
  ok(menu.length >= 40 && (await fetch(BASE + menu[0].image)).status === 200, 'full menu with pictures is public (' + menu.length + ' items)');
  const silog = menu.find(m => m.slug === 'tapsilog');
  const s1 = await admin.call('POST', '/api/staff/pos', { items: [{ id: silog.id, qty: 1, opts: ['egg'] }], cash: 300, branch: 'naga' });
  ok(s1.s === 201 && s1.d.total === 270, 'add-ons are priced by the server');
  const s2 = await admin.call('POST', '/api/staff/pos', { items: [{ id: silog.id, qty: 1 }], cash: 200, senior: true, discountId: 'SC-1234' });
  ok(s2.s === 201 && s2.d.total === 175 && s2.d.change === 25, 'Senior/PWD: VAT removed then 20% off');
  ok((await admin.call('POST', '/api/staff/pos', { items: [{ id: silog.id, qty: 1 }], cash: 500, senior: true })).s === 400, 'discount needs an ID number');
  ok((await admin.call('POST', '/api/staff/pos', { items: [{ id: silog.id, qty: 1, opts: ['oat'] }], cash: 500 })).s === 400, 'wrong add-on for an item is refused');
  ok((await admin.call('POST', '/api/staff/pos', { items: [{ id: silog.id, qty: 1 }], payment: 'GCash', branch: 'mars' })).s === 400, 'unknown branch is refused');
  const sales = (await admin.call('GET', '/api/admin/sales')).d; ok(sales.byBranch.some(b => b.k === 'Magsaysay Avenue'), 'sales are reported by branch');
  const hdr = (await fetch(BASE + '/')).headers; ok(/script-src 'self'/.test(hdr.get('content-security-policy') || '') && hdr.get('x-content-type-options') === 'nosniff' && !hdr.get('x-powered-by'), 'security headers (CSP, nosniff) set; x-powered-by hidden');
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
