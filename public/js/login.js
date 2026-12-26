(() => {
  const $ = id => document.getElementById(id); let up = new URLSearchParams(location.search).get('mode') === 'register';
  function mode() {
    $('m-in').classList.toggle('on', !up); $('m-up').classList.toggle('on', up); $('up-only').hidden = !up; $('rule').hidden = !up;
    $('t').textContent = up ? 'Join Haven' : 'Welcome back'; $('sub').textContent = up ? 'Create account' : 'Sign in';
    $('pw').autocomplete = up ? 'new-password' : 'current-password'; $('err').textContent = '';
  }
  $('m-in').onclick = () => { up = false; mode(); }; $('m-up').onclick = () => { up = true; mode(); }; mode();
  // 3D parallax on the cup stage
  const st = $('stage');
  addEventListener('pointermove', e => { const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
    st.querySelectorAll('.layer').forEach((l, i) => { l.style.setProperty('--ry', x * (8 + i * 6) + 'deg'); l.style.setProperty('--rx', -y * (8 + i * 6) + 'deg'); }); }, { passive: true });
  $('f').onsubmit = async e => {
    e.preventDefault(); const b = $('sub'); $('err').textContent = ''; b.disabled = true;
    try {
      const body = { email: $('email').value, password: $('pw').value }; if (up) { body.name = $('name').value; body.phone = $('phone').value; }
      const d = await TH.req('POST', up ? '/auth/register' : '/auth/login', body);
      const next = new URLSearchParams(location.search).get('next');
      location.href = (next && /^\/(portal\/(customer|staff|admin)|order)$/.test(next) ? next : '/portal/' + d.user.role) + location.hash; // only our own portal paths: no open redirect
    } catch (er) { $('err').textContent = er.message; b.disabled = false; }
  };
})();