/* ==========================================================================
   Design Racking: script for both pages
   Part A  Shared: burger menu, header bar
   Part B  Landing page (index.html): rack tabs, load per level, phone action bar
   Part C  Rack planner (planner.html): room, racks, 3D view, floor plan, quote
   Each part runs only on its own page.
   ========================================================================== */

/* Settings ----------------------------------------------------------------- */
const PLANNER = 'planner.html';                    // the rack planner page
const CONTACT_EMAIL = 'sales@designracking.com';   // where planner quotes go


/* ##########################################################################
   PART A  SHARED BY BOTH PAGES
   ########################################################################## */

(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  /* Header bar over a hero photo turns white once you scroll ------------------- */
  const topbar = $('[data-topbar]');
  if (topbar && !topbar.classList.contains('topbar--page')) {
    const onScroll = () => topbar.classList.toggle('is-solid', window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* Burger menu ---------------------------------------------------------------- */
  const menu = $('#menu');
  const burger = $('[data-menu-open]');
  if (!menu || !burger) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let returnFocus = null;
  let closing = null;

  function openMenu() {
    if (closing) { closing.cancel(); closing = null; }
    menu.style.pointerEvents = '';
    returnFocus = document.activeElement;
    menu.hidden = false;
    burger.setAttribute('aria-expanded', 'true');
    document.documentElement.style.overflow = 'hidden';
    $('button[data-menu-close]', menu).focus();
    if (!menu.animate) return;
    if (reduceMotion.matches) {
      menu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease' });
      return;
    }
    /* Origin aware: the menu grows out of the button that opened it */
    const circle = menuCircle();
    menu.animate(
      [{ clipPath: `circle(0px at ${circle.at})` }, { clipPath: `circle(${circle.r}px at ${circle.at})` }],
      { duration: 420, easing: 'cubic-bezier(.23, 1, .32, 1)' }
    );
  }

  /* A circle centred on the menu button, big enough to cover the whole screen */
  function menuCircle() {
    const box = burger.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const r = Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)));
    return { at: `${Math.round(x)}px ${Math.round(y)}px`, r };
  }

  /* keepFocus: true when the item takes the person somewhere else */
  function closeMenu(keepFocus) {
    if (menu.hidden || closing) return;
    burger.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
    if (!keepFocus && returnFocus) returnFocus.focus();
    if (reduceMotion.matches || !menu.animate) {
      menu.hidden = true;
      return;
    }
    /* Leave the way it came in: back into the menu button, a little faster */
    menu.style.pointerEvents = 'none';
    const circle = menuCircle();
    closing = menu.animate(
      [{ clipPath: `circle(${circle.r}px at ${circle.at})` }, { clipPath: `circle(0px at ${circle.at})` }],
      { duration: 300, easing: 'cubic-bezier(.23, 1, .32, 1)' }
    );
    closing.onfinish = () => {
      menu.hidden = true;
      menu.style.pointerEvents = '';
      closing = null;
    };
  }

  burger.addEventListener('click', openMenu);
  menu.addEventListener('click', (event) => {
    const item = event.target.closest('[data-menu-close]');
    if (item) closeMenu(item.tagName === 'A' || item.dataset.menuClose === 'action');
  });
  document.addEventListener('keydown', (event) => {
    if (menu.hidden) return;
    if (event.key === 'Escape') {
      closeMenu(false);
      return;
    }
    if (event.key === 'Tab') {
      /* Keep focus inside the open menu */
      const items = $$('a[href], button', menu);
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  /* Close the menu if the screen becomes computer-wide (turning a tablet) */
  const wide = window.matchMedia('(min-width: 1025px)');
  const onWide = (event) => { if (event.matches) closeMenu(true); };
  if (wide.addEventListener) wide.addEventListener('change', onWide);
  else wide.addListener(onWide); /* Safari 13 and older */
})();


/* Motion shared by both pages ---------------------------------------------------
   glide(from, to, pseudo): when a new tab is chosen, its highlight (drawn by CSS on
   the chosen tab, so it always ends exactly in place) glides over from the one
   chosen before. Only the move is animated.
   skeleton(selector): photos show a soft moving placeholder while they load, then
   fade in over it. */
const DR_MOTION = (() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canGlide = typeof Element.prototype.animate === 'function' &&
    typeof KeyframeEffect !== 'undefined' && 'pseudoElement' in KeyframeEffect.prototype;
  /* The stylesheet turns off the grow-in underline where the glide takes over */
  if (canGlide) document.documentElement.classList.add('can-glide');

  function glide(from, to, pseudo) {
    if (!canGlide || reduce.matches || !from || !to || from === to) return;
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    if (!a.width || !b.width) return;
    to.animate(
      [{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scaleX(${a.width / b.width})` }, { transform: 'none' }],
      { duration: 280, easing: 'cubic-bezier(.77, 0, .175, 1)', pseudoElement: pseudo }
    );
  }

  function reveal(el) {
    if (reduce.matches || typeof el.animate !== 'function') return;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.23, 1, .32, 1)' });
  }

  function skeleton(selector) {
    document.querySelectorAll(selector).forEach((img) => {
      if (img.complete && img.naturalWidth) return; /* already here: nothing to hand over */
      img.classList.add('is-waiting');
      const done = () => {
        img.classList.remove('is-waiting');
        if (img.naturalWidth) reveal(img);
      };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
  }

  return { glide, skeleton, reveal, reduce };
})();


/* ##########################################################################
   PART B  LANDING PAGE (index.html)
   ########################################################################## */

if (document.body.classList.contains('home')) {
  (() => {
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canAnimate = () => !reduceMotion.matches && typeof Element.prototype.animate === 'function';
    const EASE_OUT = 'cubic-bezier(.23, 1, .32, 1)';

    /* Planner links follow the PLANNER setting -------------------------------- */
    $$('a[href^="planner.html"]').forEach((link) => {
      link.href = PLANNER + link.getAttribute('href').slice('planner.html'.length);
    });

    /* Rack type tabs ------------------------------------------------------------ */
    const tablist = $('[data-tabs]');
    const tabs = $$('[role="tab"]', tablist);

    /* byKey: chosen with the arrow keys, which moves straight there with no glide */
    function selectTab(tab, byKey) {
      if (tab.getAttribute('aria-selected') === 'true') return;
      const before = $('[aria-selected="true"]', tablist);
      let shown = null;
      tabs.forEach((other) => {
        const selected = other === tab;
        other.setAttribute('aria-selected', String(selected));
        other.tabIndex = selected ? 0 : -1;
        const panel = document.getElementById(other.getAttribute('aria-controls'));
        panel.hidden = !selected;
        if (selected) shown = panel;
      });
      if (!byKey) DR_MOTION.glide(before, tab, '::after');
      /* On phones the tabs scroll sideways: bring the chosen one into view */
      if (tablist.scrollWidth > tablist.clientWidth) {
        tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: canAnimate() ? 'smooth' : 'auto' });
      }
      /* The new cards rise in */
      if (shown && canAnimate()) {
        $$('.rack-card', shown).forEach((card, i) => {
          card.animate(
            [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
            { duration: 260, delay: i * 50, easing: EASE_OUT, fill: 'backwards' }
          );
        });
      }
    }
    tablist.addEventListener('click', (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (tab) selectTab(tab);
    });
    tablist.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(document.activeElement);
      if (index < 0) return;
      const moves = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: tabs.length - 1 - index };
      if (!(event.key in moves)) return;
      event.preventDefault();
      const next = tabs[(index + moves[event.key] + tabs.length) % tabs.length];
      next.focus();
      selectTab(next, true);
    });

    /* Load per level ------------------------------------------------------------- */
    const loads = [
      { key: '200', kg: '200 kg', name: 'Medium duty shelving', text: 'Files, small parts, light boxes.', shelf: '0.3 mm steel', finish: 'Blue or white' },
      { key: '300', kg: '300 kg', name: 'Medium duty shelving', text: 'Wine cases, shoe boxes, packaged food.', shelf: '0.4 mm steel', finish: 'Blue or white' },
      { key: '500', kg: '500 kg', name: 'Medium duty shelving', text: 'Tools, machine parts, full cartons.', shelf: '0.5 mm steel', finish: 'Blue or white' },
      { key: '1000', kg: '1,000 kg', name: 'Heavy duty pallet rack', text: 'Pallets, sacks, tiles and paint tins. Heavy duty racks go up to 3,000 kg per level.', shelf: 'Pallet supports, wood, steel or mesh', finish: 'Blue frame, orange beams' }
    ];
    const section = $('[data-loads]');
    const field = (name) => $(`[data-field="${name}"]`, section);
    const wrap = (i) => (i + loads.length) % loads.length;
    const loadTabs = $('.load-tabs', section);
    let current = 3;

    /* direction: 1 = moved to a heavier load, -1 = lighter, 0 = no slide */
    function showLoad(index, direction) {
      const next = wrap(index);
      if (next === current && direction !== 0) return;
      current = next;
      const load = loads[current];
      const before = loads[wrap(current - 1)];
      const after = loads[wrap(current + 1)];
      field('name').textContent = load.name;
      field('kg').textContent = load.kg;
      field('text').textContent = load.text;
      field('finish').textContent = load.finish;
      field('shelf').textContent = load.shelf;
      field('plan').href = PLANNER + '#load-' + load.key;
      field('pos').textContent = (current + 1) + ' / ' + loads.length;
      field('prev-kg').textContent = before.kg;
      field('prev-name').textContent = before.name;
      field('next-kg').textContent = after.kg;
      field('next-name').textContent = after.name;
      const sides = $$('.carousel__side', section);
      sides[0].setAttribute('aria-label', 'Show ' + before.kg);
      sides[1].setAttribute('aria-label', 'Show ' + after.kg);
      const pressedBefore = $('[aria-pressed="true"]', loadTabs);
      $$('[data-load]', section).forEach((button) => {
        button.setAttribute('aria-pressed', String(Number(button.dataset.load) === current));
      });
      if (direction) DR_MOTION.glide(pressedBefore, $('[aria-pressed="true"]', loadTabs), '::after');
      /* The card's words slide in from the side you moved toward */
      if (direction && canAnimate()) {
        ['name', 'kg', 'text'].map(field).concat($('.load-card__meta', section)).forEach((el, i) => {
          el.animate(
            [{ opacity: 0, transform: `translateX(${direction * 16}px)` }, { opacity: 1, transform: 'none' }],
            { duration: 240, delay: i * 30, easing: EASE_OUT, fill: 'backwards' }
          );
        });
      }
    }
    section.addEventListener('click', (event) => {
      const choice = event.target.closest('[data-load]');
      const step = event.target.closest('[data-step]');
      if (choice) {
        const index = Number(choice.dataset.load);
        showLoad(index, Math.sign(index - current));
      } else if (step) {
        const by = Number(step.dataset.step);
        showLoad(current + by, by);
      }
    });
    showLoad(current, 0);

    /* Projects carousel ------------------------------------------------------------
       The project nearest the middle is "current": large and captioned. The arrows
       and the arrow keys move one project; swiping and scrolling work as usual. */
    const track = $('[data-projects]');
    if (track) {
      const slides = $$('.project', track);
      const prevBtn = $('[data-project-step="-1"]');
      const nextBtn = $('[data-project-step="1"]');
      let current = -1;
      const centreOf = (slide) => slide.offsetLeft + slide.offsetWidth / 2;
      function mark() {
        const middle = track.scrollLeft + track.clientWidth / 2;
        let best = 0;
        slides.forEach((slide, i) => {
          if (Math.abs(centreOf(slide) - middle) < Math.abs(centreOf(slides[best]) - middle)) best = i;
        });
        if (best === current) return;
        current = best;
        slides.forEach((slide, i) => {
          slide.classList.toggle('is-current', i === best);
          slide.classList.toggle('is-before', i < best);
          slide.classList.toggle('is-after', i > best);
          slide.setAttribute('aria-hidden', String(i !== best));
        });
        if (prevBtn) prevBtn.disabled = best === 0;
        if (nextBtn) nextBtn.disabled = best === slides.length - 1;
      }
      /* While an arrow-driven scroll is still moving, count further presses from where it is heading */
      let heading = -1;
      let headingUntil = 0;
      const from = () => (Date.now() < headingUntil ? heading : current);
      function go(i, smooth) {
        heading = Math.max(0, Math.min(slides.length - 1, i));
        headingUntil = Date.now() + (smooth ? 700 : 0);
        const slide = slides[heading];
        track.scrollTo({ left: centreOf(slide) - track.clientWidth / 2, behavior: smooth && canAnimate() ? 'smooth' : 'auto' });
      }
      let ticking = false;
      track.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => { ticking = false; mark(); });
      }, { passive: true });
      [prevBtn, nextBtn].forEach((btn) => btn && btn.addEventListener('click', () => go(from() + Number(btn.dataset.projectStep), true)));
      track.addEventListener('keydown', (event) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!step) return;
        event.preventDefault();
        go(from() + step, true);
      });
      /* Velocity tilt: while the projects move, they lean into the direction of
         travel, more for a faster swipe, then settle back when they stop */
      if (canAnimate()) {
        const MAX_TILT = 8;
        let lastX = track.scrollLeft;
        let lastT = performance.now();
        let tilt = 0;
        let push = 0;
        let raf = 0;
        const lean = () => {
          slides.forEach((slide) => {
            slide.style.transform = tilt ? `perspective(1000px) rotateY(${tilt.toFixed(2)}deg)` : '';
          });
        };
        const settle = () => {
          push *= 0.85;
          tilt += (push - tilt) * 0.2;
          if (Math.abs(tilt) < 0.05 && Math.abs(push) < 0.05) {
            tilt = 0;
            lean();
            raf = 0;
            return;
          }
          lean();
          raf = requestAnimationFrame(settle);
        };
        track.addEventListener('scroll', () => {
          const now = performance.now();
          const speed = (track.scrollLeft - lastX) / Math.max(16, now - lastT); /* px per ms */
          lastX = track.scrollLeft;
          lastT = now;
          push = Math.max(-MAX_TILT, Math.min(MAX_TILT, -speed * 7));
          if (!raf) raf = requestAnimationFrame(settle);
        }, { passive: true });
      }

      /* A tap on a side project brings it to the middle */
      slides.forEach((slide, i) => slide.addEventListener('click', () => { if (i !== current) go(i, true); }));
      /* Start on the middle project, so both sides have a neighbour */
      const start = Math.floor((slides.length - 1) / 2);
      go(start, false);
      mark();
      window.addEventListener('resize', () => { const keep = current; current = -1; go(keep, false); mark(); });
    }

    /* FAQ: one answer open at a time. Answers open and close smoothly;
       without the script, or with reduced motion, they open and close at once. */
    const faqItems = $$('.faq__item');
    const faqRuns = new Map();
    function setFaq(item, open) {
      const question = $('.faq__q', item);
      const isOpen = item.open && !item.classList.contains('is-closing');
      if (open === isOpen) return;
      if (!canAnimate()) { item.open = open; return; }
      const from = item.getBoundingClientRect().height;
      if (faqRuns.get(item)) faqRuns.get(item).cancel();
      item.classList.remove('is-closing');
      item.open = true;
      const openHeight = item.offsetHeight;
      const closedHeight = question.offsetHeight + (item.offsetHeight - item.clientHeight);
      if (!open) item.classList.add('is-closing');
      item.style.overflow = 'hidden';
      const run = item.animate(
        [{ height: from + 'px' }, { height: (open ? openHeight : closedHeight) + 'px' }],
        { duration: open ? 260 : 200, easing: EASE_OUT }
      );
      faqRuns.set(item, run);
      run.onfinish = () => {
        if (!open) item.open = false;
        item.classList.remove('is-closing');
        item.style.overflow = '';
        faqRuns.delete(item);
      };
    }
    faqItems.forEach((item) => {
      $('.faq__q', item).addEventListener('click', (event) => {
        event.preventDefault();
        const opening = !item.open || item.classList.contains('is-closing');
        if (opening) faqItems.forEach((other) => { if (other !== item) setFaq(other, false); });
        setFaq(item, opening);
      });
    });

    /* Photos: a soft placeholder while each one loads, then it fades in */
    DR_MOTION.skeleton('.rack-card__img, .project__img, .photo-card__img, .closeup');
  })();
}


/* ##########################################################################
   PART C  RACK PLANNER (planner.html)
   ########################################################################## */

if (document.body.classList.contains('app-page')) (function () {
  'use strict';
  /* Planner settings: edit these to match your products */
  const UPRIGHT = 0.08;      // upright width in m
  const AISLE = 1.2;         // minimum aisle between facing racks in m
  const BACK_GAP = 0.15;     // gaps up to this size count as back to back
  const CEILING_GAP = 0.5;   // clearance below the ceiling in m
  const FIRST_BEAM = 0.15;   // first level height above floor in m
  const BEAM = 0.06;         // beam height in m
  const MIN_CLEAR = 0.3;     // smallest useful clear height per level in m
  const SNAP = 0.1;          // drag and arrow-key step in m
  const LIMITS = { levels: [2, 7], bays: [1, 12] };
  const DEFAULT_RACK = { bays: 3, bay: 2, depth: 0.6, height: 2.4, levels: 4, load: 500, colour: 'blue', panel: 'steel' };

  const panels = {
    wood: { name: 'Wood', colour: '#c89f6a', kind: 'wood' },
    steel: { name: 'Steel', colour: '#a7acb0', kind: 'metal' },
    mesh: { name: 'Mesh', colour: '#5d656b', kind: 'mesh' }
  };
  const services = {
    supply: 'Rack only (delivery of parts, customer installs)',
    install: 'Rack and installation (installation charged separately)'
  };

  const colours = {
    blue: { name: 'Blue', frame: '--frame-blue', beam: '--beam-blue' },
    white: { name: 'White', frame: '--frame-white', beam: '--beam-white' },
    heavy: { name: 'Blue frame, orange beams', frame: '--frame-blue', beam: '--beam-orange' }
  };
  /* Supplier finishes: medium duty (up to 500 kg per level) in blue or white; heavy duty (800 kg and up) only in blue with orange beams */
  function finishFor(r) {
    if (r.colour === 'white' || r.colour === 'blue') r.medium = r.colour;
    if (r.load >= 800) return 'heavy';
    return r.medium === 'white' ? 'white' : 'blue';
  }
  /* Rack finish: a preset, or a custom frame and beam colour picked by name */
  const PAINTS = { white: { name: 'White', hex: '#f2f2ef' }, lightgrey: { name: 'Light grey', hex: '#b9bec4' }, darkgrey: { name: 'Dark grey', hex: '#4b5058' }, black: { name: 'Black', hex: '#1d1f21' }, blue: { name: 'Blue', hex: '#2453b8' }, navy: { name: 'Navy', hex: '#1d2f5c' }, green: { name: 'Green', hex: '#2f6b3a' }, yellow: { name: 'Yellow', hex: '#f2c230' }, orange: { name: 'Orange', hex: '#f0702a' }, red: { name: 'Red', hex: '#c0322e' } };

  function rackPaint(r) {
    r.colour = finishFor(r);
    if (r.colour === 'custom') {
      const fp = PAINTS[r.customFrame] || PAINTS.white, bp = PAINTS[r.customBeam] || PAINTS.orange;
      const f = fp.hex, b = bp.hex;
      return { frame: f, beam: b, frameKey: 'frame' + f, beamKey: 'beam' + b, name: fp === bp ? `Custom: ${fp.name.toLowerCase()}` : `Custom: ${fp.name.toLowerCase()} frame, ${bp.name.toLowerCase()} beams`, chip: `<span class="chip" aria-hidden="true"><i style="background:${f}"></i><i style="background:${b}"></i></span>` };
    }
    const c = colours[r.colour] || colours.blue;
    const [fc, bc] = chipClass[r.colour] || chipClass.blue;
    return { frame: `var(${c.frame})`, beam: `var(${c.beam})`, frameKey: 'frame' + c.frame, beamKey: 'beam' + c.beam, frameVar: c.frame, beamVar: c.beam, name: c.name, chip: `<span class="chip" aria-hidden="true"><i class="${fc}"></i><i class="${bc}"></i></span>` };
  }
  const chipClass = { blue: ['c-frame-blue', 'c-beam-blue'], white: ['c-frame-white', 'c-beam-white'], heavy: ['c-frame-blue', 'c-beam-orange'] };

  const $ = id => document.getElementById(id);
  const rackForm = $('rack-form');
  const copyButton = $('copy-layout');
  const COPY_LABEL = copyButton.textContent;
  const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const fmt = (n, d = 0) => n.toLocaleString('en', { minimumFractionDigits: d, maximumFractionDigits: d });
  const weight = kg => kg >= 1000 ? `${fmt(kg / 1000, kg % 1000 ? 1 : 0)} t` : `${fmt(kg)} kg`;
  const round = v => Math.round(v * 100) / 100;
  const snap = v => round(Math.round(v / SNAP) * SNAP);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  const state = { racks: [], selected: null, nextId: 1, focusKey: null, step: 1, shape: 'rect', roomPts: [], prevL: 8, prevW: 5, obstacles: [], nextObs: 1, selObs: null, selCorner: null, selWall: null, ctx: 'rack', doors: [], nextDoor: 1, selDoor: null, lastBlocked: new Set(), ready: false, goods: null, racksEdited: false, suggestion: null, autoDoor: false };
  let summary = '';

  /* ---------- Room shape ---------- */
  function presetShape(kind, L, W) {
    const c = round(Math.min(L, W) * 0.35);
    const shapes = {
      rect: [[0, 0], [L, 0], [L, W], [0, W]],
      l: [[0, 0], [L, 0], [L, snap(W * 0.5)], [snap(L * 0.55), snap(W * 0.5)], [snap(L * 0.55), W], [0, W]],
      angle: [[0, 0], [L - c, 0], [L, c], [L, W], [0, W]],
      curve: [[0, 0], [L, 0], [L, W], [0, W]],
      round: [[0, 0], [L, 0], [L, W], [0, W]]
    };
    const pts = shapes[kind].map(([x, y]) => ({ x, y, bulge: 0, radius: 0 }));
    if (kind === 'curve') pts[1].bulge = round(Math.min(L, W) * 0.2);
    if (kind === 'round') pts[1].radius = round(Math.min(L, W) * 0.35);
    return pts;
  }
  function wallNormal(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    return { x: -dy / len, y: dx / len };
  }
  function wallPoints(i) {
    const pts = state.roomPts;
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (!a.bulge) return [{ x: a.x, y: a.y }];
    const n = wallNormal(a, b);
    const cx = (a.x + b.x) / 2 + n.x * a.bulge * 2, cy = (a.y + b.y) / 2 + n.y * a.bulge * 2;
    const out = [];
    for (let k = 0; k < 16; k++) {
      const t = k / 16, u = 1 - t;
      out.push({ x: u * u * a.x + 2 * u * t * cx + t * t * b.x, y: u * u * a.y + 2 * u * t * cy + t * t * b.y });
    }
    return out;
  }
  function cornerArc(i) {
    const pts = state.roomPts, n = pts.length;
    const p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    if (!p.radius || a.bulge || p.bulge) return null;
    const la = Math.hypot(a.x - p.x, a.y - p.y), lb = Math.hypot(b.x - p.x, b.y - p.y);
    if (la < 0.01 || lb < 0.01) return null;
    const u1 = { x: (a.x - p.x) / la, y: (a.y - p.y) / la }, u2 = { x: (b.x - p.x) / lb, y: (b.y - p.y) / lb };
    const theta = Math.acos(clamp(u1.x * u2.x + u1.y * u2.y, -1, 1));
    if (theta < 0.05 || theta > Math.PI - 0.05) return null;
    const tMax = Math.min(la, lb) * 0.49;
    let t = p.radius / Math.tan(theta / 2);
    const r = t > tMax ? tMax * Math.tan(theta / 2) : p.radius;
    t = Math.min(t, tMax);
    const t1 = { x: p.x + u1.x * t, y: p.y + u1.y * t }, t2 = { x: p.x + u2.x * t, y: p.y + u2.y * t };
    const bx = u1.x + u2.x, by = u1.y + u2.y, bl = Math.hypot(bx, by);
    const d = r / Math.sin(theta / 2);
    const c = { x: p.x + bx / bl * d, y: p.y + by / bl * d };
    const a1 = Math.atan2(t1.y - c.y, t1.x - c.x);
    let da = Math.atan2(t2.y - c.y, t2.x - c.x) - a1;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    const points = [];
    for (let k = 0; k <= 12; k++) { const ang = a1 + da * k / 12; points.push({ x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang) }); }
    return { points, r, t1, t2 };
  }
  function roomPolygon() {
    const out = [];
    state.roomPts.forEach((p, i) => { const arc = cornerArc(i); out.push(...(arc ? arc.points : wallPoints(i))); });
    return out;
  }
  function wallMid(i) {
    const pts = state.roomPts, a = pts[i], b = pts[(i + 1) % pts.length];
    const n = wallNormal(a, b);
    return { x: (a.x + b.x) / 2 + n.x * a.bulge, y: (a.y + b.y) / 2 + n.y * a.bulge };
  }
  function room() {
    return { length: Number($('room-length').value), width: Number($('room-width').value), ceiling: Number($('room-ceiling').value), poly: roomPolygon() };
  }

  /* ---------- Polygon tools ---------- */
  function pointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }
  function segsCross(p1, p2, p3, p4) {
    const d = (a, b, c) => (c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x);
    const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
    return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
  }
  function polyInRoom(pts, poly) {
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
    const q = pts.map(p => { const dx = cx - p.x, dy = cy - p.y, d = Math.hypot(dx, dy) || 1; return { x: p.x + dx / d * 0.012, y: p.y + dy / d * 0.012 }; });
    if (!q.every(p => pointInPoly(p.x, p.y, poly))) return false;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      if (pointInPoly(a.x, a.y, q)) return false;
      for (let k = 0; k < q.length; k++) if (segsCross(a, b, q[k], q[(k + 1) % q.length])) return false;
    }
    return true;
  }
  function satOverlap(A, B) {
    for (const P of [A, B]) {
      for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length];
        const nx = -(b.y - a.y), ny = b.x - a.x;
        let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
        A.forEach(p => { const v = p.x * nx + p.y * ny; minA = Math.min(minA, v); maxA = Math.max(maxA, v); });
        B.forEach(p => { const v = p.x * nx + p.y * ny; minB = Math.min(minB, v); maxB = Math.max(maxB, v); });
        const len = Math.hypot(nx, ny) || 1;
        if (Math.min(maxA, maxB) - Math.max(minA, minB) < 0.001 * len) return false;
      }
    }
    return true;
  }
  function segDist(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
    const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1);
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }
  function polyDist(A, B) {
    if (satOverlap(A, B)) return -1;
    let d = Infinity;
    for (const [P, Q] of [[A, B], [B, A]]) P.forEach(p => Q.forEach((a, i) => { d = Math.min(d, segDist(p, a, Q[(i + 1) % Q.length])); }));
    return d;
  }
  const rectPts = o => [{ x: o.x, y: o.y }, { x: o.x + o.w, y: o.y }, { x: o.x + o.w, y: o.y + o.h }, { x: o.x, y: o.y + o.h }];

  /* ---------- Racks ---------- */
  const rackLength = r => r.bays * (r.bay + UPRIGHT) + UPRIGHT;
  const pitch = r => (r.height - FIRST_BEAM) / r.levels;
  const clearHeight = r => pitch(r) - BEAM;
  /* Plain-words direction for the quote: racks normally run along the length or the width of the room */
  function rackDirection(r) {
    const a = ((Math.round(r.angle) % 180) + 180) % 180;
    if (a === 0) return 'runs along the room length';
    if (a === 90) return 'runs along the room width';
    return `turned ${fmt(r.angle)} degrees to follow an angled wall`;
  }
  const normAngle = a => ((Math.round(a * 10) / 10) % 360 + 360) % 360;
  function axes(r) { const a = r.angle * Math.PI / 180; return { ex: Math.cos(a), ey: Math.sin(a), nx: -Math.sin(a), ny: Math.cos(a) }; }
  function toWorld(r, u, v) { const k = axes(r); return { x: r.cx + u * k.ex + v * k.nx, y: r.cy + u * k.ey + v * k.ny }; }
  function localRect(r, u0, u1, v0, v1) { return [toWorld(r, u0, v0), toWorld(r, u1, v0), toWorld(r, u1, v1), toWorld(r, u0, v1)]; }
  function rackPts(r) { const L = rackLength(r) / 2, D = r.depth / 2; return localRect(r, -L, L, -D, D); }
  function halfExtents(r) { const k = axes(r), L = rackLength(r) / 2, D = r.depth / 2; return { hx: Math.abs(k.ex) * L + Math.abs(k.nx) * D, hy: Math.abs(k.ey) * L + Math.abs(k.ny) * D }; }
  const rackIndex = id => state.racks.findIndex(r => r.id === id);
  const selectedRack = () => state.racks.find(r => r.id === state.selected) || null;
  const rackName = r => `Rack ${rackIndex(r.id) + 1}`;
  const rackMeta = r => `${r.bays} × ${fmt(r.bay, 1)} m bays, ${fmt(r.height, 1)} m high, ${r.levels} levels, ${fmt(r.load)} kg each, ${panels[r.panel].name.toLowerCase()} panels`;
  const obstacleName = o => `${o.kind === 'column' ? 'Column' : 'Keep-clear area'} ${state.obstacles.filter(x => x.kind === o.kind).indexOf(o) + 1}`;

  /* Starter racks follow the room: 2 for a typical room, fewer for small ones, more for large ones */
  function starterCount(rm) {
    const area = rm.length * rm.width;
    if (area < 12) return 1;
    if (area < 45) return 2;
    if (area < 80) return 3;
    if (area < 140) return 4;
    return Math.min(8, Math.round(area / 35));
  }
  function fitStarterRacks() {
    const rm = room();
    const n = starterCount(rm);
    state.racks = []; state.nextId = 1;
    const span = Math.max(rm.length, rm.width) - 0.4;
    const bay = span < 3 ? 1.2 : DEFAULT_RACK.bay;
    const bays = Math.max(1, Math.min(3, Math.floor((span - 0.08) / (bay + 0.08))));
    const height = Math.min(DEFAULT_RACK.height, Math.floor((rm.ceiling - 0.5) * 10) / 10);
    for (let i = 0; i < n; i++) state.racks.push(newRack({ bays, bay, height }));
    autoArrange(rm);
    state.selected = state.racks.length ? state.racks[0].id : null;
  }
  function syncFinish() {
    const r = typeof selectedRack === 'function' ? selectedRack() : null;
    const box = document.getElementById('finish-swatches'); if (!box || !r) return;
    const heavy = r.load >= 800;
    const note = document.getElementById('finish-note');
    if (note) note.textContent = heavy ? 'Heavy duty racks (800 kg and up) come in blue frames with orange beams.' : 'Medium duty racks come in blue or white.';
    box.querySelectorAll('input[name=colour]').forEach(i => {
      i.disabled = heavy ? i.value !== 'heavy' : i.value === 'heavy';
      i.checked = i.value === r.colour;
      i.closest('.swatch').hidden = heavy ? i.value !== 'heavy' : i.value === 'heavy';
    });
  }
  function newRack(spec) { return { id: state.nextId++, cx: 0, cy: 0, angle: 0, ...DEFAULT_RACK, ...spec }; }
  function clampRack(r, rm) {
    const { hx, hy } = halfExtents(r);
    r.cx = round(rm.length < 2 * hx ? rm.length / 2 : clamp(snap(r.cx), hx, rm.length - hx));
    r.cy = round(rm.width < 2 * hy ? rm.width / 2 : clamp(snap(r.cy), hy, rm.width - hy));
  }
  const narrowAisle = d => d > BACK_GAP + 0.001 && d < AISLE - 0.001;

  /* ---------- Doors ---------- */
  const DOOR_CLEAR = 1.0; // clear floor in front of every door, in m
  const doorName = dr => `Door ${state.doors.indexOf(dr) + 1}`;
  function straightWalls() {
    const pts = state.roomPts, out = [];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      if (a.bulge) return;
      const n = pts.length;
      const trimA = cornerArc(i) ? cornerArc(i).t2 : a;
      const nextArc = cornerArc((i + 1) % n);
      const trimB = nextArc ? nextArc.t1 : b;
      const len = Math.hypot(trimB.x - trimA.x, trimB.y - trimA.y);
      if (len > 0.5) out.push({ i, a: trimA, b: trimB, len });
    });
    return out;
  }
  function doorGeom(dr, poly) {
    const w = straightWalls().find(s => s.i === dr.wall);
    if (!w) return null;
    const ux = (w.b.x - w.a.x) / w.len, uy = (w.b.y - w.a.y) / w.len;
    let n = { x: -uy, y: ux };
    const mid = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 };
    if (!pointInPoly(mid.x + n.x * 0.05, mid.y + n.y * 0.05, poly)) n = { x: -n.x, y: -n.y };
    const width = Math.min(dr.w, w.len - 0.1);
    const t = clamp(dr.f * w.len, width / 2, w.len - width / 2);
    const c = { x: w.a.x + ux * t, y: w.a.y + uy * t };
    const p1 = { x: c.x - ux * width / 2, y: c.y - uy * width / 2 }, p2 = { x: c.x + ux * width / 2, y: c.y + uy * width / 2 };
    const hinge = dr.hinge === 'left' ? p1 : p2, free = dr.hinge === 'left' ? p2 : p1;
    const s = dr.swing === 'in' ? 1 : -1;
    const tip = { x: hinge.x + n.x * s * width, y: hinge.y + n.y * s * width };
    // only doors that open into the room need clear floor inside
    const depth = Math.max(width, DOOR_CLEAR);
    const zone = dr.swing === 'in' ? [p1, p2, { x: p2.x + n.x * depth, y: p2.y + n.y * depth }, { x: p1.x + n.x * depth, y: p1.y + n.y * depth }] : null;
    return { wall: w, p1, p2, c, n, hinge, free, tip, width, zone, ux, uy };
  }
  function addDoor() {
    const walls = straightWalls();
    if (!walls.length) { toast('Add a straight wall first.'); return; }
    const rm = room();
    const P = state.racks.map(rackPts);
    if (state.autoDoor) state.autoDoor = false;
    const dr = { id: state.nextDoor++, wall: walls[0].i, f: 0.3, w: 0.9, swing: 'in', hinge: 'left' };
    const tries = [];
    walls.slice().sort((a, b) => b.len - a.len).forEach(w => [0.3, 0.7, 0.2, 0.8, 0.5].forEach(f => tries.push({ wall: w.i, f })));
    const free = tries.find(tr => {
      const g = doorGeom({ ...dr, ...tr }, rm.poly);
      return g && (!g.zone || (!P.some(pp => satOverlap(pp, g.zone)) && !state.doors.some(o => { const og = doorGeom(o, rm.poly); return og && og.zone && satOverlap(og.zone, g.zone); })));
    });
    if (free) Object.assign(dr, free);
    state.doors.push(dr);
    state.selDoor = dr.id; state.ctx = 'door'; state.selObs = null; state.selCorner = null; state.selWall = null;
    showTab($('tab-plan'));
    if (state.goods && !state.racksEdited) applySuggestion(); else update();
    toast(`${doorName(dr)} added. Drag it along any wall.`);
  }
  function deleteDoor() {
    const i = state.doors.findIndex(x => x.id === state.selDoor); if (i < 0) return;
    state.doors.splice(i, 1); state.selDoor = null; state.ctx = null;
    update();
  }
  function fixDoors() {
    const walls = straightWalls();
    state.doors.forEach(dr => { if (!walls.find(w => w.i === dr.wall) && walls.length) dr.wall = walls[0].i; });
  }

  function findFreeSpot(r, rm, placed) {
    const others = (placed || state.racks.filter(o => o.id !== r.id)).map(rackPts);
    const blocks = state.obstacles.map(rectPts).concat(state.doors.map(dr => doorGeom(dr, rm.poly)).filter(g => g && g.zone).map(g => g.zone));
    const { hx, hy } = halfExtents(r);
    const probe = { ...r };
    for (let y = hy; y <= rm.width - hy + 1e-6; y = round(y + SNAP)) {
      for (let x = hx; x <= rm.length - hx + 1e-6; x = round(x + SNAP)) {
        probe.cx = round(x); probe.cy = round(y);
        const pts = rackPts(probe);
        if (blocks.some(b => satOverlap(pts, b))) continue;
        if (others.some(o => { const d = polyDist(pts, o); return d < 0 || narrowAisle(d); })) continue;
        if (!polyInRoom(pts, rm.poly)) continue;
        return { cx: probe.cx, cy: probe.cy, found: true };
      }
    }
    return { cx: round(hx), cy: round(hy), found: false };
  }
  function autoArrange(rm) {
    const placed = [];
    state.racks.forEach(r => {
      r.angle = 0;
      let spot = findFreeSpot(r, rm, placed);
      if (!spot.found) { r.angle = 90; spot = findFreeSpot(r, rm, placed); if (!spot.found) r.angle = 0; }
      r.cx = spot.cx; r.cy = spot.cy;
      placed.push(r);
    });
  }
  function alignToWall(r, rm) {
    const poly = rm.poly;
    let best = null;
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 0.05) return;
      const d = segDist({ x: r.cx, y: r.cy }, a, b);
      if (!best || d < best.d) best = { a, b, d, len };
    });
    if (!best) return;
    const { a, b } = best;
    const dx = (b.x - a.x) / best.len, dy = (b.y - a.y) / best.len;
    let n = { x: -dy, y: dx };
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (!pointInPoly(mid.x + n.x * 0.05, mid.y + n.y * 0.05, poly)) n = { x: -n.x, y: -n.y };
    const half = rackLength(r) / 2;
    let t = (r.cx - a.x) * dx + (r.cy - a.y) * dy;
    t = best.len >= 2 * half ? clamp(t, half, best.len - half) : best.len / 2;
    const foot = { x: a.x + dx * t, y: a.y + dy * t };
    r.angle = normAngle(Math.atan2(dy, dx) * 180 / Math.PI);
    r.cx = round(foot.x + n.x * (r.depth / 2 + 0.02));
    r.cy = round(foot.y + n.y * (r.depth / 2 + 0.02));
  }
  function wallAngles(rm) {
    const out = [];
    rm.poly.forEach((a, i) => { const b = rm.poly[(i + 1) % rm.poly.length]; if (Math.hypot(b.x - a.x, b.y - a.y) > 0.3) out.push(normAngle(Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI)); });
    return out;
  }

  /* ---------- Checks ---------- */
  function checkLayout(rm) {
    const bad = new Set(), caution = new Set(), messages = [], notes = [], access = [], blockedDoors = new Set();
    const P = state.racks.map(rackPts);
    const blocks = state.obstacles.map(rectPts);
    state.racks.forEach((r, i) => {
      const n = i + 1;
      if (!polyInRoom(P[i], rm.poly)) { bad.add(r.id); messages.push(`Rack ${n} crosses a wall.`); }
      state.obstacles.forEach((o, k) => {
        if (satOverlap(P[i], blocks[k])) { bad.add(r.id); messages.push(o.kind === 'column' ? `Rack ${n} hits ${obstacleName(o).toLowerCase()}.` : `Rack ${n} sits in ${obstacleName(o).toLowerCase()}.`); }
      });
      state.doors.forEach(dr => {
        const g = doorGeom(dr, rm.poly);
        if (g && g.zone && satOverlap(P[i], g.zone)) { bad.add(r.id); blockedDoors.add(dr.id); messages.push(`Rack ${n} blocks ${doorName(dr).toLowerCase()}. Move the rack or the door.`); }
      });
      /* Ceiling heights vary on site (beams, lights, slopes), so a tall rack is a note to check, not an error */
      if (r.height > rm.ceiling - CEILING_GAP + 0.001) { caution.add(r.id); notes.push(`Rack ${n} is ${fmt(r.height, 1)} m high. With a ${fmt(rm.ceiling, 1)} m ceiling, racks up to ${fmt(rm.ceiling - CEILING_GAP, 1)} m fit. We will check the ceiling height on site.`); }
      if (clearHeight(r) < MIN_CLEAR) { bad.add(r.id); messages.push(`Rack ${n} has ${fmt(clearHeight(r) * 100)} cm of clear height per level. Use fewer levels.`); }
      if (r.height > 2.4 + 0.001) notes.push(`Rack ${n} is ${fmt(r.height, 1)} m high. Plan a safety ladder.`);
      if (r.load >= 800 && r.bay >= 2.4) notes.push(`Rack ${n} puts ${fmt(r.load)} kg on 2.4 m bays. We will confirm the beams.`);
    });
    for (let i = 0; i < P.length; i++) {
      for (let j = i + 1; j < P.length; j++) {
        const d = polyDist(P[i], P[j]);
        if (d < 0) { bad.add(state.racks[i].id); bad.add(state.racks[j].id); messages.push(`Racks ${i + 1} and ${j + 1} overlap.`); }
        else if (narrowAisle(d) && Math.abs(((state.racks[i].angle - state.racks[j].angle) % 180 + 180) % 180) < 10 || narrowAisle(d) && Math.abs(((state.racks[i].angle - state.racks[j].angle) % 180 + 180) % 180) > 170) { bad.add(state.racks[i].id); bad.add(state.racks[j].id); messages.push(`The gap between racks ${i + 1} and ${j + 1} is ${fmt(d, 1)} m. Use ${fmt(AISLE, 1)} m or back to back.`); }
      }
    }
    /* Columns in front of open shelf faces */
    const columns = state.obstacles.filter(o => o.kind === 'column');
    state.racks.forEach((r, i) => {
      const L = rackLength(r) / 2, D = r.depth / 2;
      [-1, 1].forEach(side => {
        const v0 = side * D, v1 = side * (D + AISLE), vp = side * (D + 0.3);
        const probe = localRect(r, -L, L, Math.min(v0, vp), Math.max(v0, vp));
        const open = polyInRoom(probe, rm.poly) && !P.some((o, k) => k !== i && satOverlap(probe, o));
        if (!open) return;
        const zone = localRect(r, -L, L, Math.min(v0, v1), Math.max(v0, v1));
        const k = axes(r);
        columns.forEach(o => {
          const cp = rectPts(o);
          if (!satOverlap(zone, cp)) return;
          const us = cp.map(p => (p.x - r.cx) * k.ex + (p.y - r.cy) * k.ey);
          const from = Math.min(...us), to = Math.max(...us);
          const bays = [];
          for (let b = 0; b < r.bays; b++) {
            const u0 = -L + UPRIGHT + b * (r.bay + UPRIGHT), u1 = u0 + r.bay;
            if (to > u0 + 0.001 && from < u1 - 0.001) bays.push(b + 1);
          }
          if (!bays.length) return;
          const b0 = -L + UPRIGHT + (bays[0] - 1) * (r.bay + UPRIGHT), b1 = -L + UPRIGHT + (bays[bays.length - 1] - 1) * (r.bay + UPRIGHT) + r.bay;
          access.push(localRect(r, b0, b1, Math.min(v0, v1), Math.max(v0, v1)));
          caution.add(r.id);
          const bayText = bays.length === 1 ? `bay ${bays[0]}` : `bays ${bays[0]} to ${bays[bays.length - 1]}`;
          messages.push(`${obstacleName(o)} stands in front of rack ${i + 1}, ${bayText}. Keep ${fmt(AISLE, 1)} m clear in front.`);
        });
      });
    });
    state.doors.forEach(dr => {
      const g = doorGeom(dr, rm.poly);
      if (!g || !g.zone) return;
      state.obstacles.forEach((o, k) => {
        if (o.kind === 'column' && satOverlap(g.zone, blocks[k])) { blockedDoors.add(dr.id); messages.push(`${obstacleName(o)} blocks ${doorName(dr).toLowerCase()}. Move the door or the column.`); }
      });
      state.doors.forEach(o => {
        if (o.id <= dr.id) return;
        const og = doorGeom(o, rm.poly);
        if (og && og.zone && satOverlap(g.zone, og.zone)) { blockedDoors.add(dr.id); blockedDoors.add(o.id); messages.push(`${doorName(dr)} and ${doorName(o).toLowerCase()} swing into each other.`); }
      });
    });
    return { bad, caution, messages, notes, access, blockedDoors };
  }

  /* ---------- Step 2: rack chips and editor ---------- */
  function renderRackList(check) {
    $('rack-list').innerHTML = state.racks.map((r, i) => {
      const flag = check.bad.has(r.id) ? ' is-bad' : check.caution.has(r.id) ? ' is-caution' : '';
      const label = `Rack ${i + 1}${check.bad.has(r.id) ? ', needs attention' : check.caution.has(r.id) ? ', shelves blocked' : ''}`;
      return `<li><button type="button" class="rack-chip${flag}" data-id="${r.id}" aria-pressed="${r.id === state.selected}" aria-label="${label}">${rackPaint(r).chip}Rack ${i + 1}</button></li>`;
    }).join('') + '<li><button type="button" class="rack-chip rack-chip-add" id="rack-add">+ Add rack</button></li>';
  }
  function selectRack(id) {
    state.selected = id; state.ctx = 'rack'; state.selObs = null; state.selCorner = null; state.selWall = null;
    loadEditor();
  }
  $('rack-list').addEventListener('click', event => {
    if (event.target.closest('#rack-add')) {
      addRack({});
      const added = $('rack-list').querySelector(`[data-id="${state.selected}"]`);
      if (added) added.focus();
      return;
    }
    const btn = event.target.closest('.rack-chip');
    if (!btn) return;
    selectRack(Number(btn.dataset.id));
    update();
    const again = $('rack-list').querySelector(`[data-id="${state.selected}"]`);
    if (again) again.focus();
  });
  function loadEditor() {
    const r = selectedRack();
    rackForm.hidden = !r;
    if (!r) return;
    $('rack-height').value = r.height;
    if (!PAINTS[r.customFrame]) r.customFrame = 'white';
    if (!PAINTS[r.customBeam]) r.customBeam = r.customFrame;
    $('custom-colours').hidden = r.colour !== 'custom';
    renderCustom(r);
    ['load', 'bay', 'depth', 'colour', 'panel'].forEach(name => {
      rackForm.querySelectorAll(`input[name=${name}]`).forEach(input => { input.checked = String(r[name]) === input.value; });
    });
  }
  rackForm.addEventListener('input', () => {
    const r = selectedRack(); if (!r) return;
    state.racksEdited = true;
    r.height = Number($('rack-height').value);
    r.load = Number(rackForm.elements.load.value);
    r.bay = Number(rackForm.elements.bay.value);
    r.depth = Number(rackForm.elements.depth.value);
    r.colour = rackForm.elements.colour.value;

    $('custom-colours').hidden = r.colour !== 'custom';
    r.panel = rackForm.elements.panel.value;
    update();
  });
  rackForm.addEventListener('submit', event => event.preventDefault());

  /* Custom colour: one tap colours the whole rack */
  function renderCustom(r) {
    if (!r) return;
    document.querySelectorAll('#cc-grid [data-paint]').forEach(p => p.setAttribute('aria-checked', String(p.dataset.paint === r.customFrame)));
  }
  $('cc-grid').addEventListener('click', e => {
    const p = e.target.closest('[data-paint]'); const r = selectedRack();
    if (!p || !r) return;
    r.customFrame = r.customBeam = p.dataset.paint;
    r.colour = 'custom';
    state.racksEdited = true;
    renderCustom(r);
    update();
  });
  function stepper(key, delta) {
    const r = selectedRack(); if (!r) return;
    state.racksEdited = true;
    const [lo, hi] = LIMITS[key];
    r[key] = clamp(r[key] + delta, lo, hi);
    update();
  }
  $('bays-down').addEventListener('click', () => stepper('bays', -1));
  $('bays-up').addEventListener('click', () => stepper('bays', 1));
  $('levels-down').addEventListener('click', () => stepper('levels', -1));
  $('levels-up').addEventListener('click', () => stepper('levels', 1));
  function addRack(spec) {
    state.racksEdited = true;
    const r = newRack(spec);
    state.racks.push(r);
    const spot = findFreeSpot(r, room());
    r.cx = spot.cx; r.cy = spot.cy;
    selectRack(r.id);
    update();
    toast(`${rackName(r)} added.`);
  }
  function deleteSelected() {
    state.racksEdited = true;
    const i = rackIndex(state.selected); if (i < 0) return;
    state.racks.splice(i, 1);
    state.selected = state.racks.length ? state.racks[Math.min(i, state.racks.length - 1)].id : null;
    state.ctx = state.selected !== null ? 'rack' : null;
    loadEditor();
    update();
  }
  $('auto-arrange').addEventListener('click', () => { autoArrange(room()); update(); });

  /* ---------- Context bar ---------- */
  function setAngle(r, a) {
    state.racksEdited = true; r.angle = normAngle(a); clampRack(r, room()); update(); }
  $('angle-minus').addEventListener('click', () => { const r = selectedRack(); if (r) setAngle(r, r.angle - 15); });
  $('angle-plus').addEventListener('click', () => { const r = selectedRack(); if (r) setAngle(r, r.angle + 15); });
  $('rack-angle').addEventListener('change', () => {
    const r = selectedRack(); const v = Number($('rack-angle').value);
    if (r && Number.isFinite(v)) setAngle(r, v); else update();
  });
  $('rack-rotate').addEventListener('click', () => { const r = selectedRack(); if (r) setAngle(r, r.angle + 90); });
  $('rack-align').addEventListener('click', () => { const r = selectedRack(); if (!r) return; state.racksEdited = true; alignToWall(r, room()); update(); });
  $('rack-duplicate').addEventListener('click', () => {
    const r = selectedRack(); if (!r) return;
    const { bays, bay, depth, height, levels, load, colour, panel, angle, customFrame, customBeam } = r;
    addRack({ bays, bay, depth, height, levels, load, colour, panel, angle, customFrame, customBeam });
  });
  $('rack-delete').addEventListener('click', deleteSelected);
    if ($('ctx-done')) $('ctx-done').addEventListener('click', () => { state.ctx = null; update(); });

  $('corner-round').addEventListener('click', () => {
    const i = state.selCorner; if (i === null) return;
    const p = state.roomPts[i];
    p.radius = p.radius ? 0 : 1;
    state.shape = 'custom';
    update();
  });
  $('corner-radius').addEventListener('change', () => {
    const i = state.selCorner; if (i === null) return;
    const v = Number($('corner-radius').value);
    if (Number.isFinite(v) && v > 0) state.roomPts[i].radius = round(clamp(v, 0.2, 20));
    state.shape = 'custom';
    update();
  });
  $('corner-delete').addEventListener('click', () => {
    const i = state.selCorner; if (i === null || state.roomPts.length <= 3) return;
    state.roomPts.splice(i, 1);
    state.selCorner = null; state.ctx = null; state.shape = 'custom';
    update();
  });
  $('wall-split').addEventListener('click', () => {
    const i = state.selWall; if (i === null) return;
    const pts = state.roomPts, m = wallMid(i);
    pts[i].bulge = 0;
    pts.splice(i + 1, 0, { x: round(snap(m.x)), y: round(snap(m.y)), bulge: 0, radius: 0 });
    state.selWall = null; state.selCorner = i + 1; state.ctx = 'corner'; state.shape = 'custom';
    update();
  });
  $('wall-curve').addEventListener('click', () => {
    const i = state.selWall; if (i === null) return;
    const pts = state.roomPts, a = pts[i], b = pts[(i + 1) % pts.length];
    a.bulge = a.bulge ? 0 : round(Math.max(0.3, Math.hypot(b.x - a.x, b.y - a.y) * 0.15));
    state.shape = 'custom';
    update();
  });
  function deleteObstacle() {
    const i = state.obstacles.findIndex(o => o.id === state.selObs); if (i < 0) return;
    state.obstacles.splice(i, 1);
    state.selObs = null; state.ctx = null;
    update();
  }
  $('obstacle-delete').addEventListener('click', deleteObstacle);
  ['obstacle-w', 'obstacle-h'].forEach(id => $(id).addEventListener('change', () => {
    const o = state.obstacles.find(x => x.id === state.selObs); if (!o) return;
    const rm = room(), v = Number($(id).value);
    if (Number.isFinite(v) && v > 0) {
      if (id === 'obstacle-w') o.w = round(clamp(v, 0.2, rm.length - o.x));
      else o.h = round(clamp(v, 0.2, rm.width - o.y));
    }
    update();
  }));

  function renderContext() {
    let ctx = state.ctx;
    if (ctx === 'rack' && !selectedRack()) ctx = null;
    if (ctx === 'obs' && !state.obstacles.find(o => o.id === state.selObs)) ctx = null;
    if ((ctx === 'corner' && state.selCorner === null) || (ctx === 'wall' && state.selWall === null)) ctx = null;
    if ((ctx === 'corner' || ctx === 'wall') && state.step !== 1) ctx = selectedRack() ? 'rack' : null;
    if (ctx === 'door' && !state.doors.find(x => x.id === state.selDoor)) ctx = null;
    ['none', 'rack', 'corner', 'wall', 'obs', 'door'].forEach(k => { $(`ctx-${k}`).hidden = (ctx || 'none') !== k; });
    if (ctx === 'door') {
      const dr = state.doors.find(x => x.id === state.selDoor);
      $('ctx-door-title').textContent = doorName(dr);
      if (document.activeElement !== $('door-w')) $('door-w').value = fmt(dr.w, 2);
      document.querySelectorAll('[data-swing]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.swing === dr.swing)));
      document.querySelectorAll('[data-hinge]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.hinge === dr.hinge)));
    }
    if (ctx === 'rack') {
      const r = selectedRack();
      $('ctx-rack-title').textContent = rackName(r);
      if (document.activeElement !== $('rack-angle')) $('rack-angle').value = Math.round(r.angle * 10) / 10;
    } else if (ctx === 'corner') {
      const p = state.roomPts[state.selCorner];
      const arc = cornerArc(state.selCorner);
      $('ctx-corner-title').textContent = `Corner ${state.selCorner + 1}`;
      $('corner-round').textContent = p.radius ? 'Make sharp' : 'Round corner';
      $('radius-row').hidden = !p.radius;
      if (p.radius && document.activeElement !== $('corner-radius')) $('corner-radius').value = fmt(arc ? arc.r : p.radius, 1);
      $('corner-delete').disabled = state.roomPts.length <= 3;
    } else if (ctx === 'wall') {
      const w = state.roomPts[state.selWall];
      $('ctx-wall-title').textContent = `Wall ${state.selWall + 1}`;
      $('wall-curve').textContent = w.bulge ? 'Straighten wall' : 'Curve wall';
    } else if (ctx === 'obs') {
      const o = state.obstacles.find(x => x.id === state.selObs);
      $('obstacle-title').textContent = obstacleName(o);
      if (document.activeElement !== $('obstacle-w')) $('obstacle-w').value = fmt(o.w, 1);
      if (document.activeElement !== $('obstacle-h')) $('obstacle-h').value = fmt(o.h, 1);
    }
  }

  /* ---------- Floor plan ---------- */
  const plan = $('plan-view');
  const S = 100, PAD = 30;
  let drag = null;

  function angleAt(i) {
    const pts = state.roomPts, n = pts.length;
    const prev = pts[(i - 1 + n) % n], p = pts[i], next = pts[(i + 1) % n];
    if (prev.bulge || p.bulge) return null;
    const a1 = Math.atan2(prev.y - p.y, prev.x - p.x), a2 = Math.atan2(next.y - p.y, next.x - p.x);
    let deg = Math.abs((a2 - a1) * 180 / Math.PI);
    if (deg > 180) deg = 360 - deg;
    const cross = (p.x - prev.x) * (next.y - p.y) - (p.y - prev.y) * (next.x - p.x);
    const area = pts.reduce((s, q, k) => { const r = pts[(k + 1) % n]; return s + q.x * r.y - r.x * q.y; }, 0);
    if ((cross > 0) !== (area > 0)) deg = 360 - deg;
    return Math.round(deg);
  }
  const ptsPath = pts => 'M' + pts.map(p => `${round(p.x * S)} ${round(p.y * S)}`).join(' L') + ' Z';

  function renderPlan(rm, check) {
    const W = rm.length * S, H = rm.width * S;
    const editRoom = state.step === 1;
    const px = plan.clientWidth ? (W + PAD * 2) / plan.clientWidth : 1;
    const hs = Math.max(12, Math.max(rm.length, rm.width) * S * 0.013, 11 * px);
    const polyPath = ptsPath(rm.poly);
    const parts = [`<defs><pattern id="hatch" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="24" height="24" style="fill:var(--floor)"/><rect width="10" height="24" style="fill:var(--floor-line)" fill-opacity="0.55"/></pattern><clipPath id="room-clip"><path d="${polyPath}"/></clipPath></defs>`];
    parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="none" style="stroke:var(--line)" stroke-width="2" stroke-dasharray="10 10"/>`);
    parts.push(`<path class="room-shape" d="${polyPath}" stroke-width="6"/>`);
    const grid = [];
    for (let gx = 1; gx < rm.length; gx++) grid.push(`M${gx * S} 0V${H}`);
    for (let gy = 1; gy < rm.width; gy++) grid.push(`M0 ${gy * S}H${W}`);
    parts.push(`<path d="${grid.join('')}" clip-path="url(#room-clip)" style="stroke:var(--line)" stroke-width="1.5" fill="none"/>`);
    if (editRoom) {
      state.roomPts.forEach((p, i) => {
        const b = state.roomPts[(i + 1) % state.roomPts.length];
        if (p.bulge) return;
        const m = wallMid(i);
        parts.push(`<text class="wall-label" x="${m.x * S}" y="${m.y * S - hs * 1.4}" font-size="${hs * 1.3}" text-anchor="middle">${fmt(Math.hypot(b.x - p.x, b.y - p.y), 1)} m</text>`);
      });
    }

    let selPart = '';
    state.racks.forEach((r, i) => {
      const c = rackPaint(r);
      /* Floor plan colours: blue racks get a light shelf so frames and bays read; white racks get a grey edge */
      const pf = r.colour === 'blue' ? { fill: '#c9d7f2', stroke: 'var(--frame-blue)', op: 1, dark: true }
        : r.colour === 'white' ? { fill: '#ffffff', stroke: '#8f98a3', op: 1, dark: true }
        : { fill: c.beam, stroke: c.frame, op: 0.9 };
      const L = rackLength(r), D = r.depth;
      const sel = r.id === state.selected && state.ctx === 'rack' && !editRoom;
      const cls = ['plan-row', sel ? 'is-selected' : '', check.bad.has(r.id) ? 'is-bad' : check.caution.has(r.id) ? 'is-caution' : ''].join(' ');
      const g = [`<g class="${cls}" data-id="${r.id}" tabindex="0" role="button" aria-pressed="${sel}" aria-label="Rack ${i + 1}, ${rackMeta(r)}, ${rackDirection(r)}" transform="translate(${r.cx * S} ${r.cy * S}) rotate(${r.angle})"${editRoom ? ' opacity="0.55"' : ''}>`];
      g.push(`<rect x="${-L / 2 * S}" y="${-D / 2 * S}" width="${L * S}" height="${D * S}" style="fill:${pf.fill};stroke:${pf.stroke}" stroke-width="8" fill-opacity="${pf.op}"/>`);
      for (let u = 1; u < r.bays; u++) {
        const pos = (-L / 2 + u * (r.bay + UPRIGHT) + UPRIGHT / 2) * S;
        g.push(`<line x1="${pos}" y1="${-D / 2 * S}" x2="${pos}" y2="${D / 2 * S}" style="stroke:${pf.stroke}" stroke-width="${UPRIGHT * S}"/>`);
      }
      g.push(`<rect class="row-halo" x="${-L / 2 * S - 10}" y="${-D / 2 * S - 10}" width="${L * S + 20}" height="${D * S + 20}"/>`);
      g.push(`<rect class="row-outline" x="${-L / 2 * S - 20}" y="${-D / 2 * S - 20}" width="${L * S + 40}" height="${D * S + 40}"/>`);
      const fs = Math.max(18, Math.min(D * S * 0.6, 46));
      const tx = (-L / 2 + D / 2) * S + 4;
      g.push(`<text x="${tx}" y="0" font-size="${fs}" dominant-baseline="central" text-anchor="middle" transform="rotate(${-r.angle} ${tx} 0)"${pf.dark ? ' style="fill:#15171c;stroke:#ffffff"' : ''}>${i + 1}</text>`);
      if (sel) {
        const hx = (L / 2) * S + hs * 3;
        g.push(`<line class="rotate-stem" x1="${L / 2 * S}" y1="0" x2="${hx}" y2="0"/><circle class="rotate-handle" data-rotate="${r.id}" tabindex="-1" cx="${hx}" cy="0" r="${hs * 1.1}"><title>Drag to turn</title></circle>`);
      }
      g.push('</g>');
      if (sel) selPart = g.join(''); else parts.push(g.join(''));
    });
    if (selPart) parts.push(selPart);

    state.doors.forEach(dr => {
      const g = doorGeom(dr, rm.poly);
      if (!g) return;
      const sel = dr.id === state.selDoor && state.ctx === 'door';
      const blocked = check.blockedDoors.has(dr.id);
      const a0 = Math.atan2(g.free.y - g.hinge.y, g.free.x - g.hinge.x), a1 = Math.atan2(g.tip.y - g.hinge.y, g.tip.x - g.hinge.x);
      let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      const arc = []; for (let k = 0; k <= 16; k++) { const an = a0 + da * k / 16; arc.push(`${(g.hinge.x + g.width * Math.cos(an)) * S} ${(g.hinge.y + g.width * Math.sin(an)) * S}`); }
      const lbl = { x: g.c.x - g.n.x * 0.35, y: g.c.y - g.n.y * 0.35 };
      parts.push(`<g class="door${sel ? ' is-selected' : ''}${blocked ? ' is-blocked' : ''}" data-door="${dr.id}" tabindex="0" role="button" aria-label="${doorName(dr)}, ${fmt(g.width, 2)} m, opens ${dr.swing === 'in' ? 'inwards' : 'outwards'}${blocked ? ', blocked' : ''}">
        ${g.zone ? `<path class="door-zone" d="${ptsPath(g.zone)}"/>` : ''}
        <line class="door-gap" x1="${g.p1.x * S}" y1="${g.p1.y * S}" x2="${g.p2.x * S}" y2="${g.p2.y * S}"/>
        <path class="door-arc" d="M${arc.join(' L')}"/>
        <line class="door-leaf" x1="${g.hinge.x * S}" y1="${g.hinge.y * S}" x2="${g.tip.x * S}" y2="${g.tip.y * S}"/>
        <circle class="door-hit" cx="${g.c.x * S}" cy="${g.c.y * S}" r="${Math.max(hs * 1.6, g.width * S * 0.5)}"/>
        <text class="door-label" x="${lbl.x * S}" y="${lbl.y * S}" font-size="${hs * 1.3}" text-anchor="middle" dominant-baseline="central">D${state.doors.indexOf(dr) + 1}</text>${blocked ? `<text class="door-alert" x="${(g.c.x + g.n.x * 0.55) * S}" y="${(g.c.y + g.n.y * 0.55) * S}" font-size="${hs * 1.2}" text-anchor="middle" dominant-baseline="central">Blocked</text>` : ''}
      </g>`);
    });

    const seen = new Set();
    check.access.forEach(z => {
      const key = z.map(p => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).sort().join('|');
      if (seen.has(key)) return;
      seen.add(key);
      parts.push(`<path class="access-block" d="${ptsPath(z)}"/>`);
      const cx = z.reduce((s, p) => s + p.x, 0) / 4, cy = z.reduce((s, p) => s + p.y, 0) / 4;
      parts.push(`<text class="access-label" x="${cx * S}" y="${cy * S - hs * 2.2}" font-size="${Math.max(16, hs * 1.2)}" text-anchor="middle">Hard to reach</text>`);
    });

    state.obstacles.forEach(o => {
      const sel = o.id === state.selObs && state.ctx === 'obs';
      const n = state.obstacles.filter(x => x.kind === o.kind).indexOf(o) + 1;
      const fs = Math.min(Math.max(16, Math.min(o.w, o.h) * S * 0.45), 40);
      parts.push(`<g class="obstacle ${o.kind === 'column' ? 'is-column' : 'is-clear'}${sel ? ' is-selected' : ''}" data-obs="${o.id}" tabindex="0" role="button" aria-label="${obstacleName(o)}, ${fmt(o.w, 1)} by ${fmt(o.h, 1)} m" transform="translate(${o.x * S} ${o.y * S})"><rect class="ob-body" width="${o.w * S}" height="${o.h * S}"/><text x="${o.w * S / 2}" y="${o.h * S / 2}" font-size="${fs}" text-anchor="middle" dominant-baseline="central">${o.kind === 'column' ? 'C' : 'K'}${n}</text>${sel ? `<rect class="resize-handle" data-resize="${o.id}" x="${o.w * S - hs}" y="${o.h * S - hs}" width="${hs * 2}" height="${hs * 2}"/>` : ''}</g>`);
    });

    if (editRoom) {
      state.roomPts.forEach((p, i) => {
        const m = wallMid(i);
        const sel = state.selWall === i && state.ctx === 'wall';
        parts.push(`<rect class="handle wall-handle${sel ? ' is-selected' : ''}${p.bulge ? ' is-curved' : ''}" data-wall="${i}" tabindex="0" role="button" aria-label="Wall ${i + 1}${p.bulge ? ', curved' : ''}" x="${m.x * S - hs * 0.8}" y="${m.y * S - hs * 0.8}" width="${hs * 1.6}" height="${hs * 1.6}"/>`);
      });
      const cxm = state.roomPts.reduce((s, q) => s + q.x, 0) / state.roomPts.length;
      const cym = state.roomPts.reduce((s, q) => s + q.y, 0) / state.roomPts.length;
      state.roomPts.forEach((p, i) => {
        const deg = angleAt(i), arc = cornerArc(i);
        const sel = state.selCorner === i && state.ctx === 'corner';
        if (arc) parts.push(`<path class="corner-guide" d="M${arc.t1.x * S} ${arc.t1.y * S}L${p.x * S} ${p.y * S}L${arc.t2.x * S} ${arc.t2.y * S}"/>`);
        parts.push(`<circle class="handle corner-handle${sel ? ' is-selected' : ''}" data-corner="${i}" tabindex="0" role="button" aria-label="Corner ${i + 1}${arc ? `, rounded with ${fmt(arc.r, 1)} m radius` : deg ? `, ${deg} degrees` : ''}" cx="${p.x * S}" cy="${p.y * S}" r="${hs}"/>`);
        const dx = cxm - p.x, dy = cym - p.y, d = Math.hypot(dx, dy) || 1;
        if (arc) parts.push(`<text class="angle-label" x="${(p.x + dx / d * (arc.r + 0.6)) * S}" y="${(p.y + dy / d * (arc.r + 0.6)) * S}" font-size="${hs * 1.4}" text-anchor="middle" dominant-baseline="central">R ${fmt(arc.r, 1)} m</text>`);
        else if (deg && deg !== 90) parts.push(`<text class="angle-label" x="${(p.x + dx / d * 0.55) * S}" y="${(p.y + dy / d * 0.55) * S}" font-size="${hs * 1.5}" text-anchor="middle" dominant-baseline="central">${deg}°</text>`);
      });
    }

    const pad = PAD + state.doors.reduce((m, dr) => Math.max(m, dr.swing === 'out' ? dr.w * S + 20 : 50), 0);
    plan.setAttribute('viewBox', `${-pad} ${-pad} ${W + pad * 2} ${H + pad * 2}`);
    plan.innerHTML = parts.join('');
    if (state.focusKey) { const el = plan.querySelector(state.focusKey); if (el) el.focus({ preventScroll: true }); }
    state.focusKey = null;
  }

  function toPlan(event) {
    const pt = plan.createSVGPoint();
    pt.x = event.clientX; pt.y = event.clientY;
    const p = pt.matrixTransform(plan.getScreenCTM().inverse());
    return { x: p.x / S, y: p.y / S };
  }
  plan.addEventListener('pointerdown', event => {
    const t = event.target, p = toPlan(event);
    let d = null;
    if (t.dataset.rotate) {
      d = { type: 'rotate', r: state.racks.find(x => x.id === Number(t.dataset.rotate)) };
    } else if (t.dataset.resize) {
      d = { type: 'resize', o: state.obstacles.find(x => x.id === Number(t.dataset.resize)) };
    } else if (t.dataset.corner !== undefined) {
      state.selCorner = Number(t.dataset.corner); state.selWall = null; state.selObs = null; state.ctx = 'corner';
      d = { type: 'corner', i: state.selCorner };
    } else if (t.dataset.wall !== undefined) {
      state.selWall = Number(t.dataset.wall); state.selCorner = null; state.selObs = null; state.ctx = 'wall';
      d = { type: 'wall', i: state.selWall, curved: !!state.roomPts[state.selWall].bulge };
    } else if (t.closest('.door')) {
      const dr = state.doors.find(x => x.id === Number(t.closest('.door').dataset.door));
      state.selDoor = dr.id; state.selObs = null; state.selCorner = null; state.selWall = null; state.ctx = 'door';
      d = { type: 'door', dr };
    } else if (t.closest('.obstacle')) {
      const o = state.obstacles.find(x => x.id === Number(t.closest('.obstacle').dataset.obs));
      state.selObs = o.id; state.selCorner = null; state.selWall = null; state.ctx = 'obs';
      d = { type: 'obstacle', o, dx: p.x - o.x, dy: p.y - o.y };
    } else if (t.closest('.plan-row')) {
      const r = state.racks.find(x => x.id === Number(t.closest('.plan-row').dataset.id));
      selectRack(r.id);
      d = { type: 'rack', r, dx: p.x - r.cx, dy: p.y - r.cy };
    }
    if (!d) { if (state.ctx) { state.ctx = null; update(); } return; }
    drag = d;
    plan.setPointerCapture(event.pointerId);
    event.preventDefault();
    update();
  });
  plan.addEventListener('pointermove', event => {
    if (!drag) return;
    const p = toPlan(event), rm = room();
    if (drag.type === 'rack') {
      state.racksEdited = true;
      drag.r.cx = p.x - drag.dx; drag.r.cy = p.y - drag.dy;
      clampRack(drag.r, rm);
      const g = plan.querySelector(`[data-id="${drag.r.id}"]`);
      if (g) g.setAttribute('transform', `translate(${drag.r.cx * S} ${drag.r.cy * S}) rotate(${drag.r.angle})`);
      return;
    }
    if (drag.type === 'door') {
      let best = null;
      straightWalls().forEach(w => { const dd = segDist(p, w.a, w.b); if (!best || dd < best.dd) best = { w, dd }; });
      if (best) {
        const w = best.w, ux = (w.b.x - w.a.x) / w.len, uy = (w.b.y - w.a.y) / w.len;
        drag.dr.wall = w.i;
        drag.dr.f = Math.round(clamp(((p.x - w.a.x) * ux + (p.y - w.a.y) * uy) / w.len, 0, 1) * 100) / 100;
      }
      update();
      return;
    }
    if (drag.type === 'obstacle') {
      const o = drag.o;
      o.x = round(clamp(snap(p.x - drag.dx), 0, Math.max(0, rm.length - o.w)));
      o.y = round(clamp(snap(p.y - drag.dy), 0, Math.max(0, rm.width - o.h)));
      const g = plan.querySelector(`[data-obs="${o.id}"]`);
      if (g) g.setAttribute('transform', `translate(${o.x * S} ${o.y * S})`);
      return;
    }
    if (drag.type === 'rotate') {
      state.racksEdited = true;
      const r = drag.r;
      let a = Math.atan2(p.y - r.cy, p.x - r.cx) * 180 / Math.PI;
      a = event.shiftKey ? Math.round(a) : Math.round(a / 5) * 5;
      for (const w of wallAngles(rm)) {
        for (const cand of [w, w + 180]) {
          const diff = ((a - cand) % 360 + 540) % 360 - 180;
          if (Math.abs(diff) < 4) a = cand;
        }
      }
      r.angle = normAngle(a);
      clampRack(r, rm);
    } else if (drag.type === 'resize') {
      const o = drag.o;
      o.w = round(clamp(snap(p.x - o.x), 0.2, rm.length - o.x));
      o.h = round(clamp(snap(p.y - o.y), 0.2, rm.width - o.y));
    } else if (drag.type === 'corner') {
      const c = state.roomPts[drag.i];
      c.x = round(clamp(snap(p.x), 0, rm.length)); c.y = round(clamp(snap(p.y), 0, rm.width));
      state.shape = 'custom';
    } else if (drag.type === 'wall' && drag.curved) {
      const pts = state.roomPts, a = pts[drag.i], b = pts[(drag.i + 1) % pts.length];
      const n = wallNormal(a, b), len = Math.hypot(b.x - a.x, b.y - a.y);
      a.bulge = round(clamp(snap((p.x - (a.x + b.x) / 2) * n.x + (p.y - (a.y + b.y) / 2) * n.y), -len / 2, len / 2)) || 0.1;
      state.shape = 'custom';
    } else {
      return;
    }
    update();
  });
  function endDrag() {
    if (!drag) return;
    if (['corner', 'wall', 'obstacle', 'resize', 'door'].includes(drag.type) && state.goods && !state.racksEdited) { drag = null; applySuggestion(); return; }
    if (drag.type === 'rack' || drag.type === 'rotate') state.focusKey = `[data-id="${drag.r.id}"]`;
    drag = null;
    update();
  }
  plan.addEventListener('pointerup', endDrag);
  plan.addEventListener('pointercancel', endDrag);

  plan.addEventListener('keydown', event => {
    const t = event.target, rm = room();
    const step = event.shiftKey ? 0.5 : SNAP;
    const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    const pick = event.key === 'Enter' || event.key === ' ';
    if (t.dataset.corner !== undefined) {
      const i = Number(t.dataset.corner);
      state.selCorner = i; state.selWall = null; state.ctx = 'corner';
      if (mv) { const c = state.roomPts[i]; c.x = round(clamp(c.x + mv[0], 0, rm.length)); c.y = round(clamp(c.y + mv[1], 0, rm.width)); state.shape = 'custom'; }
      else if (!pick) return;
      state.focusKey = `[data-corner="${i}"]`;
    } else if (t.dataset.wall !== undefined) {
      if (!pick) return;
      state.selWall = Number(t.dataset.wall); state.selCorner = null; state.ctx = 'wall';
      state.focusKey = `[data-wall="${state.selWall}"]`;
    } else if (t.closest('.door')) {
      const dr = state.doors.find(x => x.id === Number(t.closest('.door').dataset.door));
      state.selDoor = dr.id; state.ctx = 'door';
      const w = straightWalls().find(s => s.i === dr.wall);
      if (mv && w) { dr.f = Math.round(clamp(dr.f + (mv[0] + mv[1]) / w.len, 0, 1) * 100) / 100; }
      else if (event.key === 'f' || event.key === 'F') { dr.swing = dr.swing === 'in' ? 'out' : 'in'; }
      else if (event.key === 'Delete' || event.key === 'Backspace') { deleteDoor(); event.preventDefault(); return; }
      else if (!pick) return;
      state.focusKey = `[data-door="${dr.id}"]`;
    } else if (t.closest('.obstacle')) {
      const o = state.obstacles.find(x => x.id === Number(t.closest('.obstacle').dataset.obs));
      state.selObs = o.id; state.ctx = 'obs';
      if (mv) { o.x = round(clamp(o.x + mv[0], 0, rm.length - o.w)); o.y = round(clamp(o.y + mv[1], 0, rm.width - o.h)); }
      else if (event.key === 'Delete' || event.key === 'Backspace') { deleteObstacle(); event.preventDefault(); return; }
      else if (!pick) return;
      state.focusKey = `[data-obs="${o.id}"]`;
    } else if (t.closest('.plan-row')) {
      const r = state.racks.find(x => x.id === Number(t.closest('.plan-row').dataset.id));
      selectRack(r.id);
      const turn = { q: -15, Q: -15, e: 15, E: 15, r: 90, R: 90 }[event.key];
      if (mv) { r.cx += mv[0]; r.cy += mv[1]; clampRack(r, rm); }
      else if (turn) { r.angle = normAngle(r.angle + turn); clampRack(r, rm); }
      else if (event.key === 'Delete' || event.key === 'Backspace') { deleteSelected(); event.preventDefault(); return; }
      else if (!pick) return;
      state.focusKey = `[data-id="${r.id}"]`;
    } else {
      return;
    }
    event.preventDefault();
    update();
  });

  /* Room shape buttons and blocks */
  document.querySelectorAll('.shape-btn').forEach(btn => btn.addEventListener('click', () => {
    const rm = room();
    state.shape = btn.dataset.shape;
    state.roomPts = presetShape(state.shape, rm.length, rm.width);
    state.selCorner = null; state.selWall = null;
    if (state.ctx === 'corner' || state.ctx === 'wall') state.ctx = null;
    if (state.goods && !state.racksEdited) { applySuggestion(); return; }
    update();
  }));
  function addObstacle(kind) {
    const rm = room();
    const size = kind === 'column' ? { w: 0.5, h: 0.5 } : { w: 1.2, h: 1.2 };
    const cx = rm.length / 2 - size.w / 2, cy = rm.width / 2 - size.h / 2;
    const tries = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [1, 1], [-1, -1], [2, 1], [-2, -1]];
    const spot = tries.map(([dx, dy]) => ({ x: round(snap(clamp(cx + dx * 1.5, 0, rm.length - size.w))), y: round(snap(clamp(cy + dy * 1.5, 0, rm.width - size.h))) }))
      .find(c => !state.obstacles.some(x => satOverlap(rectPts({ ...c, ...size }), rectPts(x)))) || { x: round(snap(cx)), y: round(snap(cy)) };
    const o = { id: state.nextObs++, kind, ...spot, ...size };
    state.obstacles.push(o);
    state.selObs = o.id; state.ctx = 'obs';
    showTab($('tab-plan'));
    if (state.goods && !state.racksEdited) { applySuggestion(); return; }
    update();
  }
  $('add-column').addEventListener('click', () => addObstacle('column'));
  $('add-clear').addEventListener('click', () => addObstacle('clear'));
  $('add-door').addEventListener('click', addDoor);
  $('door-delete').addEventListener('click', deleteDoor);
  $('door-w').addEventListener('change', () => {
    const dr = state.doors.find(x => x.id === state.selDoor); if (!dr) return;
    const v = Number($('door-w').value);
    if (Number.isFinite(v) && v > 0) dr.w = round(clamp(v, 0.6, 4));
    update();
  });
  document.querySelectorAll('[data-swing]').forEach(b => b.addEventListener('click', () => { const dr = state.doors.find(x => x.id === state.selDoor); if (dr) { dr.swing = b.dataset.swing; update(); } }));
  document.querySelectorAll('[data-hinge]').forEach(b => b.addEventListener('click', () => { const dr = state.doors.find(x => x.id === state.selDoor); if (dr) { dr.hinge = b.dataset.hinge; update(); } }));

  /* 3D view */
  const view3d = { ready: false, failed: false, dirty: true, fitKey: '' };

  function init3D() {
    if (view3d.ready || view3d.failed) return view3d.ready;
    if (!window.THREE || !THREE.OrbitControls) {
      view3d.failed = true;
      $('stage-fallback').hidden = false;
      $('stage3d').hidden = true;
      document.getElementById('view-reset').hidden = true;
      return false;
    }
    const stage = $('stage3d');
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    stage.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.1, 500);
    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = false;
    controls.maxPolarAngle = Math.PI * 0.49;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6f6f66, 0.5));
    const sun = new THREE.DirectionalLight(0xffffff, 0.65);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    scene.add(sun);
    scene.add(sun.target);
    const group = new THREE.Group();
    scene.add(group);
    Object.assign(view3d, { ready: true, stage, renderer, scene, camera, controls, sun, group, box: new THREE.BoxGeometry(1, 1, 1) });
    controls.addEventListener('change', render3D);
    new ResizeObserver(() => resize3D()).observe(stage);
    return true;
  }

  function resize3D() {
    if (!view3d.ready) return;
    const { stage, renderer, camera } = view3d;
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    render3D();
  }

  function render3D() {
    if (view3d.ready) view3d.renderer.render(view3d.scene, view3d.camera);
  }

  function fitCamera(rm) {
    const { camera, controls } = view3d;
    const tallest = state.racks.reduce((m, r) => Math.max(m, r.height), 2);
    const span = Math.max(rm.length, rm.width, tallest * 1.5);
    controls.target.set(rm.length / 2, tallest * 0.35, rm.width / 2);
    camera.position.set(rm.length / 2 + span * 0.75, span * 0.85, rm.width / 2 + span * 1.05);
    controls.update();
  }

  function build3D(rm, check) {
    if (!init3D()) return;
    const { group, box, scene, sun } = view3d;
    group.children.slice().forEach(child => {
      group.remove(child);
      if (child.geometry && child.geometry !== box) child.geometry.dispose();
      if (child.material) child.material.dispose();
    });
    scene.background = new THREE.Color(cssVar('--surface') || '#f4f3ef');

    const shape = new THREE.Shape(rm.poly.map(p => new THREE.Vector2(p.x, p.y)));
    const floor = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: '#b4b2aa', roughness: 0.95, side: THREE.DoubleSide }));
    floor.rotation.x = Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    const sets = new Map();
    const put = (key, color, kind, x, y, z, sx, sy, sz, ry = 0) => {
      if (!sets.has(key)) sets.set(key, { color, kind, items: [] });
      sets.get(key).items.push([x, y, z, sx, sy, sz, ry]);
    };
    const lineColour = cssVar('--floor-line');
    const doorGeoms = state.doors.map(dr => doorGeom(dr, rm.poly)).filter(Boolean);
    rm.poly.forEach((a, i) => {
      const b = rm.poly[(i + 1) % rm.poly.length];
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
      if (len < 0.001) return;
      const ry = -Math.atan2(dy, dx);
      put('line', lineColour, 'flat', (a.x + b.x) / 2, 0.004, (a.y + b.y) / 2, len + 0.02, 0.008, 0.07, ry);
      const ux = dx / len, uy = dy / len;
      const gaps = doorGeoms.filter(g => segDist(g.p1, a, b) < 0.01 && segDist(g.p2, a, b) < 0.01)
        .map(g => { const s1 = (g.p1.x - a.x) * ux + (g.p1.y - a.y) * uy, s2 = (g.p2.x - a.x) * ux + (g.p2.y - a.y) * uy; return [Math.min(s1, s2), Math.max(s1, s2)]; })
        .sort((m, k) => m[0] - k[0]);
      let s0 = 0;
      const piece = (from, to) => { if (to - from < 0.01) return; const m = (from + to) / 2; put('wall', '#d9d7cf', 'wall', a.x + ux * m, 0.25, a.y + uy * m, to - from + 0.06, 0.5, 0.06, ry); };
      gaps.forEach(([g0, g1]) => { piece(s0, g0); s0 = g1; });
      piece(s0, len);
    });
    doorGeoms.forEach(g => {
      const lx = g.tip.x - g.hinge.x, ly = g.tip.y - g.hinge.y;
      put('door', '#dfe6ef', 'wood', (g.hinge.x + g.tip.x) / 2, 1.0, (g.hinge.y + g.tip.y) / 2, g.width, 2.0, 0.04, -Math.atan2(ly, lx));
      [g.p1, g.p2].forEach(q => put('doorframe', '#8d9196', 'metal', q.x, 1.05, q.y, 0.06, 2.1, 0.12, -Math.atan2(g.uy, g.ux)));
    });
    state.obstacles.forEach(o => {
      if (o.kind === 'column') put('column', '#8d9196', 'wall', o.x + o.w / 2, rm.ceiling / 2, o.y + o.h / 2, o.w, rm.ceiling, o.h);
      else put('clear', lineColour, 'clear', o.x + o.w / 2, 0.006, o.y + o.h / 2, o.w, 0.01, o.h);
    });
    const quadPut = (key, color, kind, q, y, h) => {
      const c = { x: q.reduce((s, p) => s + p.x, 0) / 4, y: q.reduce((s, p) => s + p.y, 0) / 4 };
      const w = Math.hypot(q[1].x - q[0].x, q[1].y - q[0].y), d = Math.hypot(q[3].x - q[0].x, q[3].y - q[0].y);
      put(key, color, kind, c.x, y, c.y, w, h, d, -Math.atan2(q[1].y - q[0].y, q[1].x - q[0].x));
    };
    check.access.forEach(q => quadPut('access', cssVar('--danger'), 'clear', q, 0.008, 0.01));
    state.doors.forEach(dr => { const g = doorGeom(dr, rm.poly); if (!g || !g.zone) return; const bl = check.blockedDoors.has(dr.id); quadPut(bl ? 'doorzone-bad' : 'doorzone', bl ? cssVar('--danger') : lineColour, 'clear', g.zone, 0.007, 0.01); });

    const showGoods = $('show-goods').checked;
    state.racks.forEach(r => {
      const c = rackPaint(r);
      const frameKey = c.frameKey, beamKey = c.beamKey;
      const frameCol = c.frameVar ? cssVar(c.frameVar) : c.frame, beamCol = c.beamVar ? cssVar(c.beamVar) : c.beam;
      const len = rackLength(r), L = len / 2, D = r.depth / 2;
      const ry = -r.angle * Math.PI / 180;
      // u from 0 to len along the rack, v from 0 to depth across it
      const P = (key, color, kind, u, v, h, su, sv, sh) => { const w = toWorld(r, u - L, v - D); put(key, color, kind, w.x, h, w.y, su, sh, sv, ry); };
      const p = pitch(r), clear = clearHeight(r);
      if (check.bad.has(r.id)) P('danger', cssVar('--danger'), 'flat', L, D, 0.004, len + 0.2, r.depth + 0.2, 0.008);
      for (let i = 0; i <= r.bays; i++) {
        const uc = i * (r.bay + UPRIGHT) + UPRIGHT / 2;
        P(frameKey, frameCol, 'metal', uc, 0.035, r.height / 2, UPRIGHT, 0.07, r.height);
        P(frameKey, frameCol, 'metal', uc, r.depth - 0.035, r.height / 2, UPRIGHT, 0.07, r.height);
        [0.12, r.height / 2, r.height - 0.1].forEach(h => P(frameKey, frameCol, 'metal', uc, r.depth / 2, h, 0.03, r.depth - 0.07, 0.03));
      }
      const boxesPerBay = Math.max(1, Math.floor(r.bay / 0.55));
      const boxW = r.bay / boxesPerBay - 0.04;
      const pn = panels[r.panel];
      for (let b = 0; b < r.bays; b++) {
        const u0 = UPRIGHT + b * (r.bay + UPRIGHT);
        for (let l = 0; l < r.levels; l++) {
          const h = FIRST_BEAM + l * p;
          P(beamKey, beamCol, 'metal', u0 + r.bay / 2, 0.035, h + BEAM / 2, r.bay, 0.05, BEAM);
          P(beamKey, beamCol, 'metal', u0 + r.bay / 2, r.depth - 0.035, h + BEAM / 2, r.bay, 0.05, BEAM);
          P('deck-' + r.panel, pn.colour, pn.kind, u0 + r.bay / 2, r.depth / 2, h + BEAM + 0.01, r.bay, r.depth - 0.08, pn.kind === 'wood' ? 0.025 : 0.02);
          for (let k = 0; showGoods && k < boxesPerBay; k++) {
            const bh = Math.max(0.08, Math.min(clear * (0.55 + ((b + l + k) % 3) * 0.12), 0.7));
            P('carton', cssVar('--box'), 'carton', u0 + 0.02 + k * (boxW + 0.04) + boxW / 2, r.depth / 2, h + BEAM + 0.02 + bh / 2, boxW, r.depth * 0.75, bh);
          }
        }
      }
    });

    const dummy = new THREE.Object3D();
    sets.forEach(set => {
      const see = set.kind === 'mesh' ? 0.5 : set.kind === 'clear' ? 0.6 : 1;
      const mat = new THREE.MeshStandardMaterial({ color: set.color || '#888888', roughness: set.kind === 'carton' || set.kind === 'wood' || set.kind === 'wall' ? 0.85 : 0.55, metalness: set.kind === 'metal' || set.kind === 'mesh' ? 0.25 : 0, transparent: see < 1, opacity: see });
      const mesh = new THREE.InstancedMesh(box, mat, set.items.length);
      set.items.forEach((a, i) => {
        dummy.position.set(a[0], a[1], a[2]);
        dummy.rotation.set(0, a[6] || 0, 0);
        dummy.scale.set(a[3], a[4], a[5]);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = set.kind !== 'flat' && set.kind !== 'clear';
      mesh.receiveShadow = true;
      group.add(mesh);
    });

    const tallest = state.racks.reduce((m, r) => Math.max(m, r.height), 2);
    const span = Math.max(rm.length, rm.width) * 0.75 + tallest;
    sun.position.set(rm.length * 0.2, span * 1.6, rm.width * 1.1);
    sun.target.position.set(rm.length / 2, 0, rm.width / 2);
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.5, far: span * 5 });
    sun.shadow.camera.updateProjectionMatrix();

    const key = `${rm.length}|${rm.width}`;
    if (view3d.fitKey !== key) { fitCamera(rm); view3d.fitKey = key; }
    view3d.dirty = false;
    $('stage3d').setAttribute('aria-label', `3D view of your racking layout: ${state.racks.length} racks in a ${fmt(rm.length, 1)} by ${fmt(rm.width, 1)} m room.`);
    resize3D();
  }
  $('view-reset').addEventListener('click', () => { if (view3d.ready) { fitCamera(room()); render3D(); } });

  /* ---------- Tabs ---------- */
  const tabs = Array.from(document.querySelectorAll('.preview [role=tab]'));
  function showTab(tab) {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (tab.id === 'tab-3d') {
      if (view3d.dirty) { const rm = room(); build3D(rm, checkLayout(rm)); } else resize3D();
    }
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => showTab(tab));
    tab.addEventListener('keydown', event => {
      const dir = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!dir) return;
      const next = tabs[(i + dir + tabs.length) % tabs.length];
      next.focus();
      showTab(next);
    });
  });

  /* ---------- Room size ---------- */
  $('room-form').addEventListener('input', () => {
    const L = Number($('room-length').value), W = Number($('room-width').value);
    const sx = L / state.prevL, sy = W / state.prevW;
    if (state.shape !== 'custom') state.roomPts = presetShape(state.shape, L, W);
    else state.roomPts.forEach(p => { p.x = round(p.x * sx); p.y = round(p.y * sy); p.bulge = round(p.bulge * Math.min(sx, sy)); if (p.radius) p.radius = round(p.radius * Math.min(sx, sy)); });
    state.obstacles.forEach(o => { o.x = round(clamp(o.x, 0, Math.max(0, L - o.w))); o.y = round(clamp(o.y, 0, Math.max(0, W - o.h))); });
    state.prevL = L; state.prevW = W;
    const rm = room();
    if (state.goods && !state.racksEdited) { applySuggestion(); return; }
    if (!state.goods && !state.racksEdited) { fitStarterRacks(); loadEditor(); update(); return; }
    state.racks.forEach(r => clampRack(r, rm));
    update();
  });
  $('room-form').addEventListener('submit', event => event.preventDefault());
  $('service-form').addEventListener('input', update);
  $('service-form').addEventListener('submit', event => event.preventDefault());

  /* ---------- Main update ---------- */
  function update() {
    state.racks.forEach(r => { r.colour = finishFor(r); });
    syncFinish();
    fixDoors();
    const rm = room();
    if (!selectedRack() && state.racks.length) { state.selected = state.racks[0].id; loadEditor(); }
    const check = checkLayout(rm);
    const sel = selectedRack();
    const totalBays = state.racks.reduce((n, r) => n + r.bays, 0);
    const totalLoad = state.racks.reduce((n, r) => n + r.bays * r.levels * r.load, 0);

    $('length-out').textContent = `${fmt(rm.length, 1)} m`;
    $('width-out').textContent = `${fmt(rm.width, 1)} m`;
    $('ceiling-out').textContent = `${fmt(rm.ceiling, 1)} m`;
    $('total-load').textContent = weight(totalLoad);
    $('racks-total').textContent = fmt(state.racks.length);
    $('bays-total').textContent = fmt(totalBays);

    if (sel) {
      $('bays-out').textContent = sel.bays;
      $('levels-out').textContent = sel.levels;
      $('height-out').textContent = `${fmt(sel.height, 1)} m`;
      $('bays-down').disabled = sel.bays <= LIMITS.bays[0];
      $('bays-up').disabled = sel.bays >= LIMITS.bays[1];
      $('levels-down').disabled = sel.levels <= LIMITS.levels[0];
      $('levels-up').disabled = sel.levels >= LIMITS.levels[1];
      $('editor-title').textContent = rackName(sel);
      $('panel-hint').textContent = { wood: 'Best for cartons. Keep dry.', steel: 'Best for heavy or oily parts.', mesh: 'Best for sprinklered stores.' }[sel.panel];
    }
    $('auto-arrange').disabled = !state.racks.length;
    document.querySelectorAll('.shape-btn').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.shape === state.shape)));

    const warnings = [];
    if (!state.racks.length) warnings.push('No racks yet. Add a rack in step 2.');
    warnings.push(...check.messages);
    const warning = $('warning');
    warning.innerHTML = check.notes.map(w => `<li class="note">${w}</li>`).join('');
    warning.hidden = check.notes.length === 0;
    warning.classList.add('only-notes');
    /* Problems show in the alert under the top menu; notes stay under the plan */
    const alertBox = $('plan-alert');
    if (alertBox) {
      const title = warnings.length === 1 ? '1 problem to fix' : `${warnings.length} problems to fix`;
      const html = warnings.length ? `<span class="plan-alert-icon" aria-hidden="true">!</span><div class="plan-alert-body"><p class="plan-alert-title">${title}</p><ul>${warnings.map(w => `<li>${w}</li>`).join('')}</ul></div><button type="button" class="plan-alert-close" aria-label="Close alert">×</button>` : '';
      if (alertBox.dataset.html !== html) { alertBox.innerHTML = html; alertBox.dataset.html = html; }
      /* Closed alerts stay closed until the problems change */
      alertBox.hidden = warnings.length === 0 || alertBox.dataset.dismissed === html;
    }
    const pill = $('issue-pill');
    const hard = check.messages.length;
    pill.textContent = hard ? `${hard} to check` : '';
    pill.classList.toggle('is-bad', hard > 0);
    pill.disabled = !hard;
    const newlyBlocked = [...check.blockedDoors].filter(id => !state.lastBlocked.has(id));
    if (newlyBlocked.length && state.ready) {
      const dr = state.doors.find(x => x.id === newlyBlocked[0]);
      if (dr) toast(`${doorName(dr)} is blocked. Keep the door area clear.`);
    }
    state.lastBlocked = new Set(check.blockedDoors);

    renderSuggestCard();
    renderRackList(check);
    renderPlan(rm, check);
    renderContext();

    $('plan-caption').textContent = `Floor plan of your ${fmt(rm.length, 1)} by ${fmt(rm.width, 1)} m room with ${state.racks.length} ${state.racks.length === 1 ? 'rack' : 'racks'}. Grid lines every 1 m.`;
    view3d.dirty = true;
    if (!$('view-3d').hidden) build3D(rm, check);

    const service = document.querySelector('#service-form input[name=service]:checked').value;
    const frames = state.racks.reduce((n, r) => n + r.bays + 1, 0);
    const beamPairs = state.racks.reduce((n, r) => n + r.bays * r.levels, 0);
    const panelCount = { wood: 0, steel: 0, mesh: 0 };
    state.racks.forEach(r => { panelCount[r.panel] += r.bays * r.levels; });
    const shapeName = { rect: 'rectangle', l: 'L-shape', angle: 'angled corner', curve: 'curved wall', round: 'rounded corner', custom: 'custom shape' }[state.shape];
    summary = [
      'ORDER',
      ...(state.goods ? [`Goods: ${profiles[state.goods].label}`] : []),
      `Service: ${services[service]}`,
      `Racks: ${state.racks.length}, bays: ${totalBays}, total load: ${weight(totalLoad)}`,
      ...state.racks.map((r, i) => `Rack ${i + 1}: ${r.bays} x ${fmt(r.bay, 1)} m bays, ${fmt(r.depth, 1)} m deep, ${fmt(r.height, 1)} m high, ${r.levels} levels at ${fmt(r.load)} kg, ${panels[r.panel].name.toLowerCase()} panels, ${rackPaint(r).name.toLowerCase()}`),
      '',
      'PARTS ESTIMATE',
      `Upright frames: ${frames}`,
      `Beam pairs: ${beamPairs}`,
      ...Object.entries(panelCount).filter(([, n]) => n).map(([k, n]) => `${panels[k].name} shelf decks: ${n} (1 per level per bay)`),
      `Floor anchors: ${frames * 2} (2 per frame)`,
      '',
      'ROOM',
      `Size: ${fmt(rm.length, 1)} x ${fmt(rm.width, 1)} m, ${fmt(rm.ceiling, 1)} m ceiling, ${shapeName}`,
      ...state.doors.map(dr => `${doorName(dr)}: ${fmt(dr.w, 2)} m, opens ${dr.swing === 'in' ? 'in' : 'out'}, wall ${dr.wall + 1}`),
      ...state.obstacles.map(o => `${obstacleName(o)}: ${fmt(o.w, 1)} x ${fmt(o.h, 1)} m`),
      check.messages.length ? `Open checks: ${check.messages.join(' ')}` : 'Layout checks: all passed',
      '',
      'LAYOUT DETAILS (metres from the top-left corner)',
      `Corners: ${state.roomPts.map(p => `(${fmt(p.x, 1)}, ${fmt(p.y, 1)})${p.radius ? ` R${fmt(p.radius, 1)}` : ''}${p.bulge ? ` curve ${fmt(Math.abs(p.bulge), 1)}` : ''}`).join(' ')}`,
      ...state.racks.map((r, i) => `Rack ${i + 1}: centre at ${fmt(r.cx, 2)} m, ${fmt(r.cy, 2)} m, ${rackDirection(r)}`),
      ...state.obstacles.map(o => `${obstacleName(o)} at: ${fmt(o.x, 1)}, ${fmt(o.y, 1)}`)
    ].join('\n');
    const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Racking quote request')}&body=${encodeURIComponent('Site address: \nFloor type: \nAccess: \nPhotos attached: \n\n' + summary)}`;
    const contact = document.getElementById('email-contact');
    if (contact) contact.href = mailto;
    renderSummary(rm, totalBays, totalLoad, check);
    scheduleSave();
    copyButton.textContent = COPY_LABEL;
  }

  /* ---------- Layout image for the quote email: 3D view on top, floor plan below ---------- */
  const LAYOUT_TYPE = (() => { try { return document.createElement('canvas').toDataURL('image/webp').indexOf('data:image/webp') === 0 ? 'image/webp' : 'image/png'; } catch (e) { return 'image/png'; } })();
  const LAYOUT_FILE = LAYOUT_TYPE === 'image/webp' ? 'design-racking-layout.webp' : 'design-racking-layout.png';
  function snapPlan(w) {
    const svg = $('plan-view');
    if (!svg || !svg.viewBox || !svg.viewBox.baseVal || !svg.viewBox.baseVal.width) return Promise.resolve(null);
    const vb = svg.viewBox.baseVal;
    const h = Math.round(w * vb.height / vb.width);
    const clone = svg.cloneNode(true);
    const src = svg.querySelectorAll('*'), dst = clone.querySelectorAll('*');
    const props = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-opacity', 'opacity', 'font-size', 'font-weight', 'font-family', 'paint-order', 'stroke-linecap', 'stroke-linejoin'];
    src.forEach((el, i) => { const cs = getComputedStyle(el); props.forEach(p => dst[i].style.setProperty(p, cs.getPropertyValue(p))); });
    clone.querySelectorAll('.rotate-handle, .rotate-stem, .resize-handle, .corner-handle, .wall-handle, .corner-guide, .angle-label').forEach(n => n.remove());
    clone.querySelectorAll('.row-halo').forEach(n => { n.style.stroke = 'transparent'; });
    clone.querySelectorAll('.plan-row').forEach(g => { if (!g.classList.contains('is-bad') && !g.classList.contains('is-caution')) { const o = g.querySelector('.row-outline'); if (o) o.style.stroke = 'transparent'; } g.removeAttribute('opacity'); });
    const ns = 'http://www.w3.org/2000/svg';
    const bg = document.createElementNS(ns, 'rect');
    bg.setAttribute('x', vb.x); bg.setAttribute('y', vb.y); bg.setAttribute('width', vb.width); bg.setAttribute('height', vb.height); bg.setAttribute('fill', '#f6f7f9');
    clone.insertBefore(bg, clone.firstChild);
    clone.setAttribute('xmlns', ns); clone.setAttribute('width', w); clone.setAttribute('height', h);
    clone.removeAttribute('style'); clone.removeAttribute('class');
    const xml = new XMLSerializer().serializeToString(clone);
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); resolve(c); };
      img.onerror = () => resolve(null);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    });
  }
  function snap3D(w, h) {
    try {
      if (!init3D()) return null;
      const rm = room();
      if (view3d.dirty || !view3d.group.children.length) build3D(rm, checkLayout(rm));
      const { renderer, camera, scene } = view3d;
      const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(), aspect = camera.aspect;
      renderer.setPixelRatio(1); renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(renderer.domElement, 0, 0, w, h);
      renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false);
      camera.aspect = aspect; camera.updateProjectionMatrix(); render3D();
      return c;
    } catch (e) { return null; }
  }
  async function layoutCanvas() {
    const W = 1600, pad = 48, inner = W - pad * 2;
    const rm = room();
    const plan = await snapPlan(inner);
    const view = snap3D(inner, Math.round(inner * 0.56));
    if (!plan && !view) return null;
    const font = (size, weight) => `${weight} ${size}px Inter, 'Helvetica Neue', Arial, sans-serif`;
    const bays = state.racks.reduce((n, r) => n + r.bays, 0);
    let H = pad + 44 + 12 + 26 + 28;
    if (view) H += 34 + view.height + 28;
    if (plan) H += 34 + plan.height + 28;
    H += 30 + pad;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    let y = pad;
    x.fillStyle = '#15171c'; x.font = font(40, 600); x.textBaseline = 'top';
    x.fillText('Design Racking · Rack layout', pad, y); y += 44 + 12;
    x.fillStyle = '#5d626d'; x.font = font(22, 400);
    x.fillText(`${fmt(rm.length, 1)} x ${fmt(rm.width, 1)} m room, ${fmt(rm.ceiling, 1)} m ceiling · ${state.racks.length} ${state.racks.length === 1 ? 'rack' : 'racks'}, ${bays} bays · ${new Date().toLocaleDateString('en-GB')}`, pad, y); y += 26 + 28;
    const block = (label, img) => {
      x.fillStyle = '#15171c'; x.font = font(24, 600); x.fillText(label, pad, y); y += 34;
      x.drawImage(img, pad, y); x.strokeStyle = '#e1e4ea'; x.lineWidth = 2; x.strokeRect(pad + 1, y + 1, img.width - 2, img.height - 2);
      y += img.height + 28;
    };
    if (view) block('3D view', view);
    if (plan) block('Floor plan (grid lines every 1 m)', plan);
    x.fillStyle = '#5d626d'; x.font = font(18, 400);
    x.fillText('Prices and lead times are confirmed in your written quote.', pad, y);
    return c;
  }
  function canvasBlob(c) { return new Promise(res => c.toBlob(res, LAYOUT_TYPE, 0.92)); }
  let layoutShotUrl = '';
  async function refreshLayoutShot() {
    const img = document.getElementById('layout-shot');
    if (!img) return null;
    const c = await layoutCanvas();
    if (!c) { img.hidden = true; return null; }
    const blob = await canvasBlob(c);
    if (layoutShotUrl) URL.revokeObjectURL(layoutShotUrl);
    layoutShotUrl = URL.createObjectURL(blob);
    img.src = layoutShotUrl; img.hidden = false;
    return blob;
  }
  /* Inside the Claude viewer, files are saved through its downloads capability; on a normal website, a plain download link works */
  let downloadsNs = null;
  if (window.claude && typeof window.claude.use === 'function') {
    window.claude.use('downloads').then(ns => { downloadsNs = ns; }).catch(() => {});
  }
  async function downloadBlob(blob, name) {
    if (downloadsNs) {
      try { await downloadsNs.save({ filename: name, data: blob }); return true; } catch (e) { return false; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return true;
  }
  async function saveLayoutImage(allowShare) {
    const blob = await refreshLayoutShot();
    if (!blob) { toast('The layout image could not be made on this device.'); return false; }
    const file = new File([blob], LAYOUT_FILE, { type: LAYOUT_TYPE });
    if (allowShare && navigator.canShare && navigator.canShare({ files: [file] }) && window.matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ files: [file], title: 'Rack layout' }); return true; } catch (e) { if (e && e.name === 'AbortError') return true; }
    }
    try { return await downloadBlob(blob, LAYOUT_FILE); } catch (e) { return false; }
  }
  const saveLayoutBtn = document.getElementById('save-layout');
  if (saveLayoutBtn) saveLayoutBtn.addEventListener('click', async () => { if (await saveLayoutImage(true)) toast(`Saved ${LAYOUT_FILE}. Attach the image to your email.`); });

  /* ---------- Messages ----------
     No pop-up messages on this site: the planner's notes are dropped. */
  function toast() {}

  /* ---------- Step 4 summary ---------- */
  function renderSummary(rm, totalBays, totalLoad, check) {
    const el = document.getElementById('layout-summary');
    if (!el) return;
    const shapeName = { rect: 'Rectangle', l: 'L-shape', angle: 'Angled corner', curve: 'Curved wall', round: 'Rounded corner', custom: 'Custom shape' }[state.shape];
    const issues = check.messages.length;
    el.innerHTML = `
      <div class="sum-head"><span>Your layout</span><button type="button" class="link-btn" data-goto="3">Edit</button></div>
      <p class="sum-room">${shapeName} room, ${fmt(rm.length, 1)} × ${fmt(rm.width, 1)} m, ${fmt(rm.ceiling, 1)} m ceiling${state.obstacles.length ? `, ${state.obstacles.length} blocked ${state.obstacles.length === 1 ? 'area' : 'areas'}` : ''}${state.doors.length ? `, ${state.doors.length} ${state.doors.length === 1 ? 'door' : 'doors'}` : ''}</p>
      <ul class="sum-racks">${state.racks.map((r, i) => { return `<li>${rackPaint(r).chip}<span><b>Rack ${i + 1}</b> ${r.bays} × ${fmt(r.bay, 1)} m bays, ${r.levels} levels, ${fmt(r.load)} kg, ${panels[r.panel].name.toLowerCase()}</span></li>`; }).join('')}</ul>
      <div class="sum-total"><span><b>${weight(totalLoad)}</b> total load</span><span>${state.racks.length} racks, ${totalBays} bays</span></div>
      ${issues ? `<p class="sum-issues">${issues} ${issues === 1 ? 'item needs' : 'items need'} checking. We review ${issues === 1 ? 'it' : 'them'} with you before quoting.</p>` : '<p class="sum-ok">All layout checks passed.</p>'}`;
    el.querySelector('[data-goto]').addEventListener('click', () => showStep(3));
  }

  /* ---------- Save on this device ---------- */
  const SAVE_KEY = 'rackwork-plan-v1';
  let saveTimer = null;
  function scheduleSave() {
    return; // layouts are not kept between visits
    // eslint-disable-next-line no-unreachable
    if (state.pristine) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        const service = document.querySelector('#service-form input[name=service]:checked').value;
        localStorage.setItem(SAVE_KEY, JSON.stringify({
          v: 1, length: $('room-length').value, width: $('room-width').value, ceiling: $('room-ceiling').value,
          shape: state.shape, roomPts: state.roomPts, obstacles: state.obstacles, doors: state.doors, racks: state.racks, goods: state.goods, racksEdited: state.racksEdited, service, goods: $('show-goods').checked
        }));
      } catch (err) { /* storage unavailable: the planner still works */ }
    }, 400);
  }
  function restoreSaved() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (err) { data = null; }
    if (!data || data.v !== 1 || !Array.isArray(data.racks)) return false;
    $('room-length').value = data.length; $('room-width').value = data.width; $('room-ceiling').value = data.ceiling;
    state.prevL = Number(data.length); state.prevW = Number(data.width);
    state.shape = data.shape || 'rect';
    state.roomPts = data.roomPts;
    state.obstacles = data.obstacles || [];
    state.doors = data.doors || [];
    state.goods = data.goods || null;
    state.racksEdited = data.racksEdited !== false;
    if (state.goods && profiles[state.goods]) { state.suggestion = makeLayout(state.goods, Number(data.length), Number(data.width), Number(data.ceiling)); document.querySelectorAll('[data-goods]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.goods === state.goods))); }
    state.nextDoor = state.doors.reduce((m, x) => Math.max(m, x.id), 0) + 1;
    state.racks = data.racks;
    state.nextId = state.racks.reduce((m, r) => Math.max(m, r.id), 0) + 1;
    state.nextObs = state.obstacles.reduce((m, o) => Math.max(m, o.id), 0) + 1;
    const svc = document.querySelector(`#service-form input[value="${data.service}"]`);
    if (svc) svc.checked = true;
    $('show-goods').checked = !!data.goods;
    return true;
  }
  $('plan-reset').addEventListener('click', () => {
    try { localStorage.removeItem(SAVE_KEY); } catch (err) { /* ignore */ }
    $('room-length').value = 8; $('room-width').value = 5; $('room-ceiling').value = 3;
    state.prevL = 8; state.prevW = 5; state.shape = 'rect';
    state.roomPts = presetShape('rect', 8, 5);
    state.obstacles = []; state.doors = []; state.nextDoor = 1; state.racks = []; state.nextId = 1; state.nextObs = 1;
    state.goods = null; state.suggestion = null; state.racksEdited = false; state.autoDoor = false;
    document.querySelectorAll('[data-goods]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    fitStarterRacks();
    state.ctx = null; state.pristine = true;
    loadEditor();
    showStep(1);
    toast('Planner reset to the starting layout.');
  });


  /* ---------- Suggested layout from goods and room size ---------- */
  const lenOf = r => r.bays * (r.bay + UPRIGHT) + UPRIGHT;
  const profiles = {
    wine:    { label: 'Wine', room: 'Wine room', bay: 1.5, depth: 0.6, load: 300, panel: 'mesh', colour: 'blue', maxH: 2.1, clear: 0.33, aisle: 1.2, door: 0.9,
               item: { name: 'wine cases', w: 0.35, d: 0.27, h: 0.32, kg: 16 },
               why: ['Mesh shelves let cool air move around the bottles', '300 kg levels carry full wine cases', 'Racks on the walls keep the centre free'] },
    tools:   { label: 'Tools & parts', room: 'Workshop', bay: 1.8, depth: 0.6, load: 500, panel: 'steel', colour: 'blue', maxH: 2.4, clear: 0.45, aisle: 1.2, door: 2.4,
               item: { name: 'toolboxes or parts bins', w: 0.6, d: 0.4, h: 0.3, kg: 25 },
               why: ['Steel shelves take oil and sharp parts', '500 kg levels hold heavy toolboxes', 'Top level stays within hand reach'] },
    cartons: { label: 'Cartons', room: 'Warehouse', bay: 2, depth: 0.8, load: 800, panel: 'steel', colour: 'blue', maxH: 3, clear: 0.5, aisle: 1.5, door: 1.2,
               item: { name: 'cartons', w: 0.6, d: 0.4, h: 0.4, kg: 20 },
               why: ['Rows run from the door, so every aisle is reachable', '1.5 m aisles fit a trolley', 'Back-to-back rows save floor space'] },
    shop:    { label: 'Shop stock', room: 'Shop backroom', bay: 1.5, depth: 0.6, load: 300, panel: 'wood', colour: 'white', maxH: 2.4, clear: 0.35, aisle: 1.2, door: 0.9,
               item: { name: 'shoe boxes', w: 0.35, d: 0.25, h: 0.13, kg: 1 },
               why: ['Wood shelves give small boxes a flat base', 'Low levels fit boxed stock tightly', 'Grey finish suits a clean backroom'] },
    files:   { label: 'Files', room: 'Archive room', bay: 1.5, depth: 0.6, load: 200, panel: 'steel', colour: 'white', maxH: 2.4, clear: 0.35, aisle: 1.2, door: 0.9,
               item: { name: 'archive boxes', w: 0.4, d: 0.33, h: 0.27, kg: 12 },
               why: ['Level height matches archive boxes', 'Back-to-back rows hold more records', '200 kg levels suit paper'] },
    food:    { label: 'Food', room: 'Dry food store', bay: 1.5, depth: 0.6, load: 300, panel: 'mesh', colour: 'white', maxH: 2.1, clear: 0.4, aisle: 1.2, door: 0.9,
               item: { name: 'cases of food or drinks', w: 0.4, d: 0.27, h: 0.25, kg: 10 },
               why: ['Mesh shelves keep air moving and dust low', 'Racks on the walls keep the centre free', 'Bottom level sits off the floor for cleaning'] },
    heavy:   { label: 'Heavy goods', room: 'Bulk store', bay: 2, depth: 1, load: 1000, panel: 'steel', colour: 'blue', maxH: 2.4, clear: 0.6, aisle: 1.8, door: 1.8,
               item: { name: '25 kg sacks', w: 0.6, d: 0.4, h: 0.15, kg: 25 },
               why: ['1,000 kg levels for sacks and tiles', '1 m deep racks fit large loads', '1.8 m aisles fit a pallet jack'] }
  };

  // place a rack by the top-left corner of its footprint; turned racks run down the page
  const rk = (spec, x, y, turned) => {
    const len = lenOf(spec);
    return turned ? { ...spec, angle: 90, cx: +(x + spec.depth / 2).toFixed(3), cy: +(y + len / 2).toFixed(3) }
                  : { ...spec, angle: 0, cx: +(x + len / 2).toFixed(3), cy: +(y + spec.depth / 2).toFixed(3) };
  };

  function makeLayout(key, L, W, ceiling) {
    const p = profiles[key];
    const height = Math.round(Math.min(p.maxH, ceiling - 0.5) * 10) / 10;
    const levels = Math.max(2, Math.min(7, Math.floor((height - 0.15) / (p.clear + 0.06))));
    const spec = { bay: p.bay, depth: p.depth, height, levels, load: p.load, panel: p.panel, colour: p.colour };
    const d = p.depth, A = p.aisle, main = Math.max(1.2, A);
    const bays = len => Math.max(0, Math.floor((len - UPRIGHT) / (p.bay + UPRIGHT) + 1e-9));
    const plans = [];

    // Plan 1: racks on the side walls and the back wall (U shape); the door wall stays free
    {
      const racks = [];
      const side = bays(W - main);
      const two = L - 2 * d >= A, one = L - d >= A;
      if (side && two) { racks.push(rk({ ...spec, bays: side }, 0, 0, true)); racks.push(rk({ ...spec, bays: side }, L - d, 0, true)); }
      else if (side && one) racks.push(rk({ ...spec, bays: side }, 0, 0, true));
      const from = side && (two || one) ? d : 0, to = side && two ? L - d : L;
      const top = bays(to - from);
      if (top) racks.push(rk({ ...spec, bays: top }, from + (to - from - lenOf({ ...spec, bays: top })) / 2, 0));
      plans.push({ kind: 'walls', racks });
    }
    // Plan 2: rows that run from the door, single rows on the side walls and back-to-back pairs between
    {
      const n = bays(W - main);
      const racks = [];
      if (n) {
        let x = 0;
        const cols = [];
        cols.push([0, 1]); x = d + A;
        while (x + 2 * d <= L + 1e-6) {
          const restAfterPair = L - (x + 2 * d);
          cols.push([x, 2]); x += 2 * d + A;
          if (restAfterPair < A + d && restAfterPair >= 0) break;
        }
        const last = cols[cols.length - 1], lastEnd = last[0] + last[1] * d;
        if (L - d - lastEnd >= A - 1e-6) cols.push([L - d, 1]);
        cols.forEach(([cx, k]) => { for (let i = 0; i < k; i++) racks.push(rk({ ...spec, bays: n }, cx + i * d, 0, true)); });
      }
      plans.push({ kind: 'rows', racks });
    }
    const count = pl => pl.racks.reduce((s, r) => s + r.bays, 0);
    const best = count(plans[1]) > count(plans[0]) ? plans[1] : plans[0];
    const it = p.item;
    const clearPerLevel = (height - 0.15) / levels - 0.06;
    const stack = Math.max(1, Math.floor(clearPerLevel / it.h));
    const perLevel = Math.min(Math.floor(p.bay / it.w) * Math.max(1, Math.floor(d / it.d)) * stack, Math.floor(p.load / it.kg));
    const levelsTotal = best.racks.reduce((s, r) => s + r.bays * r.levels, 0);
    return {
      name: p.room, key, room: { length: L, width: W, ceiling }, racks: best.racks, kind: best.kind,
      doors: [{ wall: 2, at: L / 2, w: Math.min(p.door, L - 0.4), swing: 'out', hinge: 'left' }],
      items: perLevel * levelsTotal, itemName: it.name, aisle: A, main, height, levels,
      why: [...p.why, best.kind === 'walls' ? `${fmtM(main)} clear at the door for walking in` : `${fmtM(A)} aisles, ${fmtM(main)} main aisle at the door`]
    };
  }
  const fmtM = v => `${v.toLocaleString('en', { maximumFractionDigits: 1 })} m`;


  function layoutDoors(doors, length, width) {
    const wallLen = [length, width, length, width];
    return doors.map((dr, k) => {
      // bottom and left walls run backwards around the room
      const back = dr.wall === 2 || dr.wall === 3;
      const along = back ? wallLen[dr.wall] - dr.at : dr.at;
      const hinge = back ? (dr.hinge === 'left' ? 'right' : 'left') : dr.hinge;
      return { id: k + 1, wall: dr.wall, f: Math.round(along / wallLen[dr.wall] * 100) / 100, w: dr.w, swing: dr.swing, hinge };
    });
  }
  function selectGoods(key) {
    state.goods = key;
    document.querySelectorAll('[data-goods]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.goods === key)));
    state.pristine = false;
    if (!state.racksEdited) applySuggestion(); else update();
  }
  function applySuggestion() {
    if (!state.goods || !profiles[state.goods]) return;
    const rm = room();
    const lay = makeLayout(state.goods, rm.length, rm.width, rm.ceiling);
    state.suggestion = lay;
    state.racks = []; state.nextId = 1;
    const plain = state.shape === 'rect' && !state.obstacles.length && (!state.doors.length || state.autoDoor);
    if (plain) {
      lay.racks.forEach(r => state.racks.push(newRack({ ...r })));
      state.doors = layoutDoors(lay.doors, rm.length, rm.width);
      state.nextDoor = state.doors.length + 1;
      state.autoDoor = true;
    } else {
      lay.racks.forEach(r => { const { cx, cy, angle, ...spec } = r; state.racks.push(newRack(spec)); });
      autoArrange(rm);
    }
    state.racksEdited = false;
    state.selected = state.racks.length ? state.racks[0].id : null;
    loadEditor();
    update();
  }
  function renderSuggestCard() {
    const card = document.getElementById('suggest-card');
    if (!card) return;
    const lay = state.suggestion;
    if (!state.goods || !lay) { card.hidden = true; return; }
    const p = profiles[state.goods];
    card.hidden = false;
    card.innerHTML = `
      <div class="sg-head"><span class="sg-tag">Suggested for ${p.label.toLowerCase()}</span>${state.racksEdited ? '<button type="button" class="link-btn" id="suggest-reset">Use suggestion again</button>' : ''}</div>
      <p class="sg-main">${lay.racks.length ? `${lay.racks.length} racks, ${lay.height.toFixed(1)} m high, ${lay.levels} levels, ${p.load.toLocaleString('en')} kg per level, ${p.panel} shelves` : 'The room is too small for these racks.'}</p>
      ${lay.racks.length ? `<p class="sg-fit">Fits about <b>${lay.items.toLocaleString('en')}</b> ${lay.itemName}</p>` : ''}
      <ul class="sg-why">${lay.why.slice(0, 3).map(w => `<li>${w}</li>`).join('')}</ul>`;
    const reset = document.getElementById('suggest-reset');
    if (reset) reset.addEventListener('click', applySuggestion);
  }
  document.querySelectorAll('[data-goods]').forEach(b => b.addEventListener('click', () => selectGoods(b.dataset.goods)));

  /* ---------- One-screen planner: sections in the sidebar, quote in a drawer ---------- */
  const roomMore = document.getElementById('room-more');
  function roomEditing() { return !!(roomMore && roomMore.open); }
  function showStep(n) {
    if (n === 4) { openQuote(); return; }
    closeQuote(false);
    state.step = n === 1 && roomEditing() ? 1 : 2;
    if (state.step !== 1 && (state.ctx === 'corner' || state.ctx === 'wall')) state.ctx = selectedRack() ? 'rack' : null;
    update();
    const sec = document.querySelector(`.step-panel[data-panel="${n}"]`);
    if (sec) sec.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  if (roomMore) roomMore.addEventListener('toggle', () => {
    state.step = roomMore.open ? 1 : 2;
    if (!roomMore.open && (state.ctx === 'corner' || state.ctx === 'wall')) state.ctx = selectedRack() ? 'rack' : null;
    if (roomMore.open) showTab($('tab-plan'));
    update();
  });
  const drawer = document.getElementById('quote-drawer');
  let drawerReturn = null;
  function openQuote() {
    if (!drawer) return;
    drawerReturn = document.activeElement;
    update();
    drawer.hidden = false;
    document.body.classList.add('drawer-open');
    refreshLayoutShot();
    const first = drawer.querySelector('.drawer-title');
    if (first) { first.tabIndex = -1; first.focus(); }
  }
  function closeQuote(restore = true) {
    if (!drawer || drawer.hidden) return;
    drawer.hidden = true;
    document.body.classList.remove('drawer-open');
    if (restore && drawerReturn) drawerReturn.focus();
  }
  document.querySelectorAll('[data-open-quote]').forEach(b => b.addEventListener('click', openQuote));
  document.querySelectorAll('[data-close-quote]').forEach(b => b.addEventListener('click', () => closeQuote()));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawer && !drawer.hidden) closeQuote(); });
  document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => showStep(Number(b.dataset.goto))));
  $('show-goods').addEventListener('change', () => {
    view3d.dirty = true;
    if (!$('view-3d').hidden) { const rm = room(); build3D(rm, checkLayout(rm)); }
  });

  copyButton.addEventListener('click', async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(summary);
      copied = true;
    } catch (err) {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'absolute';
      area.style.left = '-9999px';
      document.body.append(area);
      area.select();
      copied = document.execCommand('copy');
      area.remove();
    }
    copyButton.textContent = copied ? 'Summary copied' : 'Copy failed, select the text manually';
    if (copied) toast('Layout summary copied.');
  });

  /* Track whether the visitor has touched the planner yet */
  state.pristine = true;
  ['input', 'pointerdown', 'keydown'].forEach(ev => $('planner').addEventListener(ev, () => { state.pristine = false; }, true));

  /* ---------- Start with racks sized to the room (2 for the default 8 x 5 m) ---------- */
  // Every page load starts with a fresh layout; clear anything saved by older versions
  try { localStorage.removeItem(SAVE_KEY); } catch (err) { /* storage unavailable */ }
  const restored = false;
  if (!restored) {
    state.roomPts = presetShape('rect', 8, 5);
    fitStarterRacks();
  }
  state.selected = state.racks.length ? state.racks[0].id : null;
  state.ctx = null;
  loadEditor();
  if (restored) state.pristine = false;
  update();
  showTab($('tab-plan'));
  state.step = 2;
  update();
  state.ready = true;
  /* Links from the website: planner.html#goods-wine opens with those goods, #quote opens the quote */
  function readHash() {
    const h = location.hash.replace('#', '');
    if (h.startsWith('goods-') && profiles[h.slice(6)]) selectGoods(h.slice(6));
    if (h.startsWith('load-')) {
      const kg = Number(h.slice(5));
      if ([200, 300, 500, 800, 1000].includes(kg)) {
        DEFAULT_RACK.load = kg;
        if (kg === 1000) { DEFAULT_RACK.depth = 1; DEFAULT_RACK.bay = 2; }
        state.racks.forEach(r => { r.load = kg; if (kg === 1000) r.depth = 1; });
        state.pristine = false; state.racksEdited = true;
        loadEditor(); update();
        setTimeout(() => toast(`Racks set to ${kg.toLocaleString('en')} kg per level.`), 400);
      }
    }
    if (h.startsWith('layout-') && profiles[h.slice(7)]) {
      const rooms = { wine: [4, 3, 2.6], tools: [6, 4, 3], cartons: [12, 8, 4], shop: [5, 4, 2.9], files: [6, 4, 2.8], food: [3.6, 3, 2.6], heavy: [8, 6, 3.5] };
      const [L, W, C] = rooms[h.slice(7)];
      $('room-length').value = L; $('room-width').value = W; $('room-ceiling').value = C;
      state.prevL = L; state.prevW = W;
      state.roomPts = presetShape(state.shape, L, W);
      selectGoods(h.slice(7));
    }
    if (h === 'quote') setTimeout(openQuote, 300);
  }
  readHash();
  window.addEventListener('hashchange', readHash);
  if (restored) setTimeout(() => toast('We restored the layout you saved on this device.'), 1200);

  /* Jump to the problem list */
  $('plan-alert').addEventListener('click', e => {
    if (!e.target.closest('.plan-alert-close')) return;
    const a = $('plan-alert');
    a.dataset.dismissed = a.dataset.html || '';
    a.hidden = true;
  });
  $('issue-pill').addEventListener('click', () => {
    const w = $('plan-alert');
    if (w.dataset.html) { w.dataset.dismissed = ''; w.hidden = false; }
    if (w.hidden) return;
    w.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    w.setAttribute('tabindex', '-1');
    w.focus({ preventScroll: true });
  });

  'use strict';

  const yearEl = document.querySelector('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();


  const SITE_EMAIL = typeof CONTACT_EMAIL !== 'undefined' ? CONTACT_EMAIL : 'sales@designracking.com';

  (() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const NS = 'http://www.w3.org/2000/svg';

    /* Front-view rack drawing used in the hero and on setup cards */
    function rackSVG({ bays, levels, colour, x0, floorY, bayW, height, frameW = 14, beamH = 12, drop = false, seed = 1, frameColour, beamColour }) {
      const frame = frameColour || { blue: 'var(--frame-blue)', mblue: 'var(--frame-blue)', white: 'var(--frame-white)', grey: 'var(--frame-white)', green: 'var(--frame-blue)', black: 'var(--frame-blue)' }[colour];
      const beam = beamColour || { blue: 'var(--beam-orange)', mblue: 'var(--beam-blue)', white: 'var(--beam-white)', grey: 'var(--beam-white)', green: 'var(--beam-blue)', black: 'var(--beam-blue)' }[colour];
      const top = floorY - height;
      const pitch = (height - 24) / levels;
      const parts = [`<ellipse cx="${x0 + (bays * (bayW + frameW) + frameW) / 2}" cy="${floorY + 4}" rx="${(bays * (bayW + frameW)) / 2 + 30}" ry="10" class="sc-shadow"/>`];
      let n = 0;
      for (let b = 0; b < bays; b++) {
        const bx = x0 + frameW + b * (bayW + frameW);
        for (let l = 0; l < levels; l++) {
          const by = floorY - 18 - l * pitch;
          const clear = pitch - beamH - 6;
          let x = bx + 6;
          let k = 0;
          while (x < bx + bayW - 30) {
            const r = Math.abs(Math.sin((b + 1) * 7.3 + (l + 1) * 3.1 + k * 5.7 + seed));
            const w = Math.min(bx + bayW - 6 - x, bayW * (0.26 + r * 0.2));
            const h = clear * (0.55 + r * 0.38);
            if (w < 18) break;
            const delay = (0.9 + (levels - l) * 0.02 + n * 0.045).toFixed(2);
            parts.push(`<rect x="${x.toFixed(1)}" y="${(by - h).toFixed(1)}" width="${(w - 4).toFixed(1)}" height="${h.toFixed(1)}" rx="3" class="sc-box${drop ? ' sc-drop' : ''}" style="--d:${delay}s"/>`);
            x += w + 2; k++; n++;
          }
          parts.push(`<rect x="${bx}" y="${by}" width="${bayW}" height="${beamH}" rx="2" style="fill:${beam}"/>`);
        }
      }
      for (let u = 0; u <= bays; u++) parts.push(`<rect x="${x0 + u * (bayW + frameW)}" y="${top}" width="${frameW}" height="${height}" rx="3" style="fill:${frame}"/>`);
      return parts.join('');
    }

    /* Hero scene */
    const sceneRack = document.getElementById('scene-rack');
    if (sceneRack) {
      sceneRack.innerHTML = rackSVG({ bays: 5, levels: 4, colour: 'blue', x0: 120, floorY: 470, bayW: 176, height: 360, frameW: 16, beamH: 13, drop: !reduce, seed: 2 });
    }
    const hero = document.querySelector('.hero');
    window.addEventListener('load', () => setTimeout(() => hero && hero.classList.add('is-in'), reduce ? 0 : 1300));
    const bars = Array.from(document.querySelectorAll('.fc-bars span'));
    if (bars.length) {
      const target = 17;
      const count = document.getElementById('fc-count');
      const show = i => { if (count) count.textContent = `${i} of ${bars.length} bays`; };
      if (reduce) { bars.slice(0, target).forEach(b => b.classList.add('on')); show(target); }
      else { show(0); setTimeout(() => { let i = 0; const t = setInterval(() => { if (i >= target) { clearInterval(t); return; } bars[i++].classList.add('on'); show(i); }, 70); }, 1700); }
    }

    /* Count-up numbers */
    function countUp(el) {
      const end = Number(el.dataset.count), dec = Number(el.dataset.decimals || 0);
      if (reduce) { el.textContent = end.toFixed(dec); return; }
      const start = performance.now(), dur = 1400;
      const step = now => {
        const t = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - t, 3);
        el.textContent = (end * e).toFixed(dec);
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    const counted = new WeakSet();
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting && !counted.has(en.target)) { counted.add(en.target); countUp(en.target); }
    }), { threshold: 0.6 }) : null;
    document.querySelectorAll('[data-count]').forEach(el => io ? io.observe(el) : null);

    /* Feature tabs with auto play */
    const box = document.querySelector('.feature-box');
    const feats = Array.from(document.querySelectorAll('.feature'));
    let active = 0, auto = !reduce, timer = null, visible = false;
    function selectFeature(i, focus) {
      active = (i + feats.length) % feats.length;
      feats.forEach((f, k) => {
        const on = k === active;
        f.setAttribute('aria-selected', String(on));
        f.tabIndex = on ? 0 : -1;
        document.getElementById(f.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) feats[active].focus();
      const big = document.querySelector(`#${feats[active].getAttribute('aria-controls')} [data-count]`);
      if (big) countUp(big);
      restart();
    }
    function restart() {
      clearTimeout(timer);
      box.classList.remove('is-auto');
      if (!auto || !visible) return;
      void box.offsetWidth;
      box.classList.add('is-auto');
      timer = setTimeout(() => selectFeature(active + 1), 6000);
    }
    feats.forEach((f, i) => {
      f.addEventListener('click', () => { auto = false; selectFeature(i); });
      f.addEventListener('keydown', e => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); auto = false; selectFeature(active + d, true); }
      });
    });
    if (box) {
      box.addEventListener('mouseenter', () => { clearTimeout(timer); box.classList.remove('is-auto'); });
      box.addEventListener('mouseleave', restart);
      if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { visible = en.isIntersecting; restart(); }, { threshold: 0.4 }).observe(box);
    }
    const shapeName = document.getElementById('shape-name');
    const shapePath = document.querySelector('.sd-room');
    const shapeAnim = document.getElementById('shape-anim');
    const shapes = [
      ['Rectangle', 'M20 20 Q120 20 220 20 Q260 20 300 20 Q300 105 300 190 Q160 190 20 190 Q20 105 20 20 Z'],
      ['Angled corner', 'M20 20 Q120 20 220 20 Q260 60 300 100 Q300 145 300 190 Q160 190 20 190 Q20 105 20 20 Z'],
      ['Rounded corner', 'M20 20 Q120 20 220 20 Q300 20 300 100 Q300 145 300 190 Q160 190 20 190 Q20 105 20 20 Z']
    ];
    let shapeIdx = 0;
    if (shapePath && shapeAnim) {
      setInterval(() => {
        if (document.getElementById('fp-1').hidden) return;
        const prev = shapes[shapeIdx][1];
        shapeIdx = (shapeIdx + 1) % shapes.length;
        shapeName.textContent = shapes[shapeIdx][0];
        if (reduce || !shapeAnim.beginElement) { shapePath.setAttribute('d', shapes[shapeIdx][1]); return; }
        shapeAnim.setAttribute('values', `${prev};${shapes[shapeIdx][1]}`);
        shapePath.setAttribute('d', shapes[shapeIdx][1]);
        shapeAnim.beginElement();
      }, 2200);
    }

    /* Footer layout links open the planner with those goods */
    window.goToSetup = k => {
      if (typeof selectGoods === 'function') { selectGoods(k); showStep(1); }
      else window.location.href = `#goods-${encodeURIComponent(k)}`;
    };

    /* ---------- Contact options ---------- */

    function openQuoteStep() {
      if (typeof showStep === 'function') showStep(4);
      else window.location.href = '#quote';
    }
    document.querySelectorAll('[data-goto-step]').forEach(b => b.addEventListener('click', openQuoteStep));

    /* ---------- Quote form ---------- */
    const qf = document.getElementById('quote-form');
    if (qf) {
      const err = document.getElementById('quote-error');
      const collect = () => {
        const f = Object.fromEntries(new FormData(qf).entries());
        const v = k => (f[k] || '').trim();
        const problems = [];
        if (!v('name')) problems.push(['name', 'Enter your name.']);
        if (!/^[+\d][\d\s-]{6,}$/.test(v('phone'))) problems.push(['phone', 'Enter a phone number with at least 7 digits.']);
        if (v('email') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email'))) problems.push(['email', 'Check the email address, or leave it empty.']);
        if (!v('location')) problems.push(['location', 'Enter the site address or area.']);
        if (!v('floor')) problems.push(['floor', 'Choose the floor type.']);
        if (!v('access')) problems.push(['access', 'Choose the site level.']);
        if (!v('stairs')) problems.push(['stairs', 'Tell us about stairs on the way in.']);
        qf.querySelectorAll('input, select').forEach(i => i.removeAttribute('aria-invalid'));
        problems.forEach(([n]) => qf.elements[n].setAttribute('aria-invalid', 'true'));
        if (problems.length) {
          err.textContent = problems.map(p => p[1]).join(' ');
          err.hidden = false;
          qf.elements[problems[0][0]].focus();
          return null;
        }
        err.hidden = true;
        const contact = ['CONTACT', `Name: ${v('name')}`, `Phone: ${v('phone')}`];
        if (v('email')) contact.push(`Email: ${v('email')}`);
        if (v('company')) contact.push(`Company: ${v('company')}`);
        const site = ['SITE', `Address: ${v('location')}`, `Floor: ${v('floor')}`, `Site level: ${v('access')}`, `Stairs on the way in: ${v('stairs')}`, `Parking or loading bay: ${v('parking')}`, `Needed by: ${v('timing')}`, '', 'DISPOSAL', `Dismantle and take away old racks: ${f.removal ? 'Yes' : 'No'}`, `Take away packaging: ${f.packaging ? 'Yes' : 'No'}`];
        if (v('notes')) site.push(`Notes: ${v('notes')}`);
        return `${contact.join('\n')}\n\n${site.join('\n')}\n\nLAYOUT IMAGE\nAttached: ${typeof LAYOUT_FILE === 'string' ? LAYOUT_FILE : 'layout image'} (3D view and floor plan)\n\n${summary}`;
      };
      qf.addEventListener('input', e => {
        if (e.target.getAttribute('aria-invalid')) e.target.removeAttribute('aria-invalid');
        if (!qf.querySelector('[aria-invalid]')) err.hidden = true;
      });
      qf.addEventListener('submit', e => {
        e.preventDefault();
        const text = collect(); if (!text) return; document.dispatchEvent(new CustomEvent('dr:quote-sent'));
        const openMail = () => { window.location.href = `mailto:${SITE_EMAIL}?subject=${encodeURIComponent('Racking quote request')}&body=${encodeURIComponent(text)}`; };
        const saving = typeof saveLayoutImage === 'function' ? saveLayoutImage(false) : Promise.resolve(false);
        saving.then(saved => {
          setTimeout(openMail, saved ? 600 : 0);
          if (typeof toast === 'function') toast(saved ? `Your email is opening. Attach ${LAYOUT_FILE} from your downloads, plus photos of the room.` : 'Your email app is opening with your layout and details filled in.');
        });
      });

    }

    /* ---------- Real photos: drop files into images/ and they replace the drawings ---------- */
    document.querySelectorAll('img[data-photo]').forEach(img => {
      const probe = new Image();
      probe.onload = () => {
        img.src = img.dataset.photo;
        img.hidden = false;
        const holder = img.closest('.hero-frame, .setup-art, .ff-hero, .ff-card, .ff-cta-img');
        if (holder) holder.classList.add('has-photo');
      };
      probe.src = img.dataset.photo;
    });

    /* ---------- Mobile quote bar ---------- */
    const bar = document.getElementById('mobile-cta');
    if (bar && 'IntersectionObserver' in window) {
      const hideFor = ['planner', 'contact'].map(id => document.getElementById(id)).filter(Boolean);
      const vis = new Map();
      let pastHero = false;
      const sync = () => bar.classList.toggle('is-hidden', !pastHero || [...vis.values()].some(Boolean));
      const heroEl = document.querySelector('.hero, .ff-hero');
      if (heroEl) new IntersectionObserver(([en]) => { pastHero = !en.isIntersecting; sync(); }, { threshold: 0.15 }).observe(heroEl);
      const barIO = new IntersectionObserver(entries => { entries.forEach(en => vis.set(en.target.id, en.isIntersecting)); sync(); }, { threshold: 0.05 });
      hideFor.forEach(s => barIO.observe(s));
    }


    /* ---------- Services bento ---------- */
    const bento = document.querySelector('.bento');
    if (bento) {
      if ('IntersectionObserver' in window && !reduce) new IntersectionObserver(([en], obs) => { if (en.isIntersecting) { bento.classList.add('is-in'); obs.disconnect(); } }, { threshold: 0.25 }).observe(bento);
      else bento.classList.add('is-in');
    }
    /* Isometric rack rows for the "Any space" card */
    const spaceRacks = document.getElementById('space-racks');
    if (spaceRacks) {
      const P = (u, v, z = 0) => [180 + u * 170 - v * 170, 40 + u * 100 + v * 100 - z];
      const pts = arr => arr.map(p => p.join(',')).join(' ');
      const rows = [0.14, 0.36, 0.58, 0.8];
      const out = [];
      rows.forEach((v, i) => {
        const u0 = 0.1, u1 = 0.88, d = 0.07, hgt = [70, 70, 58, 46][i];
        const frame = ['#2453b8', '#2453b8', '#202226', '#2f6b3a'][i];
        out.push(`<polygon points="${pts([P(u0, v + d), P(u1, v + d), P(u1, v + d, hgt), P(u0, v + d, hgt)])}" fill="${frame}" opacity=".92"/>`);
        for (let k = 1; k <= 3; k++) { const z = hgt * k / 3.4; out.push(`<polygon points="${pts([P(u0, v + d, z), P(u1, v + d, z), P(u1, v + d, z + 4), P(u0, v + d, z + 4)])}" fill="#f0702a"/>`); }
        for (let b = 0; b <= 6; b++) { const u = u0 + (u1 - u0) * b / 6; for (let k = 0; k < 3; k++) { const z = hgt * k / 3.4 + 4; out.push(`<polygon points="${pts([P(u + 0.012, v + d, z), P(u + 0.1, v + d, z), P(u + 0.1, v + d, z + hgt / 4.6), P(u + 0.012, v + d, z + hgt / 4.6)])}" fill="#d4a978" opacity="${b < 6 ? 1 : 0}"/>`); } }
        out.push(`<polygon points="${pts([P(u0, v, hgt), P(u1, v, hgt), P(u1, v + d, hgt), P(u0, v + d, hgt)])}" fill="#9fb3d9"/>`);
        out.push(`<polygon points="${pts([P(u1, v, 0), P(u1, v + d, 0), P(u1, v + d, hgt), P(u1, v, hgt)])}" fill="#173a85"/>`);
      });
      spaceRacks.innerHTML = out.join('');
    }
    /* Rack drawing for the closing card */
    const ctaScene = document.getElementById('cta-scene');
    if (ctaScene) ctaScene.innerHTML = rackSVG({ bays: 5, levels: 4, colour: 'blue', x0: 120, floorY: 470, bayW: 176, height: 360, frameW: 16, beamH: 13, seed: 21 });
    const ctaRack = document.getElementById('cta-rack');
    if (ctaRack) ctaRack.innerHTML = rackSVG({ bays: 2, levels: 5, colour: 'blue', x0: 16, floorY: 372, bayW: 188, height: 360, frameW: 16, beamH: 12, seed: 9 });
    /* Footer links that open a setup card */
    document.querySelectorAll('[data-setup]').forEach(a => a.addEventListener('click', () => {
      if (typeof window.goToSetup === 'function') window.goToSetup(a.dataset.setup);
    }));
    document.querySelectorAll('.js-email').forEach(a => { a.href = `mailto:${SITE_EMAIL}`; });


    /* ---------- Flowform layout: header, about drawing, layout ideas ---------- */
    const ffHeader = document.querySelector('.ff-header');
    if (ffHeader) {
      const onScroll = () => ffHeader.classList.toggle('is-solid', window.scrollY > 40);
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    const aboutRack = document.getElementById('about-rack');
    if (aboutRack) aboutRack.innerHTML = rackSVG({ bays: 3, levels: 4, colour: 'white', x0: 380, floorY: 360, bayW: 150, height: 320, frameW: 14, beamH: 10, seed: 4 });

    const ideas = [
      { key: '200', name: '200 kg', where: 'Light duty', load: 200, colour: 'white', bays: 3, levels: 6, box: 0.5, fit: '≈ 16 file boxes', shelf: 'Steel',
        text: 'Files, small parts, light boxes.' },
      { key: '300', name: '300 kg', where: 'Medium duty', load: 300, colour: 'mblue', bays: 3, levels: 5, box: 0.6, fit: '≈ 18 wine cases', shelf: 'Mesh or wood',
        text: 'Wine cases, shoe boxes, packaged food.' },
      { key: '500', name: '500 kg', where: 'Medium heavy', load: 500, colour: 'mblue', bays: 3, levels: 4, box: 0.75, fit: '≈ 20 toolboxes', shelf: 'Steel',
        text: 'Tools, machine parts, full cartons.' },
      { key: '800', name: '800 kg', where: 'Heavy duty', load: 800, colour: 'blue', bays: 3, levels: 4, box: 0.85, fit: '≈ 40 cartons', shelf: 'Steel',
        text: 'Busy warehouses and heavy cartons.' },
      { key: '1000', name: '1,000 kg', where: 'Extra heavy', load: 1000, colour: 'blue', bays: 2, levels: 3, box: 1, fit: '≈ 40 sacks', shelf: 'Steel',
        text: 'Sacks, tiles and paint tins.' }
    ];
    /* Choose your load: the chosen load sits in the middle on its rack, the others float around it */
    const ldTiles = document.getElementById('ld-tiles');
    if (ldTiles) {
      const icons = {
        '200': '<rect x="18" y="34" width="64" height="44" rx="4" fill="#e9d6b0" stroke="#a88a5a" stroke-width="2.5"/><rect x="18" y="34" width="64" height="12" rx="3" fill="#d9c08f" stroke="#a88a5a" stroke-width="2.5"/><rect x="40" y="56" width="20" height="9" rx="2" fill="#fff" stroke="#a88a5a" stroke-width="2"/>',
        '300': '<rect x="16" y="46" width="68" height="34" rx="4" fill="#c99a62" stroke="#8a6232" stroke-width="2.5"/>' + [26, 40, 54, 68].map(x => `<rect x="${x}" y="22" width="8" height="26" rx="3" fill="#3d5a3a"/><rect x="${x + 2}" y="14" width="4" height="10" rx="1.5" fill="#3d5a3a"/>`).join(''),
        '500': '<rect x="16" y="40" width="68" height="40" rx="6" fill="#d8402f" stroke="#9c2a1e" stroke-width="2.5"/><path d="M38 40v-8a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v8" fill="none" stroke="#444" stroke-width="4"/><rect x="16" y="54" width="68" height="4" fill="#9c2a1e"/>',
        '800': '<rect x="14" y="50" width="34" height="30" rx="3" fill="#d6ad78" stroke="#9a7442" stroke-width="2.5"/><rect x="52" y="50" width="34" height="30" rx="3" fill="#d6ad78" stroke="#9a7442" stroke-width="2.5"/><rect x="32" y="20" width="34" height="30" rx="3" fill="#e2bd8c" stroke="#9a7442" stroke-width="2.5"/>',
        '1000': '<path d="M24 34c0-8 6-12 26-12s26 4 26 12l4 40c0 6-12 8-30 8s-30-2-30-8z" fill="#e8dcc0" stroke="#a8946a" stroke-width="2.5"/><path d="M32 30c6 4 30 4 36 0" fill="none" stroke="#a8946a" stroke-width="2.5"/><text x="50" y="62" text-anchor="middle" font-size="13" font-weight="700" fill="#7a6a48" font-family="sans-serif">25kg</text>'
      };
      const ldRack = document.getElementById('ld-rack');
      let cur = 2;
      ldTiles.innerHTML = ideas.map((p, i) => `<button type="button" class="ld-tile" role="radio" data-i="${i}" aria-label="${p.name} per level, ${p.where}">
          <span class="ld-tile-in"><img data-photo="images/loads/${p.key}.png" alt="" hidden><svg viewBox="0 0 100 100" aria-hidden="true">${icons[p.key]}</svg><b>${p.name}</b></span>
        </button>`).join('');
      const tiles = Array.from(ldTiles.children);
      tiles.forEach(t => { const img = t.querySelector('img'); const probe = new Image(); probe.onload = () => { img.src = img.dataset.photo; img.hidden = false; t.classList.add('has-photo'); }; probe.src = img.dataset.photo; });
      const slots = ['l2', 'l1', 'r1', 'r2'];
      function showLoad(i, quiet) {
        cur = i;
        const p = ideas[i];
        let k = 0;
        tiles.forEach((t, n) => {
          const on = n === i;
          t.dataset.slot = on ? 'center' : slots[k++];
          t.setAttribute('aria-checked', String(on));
          t.tabIndex = on ? 0 : -1;
        });
        document.getElementById('ld-kg').textContent = p.name;
        document.getElementById('ld-sub').textContent = `per level, ${p.where.toLowerCase()}`;
        document.getElementById('ld-tag-text').textContent = p.text.replace(/\.$/, '');
        document.getElementById('ld-link').href = `planner.html#load-${p.key}`;
        const bayW = p.key === '1000' ? 170 : 140, w = p.bays * (bayW + 14) + 14;
        ldRack.innerHTML = rackSVG({ bays: p.bays, levels: p.levels, colour: p.colour, x0: (600 - w) / 2, floorY: 462, bayW, height: 420, frameW: 10 + p.box * 10, beamH: 8 + p.box * 8, seed: i + 40 });
        if (!quiet && !reduce) { ldRack.classList.remove('is-swap'); void ldRack.getBoundingClientRect(); ldRack.classList.add('is-swap'); }
      }
      ldTiles.addEventListener('click', e => { const t = e.target.closest('.ld-tile'); if (t) showLoad(Number(t.dataset.i)); });
      ldTiles.addEventListener('keydown', e => {
        const dlt = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!dlt) return;
        e.preventDefault();
        const n = (cur + dlt + ideas.length) % ideas.length;
        showLoad(n); tiles[n].focus();
      });
      /* Swipe left for a heavier load, right for a lighter one */
      const ldStage = document.getElementById('ld-stage');
      let sx = null, sy = null;
      ldStage.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button !== 0) return; sx = e.clientX; sy = e.clientY; });
      ldStage.addEventListener('pointerup', e => {
        if (sx === null) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        sx = sy = null;
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
        const n = cur + (dx < 0 ? 1 : -1);
        if (n >= 0 && n < ideas.length) showLoad(n);
      });
      ldStage.addEventListener('pointercancel', () => { sx = sy = null; });
      showLoad(2, true);
    }


    /* ---------- Project deck: stacked photo cards with previous and next ---------- */
    const deck = document.getElementById('show-deck');
    if (deck) {
      const shows = [
        { tags: ['Warehouse', '800 kg'], title: 'Warehouse aisles', text: 'Blue and orange racks in rows from the door, with 1.5 m aisles for trolleys.', colour: 'blue', bays: 3, levels: 5, sky: ['#5c8fbf', '#a9c1d8'] },
        { tags: ['Wine room', 'Mesh shelves'], title: 'Wine room', text: 'Blue racks on three walls keep wine cases off the floor, with air moving around them.', colour: 'mblue', bays: 2, levels: 6, sky: ['#7d6f8f', '#c7bfd2'] },
        { tags: ['Workshop', 'Steel shelves'], title: 'Garage workshop', text: 'Steel shelves for tools and oily parts, anchored along one wall.', colour: 'mblue', bays: 2, levels: 4, sky: ['#6b7a86', '#c3ccd4'] },
        { tags: ['Retail', 'Wood shelves'], title: 'Shop backroom', text: 'Wood shelves give boxed stock a flat base in a tidy backroom.', colour: 'white', bays: 3, levels: 5, sky: ['#8b9aa8', '#d9dfe5'] },
        { tags: ['Heavy goods', '1,000 kg'], title: 'Bulk store', text: 'Deep racks for sacks and tiles, with wide aisles for a pallet jack.', colour: 'blue', bays: 2, levels: 3, sky: ['#4f6f8f', '#9fb4c8'] }
      ];
      deck.innerHTML = shows.map((s, i) => {
        const bayW = 300 / s.bays - 14, w = s.bays * (bayW + 14) + 14;
        return `<article class="ff-deck-card" data-i="${i}" aria-label="${s.title}">
          <div class="ff-deck-media" style="--a:${s.sky[0]};--b:${s.sky[1]}">
            <img data-photo="images/projects/${i + 1}.webp" alt="${s.title}" hidden>
            <svg viewBox="0 0 400 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect x="0" y="470" width="400" height="50" fill="rgba(255,255,255,.18)"/>${rackSVG({ bays: s.bays, levels: s.levels, colour: s.colour, x0: (400 - w) / 2, floorY: 470, bayW, height: 380, frameW: 14, beamH: 10, seed: i + 11 })}</svg>
            <div class="ff-deck-text">
              <ul class="ff-deck-tags">${s.tags.map(t => `<li>${t}</li>`).join('')}</ul>
              <h3>${s.title}</h3>
              <p>${s.text}</p>
            </div>
          </div>
        </article>`;
      }).join('');
      const dcards = Array.from(deck.children);
      deck.querySelectorAll('img[data-photo]').forEach(img => {
        const probe = new Image();
        probe.onload = () => { img.src = img.dataset.photo; img.hidden = false; img.closest('.ff-deck-media').classList.add('has-photo'); };
        probe.src = img.dataset.photo;
      });
      let at = 0, last = null;
      const placeDeck = dir => {
        const n = dcards.length;
        dcards.forEach((c, i) => {
          const pos = (i - at + n) % n;
          c.dataset.pos = pos > 2 ? 'hide' : String(pos);
          if (dir && i === last) c.dataset.pos = dir > 0 ? 'out' : 'hide';
          c.inert = pos !== 0;
          if (pos !== 0) c.setAttribute('aria-hidden', 'true'); else c.removeAttribute('aria-hidden');
        });
        document.getElementById('show-status').textContent = `${shows[at].title}, ${at + 1} of ${n}`;
      };
      const step = dir => { last = at; at = (at + dir + dcards.length) % dcards.length; placeDeck(dir); };
      document.getElementById('show-prev').addEventListener('click', () => step(-1));
      document.getElementById('show-next').addEventListener('click', () => step(1));
      let sx0 = null;
      deck.addEventListener('pointerdown', e => { sx0 = e.clientX; });
      deck.addEventListener('pointerup', e => { if (sx0 === null) return; const dx = e.clientX - sx0; sx0 = null; if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1); });
      deck.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
      placeDeck(0);
    }


    /* ---------- Specs: live finish and shelf panel pickers ---------- */
    const sxRack = document.getElementById('sx-rack');
    if (sxRack) {
      const names = { mblue: 'Blue, medium duty', white: 'White, medium duty', blue: 'Blue frame, orange beams, heavy duty' };
      const drawRack = (c, custom) => { sxRack.innerHTML = rackSVG({ bays: 3, levels: 4, colour: c, x0: 70, floorY: 410, bayW: 140, height: 340, frameW: 14, beamH: 11, seed: 30, frameColour: custom, beamColour: custom ? 'var(--beam-orange)' : undefined }); };
      drawRack('mblue');
      document.querySelectorAll('.sx-pick [data-colour]').forEach(b => b.addEventListener('click', () => {
        document.querySelectorAll('.sx-pick [data-colour]').forEach(x => x.setAttribute('aria-checked', String(x === b)));
        drawRack(b.dataset.colour);
        document.getElementById('sx-colour-name').textContent = names[b.dataset.colour];
      }));
    }
    const sxTex = document.getElementById('sx-tex');
    if (sxTex) {
      const texts = { wood: 'Best for cartons and small items. Keep dry.', steel: 'Best for heavy or oily parts and point loads.', mesh: 'Best for sprinklered stores. Use bins for small items.' };
      document.querySelectorAll('.sx-tabs [data-panel]').forEach(b => b.addEventListener('click', () => {
        document.querySelectorAll('.sx-tabs [data-panel]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
        sxTex.setAttribute('fill', `url(#tx-${b.dataset.panel})`);
        document.getElementById('sx-panel-text').textContent = texts[b.dataset.panel];
        b.closest('.sx-panel').dataset.panel = b.dataset.panel;
      }));
    }


    /* ---------- Rack types: tabs ---------- */
    const rtTabs = Array.from(document.querySelectorAll('.rt-tabs [role=tab]'));
    if (rtTabs.length) {
      const pick = (t, focus) => {
        rtTabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
        if (focus) t.focus();
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        panel.scrollLeft = 0;
      };
      rtTabs.forEach((t, i) => {
        t.addEventListener('click', () => pick(t));
        t.addEventListener('keydown', e => {
          const dlt = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
          if (!dlt) return;
          e.preventDefault();
          pick(rtTabs[(i + dlt + rtTabs.length) % rtTabs.length], true);
        });
      });
    }

    /* Highlight the nav link for the section on screen */
    const navLinks = Array.from(document.querySelectorAll('#nav a[href^="#"]:not([href="#top"])'));
    const sections = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    if ('IntersectionObserver' in window) {
      const seen = new Map();
      const navIO = new IntersectionObserver(entries => {
        entries.forEach(en => seen.set(en.target.id, en.isIntersecting));
        // the active section is the one crossing the middle of the screen
        const best = sections.map(s => s.id).find(id => seen.get(id)) || null;
        navLinks.forEach(a => { if (a.getAttribute('href') === `#${best}`) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
        const home = document.querySelector('#nav [data-home]');
        if (home) { if (best) home.removeAttribute('aria-current'); else home.setAttribute('aria-current', 'true'); }
      }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
      sections.forEach(s => navIO.observe(s));
    }

  })();

  /* Older browsers without :has(): mark the chosen colour */
  if (!(window.CSS && CSS.supports && CSS.supports('selector(:has(*))'))) {
    const syncSwatches = () => document.querySelectorAll('.swatch').forEach((s) => {
      s.classList.toggle('is-checked', !!s.querySelector('input:checked'));
    });
    document.addEventListener('change', syncSwatches);
    document.addEventListener('click', () => setTimeout(syncSwatches));
    syncSwatches();
  }

  /* 3D / Floor plan: the blue highlight slides to the chosen view */
  (() => {
    const group = document.querySelector('.view-switch');
    const pill = group && group.querySelector('.view-switch__pill');
    if (!pill) return;
    function place(animate) {
      const tab = group.querySelector('[role=tab][aria-selected="true"]');
      const box = group.getBoundingClientRect();
      const rect = tab && tab.getBoundingClientRect();
      if (!rect || !rect.width) return;
      if (!animate) pill.style.transition = 'none';
      pill.style.transform = `translate(${rect.left - box.left - group.clientLeft}px, ${rect.top - box.top - group.clientTop}px) scale(${rect.width}, ${rect.height})`;
      if (!animate) { pill.getBoundingClientRect(); pill.style.transition = ''; }
    }
    group.classList.add('has-pill');
    place(false);
    new MutationObserver(() => place(true)).observe(group, { subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
    if ('ResizeObserver' in window) new ResizeObserver(() => place(false)).observe(group);
    if (document.fonts) document.fonts.ready.then(() => place(false));
  })();

  /* Planner steps: Room, Racks and Arrange as tabs, one step on screen at a time,
     with Back and Next at the foot of each step. On phones, the expand button switches
     the pinned preview between a slim strip and a large view. */
  (() => {
    const tabs = [...document.querySelectorAll('[data-step-tab]')];
    const panels = [...document.querySelectorAll('.app-side .step-panel')];
    if (!tabs.length || !panels.length) return;
    document.body.classList.add('has-steps');
    /* Same test as the phone layout in the stylesheet */
    const phone = window.matchMedia('(max-width: 559px), (max-width: 699px) and (min-height: 501px)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    /* byKey: chosen with the arrow keys, which moves straight there with no glide */
    function go(n, scroll, byKey) {
      const before = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true');
      tabs.forEach((tab) => {
        const on = tab.dataset.stepTab === String(n);
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
      });
      panels.forEach((panel) => panel.classList.toggle('is-current', panel.dataset.panel === String(n)));
      if (!byKey) DR_MOTION.glide(before, tabs.find((tab) => tab.dataset.stepTab === String(n)), '::after');
      /* The stylesheet uses this: on phones the total and "Get a quote" bar only shows on the last step */
      document.body.dataset.step = String(n);
      /* Arranging is done on the floor plan */
      if (n === 3) {
        const plan = document.getElementById('tab-plan');
        if (plan && plan.getAttribute('aria-selected') !== 'true') plan.click();
      }
      if (scroll) {
        const nav = document.querySelector('.step-tabs');
        let top;
        if (phone.matches) {
          /* The view and the tabs stay pinned: bring the start of the step just under them */
          const canvas = document.querySelector('.app-canvas');
          const panel = panels.find((p) => p.classList.contains('is-current'));
          const pinned = (canvas ? canvas.getBoundingClientRect().height : 0) + nav.getBoundingClientRect().height;
          top = panel.getBoundingClientRect().top + window.scrollY - pinned;
        } else {
          const bar = document.querySelector('[data-topbar]');
          const offset = bar ? bar.getBoundingClientRect().height : 0;
          top = nav.getBoundingClientRect().top + window.scrollY - offset - 8;
        }
        if (Math.abs(window.scrollY - top) > 4 && window.scrollY > top) {
          window.scrollTo({ top, behavior: reduce.matches ? 'auto' : 'smooth' });
        }
      }
    }

    tabs.forEach((tab) => tab.addEventListener('click', () => go(Number(tab.dataset.stepTab), true)));
    tabs[0].parentElement.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(document.activeElement);
      if (index < 0) return;
      const moves = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: tabs.length - 1 - index };
      if (!(event.key in moves)) return;
      event.preventDefault();
      const next = tabs[(index + moves[event.key] + tabs.length) % tabs.length];
      next.focus();
      go(Number(next.dataset.stepTab), false, true);
    });
    document.querySelectorAll('[data-step-go]').forEach((button) => {
      button.addEventListener('click', () => {
        const n = Number(button.dataset.stepGo);
        go(n, true);
        const tab = tabs[n - 1];
        if (tab) tab.focus({ preventScroll: true });
      });
    });
    go(1, false);

    /* Phones: slim or large preview */
    const size = document.querySelector('[data-view-size]');
    const canvas = document.querySelector('.app-canvas');
    if (size && canvas) {
      size.addEventListener('click', () => {
        const big = !canvas.classList.contains('is-big');
        canvas.classList.toggle('is-big', big);
        size.setAttribute('aria-pressed', String(big));
        const label = big ? 'Smaller view' : 'Bigger view';
        size.setAttribute('aria-label', label);
        size.title = label;
      });
    }

    /* Problems show in one place: the message sits under the preview controls, and the
       small status pill only shows once the message is closed */
    const alertBox = document.getElementById('plan-alert');
    const preview = document.querySelector('.preview');
    const head = document.querySelector('.preview-head');
    if (alertBox && preview && head) {
      head.after(alertBox);
      const syncAlert = () => preview.classList.toggle('has-alert', !alertBox.hidden);
      new MutationObserver(syncAlert).observe(alertBox, { attributes: true, attributeFilter: ['hidden'] });
      syncAlert();
    }

    /* Goods only show in 3D: mark the preview while the floor plan is on screen */
    const tab3d = document.getElementById('tab-3d');
    if (tab3d && preview) {
      const syncView = () => preview.classList.toggle('is-plan', tab3d.getAttribute('aria-selected') !== 'true');
      new MutationObserver(syncView).observe(tab3d, { attributes: true, attributeFilter: ['aria-selected'] });
      syncView();
    }

    /* Selection tools: hidden while nothing is picked (for browsers without :has) */
    const ctxBar = document.getElementById('context-bar');
    const ctxNone = document.getElementById('ctx-none');
    if (ctxBar && ctxNone) {
      const syncCtx = () => {
        ctxBar.classList.toggle('is-empty', !ctxNone.hidden);
        /* Phones: while something is picked, its tools take the place of the total bar */
        if (preview) preview.classList.toggle('has-selection', ctxNone.hidden);
      };
      new MutationObserver(syncCtx).observe(ctxNone, { attributes: true, attributeFilter: ['hidden'] });
      syncCtx();
    }

    /* Goods chip: blue while goods are shown (for browsers without :has) */
    const goods = document.getElementById('show-goods');
    const chip = goods && goods.closest('.goods-chip');
    if (chip) {
      const sync = () => chip.classList.toggle('is-on', goods.checked);
      goods.addEventListener('change', sync);
      sync();
      setTimeout(sync, 0); /* a saved plan can switch goods on at load */
    }

    /* 3D / Floor plan: the blue pill glides to the view you pick (not when moved with the
       arrow keys) */
    const viewTabs = [document.getElementById('tab-3d'), document.getElementById('tab-plan')];
    if (viewTabs[0] && viewTabs[1]) {
      let keyAt = 0;
      viewTabs[0].parentElement.addEventListener('keydown', () => { keyAt = Date.now(); });
      new MutationObserver((records) => {
        records.forEach((record) => {
          const tab = record.target;
          if (tab.getAttribute('aria-selected') !== 'true' || record.oldValue === 'true') return;
          if (Date.now() - keyAt < 300) return;
          DR_MOTION.glide(viewTabs.find((other) => other !== tab), tab, '::before');
        });
      }).observe(viewTabs[0].parentElement, { attributes: true, attributeFilter: ['aria-selected'], attributeOldValue: true, subtree: true });
    }

    /* Hand over from the loading placeholder: the view on screen fades in */
    const shown = document.querySelector('.app-canvas .view:not([hidden])');
    const drawing = shown && shown.querySelector('#stage3d canvas, #plan-view');
    if (drawing) DR_MOTION.reveal(drawing);

    /* Drag bars: blue fill up to the handle, and the handle leans with the speed you
       drag it (more for a faster drag), then settles upright */
    const ranges = [...document.querySelectorAll('.app-page input[type=range]')];
    const fillOf = (range) => {
      const min = Number(range.min) || 0;
      const max = Number(range.max) || 100;
      const part = max > min ? (Number(range.value) - min) / (max - min) : 0;
      range.style.setProperty('--fill', (Math.min(1, Math.max(0, part)) * 100).toFixed(2) + '%');
    };
    const fillAll = () => ranges.forEach(fillOf);
    fillAll();
    /* Values can also change from buttons (start over, suggestions): refresh after any tap */
    document.addEventListener('click', () => requestAnimationFrame(fillAll), true);
    document.addEventListener('change', () => requestAnimationFrame(fillAll), true);
    ranges.forEach((range) => {
      const MAX_LEAN = 24;
      let lastValue = Number(range.value);
      let lastTime = 0;
      let lean = 0;
      let push = 0;
      let raf = 0;
      const show = () => range.style.setProperty('--dr-tilt', lean.toFixed(2) + 'deg');
      const settle = () => {
        push *= 0.86;
        lean += (push - lean) * 0.35;
        if (Math.abs(lean) < 0.1 && Math.abs(push) < 0.1) {
          lean = 0;
          show();
          raf = 0;
          return;
        }
        show();
        raf = requestAnimationFrame(settle);
      };
      range.addEventListener('input', () => {
        fillOf(range);
        const now = performance.now();
        const span = (Number(range.max) - Number(range.min)) || 1;
        const moved = ((Number(range.value) - lastValue) / span) * range.clientWidth; /* px */
        const speed = lastTime ? moved / Math.max(16, now - lastTime) : 0; /* px per ms */
        lastValue = Number(range.value);
        lastTime = now;
        if (DR_MOTION.reduce.matches) return;
        push = Math.max(-MAX_LEAN, Math.min(MAX_LEAN, speed * 22));
        if (!raf) raf = requestAnimationFrame(settle);
      });
      range.addEventListener('pointerdown', () => {
        range.classList.add('is-grabbed');
        lastValue = Number(range.value);
        lastTime = 0;
      });
      const release = () => range.classList.remove('is-grabbed');
      range.addEventListener('pointerup', release);
      range.addEventListener('pointercancel', release);
      range.addEventListener('blur', release);
    });

    /* Leaving without sending: layouts are not kept, so a layout someone has worked on
       but not sent would be lost. Links inside the site ask first with our dialog;
       closing or reloading the tab gets the browser's own "Leave site?" prompt. */
    const leaveDialog = document.getElementById('leave-dialog');
    let leaving = false;
    let leaveTo = '';
    /* The layout as it stands: racks, room, doors, blocked areas and goods */
    const layoutKey = () => {
      if (typeof state !== 'object') return '';
      const room = [...document.querySelectorAll('#room-form input, #room-form select')]
        .map((field) => (field.type === 'checkbox' ? field.checked : field.value));
      return JSON.stringify([state.racks, state.shape, state.roomPts, state.obstacles, state.doors, state.goods, room]);
    };
    /* What counts as "not sent": the layout differs from how it was before the person's
       first tap, or from the last layout they sent */
    let baseline = null;
    const remember = () => { if (baseline === null) baseline = layoutKey(); };
    document.addEventListener('pointerdown', remember, true);
    document.addEventListener('keydown', remember, true);
    document.addEventListener('dr:quote-sent', () => { baseline = layoutKey(); });
    const unsent = () => !leaving && baseline !== null && layoutKey() !== baseline;
    const askBeforeLeaving = (href) => {
      leaveTo = href;
      if (!leaveDialog || typeof leaveDialog.showModal !== 'function') {
        /* Very old browsers: a plain question instead of the dialog */
        if (window.confirm('You haven\'t sent your layout. Leave without sending?')) {
          leaving = true;
          window.location.href = href;
        }
        return;
      }
      leaveDialog.showModal();
      if (!DR_MOTION.reduce.matches) {
        leaveDialog.animate(
          [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }],
          { duration: 200, easing: 'cubic-bezier(.23, 1, .32, 1)' }
        );
      }
    };
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link || event.defaultPrevented) return;
      const href = link.getAttribute('href');
      /* Email and phone links open another app: no need to ask, and no browser prompt */
      if (/^(mailto|tel):/i.test(href)) {
        leaving = true;
        setTimeout(() => { leaving = false; }, 1000);
        return;
      }
      if (link.target === '_blank' || link.hasAttribute('download') || event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (link.pathname === window.location.pathname && link.hash) return; /* same page */
      if (!unsent()) return;
      event.preventDefault();
      askBeforeLeaving(link.href);
    }, true);
    window.addEventListener('beforeunload', (event) => {
      if (!unsent()) return;
      event.preventDefault();
      event.returnValue = '';
    });
    if (leaveDialog) {
      leaveDialog.addEventListener('click', (event) => {
        if (event.target === leaveDialog || event.target.closest('[data-leave-stay]')) leaveDialog.close();
        if (event.target.closest('[data-leave-quote]')) leaveDialog.close();
        if (event.target.closest('[data-leave-go]')) {
          leaving = true;
          leaveDialog.close();
          window.location.href = leaveTo;
        }
      });
    }

    /* Phones: the step tabs stay pinned right under the view, whatever its height */
    (function () {
      const canvas = document.querySelector('.app-canvas');
      if (!canvas || !('ResizeObserver' in window)) return;
      let last = -1;
      new ResizeObserver(() => {
        const h = Math.round(canvas.getBoundingClientRect().height);
        if (h === last) return;
        last = h;
        document.documentElement.style.setProperty('--dr-canvas-h', h + 'px');
      }).observe(canvas);
    })();
  })();
})();
