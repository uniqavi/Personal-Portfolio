/* app.js — interactions for Abdulqavi's portfolio
   - Smooth scroll (Lenis)
   - Custom cursor (dot / ring / off)
   - Floating image preview on featured project hover
   - Magnetic buttons / pills
   - Staggered text & block reveals on scroll
   - Live local time
   - Reactive to window.TWEAKS (set by tweaks.jsx)
*/

(function () {
  'use strict';

  // ── Tweaks state (mirrors window.TWEAK_DEFAULTS, mutated by tweaks.jsx) ──
  const T = window.TWEAKS = Object.assign({}, window.TWEAK_DEFAULTS);

  // ── Theme toggle (light/dark) ─────────────────────────────────────────
  const themeBtn = document.getElementById('themeToggle');
  const savedTheme = localStorage.getItem('theme') || 'dark';
  if (savedTheme === 'light') document.body.classList.add('light');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const isLight = document.body.classList.toggle('light');
      localStorage.setItem('theme', isLight ? 'light' : 'dark');
    });
  }

  // ── Smooth scroll ────────────────────────────────────────────────────
  let lenis;
  function startLenis() {
    if (lenis || !window.Lenis) return;
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
  }
  function stopLenis() { if (lenis) { lenis.destroy(); lenis = null; } }
  if (T.smoothScroll) startLenis();

  // smooth-scroll for anchor links
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(el, { offset: -20, duration: 1.4 });
    else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // ── Custom cursor ─────────────────────────────────────────────────────
  const cur = document.getElementById('cur');
  const curLabel = cur.querySelector('.cur-label');
  const cx = { x: window.innerWidth / 2, y: window.innerHeight / 2, tx: 0, ty: 0 };
  cx.tx = cx.x; cx.ty = cx.y;

  function applyCursorStyle() {
    if (T.cursorStyle === 'off') {
      document.body.classList.remove('no-cursor');
      cur.classList.add('hide');
    } else {
      document.body.classList.add('no-cursor');
      cur.classList.remove('hide');
      cur.classList.toggle('ring', T.cursorStyle === 'ring');
    }
  }
  applyCursorStyle();

  window.addEventListener('mousemove', (e) => {
    cx.tx = e.clientX; cx.ty = e.clientY;
  }, { passive: true });

  window.addEventListener('mouseleave', () => cur.classList.add('hide'));
  window.addEventListener('mouseenter', () => { if (T.cursorStyle !== 'off') cur.classList.remove('hide'); });

  // hover targets — links and buttons grow the cursor
  function bindHoverGrow() {
    const targets = document.querySelectorAll('a, button, [data-magnet], .work-row, .pill, .card');
    targets.forEach((el) => {
      el.addEventListener('mouseenter', () => {
        if (el.classList.contains('work-row') || el.classList.contains('card')) {
          cur.classList.add('grow'); curLabel.textContent = 'View';
        } else {
          cur.classList.add('grow'); curLabel.textContent = '';
        }
      });
      el.addEventListener('mouseleave', () => {
        cur.classList.remove('grow'); curLabel.textContent = '';
      });
    });
  }
  bindHoverGrow();

  // ── Magnetic buttons ──────────────────────────────────────────────────
  // Outer element follows cursor; optional .btn-inner over-shoots slightly
  // for an elastic, Dennis-style label drag.
  const magnets = document.querySelectorAll('[data-magnet]');
  magnets.forEach((el) => {
    const isCircle = el.classList.contains('btn-circle');
    const inner = el.querySelector('.btn-inner');
    const strength = isCircle ? 0.45 : 0.30;
    const max      = isCircle ? 28   : 12;
    const innerMul = 1.5;
    const scaleOn  = isCircle ? 1.06 : 1.0;

    let mx = 0, my = 0, tx = 0, ty = 0;
    let ix = 0, iy = 0;
    let scale = 1, scaleT = 1;
    let raf = 0, hovering = false;

    // Spring-jiggle state — kicks the inner label in the cursor's exit direction
    let jx = 0, jy = 0, jvx = 0, jvy = 0;     // pos + velocity (px)
    const SPRING_K = 0.18;       // pull back to 0
    const DAMPING  = 0.78;       // velocity decay (lower = bouncier? higher = longer ring)
    let lastMouseX = 0, lastMouseY = 0;

    function loop() {
      tx += (mx - tx) * 0.20;
      ty += (my - ty) * 0.20;
      ix += ((mx * innerMul) - ix) * 0.16;
      iy += ((my * innerMul) - iy) * 0.16;
      scale += (scaleT - scale) * 0.18;

      // spring physics — runs constantly so leftover energy decays naturally
      jvx += -jx * SPRING_K;
      jvy += -jy * SPRING_K;
      jvx *= DAMPING;
      jvy *= DAMPING;
      jx += jvx;
      jy += jvy;

      el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
      if (inner) {
        const ox = (ix - tx) + jx;
        const oy = (iy - ty) + jy;
        inner.style.transform = `translate3d(${ox.toFixed(2)}px, ${oy.toFixed(2)}px, 0)`;
      }

      const moving =
        Math.abs(mx - tx) > 0.05 || Math.abs(my - ty) > 0.05 ||
        Math.abs(scaleT - scale) > 0.002;
      const jiggling = Math.abs(jx) > 0.03 || Math.abs(jy) > 0.03 ||
                       Math.abs(jvx) > 0.03 || Math.abs(jvy) > 0.03;

      if (moving || hovering || jiggling) raf = requestAnimationFrame(loop);
      else {
        raf = 0;
        el.style.transform = '';
        if (inner) inner.style.transform = '';
        jx = jy = jvx = jvy = 0;
      }
    }

    el.addEventListener('mouseenter', (e) => {
      hovering = true;
      scaleT = scaleOn;
      lastMouseX = e.clientX; lastMouseY = e.clientY;
      if (!raf) raf = requestAnimationFrame(loop);
    });
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const cxC = r.left + r.width / 2;
      const cyC = r.top + r.height / 2;
      const dx = e.clientX - cxC;
      const dy = e.clientY - cyC;
      mx = Math.max(-max, Math.min(max, dx * strength));
      my = Math.max(-max, Math.min(max, dy * strength));
      lastMouseX = e.clientX; lastMouseY = e.clientY;
      if (!raf) raf = requestAnimationFrame(loop);
    });
    el.addEventListener('mouseleave', (e) => {
      // Compute exit direction from last position INSIDE the button toward where
      // the cursor is now (already outside). Use that vector — direction matters,
      // magnitude is normalized so the jiggle is always perceptible but consistent.
      const r = el.getBoundingClientRect();
      const cxC = r.left + r.width / 2;
      const cyC = r.top + r.height / 2;
      // direction = vector from button center to where cursor exited
      let dx = e.clientX - cxC;
      let dy = e.clientY - cyC;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len; dy /= len;

      // Kick the inner label in the cursor's exit direction (initial velocity).
      // ~12px peak displacement is subtle but readable.
      const KICK = isCircle ? 14 : 9;
      jvx += dx * KICK;
      jvy += dy * KICK;

      mx = 0; my = 0; hovering = false; scaleT = 1;
      if (!raf) raf = requestAnimationFrame(loop);
    });
  });

  // ── Featured-work preview stack (scrolling thumbnails) ────────────────
  // A fixed, cursor-following column of 3 thumbnails — the hovered project is
  // centered and full-opacity, prev + next peek above and below at lower alpha.
  // When you move between rows, the track translates smoothly so the new card
  // glides into the center.
  const stackEl = document.getElementById('workStack');
  const stackTrack = document.getElementById('wsTrack');
  const projects = [
    { title: 'A Quiet Window',     tag: '01 / Indie game',      hue: 220 },
    { title: 'VR Dungeon Shooter', tag: '02 / VR · Unity',      hue: 12  },
    { title: 'Solarbot CRM',       tag: '03 / Salesforce',      hue: 134 },
  ];

  // Build cards
  projects.forEach((p, i) => {
    const card = document.createElement('div');
    card.className = 'ws-card';
    card.dataset.idx = i;
    card.innerHTML = `
      <div class="ph" style="filter:hue-rotate(${p.hue}deg) saturate(1.0)"></div>
      <div class="tag">${p.tag}</div>
      <div class="label">${p.title}</div>
    `;
    stackTrack.appendChild(card);
  });
  const stackCards = stackTrack.querySelectorAll('.ws-card');

  // Card dimensions — must match CSS (.work-stack width 360, aspect 4/3, gap 24).
  // Recompute on resize in case CSS changes.
  let cardStep = 0;
  function measureStack() {
    const first = stackCards[0];
    if (!first) return;
    const r = first.getBoundingClientRect();
    const cs = parseFloat(getComputedStyle(stackTrack).gap || '24');
    cardStep = r.height + cs;
  }
  measureStack();
  window.addEventListener('resize', measureStack);

  const workList = document.getElementById('workList');
  const rows = workList.querySelectorAll('.work-row');

  // Stack follow state (cursor-trailed)
  let pvX = window.innerWidth / 2, pvY = window.innerHeight / 2;
  let pvTX = pvX, pvTY = pvY;
  let stackVisible = false;
  let activeIdx = 0;

  function setActive(i) {
    activeIdx = i;
    stackCards.forEach((c, k) => c.classList.toggle('active', k === i));
    // negative offset moves the i-th card to the centerline (0 = first centered)
    stackTrack.style.transform = `translateY(calc(-50% + ${(-i * cardStep).toFixed(2)}px))`;
  }
  setActive(0);

  rows.forEach((row) => {
    row.addEventListener('mouseenter', () => {
      workList.dataset.hover = 'true';
      row.dataset.hot = 'true';
      const idx = +row.dataset.thumb || 0;
      if (!cardStep) measureStack();
      setActive(idx);
      stackEl.classList.add('show');
      stackVisible = true;
    });
    row.addEventListener('mouseleave', () => {
      row.dataset.hot = 'false';
    });
  });
  workList.addEventListener('mouseleave', () => {
    workList.dataset.hover = 'false';
    rows.forEach((r) => r.dataset.hot = 'false');
    stackEl.classList.remove('show');
    stackVisible = false;
  });

  // Cursor position feed (replaces the old cursor mousemove handler for this)
  window.addEventListener('mousemove', (e) => {
    // Place stack to the right of cursor, vertically centered on it.
    pvTX = e.clientX + 220;
    pvTY = e.clientY;
    // If too close to right edge, flip to the left of cursor instead.
    if (pvTX > window.innerWidth - 60) pvTX = e.clientX - 220;
  }, { passive: true });

  // ── Render unified animation loop ─────────────────────────────────────
  function tick() {
    // cursor — eased follow
    cx.x += (cx.tx - cx.x) * 0.22;
    cx.y += (cx.ty - cx.y) * 0.22;
    cur.style.transform = `translate(${cx.x}px, ${cx.y}px) translate(-50%, -50%)`;

    // work-stack — slower follow for fluid drift
    pvX += (pvTX - pvX) * 0.14;
    pvY += (pvTY - pvY) * 0.14;
    if (stackVisible) {
      stackEl.style.left = pvX + 'px';
      stackEl.style.top  = pvY + 'px';
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // ── Reveal on scroll (text + blocks) ──────────────────────────────────
  // Wrap [data-reveal-text]'s inline text into per-word spans
  document.querySelectorAll('[data-reveal-text]').forEach((el) => {
    // already wrapped manually in HTML via .word spans for the footer — leave as-is
  });

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        // stagger children
        const kids = e.target.children;
        for (let i = 0; i < kids.length; i++) {
          kids[i].style.setProperty('--d', (i * 90) + 'ms');
        }
        e.target.classList.add('in');
      } else {
        // Reset when fully out of view so the animation replays on re-entry
        e.target.classList.remove('in');
      }
    });
  }, { threshold: 0.18 });

  document.querySelectorAll('[data-reveal], [data-reveal-text]').forEach((el) => io.observe(el));

  // ── Build "more work" grid — Salesforce-themed superbadge rail ────────
  // Each card is a hex superbadge with a status (sketch / wip / earned)
  // and a 2-3 letter glyph. Designed so it'll convert cleanly to real
  // Salesforce Trailhead superbadges later (Apex Specialist, Lightning
  // Web Components Specialist, etc).
  const more = [
    { ttl: 'Tilemap experiment',     cat: 'Unity · 2D',       glyph: 'TM',  status: 'sketch' },
    { ttl: 'Lightning shader',       cat: 'GLSL',             glyph: 'GL',  status: 'wip'    },
    { ttl: 'Apex trigger studies',   cat: 'Salesforce · Apex',glyph: 'APX', status: 'earned' },
    { ttl: 'Webaudio ambient',       cat: 'Web · WIP',        glyph: 'WA',  status: 'sketch' },
    { ttl: 'CRM dashboard refresh',  cat: 'Solarbot',         glyph: 'CRM', status: 'earned' },
    { ttl: 'Procedural rooms',       cat: 'Unity · Tools',    glyph: 'PR',  status: 'wip'    },
    { ttl: 'LWC component sketches', cat: 'Salesforce · LWC', glyph: 'LWC', status: 'sketch' },
    { ttl: 'Flow automation kata',   cat: 'Salesforce · Flow',glyph: 'FLW', status: 'sketch' },
  ];

  const STATUS_LABEL = { sketch: 'Sketch', wip: 'In progress', earned: 'Earned' };

  // Hex SVG — superbadge silhouette w/ inner ring + highlight panel
  const hexSvg = `
    <svg viewBox="0 0 116 132" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path class="fill"   d="M58 3 L107 31 L107 101 L58 129 L9 101 L9 31 Z" fill="#00A1E0"/>
      <path class="fill-2" d="M58 3 L107 31 L107 101 L58 129 Z"               fill="#0089BF"/>
      <path class="ring"   d="M58 14 L97 36 L97 96 L58 118 L19 96 L19 36 Z"   fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.4"/>
      <path d="M58 22 L90 40 L58 58 L26 40 Z" fill="rgba(255,255,255,0.08)"/>
    </svg>`;

  const grid = document.getElementById('moreGrid');
  more.forEach((m, i) => {
    const a = document.createElement('a');
    a.className = `card ${m.status === 'sketch' ? 'locked' : ''} ${m.status === 'wip' ? 'wip' : ''}`.trim();
    a.href = '#';
    a.innerHTML = `
      <span class="status ${m.status}">${STATUS_LABEL[m.status]}</span>
      <span class="idx">${String(i + 1).padStart(2, '0')}</span>
      <div class="badge">
        <div class="hex">
          ${hexSvg}
          <div class="glyph">${m.glyph}</div>
        </div>
      </div>
      <div class="info">
        <span class="ttl">${m.ttl}</span>
        <span class="cat">${m.cat}</span>
      </div>
    `;
    grid.appendChild(a);
  });
  // re-bind hover targets (cards were just added)
  bindHoverGrow();

  // ── Pinned vertical→horizontal scroll for the superbadge rail ─────────
  // Section is taller than the viewport; while it's pinned via position:
  // sticky, vertical scroll progress is mapped to translateX on the track.
  // Lenis is already smoothing scroll position, so binding 1:1 feels buttery.
  const morePin      = document.getElementById('morePin');
  const moreViewport = document.getElementById('moreViewport');
  const progressBar  = document.getElementById('moreProgress');

  let mTrackDistance = 0;   // px of horizontal travel needed
  let mTargetX = 0;         // where the track wants to be
  let mCurrentX = 0;        // where it currently is (eased)

  function measureMore() {
    if (!morePin || !grid || !moreViewport) return;
    const trackW = grid.scrollWidth;
    const viewW  = moreViewport.clientWidth;
    mTrackDistance = Math.max(0, trackW - viewW);

    // Speed multiplier: on phones, make 1 px of scroll cover more horizontal
    // distance so users aren't pinned for 4 screen heights.
    const mult = window.innerWidth < 720 ? 1.6 : 1.15;
    const scrollDistance = mTrackDistance / mult;
    morePin.style.height = (window.innerHeight + scrollDistance) + 'px';
    updateMore();
  }

  function updateMore() {
    if (!morePin) return;
    const rect = morePin.getBoundingClientRect();
    const totalScroll = morePin.offsetHeight - window.innerHeight;
    let progress = totalScroll > 0 ? (-rect.top) / totalScroll : 0;
    progress = Math.max(0, Math.min(1, progress));
    mTargetX = -progress * mTrackDistance;
    if (progressBar) progressBar.style.width = (progress * 100).toFixed(2) + '%';
  }

  // Independent RAF for smoothing — light secondary easing on top of Lenis.
  // (Direct binding looks fine, but a tiny lerp masks subpixel jitter when
  //  the wheel is flung fast.)
  function moreTick() {
    mCurrentX += (mTargetX - mCurrentX) * 0.22;
    if (Math.abs(mTargetX - mCurrentX) < 0.05) mCurrentX = mTargetX;
    grid.style.transform = `translate3d(${mCurrentX.toFixed(2)}px, 0, 0)`;
    requestAnimationFrame(moreTick);
  }
  requestAnimationFrame(moreTick);

  measureMore();
  window.addEventListener('resize', measureMore);
  // Re-measure once Akira loads (cards reflow slightly)
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureMore);
  window.addEventListener('scroll', updateMore, { passive: true });
  updateMore();

  // ── Live local time ───────────────────────────────────────────────────
  const tEl = document.getElementById('localTime');
  function updateTime() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    tEl.textContent = `${hh}:${mm}:${ss} · ${tz.split('/').pop().replace('_', ' ')}`;
  }
  updateTime();
  setInterval(updateTime, 1000);

  // ── Marquee — scroll-reactive direction ───────────────────────────────
  // Direction follows last scroll: scroll DOWN → marquee moves right→left (-1),
  // scroll UP → marquee moves left→right (+1). Idle → keep last direction.
  const marqueeTrack = document.querySelector('#marquee .marquee-track');
  let mqOffset = 0;            // px translation
  let mqDir = -1;              // -1 = leftward, +1 = rightward
  let mqTargetDir = -1;        // smoothed toward this
  let mqHalfWidth = 0;
  let lastScrollY = window.scrollY;
  let lastScrollAt = 0;
  let lastScrollDY = 0;            // px scrolled in the most recent scroll event
  // Coupling: how many marquee pixels per pixel of vertical scroll.
  // 1.0 = marquee moves exactly as fast as your scrollbar. Tweak as desired.
  const SCROLL_COUPLE = 1.0;

  function measureMarquee() {
    if (!marqueeTrack) return;
    // half because the track contains the loop content twice
    mqHalfWidth = marqueeTrack.scrollWidth / 2;
  }
  measureMarquee();
  window.addEventListener('resize', measureMarquee);
  // re-measure once webfont (Akira) finishes loading
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measureMarquee);
  }

  function onScrollDirection() {
    const y = window.scrollY;
    const dy = y - lastScrollY;
    if (Math.abs(dy) > 0.5) {
      mqTargetDir = dy > 0 ? -1 : 1;   // down → leftward, up → rightward
      lastScrollAt = performance.now();
      lastScrollDY = dy;               // remember magnitude for speed coupling
    }
    lastScrollY = y;
  }
  window.addEventListener('scroll', onScrollDirection, { passive: true });

  function applyMarqueeSpeed() { /* speed is read each tick from T.marqueeSpeed */ }
  applyMarqueeSpeed();

  // marquee animation tick — independent so it never stalls
  let mqLast = performance.now();
  function mqTick(now) {
    const dt = Math.min(64, now - mqLast); mqLast = now;
    // smooth direction transitions
    mqDir += (mqTargetDir - mqDir) * 0.08;

    // While the user is actively scrolling (within ~80ms of last event),
    // marquee speed = scroll speed × SCROLL_COUPLE. Otherwise: base cruise.
    const SCROLL_WINDOW = 80;
    const isScrolling = (now - lastScrollAt) < SCROLL_WINDOW;

    let speed;
    if (isScrolling) {
      // |lastScrollDY| px per scroll event ÷ time since previous event ≈ px/sec
      const pxPerSec = Math.abs(lastScrollDY) * (1000 / Math.max(8, dt));
      speed = pxPerSec * SCROLL_COUPLE;
      // consume the delta so that if events stop arriving, we drop to base next tick
      lastScrollDY = 0;
    } else {
      // base cruise — slow, controlled by tweaks slider
      speed = mqHalfWidth ? (mqHalfWidth / Math.max(4, T.marqueeSpeed || 32)) : 0;
    }
    mqOffset += mqDir * speed * (dt / 1000);
    if (mqHalfWidth) {
      // wrap into [-mqHalfWidth, 0]
      if (mqOffset <= -mqHalfWidth) mqOffset += mqHalfWidth;
      else if (mqOffset > 0) mqOffset -= mqHalfWidth;
    }
    if (marqueeTrack) marqueeTrack.style.transform = `translate3d(${mqOffset.toFixed(2)}px,0,0)`;
    requestAnimationFrame(mqTick);
  }
  requestAnimationFrame(mqTick);

  // ── Marquee text override ─────────────────────────────────────────────
  function applyMarqueeText() {
    const txt = (T.marqueeText || 'Abdulqavi').toString();
    document.querySelectorAll('.marquee-item').forEach((el, i) => {
      const isOdd = i % 2 === 1;
      el.innerHTML = isOdd
        ? `Student / Developer <span class="dash">✦</span>`
        : `${txt} <span class="dash">—</span>`;
    });
  }
  applyMarqueeText();

  // ── Accent hue (CSS var) ──────────────────────────────────────────────
  function applyAccentHue() {
    // Contrasts against the cream contour bg — deeper L, paper-cream ink.
    document.documentElement.style.setProperty('--accent', `oklch(0.55 0.20 ${T.accentHue})`);
    document.documentElement.style.setProperty('--accent-ink', `#F5F1E8`);
  }
  applyAccentHue();

  // ── Public API for tweaks panel ───────────────────────────────────────
  window.applyTweaks = function (next) {
    Object.assign(T, next);
    applyCursorStyle();
    applyMarqueeSpeed();
    applyMarqueeText();
    applyAccentHue();
    if (T.smoothScroll && !lenis) startLenis();
    if (!T.smoothScroll && lenis) stopLenis();
  };
})();
