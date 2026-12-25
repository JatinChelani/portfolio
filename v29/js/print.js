import * as THREE from 'three';

// Everything printed on the 3D objects that the site draws itself, so it always matches content.json.
const ACC = '#c24a10', INK = '#1b1a12', SOFT = '#4b4a42';
const fonts = () => Promise.all(['400 60px "Instrument Serif"', 'italic 400 60px "Instrument Serif"', '400 40px Inter', '600 40px Inter', '500 60px "Clash Display"', '600 60px "Clash Display"', '700 60px "Clash Display"', '400 40px "Nanum Brush Script"'].map(f => document.fonts.load(f))).catch(() => {});
const sheet = (W, H) => { const c = Object.assign(document.createElement('canvas'), { width: W, height: H }); return [c, c.getContext('2d')]; };
const texture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t; };
// a picture named in content.json, or null if it is missing, so one wrong file name never stops the page
const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const drawing = async src => { const r = await fetch(src); if (!r.ok) throw r.status; return image(URL.createObjectURL(new Blob([await r.text()], { type: 'image/svg+xml' }))); }; // works even where the server does not label SVG files
const picture = (file, what) => file ? (/\.svg$/i.test(file) ? drawing : image)(`content/${file}`).catch(() => { console.warn(`${what}: content/${file} could not be loaded, so it is left out`); return null; }) : Promise.resolve(null);
const lerp = (a, b, t) => Math.round(a + (b - a) * Math.min(1, Math.max(0, t)));

// spine: which side the notebook's fold is on
function paper(W, H, spine) {
  const [c, x] = sheet(W, H); x.fillStyle = '#e2d9cd'; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(60,50,35,.2)'; const s = W / 26; for (let i = s / 2; i < W; i += s) for (let j = s / 2; j < H; j += s) { x.beginPath(); x.arc(i, j, 2.4, 0, 7); x.fill(); }
  const g = x.createLinearGradient(spine === 'left' ? 0 : W, 0, spine === 'left' ? W : 0, 0); g.addColorStop(0, 'rgba(50,30,10,.42)'); g.addColorStop(.07, 'rgba(50,30,10,.13)'); g.addColorStop(.28, 'rgba(50,30,10,0)'); g.addColorStop(1, 'rgba(255,250,240,.1)');
  return [c, x, () => { x.fillStyle = g; x.fillRect(0, 0, W, H); }];
}
const HAND = '#a83c0c';
// Right page: printed prompts with the blanks filled in by hand, then experience.
export async function diaryPage(d) {
  const [icons] = await Promise.all([Promise.all(d.blanks.map(([, , f]) => picture(f, 'Diary icon'))), fonts()]);
  const W = 1400, H = 2012, [c, x, shade] = paper(W, H, 'left'), L = 150, R = W - 104;
  x.fillStyle = ACC; x.font = 'italic 400 160px "Instrument Serif"'; x.letterSpacing = '-5px'; x.fillText(d.title, L - 4, 250); x.letterSpacing = '0px'; let y = 398;
  for (const [i, [ask, answer]] of d.blanks.entries()) {
    x.fillStyle = INK; x.font = '400 60px Inter'; x.letterSpacing = '-1px'; x.fillText(ask, L, y); const from = L + x.measureText(ask).width + 26, to = R - 150; x.letterSpacing = '0px';
    x.strokeStyle = 'rgba(27,26,18,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(from, y + 14); x.lineTo(to, y + 11); x.stroke();
    x.save(); x.translate(from + 26, y + 2); x.rotate(-.018); x.fillStyle = HAND; x.font = '400 104px "Nanum Brush Script"'; x.fillText(answer, 0, 0); x.restore();
    const p = icons[i]; if (p) { const r = p.width / p.height || 1, w = 104 * Math.min(1, r), h = w / r; x.drawImage(p, R - 52 - w / 2, y - 22 - h / 2, w, h); } y += 136; // any shape, fitted into a square
  }
  y += 62; x.fillStyle = ACC; x.font = 'italic 400 92px "Instrument Serif"'; x.letterSpacing = '-2px'; x.fillText(d.jobsTitle, L - 2, y); x.letterSpacing = '0px'; y += 92;
  for (const j of d.jobs) {
    x.fillStyle = INK; x.font = '600 56px Inter'; x.fillText(j.at, L, y); x.fillStyle = SOFT; x.font = '400 46px Inter'; x.fillText(j.role, L, y + 58); x.textAlign = 'right'; x.fillStyle = INK; x.fillText(j.when, R, y); x.textAlign = 'left';
    x.fillStyle = 'rgba(27,26,18,.2)'; x.fillRect(L, y + 88, R - L, 2.5); y += 156;
  }
  shade(); return texture(c);
}
// Left page: four prints taped down. It is the back of a sheet, so the texture runs the other way.
export async function photoPage(d) {
  const [pics] = await Promise.all([Promise.all(d.photos.slice(0, 4).map(([f]) => picture(f, 'Diary photo'))), fonts()]), W = 1400, H = 2012, [c, x, shade] = paper(W, H, 'right');
  const spots = [[372, 512, 500, -.05], [948, 412, 580, .035], [968, 1130, 500, .045], [392, 1330, 500, -.03]]; // centre, photo width, turn
  for (const i of [1, 0, 2, 3]) {
    const p = pics[i]; if (!p) continue;
    const [cx, cy, w, turn] = spots[i], shape = Math.min(1.3, Math.max(.6, p.height / p.width)), h = w * shape, pw = Math.min(p.width, p.height / shape), ph = pw * shape, m = 26, // very tall or wide photos are trimmed from the centre
      foot = 96, X0 = -w / 2 - m, Y0 = -(h + m + foot) / 2;
    x.save(); x.translate(cx, cy); x.rotate(turn); x.shadowColor = 'rgba(40,25,10,.42)'; x.shadowBlur = 30; x.shadowOffsetX = 8; x.shadowOffsetY = 14; x.fillStyle = '#f3eee4'; x.fillRect(X0, Y0, w + 2 * m, h + m + foot); x.shadowColor = 'transparent';
    x.drawImage(p, (p.width - pw) / 2, (p.height - ph) / 2, pw, ph, -w / 2, Y0 + m, w, h); x.fillStyle = 'rgba(255,226,190,.07)'; x.fillRect(-w / 2, Y0 + m, w, h);
    x.fillStyle = INK; x.font = '400 66px "Nanum Brush Script"'; x.textAlign = 'center'; x.fillText(d.photos[i][1] || '', 0, Y0 + m + h + 64);
    x.translate(i % 2 ? 40 : -30, Y0 + 4); x.rotate(i % 2 ? -.06 : .05); x.fillStyle = 'rgba(214,190,146,.72)'; x.fillRect(-92, -30, 184, 60); x.restore();
  }
  shade(); const t = texture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; return t;
}

// The ID card's two pictures, named in content.json. They are ordinary artwork, so the shader gives them the scene's light:
// the same tone curve and shading Blender baked into the original print (cardlight.webp), measured by comparing the two.
export const cardPicture = file => picture(file, 'ID card');
export function cardFace(img, aspect, light) {
  // fills the card from the centre and trims whatever does not fit, so a picture of another shape is never stretched
  const w = Math.min(img.width, img.height * aspect), h = w / aspect, H = Math.round(Math.min(h, 2048)), [c, x] = sheet(Math.round(H * aspect), H);
  x.fillStyle = '#f4f2ed'; x.fillRect(0, 0, c.width, H); x.imageSmoothingQuality = 'high'; x.drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, 0, 0, c.width, H);
  const map = texture(c); map.flipY = true;
  const m = new THREE.MeshBasicMaterial({ map, side: light ? THREE.FrontSide : THREE.DoubleSide, toneMapped: false });
  m.onBeforeCompile = s => {
    if (light) s.uniforms.cardLight = { value: light };
    s.fragmentShader = (light ? 'uniform sampler2D cardLight;\n' : '') + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 art = max(diffuseColor.rgb, vec3(1e-5));
      #define TONE(g, q, mix) max(dot(pow(art, vec3(g)) * (1. + q) / (pow(art, vec3(g)) + q), mix), 0.)
      diffuseColor.rgb = vec3(TONE(1.2, .53777, vec3(.7623, .1688, .0689)), TONE(1.1, 1.19444, vec3(-.1239, 1.1292, -.0054)), TONE(1.25, 1.19444, vec3(-.0147, -.0418, 1.0564))) * ${light ? 'texture2D(cardLight, vMapUv).rgb' : 'vec3(.626, .5948, .5211)'};`);
  };
  m.customProgramCacheKey = () => `card-${light ? 'front' : 'back'}`;
  return m;
}
// The back drawn from the name and links, for when no picture is given.
export async function cardBack(person, aspect) {
  await fonts(); const H = 1400, W = Math.round(H * aspect), [c, x] = sheet(W, H);
  x.fillStyle = '#cbc4b5'; x.fillRect(0, 0, W, H);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, px = 26; // the pixel smear from the front print
  for (let i = 0; i < W / px; i++) for (let j = 0; j < 22; j++) { const d = j / 22 + Math.sin(i * .33) * .12; if (rnd() > d * 1.5 + .12) { x.fillStyle = `rgba(${lerp(176, 96, d)},${lerp(74, 34, d)},${lerp(32, 14, d)},${1 - d * .75})`; x.fillRect(i * px, j * px, px + 1, px + 1); } }
  const L = 66, fit = (text, font, size) => { do x.font = font.replace('#', size--); while (x.measureText(text).width > W - 2 * L && size > 18); };
  x.save(); x.translate(L, 806); x.rotate(-.07); x.fillStyle = '#a83c0c'; x.font = '400 62px "Nanum Brush Script"'; x.letterSpacing = '3px'; x.fillText('THANKS FOR BEING HERE :)', 0, 0); x.restore(); x.letterSpacing = '0px';
  x.fillStyle = INK; x.font = '400 158px "Instrument Serif"'; x.letterSpacing = '-3px'; x.fillText("Let's connect", L - 4, 960); x.letterSpacing = '0px';
  const big = person.email || person.linkedin.replace(/^.*linkedin\.com\//, '').replace(/\/$/, ''); x.fillStyle = '#b8430d'; fit(big, '500 #px "Clash Display"', 84); x.fillText(big, L, 1068);
  x.fillStyle = INK; x.font = '400 40px Inter'; x.fillText(`${person.role}. ${person.based}`, L, H - 78);
  const t = texture(c); t.flipY = true; return t;
}

// The ribbons were baked as plain cloth with grey patches (blender/11_ribbon_blank.py). The names and logos from content.json
// are printed onto that texture here, so they pick up its weave, folds and shadows.
// Each ribbon: where its cloth starts across the texture, then the corner of its patch, as shares of the texture's width.
const RIBBON = [[1.0417, 1.0114, 4.5217], [2.06951, 2.019, 4.5217], [3.09731, 3.68362, 4.52905], [.0139, .0038, 4.5217]], INKED = [44, 39, 32];
const unlit = Array.from({ length: 256 }, (_, i) => (i /= 255) <= .04045 ? i / 12.92 : ((i + .055) / 1.055) ** 2.4), lit = Uint8Array.from({ length: 4097 }, (_, i) => 255 * ((i /= 4096) <= .0031308 ? i * 12.92 : 1.055 * i ** (1 / 2.4) - .055) + .5);
// How thread shows a flat colour in the scene's light, from Blender (blender/13_thread_colours.py): a 17 x 17 x 17 table.
async function threads() {
  const [c, x] = sheet(289, 17); x.drawImage(await image('../shared/4/thread.png'), 0, 0); const d = x.getImageData(0, 0, 289, 17).data, table = Float32Array.from({ length: 289 * 17 * 3 }, (_, i) => unlit[d[(i / 3 | 0) * 4 + i % 3]]);
  return (r, g, b, k) => { // blends the eight nearest entries
    r /= 15.9376; g /= 15.9376; b /= 15.9376; const R = r | 0, G = g | 0, B = b | 0, o = 3 * (289 * G + 17 * B + R) + k; r -= R; g -= G; b -= B;
    const line = i => table[i] * (1 - r) + table[i + 3] * r, tile = i => line(i) * (1 - g) + line(i + 867) * g; return tile(o) * (1 - b) + tile(o + 51) * b;
  };
}
export async function ribbons(cloth, projects) {
  const [logos, thread] = await Promise.all([Promise.all(projects.slice(0, 4).map(p => picture(p.ribbon?.logo, 'Ribbon logo'))), threads(), fonts()]), S = cloth.width, [c, x] = sheet(S, S); x.drawImage(cloth, 0, 0); x.imageSmoothingQuality = 'high';
  projects.slice(0, 4).forEach((p, n) => {
    const r = p.ribbon || {}, [u, pu, pv] = RIBBON[n], big = r.text ?? p.name.toUpperCase(), small = r.small || '';
    // the name, read from the knot down, on a strip 680 wide: x runs down the ribbon, y across it
    x.save(); x.setTransform(S / 4726.4, 0, 0, -S / 4726.4, S * u / 6.95059, S * (1 - .00269 / 1.34273)); x.translate(340, 0); x.rotate(Math.PI / 2); x.fillStyle = `rgba(${INKED},.95)`;
    for (const [text, weight, max, at] of small ? [[big, 700, 210, -85], [small, 600, 118, 140]] : [[big, 700, 330, 0]]) {
      if (!text) continue; x.font = `${weight} 100px "Clash Display",Inter,sans-serif`; x.letterSpacing = '2px'; const k = Math.min(1650 / x.measureText(text).width, max / 72);
      x.font = `${weight} ${100 * k}px "Clash Display",Inter,sans-serif`; x.letterSpacing = `${2 * k}px`; x.fillText(text, 1150, at + 35 * k);
    }
    x.restore();
    // the patch: its colour, the logo and the border, each shaded by the grey thread underneath
    const D = S / 6.22126, X = Math.floor(S * pu / 6.22126), Y = Math.floor(S * (1 - (pv + 1) / 6.22126)), N = Math.min(Math.ceil(D) + 1, S - X), [a, y] = sheet(N, N);
    y.fillStyle = r.patch || '#f7f0e4'; y.fillRect(0, 0, N, N); const l = logos[n]; y.imageSmoothingQuality = 'high';
    if (l) { const q = l.width / l.height || 1, w = D * .664 * Math.min(1, q); y.drawImage(l, (D - w) / 2, (D - w / q) / 2, w, w / q); }
    y.strokeStyle = r.border || '#3b2314'; y.lineWidth = D * .1; y.beginPath(); y.arc(D / 2, D / 2, D * .46, 0, 7); y.stroke();
    const art = y.getImageData(0, 0, N, N).data, base = x.getImageData(X, Y, N, N), b = base.data, grey = [0, 1, 2].map(k => thread(216, 216, 216, k));
    for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) if (Math.hypot(i - D / 2, j - D / 2) < D * .503)
      for (let k = 0; k < 3; k++) b[o + k] = lit[Math.round(4096 * Math.min(1, thread(art[o], art[o + 1], art[o + 2], k) * unlit[b[o + k]] / grey[k]))];
    x.putImageData(base, X, Y);
  });
  return texture(c);
}

// Clear window over the print: a soft highlight that slides as the card turns.
export function addSheen(mesh) {
  mesh.material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 n,w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: 'varying vec3 n,w;void main(){vec3 v=normalize(cameraPosition-w);vec3 m=normalize(n);if(dot(m,v)<0.)m=-m;vec3 r=reflect(-v,m);float a=pow(max(dot(r,normalize(vec3(-.72,.5,.62))),0.),26.);float b=pow(1.-max(dot(m,v),0.),4.);gl_FragColor=vec4(vec3(1.,.95,.88)*(a*.5+b*.35),1.);}',
  });
  mesh.renderOrder = 3;
}
