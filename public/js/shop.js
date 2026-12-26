/* The POS: category sidebar + picture menu + order panel. Used by /order, the customer portal and the staff counter.
   All prices shown here are a preview; the server recalculates every order. */
window.TH.shop = (() => {
  const { esc, money, req, toast } = TH;
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };
  const states = {};

  return async function mount(root, { mode, me, onDone }) {
    const counter = mode === 'counter';
    const [menu, br] = await Promise.all([req('GET', '/menu'), req('GET', '/branches')]);
    const S = states[mode] ||= { cart: store.get('th_cart_' + mode, []), cat: 'all', q: '', service: 'Dine-in', how: 'Pickup', payment: 'Cash', cash: '', senior: false, discountId: '', form: {} };
    const branches = br.branches, items = menu.items;
    let branch = store.get('th_branch', branches[0].id); if (!branches.some(b => b.id === branch)) branch = branches[0].id;
    const item = id => items.find(i => i.id === id);
    const choices = i => i.addons.flatMap(g => g.choices);
    const unit = l => item(l.id).price + choices(item(l.id)).filter(c => l.opts.includes(c[0])).reduce((t, c) => t + c[2], 0);
    const labels = l => choices(item(l.id)).filter(c => l.opts.includes(c[0]) && c[0] !== 'regular').map(c => c[1]).join(', ');
    S.cart = S.cart.filter(l => item(l.id));
    const gross = () => S.cart.reduce((t, l) => t + unit(l) * l.qty, 0);
    const due = () => counter && S.senior ? Math.round(gross() / 1.12 * 80) / 100 : gross();
    const count = () => S.cart.reduce((t, l) => t + l.qty, 0);

    root.innerHTML = `<div class="shop">
      <aside class="shop-side">
        <label class="f" for="s-branch">${counter ? 'This branch' : 'Order from'}</label>
        <select id="s-branch">${[...new Set(branches.map(b => b.region))].map(r => `<optgroup label="${esc(r)}">${branches.filter(b => b.region === r).map(b => `<option value="${b.id}" ${b.id === branch ? 'selected' : ''}>${esc(b.name)}, ${esc(b.city)}</option>`).join('')}</optgroup>`).join('')}</select>
        <nav class="shop-cats" aria-label="Menu categories"></nav>
      </aside>
      <section class="shop-main">
        <div class="shop-bar"><h2 class="shop-title"></h2><input id="s-q" type="search" placeholder="Search the menu" aria-label="Search the menu" value="${esc(S.q)}"></div>
        <div class="shop-grid"></div>
      </section>
      <aside class="shop-cart" aria-label="Current order"></aside>
      <button type="button" class="btn go shop-jump" data-s="jump"></button>
      <dialog class="shop-dlg"></dialog>
    </div>`;
    const $ = sel => root.querySelector(sel), dlg = $('.shop-dlg');

    // Wide screens: branch and categories live in the sidebar. Phones: above the menu.
    const side = $('.shop-side'), shopEl = $('.shop'), wide = matchMedia('(min-width:760px)');
    const place = () => { const slot = document.querySelector('.rail-slot'); if (!shopEl.isConnected) return; if (slot && wide.matches) slot.replaceChildren(side); else shopEl.prepend(side); };
    wide.addEventListener('change', place); place();
    side.addEventListener('click', e => { const el = e.target.closest('[data-s="cat"]'); if (!el) return; e.stopPropagation(); S.cat = el.dataset.v; S.q = $('#s-q').value = ''; drawCats(); drawGrid(); scrollTo(0, 0); });
    side.addEventListener('change', e => { if (e.target.id === 's-branch') { branch = e.target.value; store.set('th_branch', branch); } });
    function drawCats() {
      side.querySelector('.shop-cats').innerHTML = [['all', 'Everything'], ...menu.categories].map(([k, label]) =>
        `<button type="button" class="shop-cat ${S.cat === k ? 'on' : ''}" data-s="cat" data-v="${k}" aria-pressed="${S.cat === k}"><span>${esc(label)}</span><em>${k === 'all' ? items.length : items.filter(i => i.category === k).length}</em></button>`).join('');
    }
    const card = i => `<button type="button" class="shop-item" data-s="pick" data-id="${i.id}" ${i.available ? '' : 'disabled'}>
      <img src="${esc(i.image)}" alt="" loading="lazy" width="400" height="300">
      <span class="shop-info"><b>${esc(i.name)}</b><small>${esc(i.blurb)}</small><span class="shop-foot"><span class="price">${money(i.price)}</span><i>${i.available ? '+' : 'Sold out'}</i></span></span></button>`;
    function drawGrid() {
      const q = S.q.trim().toLowerCase();
      const list = items.filter(i => (q ? (i.name + ' ' + i.blurb).toLowerCase().includes(q) : S.cat === 'all' || i.category === S.cat));
      $('.shop-title').textContent = q ? 'Search results' : (menu.categories.find(c => c[0] === S.cat) || [0, 'Our menu'])[1];
      $('.shop-grid').innerHTML = (q || S.cat !== 'all' ? list.map(card).join('') : menu.categories.map(([k, label]) => {
        const group = list.filter(i => i.category === k); return group.length ? `<h3 class="shop-head">${esc(label)}</h3>${group.map(card).join('')}` : '';
      }).join('')) || '<p>Nothing matches that. Try another word.</p>';
    }
    const seg = (name, options, value) => `<div class="shop-seg">${options.map(o => `<button type="button" data-s="${name}" data-v="${o}" class="${o === value ? 'on' : ''}" aria-pressed="${o === value}">${o}</button>`).join('')}</div>`;
    function drawTotals() {
      const g = gross(), d = due(), el = $('.shop-totals');
      el.innerHTML = `<div><span>Subtotal</span><span>${money(g)}</span></div>
        ${counter && S.senior ? `<div><span>VAT removed + 20% off</span><span>−${money(g - d)}</span></div>` : `<div><span>VAT included (12%)</span><span>${money(g - g / 1.12)}</span></div>`}
        <div class="shop-grand"><span>Total</span><span>${money(d)}</span></div>
        ${counter && S.payment === 'Cash' && S.cash !== '' ? `<div><span>${+S.cash >= d ? 'Change' : 'Still needed'}</span><b>${money(Math.abs(+S.cash - d))}</b></div>` : ''}`;
      const jump = $('.shop-jump'); jump.hidden = !count(); jump.textContent = `View order · ${count()} item${count() === 1 ? '' : 's'} · ${money(d)}`;
    }
    function drawCart() {
      const lines = S.cart.map((l, n) => `<div class="shop-line"><img src="${esc(item(l.id).image)}" alt=""><div><b>${esc(item(l.id).name)}</b><small>${esc(labels(l))}</small><small>${money(unit(l) * l.qty)}</small></div>
        <div class="shop-qty"><button type="button" data-s="dec" data-n="${n}" aria-label="Remove one">−</button><span>${l.qty}</span><button type="button" data-s="inc" data-n="${n}" aria-label="Add one">+</button></div></div>`).join('');
      const f = S.form, field = (id, label, val, type = 'text') => `<input data-f="${id}" type="${type}" placeholder="${label}" aria-label="${label}" value="${esc(val)}" maxlength="${id === 'address' ? 200 : 60}">`;
      const controls = counter ? `${seg('service', ['Dine-in', 'Take-out'], S.service)}
        <label class="shop-check"><input type="checkbox" data-s="senior" ${S.senior ? 'checked' : ''}> Senior / PWD discount (whole bill)</label>
        ${S.senior ? field('discountId', 'Senior / PWD ID number', S.discountId) : ''}
        ${seg('payment', ['Cash', 'GCash', 'Maya', 'Card'], S.payment)}
        ${S.payment === 'Cash' ? `<input data-f="cash" type="number" min="0" inputmode="decimal" placeholder="Cash received ₱" aria-label="Cash received" value="${esc(S.cash)}">
          <div class="shop-bills">${['Exact', 200, 500, 1000].map(v => `<button type="button" data-s="bill" data-v="${v}">${v === 'Exact' ? v : '₱' + v}</button>`).join('')}</div>` : `<small>Collect the exact total on your ${S.payment} terminal or QR, then record the sale.</small>`}`
        : `${seg('how', ['Pickup', 'Delivery'], S.how)}${me || S.how === 'Pickup' ? `${field('name', 'Name', f.name ?? me?.name ?? '')}${field('phone', 'Mobile number', f.phone ?? me?.phone ?? '', 'tel')}${S.how === 'Delivery' ? field('address', 'Delivery address', f.address || '') : ''}` : ''}`;
      const needsLogin = !counter && !me && S.how === 'Delivery';
      const action = needsLogin ? '<a class="btn go w100" href="/login?next=/order">Sign in for delivery</a><small>Your order stays here while you sign in.</small>'
        : `<button type="button" class="btn go w100" data-s="submit" ${S.cart.length ? '' : 'disabled'}>${counter ? 'Charge' : 'Place order'}</button>${!counter && !me ? '<small>No account needed for pickup. Pay at the counter.</small>' : ''}`;
      const reserve = counter || location.pathname.startsWith('/portal') ? '' : `<a class="btn w100" href="/portal/customer#book-a-table">${me ? 'Reserve a table' : 'Sign in to reserve a table'}</a>`;
      $('.shop-cart').innerHTML = `<div class="shop-cart-head"><h3>Your order</h3>${S.cart.length ? '<button type="button" class="btn sm" data-s="clear">Clear</button>' : ''}</div>
        <div class="shop-lines">${lines || '<p class="mut">Tap a picture to start an order.</p>'}</div><div class="shop-totals"></div>${controls}${action}${reserve}`;
      drawTotals(); store.set('th_cart_' + mode, S.cart);
    }
    function add(id, opts, qty = 1) {
      const key = opts.slice().sort().join(), same = S.cart.find(l => l.id === id && l.opts.slice().sort().join() === key);
      if (same) same.qty = Math.min(20, same.qty + qty); else S.cart.push({ id, opts, qty });
      drawCart();
    }
    function openOptions(i) {
      dlg.innerHTML = `<form method="dialog" data-id="${i.id}"><img src="${esc(i.image)}" alt=""><h3>${esc(i.name)}</h3><small>${esc(i.blurb)}</small>
        ${i.addons.map((g, k) => `<fieldset><legend>${esc(g.label)}</legend>${g.choices.map((c, n) => `<label class="shop-opt"><input type="${g.multi ? 'checkbox' : 'radio'}" name="g${k}" value="${c[0]}" ${!g.multi && !n ? 'checked' : ''}><span>${esc(c[1])}</span><em>${c[2] ? '+' + money(c[2]) : ''}</em></label>`).join('')}</fieldset>`).join('')}
        <div class="row"><button class="btn" value="no">Cancel</button><button class="btn go" value="add">Add to order</button></div></form>`;
      dlg.returnValue = ''; dlg.showModal();
    }
    dlg.addEventListener('close', () => {
      const f = dlg.querySelector('form[data-id]'); if (f && dlg.returnValue === 'add') add(+f.dataset.id, [...f.querySelectorAll('input:checked')].map(x => x.value));
    });
    function receipt(r) {
      const row = (a, b) => `<div><span>${esc(a)}</span><span>${esc(b)}</span></div>`;
      dlg.innerHTML = `<form method="dialog"><div class="shop-receipt"><b>TALA HAVEN CAFE</b><small>${esc(r.branchName)}</small><small>Order #${r.id} · ${esc(r.service)} · ${new Date().toLocaleString('en-PH')}</small><hr>
        ${r.items.map(i => row(`${i.qty} × ${i.name}${i.note ? ' (' + i.note + ')' : ''}`, money(i.price * i.qty))).join('')}<hr>
        ${row('Subtotal', money(r.gross))}${r.discount ? row('Senior/PWD discount', '−' + money(r.discount)) + row('ID number', S.lastId) : ''}${row('TOTAL', money(r.total))}${r.discount ? '' : row('VAT included (12%)', money(r.total - r.total / 1.12))}
        ${row(r.payment, money(r.cash))}${row('Change', money(r.change))}<hr><small>Salamat po! This is not an official receipt.</small></div>
        <div class="row no-print"><button class="btn" value="close">New order</button><button class="btn go" type="button" data-s="print">Print</button></div></form>`;
      dlg.showModal();
    }
    async function submit(button) {
      const lines = S.cart.map(({ id, qty, opts }) => ({ id, qty, opts }));
      button.disabled = true;
      try {
        if (counter) {
          if (S.payment === 'Cash' && !(+S.cash >= due())) throw new Error('Enter the cash received (at least ' + money(due()) + ').');
          const r = await req('POST', '/staff/pos', { items: lines, branch, service: S.service, payment: S.payment, cash: +S.cash || 0, senior: S.senior, discountId: S.discountId });
          S.lastId = S.discountId; Object.assign(S, { cart: [], cash: '', senior: false, discountId: '' }); drawCart(); receipt(r);
        } else {
          const v = k => (root.querySelector(`[data-f="${k}"]`) || {}).value || '';
          const order = await req('POST', '/orders', { mode: S.how, items: lines, branch, name: v('name'), phone: v('phone'), address: v('address') });
          S.cart = []; drawCart(); toast(me ? 'Order sent! We will start on it right away.' : `Order #${order.id} sent. Show this number when you pick it up.`); if (onDone) onDone();
        }
      } catch (e) { toast(e.message, true); button.disabled = false; }
    }
    root.querySelector('.shop').addEventListener('click', e => {
      const el = e.target.closest('[data-s]'); if (!el || el.disabled || el.type === 'checkbox') return;
      const { s, v, n, id } = el.dataset;
      if (s === 'pick') { const i = item(+id); if (i.addons.length) openOptions(i); else { add(i.id, []); toast(i.name + ' added'); } }
      else if (s === 'inc') { S.cart[n].qty = Math.min(20, S.cart[n].qty + 1); drawCart(); }
      else if (s === 'dec') { if (!--S.cart[n].qty) S.cart.splice(n, 1); drawCart(); }
      else if (s === 'clear') { Object.assign(S, { cart: [], cash: '', senior: false, discountId: '' }); drawCart(); }
      else if (s === 'service' || s === 'payment' || s === 'how') { S[s] = v; drawCart(); }
      else if (s === 'bill') { S.cash = v === 'Exact' ? String(due()) : v; drawCart(); }
      else if (s === 'submit') submit(el);
      else if (s === 'print') window.print();
      else if (s === 'jump') $('.shop-cart').scrollIntoView({ behavior: 'smooth' });
    });
    root.querySelector('.shop').addEventListener('change', e => {
      if (e.target.dataset.s === 'senior') { S.senior = e.target.checked; drawCart(); }
    });
    root.querySelector('.shop').addEventListener('input', e => {
      if (e.target.id === 's-q') { S.q = e.target.value; drawGrid(); return; }
      const k = e.target.dataset.f; if (!k) return;
      if (k === 'cash' || k === 'discountId') S[k] = e.target.value; else S.form[k] = e.target.value;
      if (k === 'cash') drawTotals();
    });
    drawCats(); drawGrid(); drawCart();
  };
})();