TH.req('GET', '/branches').then(({ branches }) => {
  const { esc } = TH;
  document.getElementById('stores').innerHTML = [...new Set(branches.map(b => b.region))].map(r => `<h2>${esc(r)}</h2><div class="g">${branches.filter(b => b.region === r).map(b =>
    `<div class="card"><b>${esc(b.name)}</b><small>${esc(b.city)}</small><p><a class="btn sm" data-b="${b.id}" href="/order">Order here</a></p></div>`).join('')}</div>`).join('');
  Rail.jump('Area', [...document.querySelectorAll('#stores h2')]);
  document.getElementById('stores').addEventListener('click', e => { const a = e.target.closest('[data-b]'); if (a) try { localStorage.setItem('th_branch', JSON.stringify(a.dataset.b)); } catch { /* private window */ } });
});