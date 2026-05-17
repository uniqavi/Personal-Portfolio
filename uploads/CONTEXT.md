# Professional Portfolio — Continuation Notes

A handoff doc so a new chat can pick up exactly where we left off.

## Who / what
- **Owner:** Abdulqavi · **Tagline:** Student / Developer
- **Reference inspiration:** https://dennissnellenberg.com/ (and a Lewis Zhang cursor clip used for hover sizing)
- **Aesthetic:** Bold dark mode with cool near-black background + electric green accent (oklch). Light mode also wired up.

## File map
- `Portfolio.html` — main page (HTML + all CSS, imports app.js + tweaks.jsx)
- `app.js` — cursor, smooth scroll (Lenis), marquee, floating preview, magnetic buttons, reveals, live time, theme toggle
- `tweaks.jsx` — Tweaks panel (accent hue, cursor on/off, preview on/off, smooth scroll on/off, marquee speed, marquee name)
- `tweaks-panel.jsx` — starter component (don't edit)
- `images/portrait-wide.jpg` — composited hero portrait (1920×1080, dark gradient bg)
- `fonts/Akira-Expanded-Demo.otf` — display font
- `Portfolio (standalone source).html` + `Abdulqavi Portfolio (standalone).html` — bundled offline build

## Typography
- **Akira Expanded** — marquee, project names, footer headline, hero meta tagline
- **Space Grotesk** — display fallback, buttons
- **Inter** — body
- **JetBrains Mono** — meta / mono labels

## Effects implemented
1. **Infinite marquee** — scroll-reactive. Direction follows scroll (down → R→L, up → L→R). Speed is **directly coupled** to scroll velocity (1:1 px) while scrolling; snaps back to slow base cruise instantly when scrolling stops. Logic in `app.js` `mqTick`.
2. **Floating cursor preview** on featured project hover — cross-fades between project images, dims non-hovered rows.
3. **Custom cursor** — single `.cur` element, `mix-blend-mode: difference` with white fill so it auto-inverts on any bg (dark, light, accent, photos). Default 48px, **shrinks to 24px** on `a, button, [data-magnet], .work-row, .grid-card, .pill` (≈ Lewis Zhang sizing). 0.4s cubic-bezier ease.
4. **Smooth inertia scroll** via Lenis.
5. **Section reveals** — IntersectionObserver toggles `.in`. Resets when fully out of view, so animations **replay every time** you scroll back in.
6. **Curved transition** before the "more work" grid.
7. **Magnetic buttons** — outer follows cursor; inner label over-shoots for elastic pull; on mouse-leave a damped spring jiggle kicks the label in the **exit direction** of the cursor (left, up-right, etc.). Implemented in `app.js` magnets block.
8. **Live local time** in footer.

## Theme toggle
- Button in topbar (right of "Work"). Toggles `body.light`.
- Persisted in `localStorage.theme`.
- Light mode vars override `:root` palette block in `Portfolio.html`.

## Hero structure
- `.hero` is full-bleed `position:relative`.
- `.hero-bg img` = full-cover portrait (composited onto dark gradient bg in canvas).
- `.hero-meta` floats mid-right with "Student / Developer" tagline.
- `.geo-pill` bottom-left ("Building at the edges" + spinning globe).
- `.marquee` overlays the bottom of the hero with mask gradient.

## Sections in order
1. Hero (portrait + meta + geo pill + marquee)
2. Intro (`#about`) — short paragraph + magnetic "About me" circle button
3. Work (`#work`) — 3 featured projects: Quiet Window, VR Dungeon Shooter, Solarbot CRM (rows with floating preview)
4. Curved transition + 6-card "more work" grid (sketches)
5. Footer (`#contact`) — "Let's build something." + magnetic "Get in touch" + contact pills + live local time

## Known TODOs / next steps
- Replace placeholder project images with real screenshots (currently CSS-gradient placeholders in `.cur-preview .slide`)
- Real social/contact links in footer pills
- Optionally: per-project case study pages (linked from work rows)
- Optionally: services / skills section between intro and work
- The portrait was already swapped to a wider, zoomed-out composite — if you re-export, use `run_script` + Canvas (saw `c.toBlob` is unavailable in sandbox — use `c.convertToBlob` or dataURL → Blob fallback)

## Tweaks panel keys
`EDITMODE-BEGIN` block in `Portfolio.html`:
- `accent` (color)
- `cursor` (`dot` | `ring` | `off`)
- `floatPreview` (bool)
- `smoothScroll` (bool)
- `marqueeSpeed` (seconds, slower = bigger number; currently 50s base)
- `marqueeName` (string)

## Gotchas
- `Portfolio (standalone source).html` is a **bundling source** — only edit the original `Portfolio.html`.
- Cursor uses `mix-blend-mode: difference` → don't add `background-color` transitions on it; transitions are width/height/opacity only.
- Marquee `mqHalfWidth` is re-measured on resize and once `document.fonts.ready` resolves (Akira loads async).
- Reveal `IntersectionObserver` no longer calls `unobserve` — every section toggles `in` on/off as it enters/leaves the viewport.
