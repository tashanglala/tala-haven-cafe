(async () => {
  const view = document.getElementById('view');
  try {
    const me = (await TH.req('GET', '/auth/me')).user;
    if (me) { TH.setCsrf(me.csrf); const a = document.getElementById('acct'); a.textContent = 'My portal'; a.href = '/portal/' + me.role; }
    await TH.shop(view, { mode: 'customer', me, onDone: () => setTimeout(() => { location.href = '/portal/customer'; }, 1800) });
  } catch (e) { view.textContent = e.message; }
})();
