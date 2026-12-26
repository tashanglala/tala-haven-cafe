/* Sidebar: icons, open/close button (remembered on this device). */
window.Rail = (() => {
  const P = {
    out: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
    home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1Z', menu: 'M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5ZM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v2M12 3v2',
    store: 'M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c1-4 4-6 8-6s7 2 8 6',
    counter: 'M6 3h12v18l-3-2-3 2-3-2-3 2ZM9 8h6M9 12h6', orders: 'M9 4h6v3H9ZM7 6H5v15h14V6h-2M9 12h6M9 16h4', stock: 'M4 7l8-4 8 4v10l-8 4-8-4ZM4 7l8 4 8-4M12 11v10',
    book: 'M5 5h14v15H5ZM5 10h14M9 3v4M15 3v4', sales: 'M4 4v16h16M8 16v-4M12 16V8M16 16v-6', team: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 20c0-4 3-5 6-5s6 1 6 5M16 5a3 3 0 0 1 0 6M18 15c2 .6 3 2 3 5', activity: 'M3 12h4l3-7 4 14 3-7h4',
  };
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[name] || P.menu}"/></svg>`;
  const head = `<div class="rail-head"><a href="/"><img src="/assets/logo.svg?v=2" alt="Tala Haven home"></a><button type="button" class="rail-toggle" aria-label="Open or close the sidebar"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m14 6-6 6 6 6"/></svg></button></div>`;
  const KEY = 'th_rail_closed';
  function wire() {
    const rail = document.querySelector('.rail'); if (!rail) return;
    document.body.classList.add('has-rail');
    const set = open => { rail.classList.toggle('open', open); const b = rail.querySelector('.rail-toggle'); if (b) b.setAttribute('aria-expanded', open); };
    try { set(localStorage.getItem(KEY) !== '1'); } catch { set(true); } // open unless this person closed it
    rail.addEventListener('click', e => { if (!e.target.closest('.rail-toggle')) return; e.stopPropagation(); const open = !rail.classList.contains('open'); set(open); try { localStorage.setItem(KEY, open ? '0' : '1'); } catch { /* private window */ } });
  }
  // Sidebar shortcuts that scroll to the headings on the current page
  function jump(label, headings) {
    const slot = document.querySelector('.rail-slot'); if (!slot) return;
    slot.innerHTML = `<small class="mut">${label}</small>`;
    headings.forEach(h => { const b = document.createElement('button'); b.type = 'button'; b.className = 'rail-jump'; b.textContent = h.textContent; b.onclick = e => { e.stopPropagation(); h.scrollIntoView({ behavior: 'smooth' }); }; slot.append(b); });
  }
  wire(); // pages that already have the sidebar in their HTML
  return { icon, head, wire, jump };
})();