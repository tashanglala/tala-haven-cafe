/* Shared browser helpers. Holds NO secrets - the server enforces every rule. */
window.TH = (() => {
  let csrf = '';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  async function req(method, url, body) {
    const r = await fetch('/api' + url, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { if (r.status === 401 && !url.startsWith('/auth/')) location.href = '/login'; throw new Error(d.error || 'Something went wrong. Please try again.'); }
    return d;
  }
  let tt;
  function toast(msg, bad) {
    let t = document.getElementById('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg; t.className = 'toast show' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 3500);
  }
  // 3D card tilt following the pointer
  document.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.tilt'); if (!c || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const r = c.getBoundingClientRect(); c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 8 + 'deg'); c.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 8 + 'deg');
  }, { passive: true });
  document.addEventListener('pointerout', e => { const c = e.target.closest && e.target.closest('.tilt'); if (c && !c.contains(e.relatedTarget)) { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); } });
  const money = n => '₱' + Number(n).toLocaleString('en-PH', Number.isInteger(+n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const STEPS = m => m === 'Delivery' ? ['Received', 'Preparing', 'Out for delivery', 'Delivered'] : m === 'Counter' ? ['Paid', 'Paid', 'Paid', 'Paid'] : ['Received', 'Preparing', 'Ready', 'Picked up'];
  const bars = root => root.querySelectorAll('[data-w]').forEach(e => { e.style.width = Math.max(0, Math.min(100, +e.dataset.w)) + '%'; });
  const orderCard = (o, staff) => `<div class="card tilt"><div class="row"><b>Order #${o.id} · ${esc(o.mode)}</b><span class="price">${money(o.total)}</span></div>${o.branchName ? `<small>${esc(o.branchName)}</small>` : ''}
    <small>${o.items.map(i => i.qty + '× ' + esc(i.name) + (i.note ? ' (' + esc(i.note) + ')' : '')).join(', ')}</small>${o.who ? `<small>${esc(o.who)} ${esc(o.phone || '')} ${esc(o.address || '')}</small>` : ''}
    <div class="bar"><i data-w="${(o.status + 1) * 25}"></i></div><div class="row"><span class="pill">${STEPS(o.mode)[o.status]}</span>${staff && o.status < 3 ? `<button class="btn go sm" data-act="advance" data-id="${o.id}">Mark ${STEPS(o.mode)[o.status + 1].toLowerCase()}</button>` : ''}</div></div>`;

  const hero = (me, action = '') => { const d = new Date(), h = d.getHours(); return `<div class="hero"><div><h2>Good ${h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'}, ${esc(me.name.split(' ')[0])}</h2><small>${d.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' })}</small></div>${action}</div>`; };

  /* Tiny view runner: cfg = { tabs:[{id,label,render:async()=>html,poll?}], actions:{name:async(el)=>keepTab?} } */
  async function start(cfg) {
    const me = (await req('GET', '/auth/me')).user; if (!me) return (location.href = '/login'); csrf = me.csrf;
    const bar = document.getElementById('who'); bar.innerHTML = `<span>${esc(me.name)}</span>`;
    const signOut = async () => { await req('POST', '/auth/logout'); location.href = '/'; };
    const tabsEl = document.getElementById('tabs'), view = document.getElementById('view'); let cur = Math.max(0, cfg.tabs.findIndex(t => '#' + t.label.toLowerCase().replace(/ /g, '-') === location.hash));
    const ICONS = { Counter: 'counter', Orders: 'orders', 'My orders': 'orders', Ingredients: 'stock', Bookings: 'book', 'Book a table': 'book', Sales: 'sales', Menu: 'menu', 'Menu & order': 'menu', Team: 'team', Activity: 'activity', Dashboard: 'home' };
    tabsEl.classList.add('rail');
    tabsEl.innerHTML = Rail.head + cfg.tabs.map((t, i) => `<button type="button" class="rail-item" data-tab="${i}" title="${esc(t.label)}">${Rail.icon(ICONS[t.label])}<span class="rail-label">${esc(t.label)}</span></button>`).join('')
      + `<div class="rail-slot"></div><a class="rail-item rail-end mine" href="/portal/${me.role}" title="My portal">${Rail.icon('user')}<span class="rail-label">My portal</span></a><button type="button" class="rail-item" id="out" title="Sign out">${Rail.icon('out')}<span class="rail-label">Sign out</span></button>`;
    tabsEl.querySelector('#out').onclick = signOut;
    Rail.wire();
    async function draw(quiet) {
      tabsEl.querySelectorAll('[data-tab]').forEach((b, i) => b.classList.toggle('on', i === cur));
      const slot = tabsEl.querySelector('.rail-slot'); if (slot && !quiet) slot.replaceChildren();
      const keep = [...view.querySelectorAll('input,select')].map(i => [i.id, i.value]);
      try { view.innerHTML = await cfg.tabs[cur].render(me); } catch (e) { if (!quiet) view.innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
      for (const [id, v] of keep) { const el = id && document.getElementById(id); if (el && !el.value) el.value = v; }
      bars(view); if (cfg.after) cfg.after(view, cur);
    }
    tabsEl.onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { cur = +b.dataset.tab; draw(); } };
    view.onclick = async e => {
      const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; el.disabled = true;
      try { const r = await cfg.actions[el.dataset.act](el, me, n => { cur = n; }); if (r !== false) await draw(); } catch (err) { toast(err.message, true); }
      el.disabled = false;
    };
    setInterval(() => { if (!document.hidden && cfg.tabs[cur].poll && !view.contains(document.activeElement && document.activeElement.matches('input,select') ? document.activeElement : null)) draw(true); }, 8000);
    draw();
  }
  return { hero, req, esc, toast, money, STEPS, bars, orderCard, start, setCsrf: c => { csrf = c; } };
})();