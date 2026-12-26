(() => {
  const { esc, money, req, toast } = TH;
  const v = id => document.getElementById(id).value;
  let range = '0';
  TH.start({
    after: view => { const heads = [...view.querySelectorAll('h3')]; if (heads.length) Rail.jump('On this page', heads); },
    tabs: [
      { label: 'Sales', poll: true, render: async me => { const s = await req('GET', '/admin/sales'), max = (s.byDrink[0] || {}).qty || 1;
        const rows = list => list.map(b => `<div class="row"><span>${esc(b.k)} · ${b.n}</span><b>${money(b.t)}</b></div>`).join('') || '<small>No sales yet.</small>';
        return `${TH.hero(me, '<a class="btn go" href="/portal/staff">Open the counter</a>')}
        <div class="stats"><div class="lead">Sales today<span class="big">${money(s.today.t)}</span>${s.today.n} paid orders</div><div>Average order today<span class="big">${money(s.today.n ? Math.round(s.today.t / s.today.n) : 0)}</span>rounded to the peso</div><div>All-time sales<span class="big">${money(s.all.t)}</span>${s.all.n} orders</div></div>
        <div class="cols"><div><h3>Items sold</h3><div class="card">${s.byDrink.slice(0, 8).map(d => `<div class="row"><span>${esc(d.name)}</span><b>${d.qty}</b></div><div class="bar"><i data-w="${d.qty / max * 100}"></i></div>`).join('') || '<small>No sales yet.</small>'}</div></div>
        <div><h3>Sales by branch</h3><div class="card">${rows(s.byBranch)}</div><h3>Payments</h3><div class="card">${rows(s.byPayment)}</div></div></div>
        <h3>Recent sales</h3><div class="g">${s.recent.map(o => TH.orderCard(o)).join('') || '<p>No sales yet.</p>'}</div>`; } },
      { label: 'Menu', render: async () => { const d = await req('GET', '/admin/menu'); return `<h2>Menu & prices</h2>` + d.categories.map(([k, label]) => `<h3>${esc(label)}</h3><div class="g">${d.items.filter(m => m.category === k).map(m => `<div class="card">${m.slug ? `<img class="thumb" src="/assets/menu/${esc(m.slug)}.webp" alt="" loading="lazy">` : ''}<label class="f" for="n${m.id}">Name</label><input id="n${m.id}" value="${esc(m.name)}" maxlength="60"><label class="f" for="b${m.id}">Short description</label><input id="b${m.id}" value="${esc(m.blurb)}" maxlength="80">
        <div class="row"><div class="grow"><label class="f" for="p${m.id}">Price ₱</label><input id="p${m.id}" type="number" min="1" max="5000" value="${m.price}"></div><div class="grow"><label class="f" for="a${m.id}">Status</label><select id="a${m.id}"><option value="1" ${m.active ? 'selected' : ''}>On the menu</option><option value="0" ${m.active ? '' : 'selected'}>Hidden</option></select></div></div>
        <p><button class="btn go sm" data-act="savemenu" data-id="${m.id}">Save changes</button></p></div>`).join('')}</div>`).join(''); } },
      { label: 'Ingredients', render: () => req('GET', '/staff/ingredients').then(d => `<div class="g">${d.ingredients.map(i => `<div class="card ${i.stock < i.full * .25 ? 'low' : ''}"><b>${esc(i.name)}</b><small>${Math.round(i.stock)} ${esc(i.unit)} left</small><div class="bar"><i data-w="${i.stock / i.full * 100}"></i></div><button class="btn sm" data-act="restock" data-id="${i.id}">Add ${i.full / 2} ${esc(i.unit)}</button></div>`).join('')}</div>`) },
      { label: 'Team', render: async () => { const t = (await req('GET', '/admin/team')).team;
        return `<h2>Team accounts</h2><div class="g">${t.map(u => `<div class="card"><b>${esc(u.name)}</b><small>${esc(u.email)} · ${esc(u.role)}</small><div class="row"><span class="pill ${u.active ? '' : 'w'}">${u.active ? 'Active' : 'Disabled'}</span><button class="btn sm" data-act="toggle" data-id="${u.id}" data-on="${u.active}">${u.active ? 'Disable' : 'Enable'}</button></div></div>`).join('')}</div>
        <h3>Add a team member</h3><div class="card"><div class="g"><div><label class="f" for="tn">Name</label><input id="tn" maxlength="60"></div><div><label class="f" for="te">Email</label><input id="te" type="email" maxlength="120"></div>
        <div><label class="f" for="tp">Temporary password (10+ characters)</label><input id="tp" type="password" autocomplete="new-password" maxlength="72"></div><div><label class="f" for="tr">Role</label><select id="tr"><option value="staff">Staff</option><option value="admin">Admin</option></select></div></div>
        <p><button class="btn go" data-act="addteam">Create account</button></p></div>`; } },
      { label: 'Activity', poll: true, render: async () => {
        const d = await req('GET', '/admin/audit?range=' + range);
        const what = { 'login.ok': 'Signed in', 'login.fail': 'Failed sign-in', logout: 'Signed out' };
        const table = (heads, rows, none) => rows.length ? `<div class="card scroll"><table><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>` : `<div class="card"><small>${none}</small></div>`;
        const btn = (k, label) => `<button type="button" class="btn sm ${range === k ? 'go' : ''}" aria-pressed="${range === k}" data-act="range" data-k="${k}">${label}</button>`;
        return `<div class="hero"><div><h2>Activity</h2><small>Records are deleted after 7 days</small></div><div>${['Today', 'Yesterday', '2 days ago', '3 days ago', '4 days ago', '5 days ago', '6 days ago'].map((label, i) => btn(String(i), label)).join(' ')} ${btn('week', 'All 7 days')}</div></div>
        <h3>Attendance</h3>${table(['Date', 'Name', 'Role', 'First sign-in', 'Last sign-out'], d.attendance.map(a => [a.day, a.name, a.role, a.first_in || '-', a.last_out || '-']), 'No staff or admin sign-ins for this period.')}
        <h3>All activity</h3>${table(['When', 'Who', 'What', 'Details'], d.log.map(l => [l.at, l.email || '-', what[l.action] || l.action, l.detail]), 'Nothing recorded for this period.')}`; } },
    ],
    actions: {
      range: async el => { range = el.dataset.k; },
      savemenu: async el => { const i = el.dataset.id; await req('PATCH', '/admin/menu/' + i, { name: v('n' + i), blurb: v('b' + i), price: +v('p' + i), active: v('a' + i) === '1' }); toast('Saved.'); },
      restock: async el => { await req('POST', '/staff/ingredients/' + el.dataset.id + '/restock'); toast('Restocked.'); },
      toggle: async el => { await req('PATCH', '/admin/team/' + el.dataset.id, { active: el.dataset.on !== '1' }); },
      addteam: async () => { await req('POST', '/admin/team', { name: v('tn'), email: v('te'), password: v('tp'), role: v('tr') }); toast('Account created.'); ['tn', 'te', 'tp'].forEach(i => document.getElementById(i).value = ''); },
    },
  });
})();