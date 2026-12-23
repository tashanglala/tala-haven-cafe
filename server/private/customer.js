(() => {
  const { esc, money, req, toast } = TH;
  const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  TH.start({
    after: async view => {
      const el = view.querySelector('#order'); if (!el) return;
      const me = (await req('GET', '/auth/me')).user;
      TH.shop(el, { mode: 'customer', me, onDone: () => document.querySelector('[data-tab="2"]').click() }).catch(e => toast(e.message, true));
    },
    tabs: [
      { label: 'Menu & order', render: async () => '<div id="order"></div>' },
      { label: 'Book a table', render: async () => {
        const b = (await req('GET', '/bookings/mine')).bookings;
        return `<h2>Reserve a spot</h2><div class="g"><div><label class="f" for="bn">Name</label><input id="bn" maxlength="60"></div><div><label class="f" for="bd">Date</label><input id="bd" type="date" min="${today()}"></div>
        <div><label class="f" for="bt">Time</label><input id="bt" type="time"></div><div><label class="f" for="bg">Guests</label><input id="bg" type="number" min="1" max="12"></div></div>
        <p><button class="btn go" data-act="book">Request booking</button></p><h3>Your bookings</h3><div class="g">${b.map(x => `<div class="card"><b>${esc(x.name)}</b><small>${esc(x.date)} at ${esc(x.time)} · ${x.guests} guests</small><span class="pill ${x.status === 'confirmed' ? '' : 'w'}">${x.status === 'pending' ? 'Waiting for staff' : x.status === 'confirmed' ? 'Confirmed' : 'Declined'}</span></div>`).join('') || '<p>No bookings yet.</p>'}</div>`; } },
      { label: 'My orders', poll: true, render: async () => { const o = (await req('GET', '/orders/mine')).orders; return `<h2>Your orders</h2><div class="g">${o.map(x => TH.orderCard(x)).join('') || '<p>No orders yet. Pick a drink to get started.</p>'}</div>`; } },
    ],
    actions: {
      book: async el => { const v = id => document.getElementById(id).value;
        await req('POST', '/bookings', { name: v('bn'), date: v('bd'), time: v('bt'), guests: +v('bg') }); toast('Booking request sent.'); ['bn', 'bd', 'bt', 'bg'].forEach(i => document.getElementById(i).value = ''); },
    },
  });
})();
