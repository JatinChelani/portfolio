// The tablet's screen: Jatin's "Tablet playground", laid over the 3D tablet and stretched to the whole window when it is opened.
// The cards are listed in content.json, under playground > components. A card without a file stays blank.
const TAU = Math.PI * 2, mine = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const tones = [['#ddd5c6,#c6bba7', '#3a342b'], ['#3d3f43,#26282b', '#d9d5cb'], ['#bd5a33,#8f3d22', '#fff0e6'], ['#94a18b,#6f7e68', '#1a2017'], ['#eee9de,#d8d0bf', '#3a342b'], ['#5c687a,#3e4858', '#e9edf3'], ['#bd944f,#94703a', '#2b1f0a'], ['#4d3c35,#30241f', '#ead9cc'], ['#c3bbac,#a59c8b', '#2f2a22'], ['#325649,#1e3830', '#d6e8df'], ['#d6bca2,#b5977a', '#3b2a1c'], ['#81323a,#5a1f25', '#f7dfdc'], ['#6d6a66,#4c4a47', '#efe9df'], ['#ced2ce,#aab0ab', '#23282a']];
const HTML = `
  <h2></h2><div class="pg-cards"></div>
  <button class="pg-go">Explore the playground <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h13M11 5l5 5-5 5"/></svg></button>
  <div class="pg-bar"><div class="pg-tabs"><button data-mode="ring">Ring</button><button data-mode="grid">Grid</button><button data-mode="shelf">Shelf</button></div><input class="pg-size" type="range" min="2" max="6" value="4" aria-label="Cards per row"></div>
  <p class="pg-name" aria-live="polite"></p>
  <div class="pg-veil"></div>
  <div class="pg-sheet" role="dialog" aria-modal="true" aria-labelledby="pg-title"><div class="pg-shot"></div><div class="pg-row"><div><h3 id="pg-title"></h3><p></p></div><div class="pg-acts">${mine ? '<button class="pg-try">Try a file</button>' : ''}<button class="pg-shut">Close</button></div></div></div>
  <button class="pg-open" aria-label="Open the playground"></button><i class="pg-glass"></i>`;

/* matrix that maps a w by h box onto four points */
const warp = (w, h, [a, b, c, d]) => { const sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1], x1 = b[0] - c[0], x2 = d[0] - c[0], y1 = b[1] - c[1], y2 = d[1] - c[1], q = x1 * y2 - x2 * y1, g = (sx * y2 - x2 * sy) / q, k = (x1 * sy - sx * y1) / q; return `matrix3d(${[(b[0] - a[0] + g * b[0]) / w, (b[1] - a[1] + g * b[1]) / w, 0, g / w, (d[0] - a[0] + k * d[0]) / h, (d[1] - a[1] + k * d[1]) / h, 0, k / h, 0, 0, 1, 0, a[0], a[1], 0, 1].join()})`; };

export function playground({ title = 'Playground', components }, { before, onOpen, onClose }) {
  const slots = components.map(s => ({ ratio: 1.5, note: '', ...s, src: s.file ? `content/${s.file}` : '' })), N = slots.length, less = matchMedia('(prefers-reduced-motion:reduce)');
  const scr = document.createElement('section'); scr.id = 'playground'; scr.setAttribute('aria-label', title); scr.innerHTML = HTML; before.after(scr);
  const back = document.createElement('button'); back.className = 'pg-back'; back.textContent = 'Back to the desk'; scr.after(back);
  const tip = document.createElement('p'); tip.className = 'pg-tip'; tip.setAttribute('aria-hidden', 'true'); scr.after(tip);
  const $ = q => scr.querySelector(q), size = $('.pg-size'), sheet = $('.pg-sheet'), h2 = $('h2'); h2.textContent = title;
  const tone = i => { const [g, ink] = tones[i % tones.length]; return `--c:linear-gradient(160deg,${g});--k:${ink}`; };
  const media = s => s.video || /\.(webm|mp4)$/i.test(s.src) ? Object.assign(document.createElement('video'), { src: s.src, muted: true, loop: true, autoplay: !less.matches, playsInline: true }) : Object.assign(new Image(), { src: s.src, alt: '' });
  const blank = s => { const d = document.createElement('div'); d.className = 'pg-blank'; d.innerHTML = `<svg viewBox="0 0 44 44" fill="none" aria-hidden="true"><circle cx="22" cy="22" r="20" stroke="currentColor" stroke-width="2.4"/><path d="M18 14.5v15l12-7.5z" fill="currentColor"/></svg><b></b>${mine ? '<i>WebP, WebM, GIF</i>' : ''}`; d.querySelector('b').textContent = s.title; return d; };
  const fill = (box, s) => box.replaceChildren(s.src ? media(s) : blank(s));
  const cards = slots.map((s, i) => { const b = document.createElement('button'); b.className = 'pg-card'; b.style.cssText = tone(i); b.setAttribute('aria-label', s.title); fill(b, s); $('.pg-cards').append(b); return { el: b, x: 0, y: 0, w: 300, h: 200, s: 1, r: 0 }; });

  let top = 112, mode = 'ring', rot = .35, vel = 0, off = 0, offV = 0, pos = 0, posT = 0, W = 1500, H = 1000, zoom = 0, zoomT = 0, drag = null, moved = 0, over = -1, cur = -1, first = true, quad = null, seen = false, running = false, last = 0, settle = 0, from = null;
  const wide = () => document.documentElement.clientWidth, perRow = () => Math.max(1, Math.min(+size.value, Math.floor(W / 210)));
  const target = i => {
    const s = slots[i];
    if (mode === 'ring') { const a = rot + i * TAU / N, d = (Math.sin(a) + 1) / 2, w = (W < H ? W * .31 : Math.min(W * .215, H * .36)) * (s.ratio > 1.55 ? 1.18 : s.ratio < 1.4 ? .92 : 1); return { x: W / 2 + Math.cos(a) * W * (W < H ? .31 : .372), y: H * .475 + Math.sin(a) * H * .268, w, h: w / s.ratio, s: (.80 + .30 * d) * (over === i ? 1.05 : 1), r: 0, z: Math.round(d * 1000) }; }
    if (mode === 'grid') { const n = perRow(), g = 20, m = W * .05, w = (W - m * 2 - g * (n - 1)) / n, h = w / 1.45; return { x: m + w / 2 + (i % n) * (w + g), y: top + h / 2 + Math.floor(i / n) * (h + g) - off, w, h, s: over === i ? 1.02 : 1, r: 0, z: over === i ? 5 : 1 }; }
    const d = i - pos, k = Math.max(-1, Math.min(1, d)), w = Math.min(W < H ? W * .74 : W * .42, H * .72); return { x: W / 2 + k * w * .80 + (d - k) * W * .045, y: H * .52, w, h: w / 1.5, s: 1 - .12 * Math.abs(k), r: -k * 58, z: Math.round(900 - Math.abs(d) * 20) };
  };
  const rows = () => { const n = perRow(), w = (W - W * .1 - 20 * (n - 1)) / n; return Math.max(0, top + Math.ceil(N / n) * (w / 1.45 + 20) + 40 - H); };
  function draw(snap, dt = 1 / 60) {
    const vw = wide(), vh = innerHeight, z = zoom * zoom * (3 - 2 * zoom), B = [[0, 0], [vw, 0], [vw, vh], [0, vh]], k = Math.max(.6, Math.min(1.15, Math.sqrt(vw * vh / 1.5e6))), tall = W < H;
    W = 1500 + (vw / k - 1500) * z; H = 1000 + (vh / k - 1000) * z;
    scr.style.width = W + 'px'; scr.style.height = H + 'px'; scr.style.transform = warp(W, H, quad.map((p, i) => [p[0] + (B[i][0] - p[0]) * z, p[1] + (B[i][1] - p[1]) * z])); scr.style.setProperty('--on-desk', 1 - z); scr.classList.toggle('up', zoom > .02);
    h2.style.zIndex = tall ? 1200 : 500; h2.style.fontSize = Math.min(tall ? W * .082 : W * .079, H * .13) + 'px'; $('.pg-go').style.top = H * .905 - 29 + 'px'; $('.pg-name').style.top = H * .52 + Math.min(tall ? W * .74 : W * .42, H * .72) / 3 + 34 + 'px';
    const narrow = vw < 760 && z > .5; top = narrow ? 72 / k + 88 : 112; $('.pg-bar').style.top = (narrow ? 72 / k : 26) + 'px';
    cards.forEach((c, i) => {
      const t = target(i), f = snap ? 1 : 1 - .84 ** (dt * 60), w0 = c.w, h0 = c.h; for (const p of ['x', 'y', 'w', 'h', 's', 'r']) c[p] += (t[p] - c[p]) * (mode === 'ring' && !c.busy && p !== 's' ? 1 : f); if (c.busy) c.busy = Math.max(0, c.busy - dt);
      const v = c.el.style; if (snap || Math.abs(c.w - w0) + Math.abs(c.h - h0) > .02) { v.width = c.w + 'px'; v.height = c.h + 'px'; c.el.classList.toggle('sm', c.w < 292); }
      v.transform = `translate(${c.x - c.w / 2}px,${c.y - c.h / 2}px) perspective(1700px) rotateY(${c.r}deg) scale(${c.s})`; if (c.z !== t.z) v.zIndex = c.z = t.z;
    });
  }
  function tick(t) {
    if (!running) return; const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt);
    if (seen || zoom || zoomT) requestAnimationFrame(tick); else running = false;
  }
  function step(dt) {
    const still = less.matches;
    zoom += (zoomT - zoom) * (still ? 1 : Math.min(1, dt * 7)); if (Math.abs(zoomT - zoom) < .0006) zoom = zoomT;
    if (!drag) { if (mode === 'ring') { rot += vel * dt; const base = still || cur >= 0 ? 0 : over >= 0 ? .03 : .16; vel += (base - vel) * Math.min(1, dt * 2.2); } else { off += offV * dt; offV *= Math.pow(.02, dt); pos += (posT - pos) * Math.min(1, dt * 9); } }
    off = Math.max(0, Math.min(rows(), off)); draw(first, dt); first = false;
  }
  const run = () => { if (!running && quad) { running = true; last = performance.now(); requestAnimationFrame(tick); } };
  const label = () => { $('.pg-name').textContent = slots[Math.max(0, Math.min(N - 1, Math.round(posT)))].title; };
  // the line above the tablet: kept inside the window, moved below when the header is in the way, and left out when something else stands there
  function hint() {
    if (!quad || !seen || zoomT) return tip.classList.remove("on"); const say = `${matchMedia("(hover:none)").matches ? "Tap" : "Click"}${wide() < 600 ? "" : " the tablet"} to explore`; if (tip.textContent !== say) tip.textContent = say;
    const w = tip.offsetWidth, h = tip.offsetHeight, roof = document.querySelector('.bar')?.getBoundingClientRect().bottom || 0;
    const x = Math.max(12, Math.min(wide() - w - 12, (quad[0][0] + quad[1][0] - w) / 2)), up = Math.min(quad[0][1], quad[1][1]) - 14 - h, y = up > roof + 6 ? up : Math.max(quad[2][1], quad[3][1]) + 14;
    tip.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; tip.classList.toggle('on', [0, .5, 1].every(p => { const e = document.elementFromPoint(x + w * p, y + h / 2); return !e || e.matches('canvas, html, body, main') || scr.contains(e); }));
  }
  // what can be reached with the keyboard: one button on the desk, the playground when it is open, the sheet when a card is open
  function reach() { const open = !!zoomT, up = cur >= 0; for (const q of ['.pg-cards', '.pg-go', '.pg-bar']) $(q).inert = !open || up; sheet.inert = !up; $('.pg-open').hidden = open; back.inert = !open || up; back.classList.toggle('on', open); hint(); scr.className = `${seen || open || zoom ? 'on ' : ''}${mode === 'ring' ? '' : 'list '}${mode}${up ? ' sheet-up' : ''}${open ? ' full' : ''}${zoom > .02 ? ' up' : ''}`; }
  function go(m) { if (m !== mode) { mode = m; cards.forEach(c => c.busy = .67); off = 0; } label(); scr.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)); reach(); }
  function open() { if (zoomT || !quad) return; zoomT = 1; reach(); run(); back.focus({ preventScroll: true }); onOpen(); }
  function close() { if (!zoomT) return; shut(); go('ring'); zoomT = 0; over = -1; reach(); run(); onClose(); $('.pg-open').focus({ preventScroll: true }); }
  function show(i) { cur = i; from = cards[i].el; const s = slots[i]; $('#pg-title').textContent = s.title; $('.pg-row p').textContent = s.note; const shot = $('.pg-shot'); shot.style.cssText = tone(i); fill(shot, s); reach(); clearTimeout(settle); settle = setTimeout(() => $('.pg-shut').focus({ preventScroll: true }), 60); }
  function shut() { if (cur < 0) return; cur = -1; reach(); from?.focus({ preventScroll: true }); }

  /* pointer: a tap opens, a drag spins the ring, scrolls the grid or flips the shelf */
  scr.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.pg-sheet,.pg-bar,.pg-go,.pg-veil') || (!zoomT && e.pointerType === 'touch')) return; drag = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0; vel = 0; offV = 0; });
  addEventListener('pointermove', e => {
    if (!zoomT && !drag) return; const h = e.target.closest?.('.pg-card'); over = h && e.pointerType === 'mouse' ? cards.findIndex(c => c.el === h) : -1; if (!drag) return;
    const r = scr.getBoundingClientRect(), k = scr.offsetWidth / r.width, dx = (e.clientX - drag.x) * k, dy = (e.clientY - drag.y) * k, now = performance.now(), dt = Math.max(.008, (now - drag.t) / 1000); moved += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y);
    if (mode === 'ring') { const low = e.clientY > r.top + r.height * .475, d = -dx / (W * .36) * (low ? 1 : -1); rot += d; vel = Math.max(-5, Math.min(5, d / dt)); } else if (mode === 'grid') { off -= dy; offV = -dy / dt; } else { posT = Math.max(0, Math.min(N - 1, posT - dx / (W * .16))); pos = posT; }
    drag = { x: e.clientX, y: e.clientY, t: now };
  });
  const drop = () => { if (!drag) return; drag = null; if (mode === 'shelf') { posT = Math.round(posT); label(); } };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  scr.addEventListener('click', e => {
    const far = moved > 8; moved = 0; if (far && e.detail && !e.target.closest('.pg-sheet,.pg-bar,.pg-go')) return; if (!zoomT) return open();
    if (e.target.closest('.pg-go')) { go('grid'); return $('[data-mode=grid]').focus({ preventScroll: true }); } if (e.target.closest('.pg-veil')) return shut();
    const i = cards.findIndex(c => c.el === e.target.closest('.pg-card')); if (i < 0) return; if (mode === 'shelf' && Math.round(posT) !== i) { posT = i; return label(); } show(i);
  });
  scr.addEventListener('wheel', e => {
    if (!zoomT) return; e.preventDefault(); if (cur >= 0) return; if (mode === 'grid') off += e.deltaY; else if (mode === 'ring') vel += (e.deltaY + e.deltaX) * .004;
    else { posT = Math.max(0, Math.min(N - 1, posT + Math.sign(e.deltaY + e.deltaX) * .34)); clearTimeout(settle); settle = setTimeout(() => { posT = Math.round(posT); label(); }, 140); }
  }, { passive: false });
  addEventListener('keydown', e => {
    if (!zoomT) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); return cur >= 0 ? shut() : close(); } if (e.target === size) return;
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, y = { ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5 }[e.key]; if (y || /^(Home|End)$/.test(e.key) || (e.key === ' ' && !e.target.closest('button'))) e.preventDefault(); // the page behind stays where it is
    if (cur >= 0) return; if (y && mode === 'grid') off += y * 90; if (!d) return; if (mode === 'shelf') { posT = Math.max(0, Math.min(N - 1, Math.round(posT) + d)); label(); } else if (mode === 'ring') { if (less.matches) rot -= d * TAU / N; else vel = -d * 1.6; }
  }, true);
  // a card reached with the Tab key is brought into view
  $('.pg-cards').addEventListener('focusin', e => { const i = cards.findIndex(c => c.el === e.target); if (i < 0 || !e.target.matches(':focus-visible')) return; if (mode === 'shelf') { posT = i; label(); } if (mode === 'grid') { const t = target(i); if (t.y - t.h / 2 < top) off += t.y - t.h / 2 - top; else if (t.y + t.h / 2 > H - 30) off += t.y + t.h / 2 - H + 30; } });
  for (const [q, n] of [['.pg-cards', scr], ['.pg-sheet', sheet]]) $(q).addEventListener('scroll', () => { $(q).scrollTop = 0; });
  scr.addEventListener('scroll', () => { scr.scrollTop = scr.scrollLeft = 0; });
  scr.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => go(b.dataset.mode)); $('.pg-shut').onclick = shut; back.onclick = close; size.oninput = () => cards.forEach(c => c.busy = .67);
  if (mine) { // only on this computer: try how a file looks in a card before adding it to content.json
    const pick = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/webp,image/gif,image/png,image/jpeg,video/webm,video/mp4', hidden: true }); scr.append(pick); $('.pg-try').onclick = () => pick.click();
    pick.onchange = () => { const f = pick.files[0]; if (!f || cur < 0) return; Object.assign(slots[cur], { src: URL.createObjectURL(f), video: f.type.startsWith('video') }); fill(cards[cur].el, slots[cur]); fill($('.pg-shot'), slots[cur]); pick.value = ''; };
  }
  go('ring');
  return {
    open, close, step(s = 1) { for (let i = 0; i < s * 60; i++) step(1 / 60); }, get isOpen() { return !!zoomT; }, get state() { return { mode, zoom, cur, rot, off, pos, W, H }; },
    // called with every drawn frame of the scene: where the four corners of the 3D screen are, and whether it is on show
    place(q, on) { const moved = !quad || q.some((p, i) => Math.abs(p[0] - quad[i][0]) + Math.abs(p[1] - quad[i][1]) > .05); quad = q; hint(); if (on !== seen) { seen = on; reach(); } if (on) { run(); if (moved && !first && !zoomT) draw(); } },
  };
}
