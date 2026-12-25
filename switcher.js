// The iteration switcher. build.sh adds it to every version, so the same control works on all of them.
// It lives in a shadow root: no version's styles reach it, and it changes nothing in theirs.
(() => {
  const LIST = [{v:"v00",t:"Starting point before the 2D redesign",pages:[]},{v:"v01",t:"Separate the yellow ribbon strips",pages:[]},{v:"v02",t:"Type and colour from the old portfolio",pages:[]},{v:"v03",t:"Header, buttons and links from the old portfolio",pages:[]},{v:"v04",t:"Frosted panels and a new intro",pages:[]},{v:"v05",t:"Numbered case study list",pages:[]},{v:"v06",t:"Project panel with real results",pages:[]},{v:"v07",t:"About panel with experience",pages:[]},{v:"v08",t:"Contact panel",pages:[]},{v:"v09",t:"Closing panel and loading screen",pages:[]},{v:"v10",t:"Notebook pages and card back",pages:[]},{v:"v11",t:"Pet No Fret app case study",pages:["pet-no-fret-app"]},{v:"v12",t:"Pet No Fret website case study",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v13",t:"NDA cover for Krixon",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v14",t:"Make room for the header",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v15",t:"Phone menu",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v16",t:"Phone and short-window layouts",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v17",t:"Accessibility",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v18",t:"Faster first view",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v19",t:"Titles and social preview",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v20",t:"Final comparison with the old portfolio",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v21",t:"Portrait and project screenshots",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v22",t:"Tied ribbons with project names and patches",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v23",t:"Before the adventure: words in the open space, diary, business card",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v24",t:"Design review fixes",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v25",t:"Projects by scroll, open diary, clean shoe and cup",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v26",t:"Edit the words and ID card in one folder",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v27",t:"A card to fill in",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v28",t:"Glass card",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v29",t:"Ribbons, diary and visiting card in content",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v30",t:"Phone, tablet, earphones, sketchbook and new patches",pages:["pet-no-fret-app","pet-no-fret-website"]},{v:"v31",t:"Phone plays music, tablet opens the playground",pages:["pet-no-fret-app","pet-no-fret-website"]},];
  const root = new URL('.', document.currentScript.src).pathname, here = document.currentScript.dataset.v, at = LIST.findIndex(i => i.v === here), last = LIST.length - 1;
  const study = location.pathname.match(/work\/([\w-]+)\.html$/)?.[1], ribbon = { 'pet-no-fret-website': 2, 'pet-no-fret-app': 3 };
  const base = i => root + (i === last ? '' : LIST[i].v + '/');
  // keep the visitor's place: the same case study if that version has it, otherwise the same section
  const spot = () => /^#project/.test(location.hash) ? location.hash : document.body.dataset.at ? '#' + document.body.dataset.at : location.hash;
  // where each iteration changed: picking one from the list opens it there
  const CHANGED = { v01: "work", v05: "work", v06: "project-2", v07: "about", v08: "contact", v09: "end", v10: "about", v11: "project-3", v12: "project-2", v13: "project-1", v21: "about", v22: "work", v23: "card", v24: "work", v25: "work", v26: "card", v27: "end", v28: "end", v29: "work", v30: "end", v31: "end" };
  const link = i => study ? (LIST[i].pages.includes(study) ? `${base(i)}work/${study}.html` : `${base(i)}#project-${ribbon[study]}`) : base(i) + spot();

  if (!document.querySelector('link[href*="Instrument+Serif"]')) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:opsz,wght@14..32,300..700&display=swap' }));
  const host = document.createElement('div'), sh = host.attachShadow({ mode: 'open' }); host.id = 'iterations';
  sh.innerHTML = `<style>
    :host{all:initial;position:fixed;z-index:4;right:clamp(16px,4.2vw,60px);bottom:24px;font:400 14px/1.35 Inter,system-ui,sans-serif;color:#131200;-webkit-font-smoothing:antialiased}
    :host(.study){position:relative;display:block;right:auto;bottom:auto;margin-top:22px;z-index:6}
    *{box-sizing:border-box;margin:0}
    .bar{display:inline-flex;align-items:center;padding:3px;border-radius:99px;background:rgba(255,255,255,.94);border:1px solid rgba(19,18,0,.12);box-shadow:0 10px 24px -14px rgba(19,18,0,.5)}
    a,button{font:inherit;color:inherit;text-decoration:none;background:none;border:0;cursor:pointer}
    .step{display:grid;place-items:center;width:38px;height:38px;border-radius:50%}
    .step svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
    .step:hover,.open:hover{background:#f9ece5}.step[aria-disabled]{opacity:.3;pointer-events:none}
    .open{height:38px;padding:0 12px;border-radius:99px;font-weight:500;white-space:nowrap;font-variant-numeric:tabular-nums}
    .open i{font:italic 400 19px/1 'Instrument Serif',Georgia,serif;color:#c24a10;margin-left:4px}
    :focus-visible{outline:2px solid #e66022;outline-offset:2px}
    .list{position:absolute;right:0;bottom:calc(100% + 10px);width:min(340px,calc(100vw - 32px));max-height:min(440px,calc(100vh - 190px));max-height:min(440px,calc(100svh - 190px));display:flex;flex-direction:column;padding:18px 10px 10px;border-radius:20px;background:#fafefe;border:1px solid rgba(19,18,0,.1);box-shadow:0 24px 48px -20px rgba(19,18,0,.5)}
    .list[hidden]{display:none}
    :host(.study) .list{right:auto;left:0}
    h2{font:italic 400 28px/1 'Instrument Serif',Georgia,serif;letter-spacing:-.02em;color:#e66022;padding:0 12px}
    .list p{padding:6px 12px 12px;color:#3d3d3d;border-bottom:1px solid rgba(19,18,0,.12)}
    ol{list-style:none;padding:6px 0 0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
    ol a{display:grid;grid-template-columns:34px 1fr auto;align-items:center;gap:6px;min-height:44px;padding:8px 12px;border-radius:12px}
    ol a:hover,ol a[aria-current]{background:#f9ece5}
    ol a[aria-current] b{font-weight:600}
    ol i{font:italic 400 19px/1 'Instrument Serif',Georgia,serif;color:#c24a10}ol b{font-weight:400}
    ol span{font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#c24a10}
    @media (max-width:700px),(max-aspect-ratio:1/1){
      :host(:not(.study)){right:12px;bottom:auto;top:calc(72px + env(safe-area-inset-top))}
      :host(:not(.study)) .list{bottom:auto;top:calc(100% + 8px)}
    }
    @media (max-width:900px){
      :host(.study){position:absolute;right:16px;top:7px;margin:0}
      :host(.study) .list{left:auto;right:0;bottom:auto;top:calc(100% + 8px)}
    }
  </style>
  <div class="list" id="list" hidden><h2>Iterations</h2><p>Each one opens at the part that changed.</p><ol></ol></div>
  <div class="bar" role="group" aria-label="Switch iteration"></div>`;
  const bar = sh.querySelector('.bar'), list = sh.querySelector('.list'), ol = sh.querySelector('ol');
  const step = (d, label, path) => { const a = document.createElement('a'), i = at + d, ok = LIST[i]; a.className = 'step'; a.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${path}"/></svg>`; a.setAttribute('aria-label', label); if (ok) go(a, i); else { a.setAttribute('role', 'link'); a.setAttribute('aria-disabled', 'true'); } return a; };
  function go(a, i) { a.href = link(i); a.addEventListener('click', () => { a.href = link(i); }); } // the section on screen may have changed since
  const open = document.createElement('button'); open.className = 'open'; open.innerHTML = `Iteration<i>${here.slice(1)}</i>`; open.setAttribute('aria-expanded', 'false'); open.setAttribute('aria-controls', 'list'); open.setAttribute('aria-label', `Iteration ${+here.slice(1)}, show all`);
  bar.append(step(-1, 'Previous iteration', 'M10 3 5 8l5 5'), open, step(1, 'Next iteration', 'm6 3 5 5-5 5'));
  for (let i = last; i >= 0; i--) {
    const li = document.createElement('li'), a = document.createElement('a'), n = document.createElement('i'), b = document.createElement('b'); n.textContent = LIST[i].v.slice(1); b.textContent = LIST[i].t; a.append(n, b);
    if (i === last) { const s = document.createElement('span'); s.textContent = 'Latest'; a.append(s); } if (i === at) a.setAttribute('aria-current', 'page'); const c = CHANGED[LIST[i].v]; if (c && i !== at) a.href = `${base(i)}#${c}`; else go(a, i); li.append(a); ol.append(li);
  }
  const show = on => { list.hidden = !on; open.setAttribute('aria-expanded', on); if (on) { const c = ol.querySelector('[aria-current]'); if (c) ol.scrollTop = c.offsetTop - ol.offsetTop - 100; } };
  open.onclick = () => show(list.hidden);
  host.addEventListener('keydown', e => { if (e.key === 'Escape' && !list.hidden) { e.stopPropagation(); show(false); open.focus(); } });
  document.addEventListener('pointerdown', e => { if (!e.composedPath().includes(host)) show(false); });
  const side = study && document.querySelector('.side'); if (side) { host.className = 'study'; side.append(host); } else document.body.append(host);
})();
