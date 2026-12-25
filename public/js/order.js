(async () => {
  const view = document.getElementById('view');
  try {
    const me = (await TH.req('GET', '/auth/me')).user;
    if (me) { TH.setCsrf(me.csrf); const a = document.getElementById('acct'); (a.querySelector('span') || a).textContent = 'My portal'; a.href = '/portal/' + me.role; }
    await TH.shop(view, { mode: 'customer', me, onDone: me ? () => setTimeout(() => { location.href = '/portal/customer'; }, 1800) : null });
  } catch (e) { view.textContent = e.message; }
})();