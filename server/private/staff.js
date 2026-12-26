(() => {
  const { esc, money, req, toast } = TH;
  const STATUS = { pending: 'Waiting', confirmed: 'Confirmed', declined: 'Declined' };

  const stock = async () => `<h2>Ingredients</h2><div class="g">${(await req('GET', '/staff/ingredients')).ingredients.map((i) => {
    const low = i.stock < i.full * 0.25;
    return `<div class="card ${low ? 'low' : ''}"><b>${esc(i.name)}</b><small>${Math.round(i.stock)} ${esc(i.unit)} left${low ? ' · restock soon' : ''}</small><div class="bar"><i data-w="${i.stock / i.full * 100}"></i></div><button class="btn sm" data-act="restock" data-id="${i.id}">Add ${i.full / 2} ${esc(i.unit)}</button></div>`;
  }).join('')}</div>`;

  TH.start({
    after: (view) => { const el = view.querySelector('#counter'); if (el) TH.shop(el, { mode: 'counter' }).catch((e) => toast(e.message, true)); },
    tabs: [
      { label: 'Dashboard', poll: true, render: async (me) => {
        const [o, b, s] = await Promise.all(['orders', 'bookings', 'ingredients'].map((k) => req('GET', '/staff/' + k)));
        const stat = (i, label, n, note, cls = '') => `<button type="button" class="stats-go ${cls}" data-act="go" data-i="${i}">${label}<span class="big">${n}</span>${note}</button>`;
        return `${TH.hero(me)}<div class="stats">${stat(2, 'Open orders', o.orders.length, 'View the queue', 'lead')}${stat(4, 'Bookings to confirm', b.bookings.filter((x) => x.status === 'pending').length, 'View bookings')}${stat(3, 'Low ingredients', s.ingredients.filter((x) => x.stock < x.full * 0.25).length, 'Below 25% of full')}</div>`;
      } },
      { label: 'Counter', render: async () => '<div id="counter"></div>' },
      {
        label: 'Orders',
        poll: true,
        render: async () => {
          const o = (await req('GET', '/staff/orders')).orders;
          return `<h2>Open orders</h2><div class="g">${o.map((x) => TH.orderCard(x, 1)).join('') || '<p>No open orders.</p>'}</div>`;
        },
      },
      { label: 'Ingredients', render: stock },
      {
        label: 'Bookings',
        poll: true,
        render: async () => {
          const b = (await req('GET', '/staff/bookings')).bookings;
          return `<h2>Bookings</h2><div class="g">${b.map((x) => `<div class="card"><b>${esc(x.name)}</b><small>${esc(x.date)} at ${esc(x.time)} · ${x.guests} guests</small>${x.phone ? `<small>Call to confirm: <a href="tel:${esc(x.phone)}">${esc(x.phone)}</a></small>` : ''}<div class="row"><span class="pill ${x.status === 'confirmed' ? '' : 'w'}">${STATUS[x.status]}</span>${x.status === 'pending' ? `<span><button class="btn go sm" data-act="confirm" data-id="${x.id}">Confirm</button> <button class="btn sm" data-act="decline" data-id="${x.id}">Decline</button></span>` : ''}</div></div>`).join('') || '<p>No bookings yet.</p>'}</div>`;
        },
      },
    ],
    actions: {
      go: (el, me, setTab) => setTab(+el.dataset.i),
      advance: (el) => req('POST', '/staff/orders/' + el.dataset.id + '/advance'),
      restock: async (el) => { await req('POST', '/staff/ingredients/' + el.dataset.id + '/restock'); toast('Restocked.'); },
      confirm: (el) => req('POST', '/staff/bookings/' + el.dataset.id + '/confirm'),
      decline: (el) => req('POST', '/staff/bookings/' + el.dataset.id + '/decline'),
    },
  });
})();