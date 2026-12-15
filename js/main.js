/* Design Racking landing page
   Change these two lines to your own details. */
const EMAIL = 'hello@example.com';      // where quote emails go
const PLANNER = 'planner.html';         // the rack planner page

(() => {
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Email address everywhere on the page */
  document.querySelectorAll('[data-email]').forEach((el) => { el.textContent = EMAIL; });
  document.querySelectorAll('[data-mail]').forEach((el) => {
    const subject = el.getAttribute('data-mail');
    el.href = 'mailto:' + EMAIL + (subject ? '?subject=' + encodeURIComponent(subject) : '');
  });

  /* Our racks: three tabs, two cards each */
  const groups = [
    { label: 'Shelving', items: [
      { name: 'Light duty shelving', use: 'Homes, shops, small items', spec: '150–200 kg per level', img: 'images/light-duty-shelving.jpg', plan: true },
      { name: 'Medium duty shelving', use: 'Workshops, stockrooms', spec: '200–500 kg per level · blue or white', img: 'images/medium-duty-shelving.jpg', plan: true } ] },
    { label: 'Pallet racking', items: [
      { name: 'Pallet rack', use: 'Warehouses with a forklift', spec: '1,000–3,000 kg per level · blue and orange', img: 'images/pallet-rack.jpg', plan: true },
      { name: 'Dense pallet storage', use: 'Many pallets of the same item', spec: 'Drive-in, shuttle, push back, gravity', img: 'images/dense-pallet-storage.jpg', plan: false } ] },
    { label: 'Mezzanine and cantilever', items: [
      { name: 'Mezzanine', use: 'A second floor above your racks', spec: 'Stairs and guard rails', img: 'images/mezzanine.jpg', plan: false },
      { name: 'Cantilever rack', use: 'Pipes, timber, long goods', spec: 'No front posts', img: 'images/cantilever-rack.jpg', plan: false } ] }
  ];
  const arrow = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="4" y1="12" x2="20" y2="12"></line><polyline points="14 6 20 12 14 18"></polyline></svg>';
  const tabsEl = document.getElementById('rack-tabs');
  const cardsEl = document.getElementById('rack-cards');
  let group = 0;
  function renderRacks() {
    tabsEl.innerHTML = groups.map((g, i) =>
      (i ? '<span class="m-hide" aria-hidden="true" style="width: 1px; height: 28px; background: #D9DDE3"></span>' : '') +
      `<button type="button" data-tab="${i}" aria-pressed="${i === group}" style="background: none; border: 0; border-bottom: 2px solid ${i === group ? 'var(--accent)' : 'transparent'}; padding: 8px 0; min-height: 44px; cursor: pointer; font-family: 'Lexend Zetta', sans-serif; font-weight: 300; font-size: clamp(15px, 1.8vw, 22px); text-transform: uppercase; color: ${i === group ? 'var(--accent)' : '#6B6B6B'}">${esc(g.label)}</button>`
    ).join('');
    cardsEl.innerHTML = groups[group].items.map((it, i) => `
      <article class="dr-card t-cols" style="flex: 1 1 360px; min-width: 0; margin-top: ${i === 1 ? '56px' : '0px'}; display: flex; flex-direction: column; gap: 12px">
        <div style="overflow: hidden; background: #F1F3F6"><img class="dr-img" src="${it.img}" alt="${esc(it.name)}" style="display: block; width: 100%; aspect-ratio: 3 / 2; object-fit: cover"></div>
        <div class="m-col" style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 16px">
          <h3 style="margin: 0; font-family: 'Lexend Exa', sans-serif; font-weight: 500; font-size: 15px; text-transform: uppercase">${esc(it.name)}</h3>
          <span style="font-size: 13px; color: #6B6B6B">${esc(it.spec)}</span>
        </div>
        <p style="margin: 0; font-size: 14px; color: #333333">${esc(it.use)}</p>
        <a class="dr-arrow" href="${it.plan ? PLANNER : PLANNER + '#quote'}" style="align-self: flex-start; display: flex; align-items: center; gap: 10px; min-height: 44px; color: var(--accent); text-decoration: none; font-family: 'Lexend Exa', sans-serif; font-size: 12px; text-transform: uppercase">${it.plan ? 'Plan it' : 'Get a quote'} ${arrow}</a>
      </article>`).join('');
  }
  tabsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    group = Number(b.dataset.tab);
    renderRacks();
    tabsEl.querySelector(`[data-tab="${group}"]`).focus();
  });
  renderRacks();

  /* Load per level carousel */
  const loads = [
    { key: '200', kg: '200 kg', name: 'Medium duty shelving', text: 'Files, small parts, light boxes.', shelf: '0.3 mm steel', finish: 'Blue or white' },
    { key: '300', kg: '300 kg', name: 'Medium duty shelving', text: 'Wine cases, shoe boxes, packaged food.', shelf: '0.4 mm steel', finish: 'Blue or white' },
    { key: '500', kg: '500 kg', name: 'Medium duty shelving', text: 'Tools, machine parts, full cartons.', shelf: '0.5 mm steel', finish: 'Blue or white' },
    { key: '1000', kg: '1,000 kg', name: 'Heavy duty pallet rack', text: 'Pallets, sacks, tiles and paint tins. Heavy duty racks go up to 3,000 kg per level.', shelf: 'Pallet supports, wood, steel or mesh', finish: 'Blue frame, orange beams' }
  ];
  const $ = (id) => document.getElementById(id);
  const n = loads.length;
  let li = 3;
  const at = (i) => loads[((i % n) + n) % n];
  function renderLoad() {
    const c = at(li), p = at(li - 1), x = at(li + 1);
    $('load-name').textContent = c.name;
    $('load-kg').textContent = c.kg;
    $('load-text').textContent = c.text;
    $('load-finish').textContent = c.finish;
    $('load-shelf').textContent = c.shelf;
    $('load-plan').href = PLANNER + '#load-' + c.key;
    $('load-pos').textContent = (((li % n) + n) % n + 1) + ' / ' + n;
    $('load-prev-kg').textContent = p.kg; $('load-prev-name').textContent = p.name;
    $('load-next-kg').textContent = x.kg; $('load-next-name').textContent = x.name;
    $('load-prev-tile').setAttribute('aria-label', 'Show ' + p.kg);
    const cur = ((li % n) + n) % n;
    chipsEl.innerHTML = loads.map((l, i) => `<button class="dr-press" type="button" data-load="${i}" aria-pressed="${i === cur}" style="min-height: 44px; padding: 0 4px; border: 1px solid ${i === cur ? 'var(--accent)' : '#D9DDE3'}; background: ${i === cur ? 'var(--accent)' : '#FFFFFF'}; color: ${i === cur ? '#FFFFFF' : '#111111'}; cursor: pointer; font-family: 'Lexend Exa', sans-serif; font-size: 12px; white-space: nowrap">${esc(l.kg)}</button>`).join('');
    $('load-next-tile').setAttribute('aria-label', 'Show ' + x.kg);
  }
  const chipsEl = $('load-chips');
  chipsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-load]');
    if (!b) return;
    li = Number(b.dataset.load);
    renderLoad();
    chipsEl.querySelector(`[data-load="${li}"]`).focus();
  });
  const go = (d) => { li += d; renderLoad(); };
  $('load-prev').addEventListener('click', () => go(-1));
  $('load-next').addEventListener('click', () => go(1));
  $('load-prev-tile').addEventListener('click', () => go(-1));
  $('load-next-tile').addEventListener('click', () => go(1));
  renderLoad();

  /* Phones and tablets: header bar turns white once you scroll */
  const bar = document.querySelector('.dr-bar');
  const onScroll = () => bar.classList.toggle('is-solid', window.scrollY > 24);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Phones and tablets: burger menu */
  const menu = $('dr-menu');
  const burger = document.querySelector('[data-menu-open]');
  let lastFocus = null;
  function openMenu() {
    lastFocus = document.activeElement;
    menu.hidden = false;
    burger.setAttribute('aria-expanded', 'true');
    document.documentElement.style.overflow = 'hidden';
    menu.querySelector('button[data-menu-close]').focus();
  }
  function closeMenu(keepFocus) {
    if (menu.hidden) return;
    menu.hidden = true;
    burger.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
    if (!keepFocus && lastFocus) lastFocus.focus();
  }
  burger.addEventListener('click', openMenu);
  menu.addEventListener('click', (e) => {
    const el = e.target.closest('[data-menu-close]');
    if (el) closeMenu(el.tagName === 'A');
  });
  document.addEventListener('keydown', (e) => {
    if (menu.hidden) return;
    if (e.key === 'Escape') { closeMenu(); return; }
    if (e.key === 'Tab') {
      const f = [...menu.querySelectorAll('a[href], button')];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  window.matchMedia('(min-width: 1025px)').addEventListener('change', (e) => { if (e.matches) closeMenu(true); });

  /* Planner links follow the PLANNER setting */
  document.querySelectorAll('a[href^="planner.html"]').forEach((a) => {
    a.href = PLANNER + a.getAttribute('href').slice('planner.html'.length);
  });
})();
