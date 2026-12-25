import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { person, frontPage, projects, diary, formOn, music, playground as pads } from './content.js';
import { cardBack, cardFace, cardPicture, diaryPage, photoPage, ribbons, addSheen } from './print.js';
import { musicPlayer } from './music.js';
import { playground } from './playground.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const el = (tag, text = '', cls = '') => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const { clamp, lerp, smoothstep, damp } = THREE.MathUtils;
const less = matchMedia('(prefers-reduced-motion: reduce)'); let calm = less.matches; less.addEventListener('change', () => { calm = less.matches; wake(2); });

/* ---------- timeline: scroll distance (in screens) to frame of the Blender camera path ---------- */
const SEG = [ // from, to, frame at from, frame at to
  [0, .5, 110, 110], [.5, 2.2, 110, 222], [2.2, 4.8, 222, 222], [4.8, 6.2, 222, 300],
  [6.2, 7.8, 300, 300], [7.8, 9.2, 430, 488], [9.2, 10, 488, 488], [10, 11.4, 488, 576], [11.4, 11.8, 576, 576],
];
const END = 11.8;
const STOP = { card: { at: 0, a: -1, b: .8 }, work: { at: 2.5, a: 1.95, b: 5.05 }, about: { at: 7, a: 5.9, b: 8.05 }, contact: { at: 9.6, a: 8.95, b: 10.25 }, end: { at: 11.8, a: 11.1, b: 99 } };
// the picture holds still over the bag while scrolling goes through the four projects, one after the other
const STEP = .65, stepOf = u => clamp(Math.floor((u - 2.2) / STEP), 0, 3), stepAt = i => STOP.work.at + i * STEP;
const DIARY = [6.15, 7.85]; // the diary lies open between these two points
const frameAt = u => { for (const [a, b, f, g] of SEG) if (u <= b) return lerp(f, g, clamp((u - a) / (b - a), 0, 1)); return 576; };
const stillAt = u => { const far = s => Math.max(s.a - u, u - s.b, 0); return Object.values(STOP).reduce((a, s) => far(s) < far(a) ? s : a).at; };
const sceneAt = u => Object.keys(STOP).find(k => u >= STOP[k].a && u < STOP[k].b) || '';
// portrait framing: [frame, width kept, shift x, shift y]
const TALL = [[1, .56, 0, -.15], [120, .56, 0, -.15], [222, .64, 0, -.24], [300, .62, 0, -.27], [345, .84, 0, -.31], [430, .62, 0, -.27], [488, .6, 0, -.2], [576, ...(formOn && innerWidth <= 600 ? [.8, .23, -.5] : [.66, .12, -.12])]]; // on a phone the bag stands above the card to fill in

/* ---------- renderer ---------- */
const canvas = $('#stage');
const plain = msg => { $('#load').textContent = msg; $('.plain').hidden = false; $('.line').hidden = true; };
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { plain('This browser could not start the 3D scene. The work is here:'); throw e; }
renderer.toneMapping = THREE.NoToneMapping; // the bakes already carry Blender's view transform
const scene = new THREE.Scene(); scene.background = new THREE.Color('#c6baab');
const camera = new THREE.PerspectiveCamera(); camera.matrixAutoUpdate = false;
let W = 1, H = 1, unit = 1; let headroom = 36;
function resize(force) {
  const w = innerWidth, h = innerHeight, grew = w !== W || Math.abs(h - H) > 140 || force;
  W = w; H = h;
  headroom = $('.bar').offsetHeight / 2;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W, H, false);
  if (grew) { const u = scrollY / unit; unit = H; $('#track').style.height = `${(END + 1) * unit}px`; if (!force) scrollTo(0, u * unit); }
  fit(); wake();
}
// When the words of a section need more room than the window has (larger text, a tiny window), its panel fills the side and scrolls.
function fit() {
  const s = $('.scene.on'); if (!s) return; s.classList.remove('long');
  const kids = [...s.children].filter(e => e.offsetHeight > 1).map(e => e.getBoundingClientRect()); if (!kids.length) return;
  const need = Math.max(...kids.map(r => r.bottom)) - Math.min(...kids.map(r => r.top)), room = innerHeight - $('.bar').offsetHeight - (innerWidth > innerHeight ? 16 : 40);
  const below = !s.classList.contains('s-card') && Math.max(...kids.map(r => r.bottom)) > innerHeight; s.classList.toggle('long', need > room || below); more();
}
// Fades the foot of a project's text while there is more to scroll to, and lets the keyboard reach it.
function more() { const b = $('.work-open .scroll'), over = b.scrollHeight - b.clientHeight; b.classList.toggle('more', over - b.scrollTop > 6); if (over > 6) b.tabIndex = 0; else b.removeAttribute('tabindex'); }
let awake = 0; const wake = (s = .6) => { awake = Math.max(awake, performance.now() + s * 1000); };

/* ---------- assets ---------- */
const small = Math.max(innerWidth, innerHeight) * Math.min(devicePixelRatio, 2) < 1100 || matchMedia('(pointer:coarse)').matches || renderer.capabilities.maxTextureSize < 4096;
const texLoader = new THREE.TextureLoader();
const mats = {}, byGroup = {}; let padX = 0;
async function tex(name) {
  const t = await texLoader.loadAsync(`shared/5/${name}${small ? '-s' : ''}.webp`);
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
const groupOf = n => [['Kit_', 'kit'], ['Lid_', 'lid'], ['Bag_', 'bag'], ['Patch_', 'detail'], ['Badge_', 'detail'], ['Keychain_', 'shoe'], ['Ribbon_', 'ribbon'], ['ID_', 'card'], ['NB_', 'notebook'], ['Coffee', 'cup'], ['Coaster', 'cup'], ['Cutting_Mat_Print', 'mat'], ['Cutting_Mat', 'props'], ['Desk_Top', 'desk'], ['Desk', 'props'], ['Whiteboard_Face', 'board'], ['Whiteboard', 'props'], ['Backdrop', 'backdrop']].find(([p]) => n.startsWith(p))?.[1];

let data, obj = {}, ready = false, cardArt = {};
const pct = {}; const showLoad = () => { const v = Object.values(pct), p = v.reduce((a, b) => a + b, 0) / Math.max(4, v.length); $('#load').textContent = `Packing the bag ${Math.round(100 * p)}%`; $('.line').style.setProperty('--p', p); };

async function load() {
  const early = { backdrop: tex('backdrop'), card: tex('card') }; // the first shot needs these, so fetch them alongside the model
  const { front, back } = frontPage.idCard, art = Promise.all([cardPicture(front), texLoader.loadAsync('shared/5/cardlight.webp')]); cardArt.back = cardPicture(back);
  const draco = new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/');
  const gl = new GLTFLoader().setDRACOLoader(draco);
  const track = (k, p) => p.then(r => { pct[k] = 1; showLoad(); return r; });
  pct.glb = 0;
  const [gltf, d] = await Promise.all([
    track('glb', gl.loadAsync('shared/5/backpack.glb', e => { if (e.total) { pct.glb = e.loaded / e.total * .9; showLoad(); } })),
    track('json', fetch('shared/5/scene.json').then(r => r.json())),
  ]);
  data = d; HINGE = d.hinge[0];
  gltf.scene.traverse(o => { obj[o.name] = o; if (o.isMesh) { const g = groupOf(o.name); (byGroup[g] ||= []).push(o); o.visible = false; } });
  scene.add(gltf.scene);
  const put = async g => { if (g === 'notebook') { dots = await texLoader.loadAsync('shared/5/paper.webp'); dots.flipY = false; dots.colorSpace = THREE.SRGBColorSpace; dots.anisotropy = 4; } let t = await (early[g] || tex(g === 'ribbon' ? 'ribbon-plain' : g)); if (g === 'ribbon') { const plain = t; t = await ribbons(plain.image, projects); t.anisotropy = plain.anisotropy; } renderer.initTexture(t); applyGroup(g, t); wake(); };
  await Promise.all([track('a', put('backdrop')), track('b', put('card')), track('c', art.then(([img, light]) => { light.colorSpace = THREE.SRGBColorSpace; cardArt.front = img; cardArt.light = light; }))]);
  buildInteractives(); ready = true; resize(true); restore();
  await document.fonts.ready;
  document.body.classList.remove('loading'); startIntro(); fit();
  for (const g of ['bag', 'lid', 'ribbon', 'mat', 'desk', 'board', 'kit', 'notebook', 'props', 'cup', 'shoe', 'detail']) await put(g).catch(e => console.error('texture', g, e));
  startPhone().catch(e => console.error('phone', e)); startTablet();
  await Promise.all(['nbshadow', 'cupshadow', 'tabletshadow'].map(shadow)); wake(2);
}

function applyGroup(g, map) {
  const m = mats[g] = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  for (const o of byGroup[g] || []) {
    o.material = g === 'ribbon' ? m.clone() : m; if (g === 'ribbon') o.material.side = THREE.DoubleSide; o.visible = true; o.frustumCulled = !o.morphTargetInfluences;
    if (o.name === 'ID_Card_Window') addSheen(o);
    if (o.name.startsWith('NB_Leaf')) leaf(o, map);
    if (/^NB_(Tape|Photo|PhotoCard)$/.test(o.name)) o.visible = false; // the four photos are drawn on the page itself
    if (o.name === 'NB_Page_About') { o.material = m.clone(); prints.about.then(t => { o.material.map = t; o.material.needsUpdate = true; wake(); }); }
    if (/^NB_(Page_About|Marker)$/.test(o.name)) o.material.side = THREE.DoubleSide;
  }
}
// A notebook leaf is one sheet: blank paper on its front, the baked page on its back.
const prints = {}; // canvases for the two notebook pages
let dots; const sheets = [], paperTone = new THREE.Color('#dcd4c7');
function leaf(o, map) {
  const baked = map.clone(); baked.channel = 1; baked.needsUpdate = true;
  const paper = new THREE.MeshBasicMaterial({ map: dots, color: '#dcd4c7', side: THREE.FrontSide, toneMapped: false }); sheets.push(paper);
  const back = o.name === 'NB_Leaf_1' ? new THREE.MeshBasicMaterial({ map: baked, side: THREE.BackSide, toneMapped: false }) : new THREE.MeshBasicMaterial({ map: dots, color: '#dcd4c7', side: THREE.BackSide, toneMapped: false });
  if (o.name === 'NB_Leaf_1') prints.name.then(t => { back.map = t; back.needsUpdate = true; wake(); });
  o.material = paper; const b = new THREE.Mesh(o.geometry, back); b.morphTargetInfluences = o.morphTargetInfluences; b.morphTargetDictionary = o.morphTargetDictionary; b.frustumCulled = false; o.add(b);
}
// Baked shadows on the mat, multiplied over it. Notebook: red channel closed, green channel open. Mug and tablet: one look only.
const shades = {};
async function shadow(name) {
  const [t, r] = await Promise.all([texLoader.loadAsync(`shared/5/${name}.webp`), fetch(`shared/5/${name}.json`).then(r => r.json())]); t.colorSpace = THREE.NoColorSpace;
  const [x0, x1, y0, y1] = r, m = shades[name] = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), new THREE.ShaderMaterial({
    uniforms: { t: { value: t }, p: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform float p;varying vec2 v;void main(){vec3 s=texture2D(t,v).rgb;vec2 e=smoothstep(0.,.1,v)*smoothstep(0.,.1,1.-v);gl_FragColor=vec4(vec3(mix(1.,mix(s.r,s.g,p),e.x*e.y)),1.);}',
  }));
  m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, .003, -(y0 + y1) / 2); m.userData.x = m.position.x; scene.add(m);
}

/* ---------- interactive parts ---------- */
const spring = (x = 0, k = 70, c = 12) => ({ x, v: 0, to: x, k, c, step(dt) { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-this.k * (this.x - this.to) - this.c * this.v) * h; this.x += this.v * h; } if (Math.abs(this.v) + Math.abs(this.x - this.to) > .0006) wake(.1); else { this.x = this.to; this.v = 0; } return this.x; } });
const flip = spring(0, 62, 10.5), swing = spring(0, 40, 4), page = spring(0, 38, 11.5), strap = spring(0, 160, 24), camOpen = spring(0, 26, 10), dim = spring(0, 60, 15);
const rib = [0, 1, 2, 3].map(() => ({ lift: spring(0, 90, 11), out: spring(0, 70, 14), sway: spring(0, 60, 4.5) }));
const targets = [], angleTable = [];
let chosen = -1, hot = -1, pointed = -1, passed = -1, seek = 0, bookOpen = false, bookHover = false, inDiary = false, flipped = false, drag = null, base = [];

function hitBox(mesh, info, grow = .04) {
  mesh.geometry.computeBoundingBox(); const b = mesh.geometry.boundingBox, s = b.getSize(new THREE.Vector3()).addScalar(grow * 2);
  const m = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), new THREE.MeshBasicMaterial({ visible: false }));
  b.getCenter(m.position); m.userData = info; mesh.add(m); targets.push(m);
}
function buildInteractives() {
  hitBox(obj.ID_Card, { type: 'card' });
  for (let i = 0; i < 4; i++) { const r = obj[`Ribbon_Project${i + 1}`]; hitBox(r, { type: 'ribbon', i }, .05); base[i] = { p: r.position.clone(), q: r.quaternion.clone() }; }
  const row = new THREE.Box3(); for (let i = 1; i < 5; i++) row.expandByObject(obj[`Ribbon_Project${i}`]); row.getCenter(tops); tops.y = row.max.y + .015;
  hitBox(obj.NB_Front, { type: 'book' }, .01); hitBox(obj.NB_Back, { type: 'book' }, .01); hitBox(obj.NB_Leaf_1, { type: 'book' }, .005);
  hitBox(obj.Kit_Phone, { type: 'phone' }, 0); hitBox(obj.Kit_Tablet, { type: 'tablet' }, .02);
  hitBox(obj.Coffee_Cup, { type: 'mug' }); padX = obj.Kit_Tablet.position.x;
  // printed insert on the back of the holder, cut from the same outline as the front print
  const src = obj.ID_Card_Print, g = src.geometry.clone(), P = g.attributes.position, N = g.attributes.normal, n = new THREE.Vector3();
  for (let i = 0; i < N.count; i++) n.add(new THREE.Vector3().fromBufferAttribute(N, i)); n.normalize();
  const CP = obj.ID_Card.geometry.attributes.position, v = new THREE.Vector3(); let back = 1e9;
  for (let i = 0; i < CP.count; i++) back = Math.min(back, v.fromBufferAttribute(CP, i).dot(n));
  // the print's place in the baked texture is upright and square to the card, so stretched to 0..1 it lays a picture edge to edge
  const T = src.geometry.attributes.uv, box = new THREE.Box2().setFromPoints([...Array(T.count).keys()].map(i => new THREE.Vector2().fromBufferAttribute(T, i))), room = box.getSize(new THREE.Vector2()), shape = .8 / 1.075; // the print's width over its height
  const lay = (geo, turn) => { const uv = []; for (let i = 0; i < T.count; i++) { const x = (T.getX(i) - box.min.x) / room.x; uv.push(turn ? 1 - x : x, (T.getY(i) - box.min.y) / room.y); } geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); };
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); v.addScaledVector(n, back - .003 - v.dot(n)); P.setXYZ(i, v.x, v.y, v.z); }
  lay(g, false); // seen from behind, left and right change places
  if (cardArt.front) { const f = src.geometry.clone(); lay(f, true); src.geometry = f; src.material = cardFace(cardArt.front, shape, cardArt.light); }
  const insert = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false })); insert.visible = false; obj.ID_Card.add(insert);
  cardArt.back.then(async img => { // without a picture, the back is drawn from the name and links
    if (img) insert.material = cardFace(img, shape); else { insert.material.map = await cardBack(person, shape); insert.material.needsUpdate = true; }
    insert.visible = true; wake();
  });
  // the right-hand page is flat, so its layout comes straight from its position
  const pg = obj.NB_Page_About, pa = pg.geometry.attributes.position, pu = []; pg.geometry.computeBoundingBox(); const pb = pg.geometry.boundingBox;
  for (let i = 0; i < pa.count; i++) pu.push((pa.getX(i) - pb.min.x) / (pb.max.x - pb.min.x), (pb.max.y - pa.getY(i)) / (pb.max.y - pb.min.y));
  pg.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(pu, 2));
  prints.about = diaryPage(diary); prints.name = photoPage(diary);
  const F = data.rigs.NB_Front; for (let f = 306; f <= 334; f++) { const q = F.frames[f - F.start]; angleTable.push(2 * Math.atan2(Math.hypot(q[3], q[4], q[5]), Math.abs(q[6]))); }
}
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qx = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
function pose(name, frame) {
  const r = data.rigs[name], f = clamp(frame - r.start, 0, r.frames.length - 1), i = Math.floor(f), t = f - i, a = r.frames[i], b = r.frames[Math.min(i + 1, r.frames.length - 1)], o = obj[name];
  o.position.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
  o.quaternion.set(a[3], a[4], a[5], a[6]).slerp(qb.set(b[3], b[4], b[5], b[6]), t); return o;
}
function morph(name, frame) {
  const m = data.morph[name], f = clamp(frame - 299, 0, m.frames.length - 1), i = Math.floor(f), t = f - i, b = Math.min(i + 1, m.frames.length - 1), o = obj[name];
  m.names.forEach((k, j) => { const x = o.morphTargetDictionary?.[k]; if (x !== undefined) o.morphTargetInfluences[x] = lerp(m.frames[i][j], m.frames[b][j], t); });
}

/* ---------- actions, shared by the 3D objects and the buttons ---------- */
const at = () => sceneAt(calm ? stillAt(scrollY / unit) : scrollY / unit);
let going = ''; // section a click is scrolling to, so an opened project survives the trip
function goTo(name, where = STOP[name]?.at) { if (!ready) return document.body.classList.toggle('first', name === 'card'); /* restore() goes there once the scene is in */ going = name; scrollTo({ top: where * unit, behavior: calm ? 'instant' : 'smooth' }); }
function setFlip(on) { flipped = on; const n = Math.round(flip.to / Math.PI); if ((Math.abs(n) % 2 === 1) !== on) flip.to = (n + 1) * Math.PI; if (calm) flip.x = flip.to; wake(); }
// The address follows the visitor. Links and opened projects add a step for the Back button, scrolling does not.
const mark = (hash, step) => { if (hash === '#end' && padWanted) return; if (location.hash !== hash) history[step ? 'pushState' : 'replaceState'](null, '', hash); };
let stepped = false; // the open project has its own step, with the list one step behind it
function choose(i, focus, leaving) {
  const was = chosen, list = $('.work-list'), open = $('.work-open'); if (i < 0 && !focus && open.contains(document.activeElement)) focus = was + 1;
  if (i >= 0 && list.contains(document.activeElement)) focus = true; // the list is about to be hidden: never leave the keyboard on a hidden button
  chosen = i; list.hidden = i >= 0; open.hidden = i < 0; document.body.classList.toggle('project-open', i >= 0); dim.to = i >= 0 ? 1 : 0; pointed = -1; light(); wake();
  if (i < 0) {
    if (focus && !leaving) $$('#projects button')[focus - 1]?.focus({ preventScroll: true });
    if (location.hash.startsWith('#project')) { if (stepped && !leaving) history.back(); else mark('#work'); }
    stepped = false; return fit();
  }
  fillProject(open, projects[i], i); const hash = `#project-${i + 1}`;
  if (was < 0) { stepped = at() === 'work' && location.hash === '#work'; mark(hash, true); } else mark(hash);
  if (focus) open.focus({ preventScroll: true });
  if (at() !== 'work') { seek = stepAt(i); goTo('work', seek); } else if (stepOf(scrollY / unit) !== i) { scrollTo(0, stepAt(i) * unit); if (sceneAt(u) === 'work' && !calm) { u = stepAt(i); lastScroll = scrollY; } else seek = stepAt(i); } // the picture stands still here, so this only moves the highlight along
  fit();
}
function fillProject(open, p, i) {
  $('.num', open).textContent = `0${i + 1}`; $('.name', open).textContent = p.name; $('.status', open).textContent = p.status; $('.head', open).textContent = p.head;
  $('.nda', open).hidden = !p.nda; $('.nda b', open).textContent = p.nda || '';
  const pts = p.points.map((t, j) => el('p', t, j ? 'sub' : 'point')), body = p.body.split('\n\n').filter(Boolean).map(t => el('p', t));
  $('.body', open).replaceChildren(...pts, ...body); $('.scroll', open).scrollTop = 0; $('.tags', open).replaceChildren(...p.tags.map(t => el('li', t, 'pill')));
  const a = $('.link', open), ok = /^(https?:|\/|[\w/-]+\.html)/.test(p.url); a.hidden = !ok; if (ok) a.href = p.url; const s = $('.soon', open); s.textContent = p.soon; s.hidden = !p.soon; $('.acts', open).hidden = !ok && !p.soon;
}
function setBook(on) {
  bookOpen = on; document.body.classList.toggle('book-open', on); $('#book').textContent = `${press} the diary to ${on ? 'close' : 'open'} it`; $('#about-text').hidden = !on; fit(); wake(2);
}

/* ---------- pointer ---------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), look = { x: 0, y: 0, tx: 0, ty: 0 };
const press = matchMedia('(hover:none)').matches ? 'Tap' : 'Click';
$('#hint').textContent = `${press} a ribbon to view the project`;
function pick(e) { ptr.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(ptr, camera); const h = ray.intersectObjects(targets.filter(t => t.parent.visible), false)[0]; if (h?.object.userData.type === 'card' && !['card', 'end'].includes(at())) return null; /* the card only answers in its own section */ return h ? { ...h.object.userData, point: h.point } : null; }
let HINGE = 0; const deck = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.25);
const deskX = e => { ptr.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(ptr, camera); return ray.ray.intersectPlane(deck, v1) ? v1.x : HINGE; };
const pageFor = angle => { if (angle > 3.05) return 1; let i = angleTable.findIndex(a => a >= angle); if (i <= 0) return 0; const t = (angle - angleTable[i - 1]) / (angleTable[i] - angleTable[i - 1] || 1); return (i - 1 + t) / 36; };

// Browsers repeat the last mouse position when the page changes under it. Only a real movement may take the highlight from scrolling.
const mouse = { x: -1, y: -1 }, moved = e => e.clientX !== mouse.x || e.clientY !== mouse.y;
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('pointerdown', e => {
  if (!ready || e.button) return; const h = pick(e); drag = { h, x0: e.clientX, y0: e.clientY, x: e.clientX, t: e.timeStamp, vx: 0, moved: false, from: flip.x, wasOpen: bookOpen };
  if (!h) return; if (h.type === 'book') drag.R = Math.max(.55, Math.abs(deskX(e) - HINGE)); if (h.type === 'card' || h.type === 'book') canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (!ready) return; look.tx = e.clientX / W * 2 - 1; look.ty = e.clientY / H * 2 - 1; wake(1);
  if (drag) {
    const dx = e.clientX - drag.x0; if (!drag.moved && Math.hypot(dx, e.clientY - drag.y0) > 6) drag.moved = true;
    const dt = Math.max(1, e.timeStamp - drag.t); drag.vx = lerp(drag.vx, (e.clientX - drag.x) / dt, .5); drag.x = e.clientX; drag.t = e.timeStamp;
    if (!drag.moved || !drag.h) return;
    if (drag.h.type === 'card' && (drag.spin !== undefined || at() === 'card')) { drag.spin = drag.from + dx / (Math.min(W, H) * .24); canvas.style.cursor = 'grabbing'; }
    if (drag.h.type === 'book' && at() === 'about') { drag.page = pageFor(Math.acos(clamp((deskX(e) - HINGE) / drag.R, -1, 1))); canvas.style.cursor = 'grabbing'; }
    return;
  }
  if (e.pointerType === 'touch') return; const h = pick(e); if (moved(e)) setHot(h?.type === 'ribbon' ? h.i : -1); bookHover = h?.type === 'book' && at() === 'about' && !bookOpen;
  canvas.style.cursor = h ? ((h.type === 'card' && at() !== 'end') || (h.type === 'book' && at() === 'about') ? 'grab' : 'pointer') : '';
});
function release(e, cancelled) {
  const d = drag; drag = null; canvas.style.cursor = ''; if (!d || !ready) return; wake(2);
  if (d.spin !== undefined) { const vx = cancelled ? 0 : clamp(d.vx, -1.6, 1.6), n = Math.round((d.spin + vx * 1.2) / Math.PI); flip.x = d.spin; flip.v = vx * 5; flip.to = n * Math.PI; flipped = Math.abs(n) % 2 === 1; return; }
  if (d.page !== undefined) { const throwing = Math.abs(d.vx) > .5; return setBook(throwing ? d.vx < 0 : d.wasOpen ? d.page > .5 : d.page > .28); }
  if (d.moved || cancelled) return;
  if (!d.h) { if (chosen >= 0) choose(-1); return; }
  const here = at(), { type, i } = d.h;
  if (type === 'ribbon') choose(chosen === i && here === 'work' ? -1 : i);
  if (type === 'card') here === 'end' ? goTo('card') : setFlip(!flipped);
  if (type === 'book') inDiary ? setBook(!bookOpen) : goTo('about');
  if (type === 'mug') goTo('contact');
  if (type === 'phone') tunes?.toggle();
  if (type === 'tablet') here === 'end' ? pad?.open() : goTo('end');
}
canvas.addEventListener('pointerup', e => release(e, false)); canvas.addEventListener('pointercancel', e => release(e, true));
canvas.addEventListener('pointerleave', () => { if (!drag) { setHot(-1); bookHover = false; } });
// One project is lit at a time: the one being pointed at, or else the one scrolling has reached.
function setHot(i) { pointed = i; light(); }
function light() { const i = pointed >= 0 ? pointed : chosen >= 0 ? -1 : passed; if (hot === i) return; hot = i; $$('#projects button').forEach((b, j) => b.classList.toggle('hot', j === i)); if (i >= 0 && !calm) rib[i].sway.v += 1.1; wake(); }

/* ---------- the phone and the tablet ---------- */
// Corners of the two screens in the Blender file: top left, top right, bottom right, bottom left. x, height, depth.
const SCREEN = {
  phone: { on: 'Kit_Phone', edge: .022, at: [[-.5404, 1.203, .9624], [-.0229, 1.203, 1.1011], [-.0908, .0663, 1.3546], [-.6083, .0663, 1.2159]] },
  tablet: { on: 'Kit_Tablet', edge: .004, at: [[-4.3482, 1.4327, -3.2935], [-2.292, 1.4327, -3.6192], [-2.2356, .0886, -3.2635], [-4.2919, .0886, -2.9378]] },
};
// the measured points sit just inside the rounded corners; this gives the full rectangle, in the space of the object that carries it
function corners({ on, edge, at }) {
  const p = at.map(a => new THREE.Vector3(...a)), g = edge / (1 - 2 * edge), r = p[1].clone().sub(p[0]).multiplyScalar(g), d = p[3].clone().sub(p[0]).multiplyScalar(g), o = obj[on], x = o.position.x; if (on === 'Kit_Tablet') o.position.x = padX;
  o.updateWorldMatrix(true, false); const back = o.matrixWorld.clone().invert(); o.position.x = x;
  return [p[0].sub(r).sub(d), p[1].add(r).sub(d), p[2].add(r).add(d), p[3].sub(r).add(d)].map(v => v.applyMatrix4(back));
}
let tunes = null, pad = null, padAt = null, padWanted = location.hash === '#playground';
async function startPhone() {
  const tune = $('#tune'); tunes = await musicPlayer(music.file, on => { wake(.1); tune.classList.toggle('on', on); if (on) tune.classList.add('met'); tune.setAttribute('aria-label', on ? 'Pause the music' : 'Play music'); }); tune.onclick = () => tunes.toggle(); tune.hidden = false;
  const c = corners(SCREEN.phone), g = new THREE.BufferGeometry(), n = c[3].clone().sub(c[0]).cross(c[1].clone().sub(c[0])).normalize().multiplyScalar(.0012); c.forEach(v => v.add(n));
  g.setAttribute('position', new THREE.Float32BufferAttribute(c.flatMap(v => v.toArray()), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 3, 2, 0, 2, 1]);
  mats.player = new THREE.MeshBasicMaterial({ map: tunes.map, transparent: true, toneMapped: false }); obj.Kit_Phone.add(new THREE.Mesh(g, mats.player)); wake();
}
function startTablet() {
  if (!pads.components?.length) return; padAt = corners(SCREEN.tablet);
  const rest = $$('.bar, main, .skip'); let kept = 0;
  pad = playground(pads, {
    before: canvas,
    onOpen() { kept = scrollY; rest.forEach(e => e.inert = true); document.body.classList.add('playing'); mark('#playground', !padWanted); padStep = !padWanted; padWanted = false; },
    onClose() { rest.forEach(e => e.inert = false); document.body.classList.remove('playing'); if (location.hash === '#playground') { if (padStep) history.back(); else mark('#end'); } wake(1); },
  });
  addEventListener('scroll', () => { if (pad.isOpen && Math.abs(scrollY - kept) > 1) scrollTo(0, kept); });
}
let padStep = false; const pads4 = [];
// keeps the playground on the glass of the 3D tablet, which moves a little with the mouse
function placePad(f, here) {
  if (!pad) return; const o = obj.Kit_Tablet, w = canvas.clientWidth, h = canvas.clientHeight, still = here === 'end' && f >= 556; if (!still && !pad.isOpen) return pad.place(pads4.length ? pads4 : [[0, 0], [1, 0], [1, 1], [0, 1]], false);
  o.updateMatrixWorld(); padAt.forEach((p, i) => { v1.copy(p).applyMatrix4(o.matrixWorld).project(camera); pads4[i] = [(v1.x + 1) / 2 * w, (1 - v1.y) / 2 * h]; }); pad.place(pads4.map(p => [...p]), true);
  if (padWanted) pad.open();
}

/* ---------- buttons and links (the words themselves are filled in by copy.js) ---------- */
projects.forEach((p, i) => { const li = el('li'), b = el('button'); b.append(el('span', `0${i + 1}`, 'num'), el('b', p.name), el('span', p.status, 'status')); b.onclick = () => choose(i, true); b.onpointerenter = e => moved(e) && setHot(i); b.onfocus = () => setHot(i); b.onpointerleave = b.onblur = () => setHot(-1); li.append(b); $('#projects').append(li); });
$('.work-open .scroll').addEventListener('scroll', more, { passive: true });
$('#book').onclick = () => setBook(!bookOpen);
$('.work-open .close').onclick = () => choose(-1, chosen + 1);
$$('[data-step]').forEach(b => b.onclick = () => choose((chosen + +b.dataset.step + 4) % 4));
$$('[data-go]').forEach(a => a.onclick = e => { e.preventDefault(); const to = a.dataset.go; if (e.detail === 0) arrive = to; if (chosen >= 0) choose(-1, 0, true); mark(`#${to}`, true); goTo(to); if (at() === to && arrive === to) land(); });
let arrive = ''; // section a keyboard user asked for: focus moves there with the picture
function land() { arrive = ''; $('.scene.on')?.focus({ preventScroll: true }); }
$$('.scene').forEach(s => s.tabIndex = -1);
function menu(on) { document.body.classList.toggle('menu-open', on); $('.menu').setAttribute('aria-expanded', on); }
$('.menu').onclick = () => menu(!document.body.classList.contains('menu-open')); canvas.addEventListener('pointerdown', () => menu(false));
$$('.nav a').forEach(a => a.addEventListener('click', () => menu(false)));
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (document.body.classList.contains('menu-open')) { menu(false); return $('.menu').focus(); } if (chosen >= 0) choose(-1, chosen + 1); else if (bookOpen) setBook(false); });
// Puts the page where its address says: on arrival at once, on Back and Forward with the usual move.
function restore(moving) {
  const h = location.hash.slice(1), m = h.match(/^project-([1-4])$/), to = m ? 'work' : h === 'playground' ? 'end' : STOP[h] ? h : moving ? 'card' : ''; if (moving && pad) h === 'playground' ? padWanted = !pad.isOpen : pad.close();
  if (!m && chosen >= 0) choose(-1, 0, false);
  if (to && !moving) scrollTo(0, STOP[to].at * unit); else if (to && at() !== to) goTo(to);
  if (m && chosen !== +m[1] - 1) { choose(+m[1] - 1); stepped = false; }
}

/* ---------- frame loop ---------- */
history.scrollRestoration = 'manual'; // restore() does this from the address
let u = 0, intro = 110, last = 0, prevScene = null, lastScroll = 0;
function startIntro() { u = scrollY / unit; if (u < .3 && !calm) intro = 6; lastScroll = scrollY; requestAnimationFrame(t => { last = t; tick(t); }); }
function camPose(f, out) {
  const P = data.camera, x = clamp(f - 1, 0, P.length - 1), i = Math.floor(x), t = x - i, a = P[i], b = P[Math.min(i + 1, P.length - 1)];
  out.p.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)); out.q.set(a[3], a[4], a[5], a[6]).slerp(qb.set(b[3], b[4], b[5], b[6]), t); out.foc = lerp(a[7], b[7], t); out.sx = lerp(a[8], b[8], t); return out;
}
const A = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, B = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, one = new THREE.Vector3(1, 1, 1);
const tall = f => { let i = TALL.findIndex(k => k[0] >= f); if (i <= 0) i = 1; const a = TALL[i - 1], b = TALL[i], t = clamp((f - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map(k => lerp(a[k], b[k], t)); };

function update(dt) {
  // with reduced motion there is no travelling shot: each section is a still picture, and scrolling fades from one to the next
  const target = calm ? stillAt(scrollY / unit) : scrollY / unit; if (calm && target !== u) canvas.animate([{ opacity: 0 }, { opacity: 1 }], 260);
  u = calm ? target : damp(u, target, 7, dt); if (Math.abs(u - target) > .0004) wake(.2); else u = target;
  const vel = calm ? 0 : (scrollY - lastScroll) / unit; lastScroll = scrollY;
  const f = frameAt(u), here = sceneAt(u);
  if (here !== prevScene) enter(here);
  const pos = calm ? scrollY / unit : u, reached = here === 'work' ? stepOf(pos) : -1; if (seek && Math.abs(pos - seek) < .05) seek = 0;
  if (reached !== passed) { passed = reached; pointed = -1; if (chosen >= 0 && reached >= 0 && reached !== chosen && !seek) { choose(-1, 0, true); mark('#work'); } light(); }
  const open = u >= DIARY[0] && u <= DIARY[1]; if (open !== inDiary) { inDiary = open; if (!open) { if (bookOpen) setBook(false); } else if (!going || going === 'about') setBook(true); }
  if (going === here) going = '';
  if (here !== 'work' && chosen >= 0 && going !== 'work' && sceneAt(target) !== 'work') choose(-1, 0, true);

  // ID card
  if (intro < 110) { intro = Math.min(110, intro + dt * 24 * (u > .15 ? 4 : 1)); wake(.2); }
  const rf = Math.max(f, 1) <= 110 ? intro : Math.max(f, intro);
  pose('ID_Rig', rf); const card = pose('ID_Card', rf);
  const spin = drag?.spin !== undefined ? drag.spin : flip.step(dt); if (drag?.spin !== undefined) { flip.x = drag.spin; wake(.2); }
  swing.v += clamp(vel, -.1, .1) * 1.2; swing.step(dt); obj.ID_Rig.quaternion.multiply(qx.setFromAxisAngle(Z, clamp(swing.x, -.12, .12)));
  v1.copy(Z).applyQuaternion(card.quaternion); card.position.addScaledVector(v1, Math.abs(Math.sin(spin)) * .42 * smoothstep(rf, 118, 150));
  card.quaternion.multiply(qx.setFromAxisAngle(Y, spin));

  // ribbons
  rib.forEach((r, i) => {
    const o = obj[`Ribbon_Project${i + 1}`], on = chosen === i; r.lift.to = on ? .34 : hot === i ? .2 : 0; r.out.to = on ? .34 : 0;
    r.sway.v += clamp(vel, -.1, .1) * (1.6 + i * .3); r.lift.step(dt); r.out.step(dt); r.sway.step(dt);
    o.position.copy(base[i].p); o.position.z += r.out.x; o.position.y += r.out.x * .15;
    o.quaternion.copy(base[i].q).multiply(qx.setFromAxisAngle(X, -Math.max(0, r.lift.x))).multiply(qx.setFromAxisAngle(Z, clamp(r.sway.x, -.16, .16)));
  });
  const dk = dim.step(dt), full = 1 - dk * .7; for (const g in mats) if (g !== 'ribbon') mats[g].color.setScalar(full);
  rib.forEach((r, i) => obj[`Ribbon_Project${i + 1}`].material.color?.setScalar(lerp(1, .26, dk * (1 - clamp(r.out.x / .34, 0, 1)))));

  // notebook: strap slides off first, then cover and leaves follow one progress value
  const pulling = drag?.page !== undefined; page.to = pulling ? drag.page : bookOpen ? 1 : bookHover ? .055 : 0;
  strap.to = page.to > 0 || page.x > .04 ? 1 : 0; strap.step(dt); page.k = pulling ? 260 : 38; page.c = pulling ? 30 : 11.5; if (calm) { page.x = page.to; strap.x = strap.to; }
  if (strap.x > .75 || page.x > 0) page.step(dt); const pg = clamp(page.x, 0, 1), bf = 306 + pg * 36;
  pose('NB_Elastic', 299 + clamp(strap.x, 0, 1) * 9); for (const n of ['NB_Front', 'NB_Spine', 'NB_Leaf_1', 'NB_Leaf_2', 'NB_Leaf_3']) pose(n, bf); for (const n in data.morph) morph(n, bf);
  if (shades.nbshadow) shades.nbshadow.material.uniforms.p.value = smoothstep(pg, .3, .8);
  // the mug stands between the camera and the bag until the notebook shot, as in the Blender file
  const mug = f >= 297 && !!mats.cup; obj.Coffee_Cup.visible = obj.Coaster.visible = mug; if (shades.cupshadow) shades.cupshadow.visible = mug;
  // the tablet waits on the left, out of the way of the words, and moves in beside the bag while the camera pulls back at the end
  const aside = lerp(-2.95, 0, smoothstep(f, 496, 556)); obj.Kit_Tablet.position.x = padX + aside; if (shades.tabletshadow) { shades.tabletshadow.position.x = shades.tabletshadow.userData.x + aside; shades.tabletshadow.visible = !!mats.kit; }
  for (const m of sheets) m.color.copy(paperTone).multiplyScalar(1 - .3 * Math.sin(Math.PI * clamp(pg * 1.15, 0, 1))); // pages dim as they stand up
  if (!pulling) camOpen.to = bookOpen ? 1 : 0; if (calm) camOpen.x = camOpen.to; camOpen.step(dt);

  // camera
  camPose(f, A); let cf = f; const co = smoothstep(camOpen.x, 0, 1) * smoothstep(f, 288, 300) * (1 - smoothstep(f, 430, 445));
  if (co > 0) { camPose(345, B); A.p.lerp(B.p, co); A.q.slerp(B.q, co); cf = lerp(f, 345, co); }
  const desk = smoothstep(f, 270, 300) * (1 - smoothstep(f, 430, 450));
  look.x = damp(look.x, drag ? look.x : look.tx, 3, dt); look.y = damp(look.y, drag ? look.y : look.ty, 3, dt);
  const amp = calm ? 0 : clamp(A.p.distanceTo(v2.set(0, 1.5, 1)) * .012, .03, .16) * (here === 'about' ? .35 : 1);
  v1.set(look.x * amp, -look.y * amp * .6, -dk * .45).applyQuaternion(A.q); A.p.add(v1);
  camera.matrixWorld.compose(A.p, A.q, one); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); camera.matrix.copy(camera.matrixWorld);
  const asp = W / H; let k = Math.max(1, asp / (16 / 9)), sx = A.sx + .024 * (1 - smoothstep(f, 118, 156)), sy = 0; if (asp <= 1) [k, sx, sy] = tall(cf); else { k *= 1 + desk * lerp(.1, .24, co); sy = desk * lerp(.075, -.035, co) * k / asp; } // room for the words above the diary
  sy += headroom / H * k / asp; // keep the subject centred in the space below the header
  const near = .25, l = near * (sx - .5 * k) / A.foc, r = near * (sx + .5 * k) / A.foc, h = near * .5 * k / asp / A.foc, c = near * sy / A.foc;
  camera.projectionMatrix.makePerspective(l, r, c + h, c - h, near, 140); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  placePad(f, here);
  if (here === 'work') { v1.copy(tops).project(camera); hint.style.translate = `${((v1.x + 1) / 2 * W).toFixed(1)}px ${Math.max((1 - v1.y) / 2 * H, headroom * 2 + 24).toFixed(1)}px`; } // the line above the ribbons moves with the bag
}
const hint = $('#hint'), tops = new THREE.Vector3();
const met = {};
function enter(name) {
  const lost = document.activeElement?.closest?.('.scene'); prevScene = name; document.body.dataset.at = name; $$('.scene').forEach(s => { const on = s.dataset.scene === name; s.classList.toggle('on', on); s.inert = !on; });
  if (lost && name && lost.dataset.scene !== name) $('.scene.on').focus({ preventScroll: true }); // keep keyboard users in the panel on screen
  $$('.nav a').forEach(a => a.dataset.go === name ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  $('.scene.on')?.scrollTo(0, 0); fit(); if (name && arrive === name) land();
  if (name && chosen < 0 && (!going || going === name) && (location.hash || name !== 'card')) mark(`#${name}`);
  if (met[name] || calm) return; met[name] = true;
  if (name === 'work') rib.forEach((r, i) => setTimeout(() => { r.lift.v += 2.1; r.sway.v += .7; wake(2); }, 350 + i * 110));
  if (name === 'card') setTimeout(() => { if (!drag && !flipped && at() === 'card') { flip.v += 5.5; wake(2); } }, 5200); // a small turn of the card, to show that it can be turned
}
function tick(t) {
  const dt = Math.min(.05, (t - last) / 1000 || .016); const before = last; last = t; requestAnimationFrame(tick);
  if (scrollY !== lastScroll) wake(1); if (before > awake) return; // judged on the frame before, so a slow frame cannot stop a movement halfway
  update(dt); renderer.render(scene, camera);
}
for (const n of ['wheel', 'touchmove']) addEventListener(n, () => { going = ''; seek = 0; }, { passive: true });
addEventListener('hashchange', () => ready && restore(true)); document.fonts.addEventListener?.('loadingdone', () => fit()); addEventListener('resize', () => resize()); addEventListener('scroll', () => wake(1), { passive: true });
if (new URLSearchParams(location.search).has('debug')) document.head.append(el('style', '*{transition:none!important}')), window.bag = { step(s = 1) { for (let i = 0; i < s * 60; i++) update(1 / 60); renderer.render(scene, camera); }, get info() { return { u, scene: sceneAt(u), flipped, flip: flip.x, bookOpen, page: page.x, chosen, hot, passed, intro, stepped, going, tris: renderer.info.render.triangles, calls: renderer.info.render.calls }; }, screen(name) { const b = new THREE.Box3().setFromObject(obj[name]).getCenter(new THREE.Vector3()).project(camera); return [(b.x + 1) / 2 * W, (1 - b.y) / 2 * H]; }, obj, get pad() { return pad; }, get tunes() { return tunes; } };
showLoad(); load().catch(e => { console.error(e); plain('The 3D scene could not load. Refresh to try again, or go straight to the work:'); });
