import * as THREE from 'three';

// Everything printed on the 3D objects that the site draws itself, so it always matches content.json.
const ACC = '#c24a10', INK = '#1b1a12', SOFT = '#4b4a42';
const fonts = () => Promise.all(['400 60px "Instrument Serif"', 'italic 400 60px "Instrument Serif"', '400 40px Inter', '600 40px Inter', '500 60px "Clash Display"', '400 40px "Nanum Brush Script"'].map(f => document.fonts.load(f))).catch(() => {});
const sheet = (W, H) => { const c = Object.assign(document.createElement('canvas'), { width: W, height: H }); return [c, c.getContext('2d')]; };
const texture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t; };
const lerp = (a, b, t) => Math.round(a + (b - a) * Math.min(1, Math.max(0, t)));

// spine: which side the notebook's fold is on
function paper(W, H, spine) {
  const [c, x] = sheet(W, H); x.fillStyle = '#e2d9cd'; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(60,50,35,.2)'; const s = W / 26; for (let i = s / 2; i < W; i += s) for (let j = s / 2; j < H; j += s) { x.beginPath(); x.arc(i, j, 2.4, 0, 7); x.fill(); }
  const g = x.createLinearGradient(spine === 'left' ? 0 : W, 0, spine === 'left' ? W : 0, 0); g.addColorStop(0, 'rgba(50,30,10,.42)'); g.addColorStop(.07, 'rgba(50,30,10,.13)'); g.addColorStop(.28, 'rgba(50,30,10,0)'); g.addColorStop(1, 'rgba(255,250,240,.1)');
  return [c, x, () => { x.fillStyle = g; x.fillRect(0, 0, W, H); }];
}
const HAND = '#a83c0c';
// small ink drawings on a 100 x 100 grid
const DOODLE = {
  cup: x => { x.moveTo(18, 38); x.lineTo(24, 82); x.quadraticCurveTo(26, 90, 36, 90); x.lineTo(56, 90); x.quadraticCurveTo(66, 90, 68, 82); x.lineTo(74, 38); x.closePath(); x.moveTo(73, 48); x.bezierCurveTo(98, 44, 98, 74, 70, 72); for (const i of [34, 50, 64]) { x.moveTo(i, 28); x.bezierCurveTo(i - 8, 20, i + 8, 14, i, 5); } },
  weights: x => { x.moveTo(30, 50); x.lineTo(70, 50); for (const [i, h] of [[30, 26], [18, 17], [70, 26], [82, 17]]) { x.moveTo(i, 50 - h); x.lineTo(i, 50 + h); } x.moveTo(8, 50); x.lineTo(18, 50); x.moveTo(82, 50); x.lineTo(92, 50); },
  shoe: x => { x.moveTo(8, 34); x.bezierCurveTo(18, 42, 28, 38, 32, 28); x.lineTo(54, 50); x.bezierCurveTo(66, 60, 92, 56, 93, 74); x.lineTo(8, 74); x.closePath(); x.moveTo(6, 84); x.lineTo(94, 84); for (const i of [0, 9, 18]) { x.moveTo(40 + i, 36 + i); x.lineTo(33 + i, 45 + i); } },
  pad: x => { x.moveTo(28, 32); x.lineTo(72, 32); x.bezierCurveTo(94, 32, 100, 78, 86, 80); x.bezierCurveTo(76, 80, 74, 66, 64, 66); x.lineTo(36, 66); x.bezierCurveTo(26, 66, 24, 80, 14, 80); x.bezierCurveTo(0, 78, 6, 32, 28, 32); x.moveTo(31, 41); x.lineTo(31, 57); x.moveTo(23, 49); x.lineTo(39, 49); for (const [i, j] of [[64, 53], [74, 45]]) { x.moveTo(i + 3.5, j); x.arc(i, j, 3.5, 0, 7); } },
  cap: x => { x.moveTo(50, 24); x.lineTo(96, 42); x.lineTo(50, 60); x.lineTo(4, 42); x.closePath(); x.moveTo(24, 52); x.lineTo(24, 72); x.bezierCurveTo(36, 84, 64, 84, 76, 72); x.lineTo(76, 52); x.moveTo(90, 45); x.lineTo(90, 74); },
};
// Right page: printed prompts with the blanks filled in by hand, then experience.
export async function diaryPage(d) {
  await fonts(); const W = 1400, H = 2012, [c, x, shade] = paper(W, H, 'left'), L = 150, R = W - 104;
  x.fillStyle = ACC; x.font = 'italic 400 160px "Instrument Serif"'; x.letterSpacing = '-5px'; x.fillText(d.title, L - 4, 250); x.letterSpacing = '0px'; let y = 398;
  for (const [ask, answer, icon] of d.blanks) {
    x.fillStyle = INK; x.font = '400 60px Inter'; x.letterSpacing = '-1px'; x.fillText(ask, L, y); const from = L + x.measureText(ask).width + 26, to = R - 150; x.letterSpacing = '0px';
    x.strokeStyle = 'rgba(27,26,18,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(from, y + 14); x.lineTo(to, y + 11); x.stroke();
    x.save(); x.translate(from + 26, y + 2); x.rotate(-.018); x.fillStyle = HAND; x.font = '400 104px "Nanum Brush Script"'; x.fillText(answer, 0, 0); x.restore();
    x.save(); x.translate(R - 104, y - 74); x.scale(1.04, 1.04); x.strokeStyle = INK; x.lineWidth = 5; x.lineCap = x.lineJoin = 'round'; x.beginPath(); DOODLE[icon](x); x.stroke(); x.restore(); y += 136;
  }
  y += 62; x.fillStyle = ACC; x.font = 'italic 400 92px "Instrument Serif"'; x.letterSpacing = '-2px'; x.fillText(d.jobsTitle, L - 2, y); x.letterSpacing = '0px'; y += 92;
  for (const j of d.jobs) {
    x.fillStyle = INK; x.font = '600 56px Inter'; x.fillText(j.at, L, y); x.fillStyle = SOFT; x.font = '400 46px Inter'; x.fillText(j.role, L, y + 58); x.textAlign = 'right'; x.fillStyle = INK; x.fillText(j.when, R, y); x.textAlign = 'left';
    x.fillStyle = 'rgba(27,26,18,.2)'; x.fillRect(L, y + 88, R - L, 2.5); y += 156;
  }
  shade(); return texture(c);
}
// Left page: four prints taped down. It is the back of a sheet, so the texture runs the other way.
const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export async function photoPage(d) {
  await fonts(); const W = 1400, H = 2012, [c, x, shade] = paper(W, H, 'right'), pics = await Promise.all(d.photos.map(([f]) => image(`../shared/4/${f}.webp`)));
  const spots = [[372, 512, 500, -.05], [948, 412, 580, .035], [968, 1130, 500, .045], [392, 1330, 500, -.03]]; // centre, photo width, turn
  for (const i of [1, 0, 2, 3]) {
    const [cx, cy, w, turn] = spots[i], p = pics[i], h = w * p.height / p.width, m = 26, foot = 96, X0 = -w / 2 - m, Y0 = -(h + m + foot) / 2;
    x.save(); x.translate(cx, cy); x.rotate(turn); x.shadowColor = 'rgba(40,25,10,.42)'; x.shadowBlur = 30; x.shadowOffsetX = 8; x.shadowOffsetY = 14; x.fillStyle = '#f3eee4'; x.fillRect(X0, Y0, w + 2 * m, h + m + foot); x.shadowColor = 'transparent';
    x.drawImage(p, -w / 2, Y0 + m, w, h); x.fillStyle = 'rgba(255,226,190,.07)'; x.fillRect(-w / 2, Y0 + m, w, h);
    x.fillStyle = INK; x.font = '400 66px "Nanum Brush Script"'; x.textAlign = 'center'; x.fillText(d.photos[i][1], 0, Y0 + m + h + 64);
    x.translate(i % 2 ? 40 : -30, Y0 + 4); x.rotate(i % 2 ? -.06 : .05); x.fillStyle = 'rgba(214,190,146,.72)'; x.fillRect(-92, -30, 184, 60); x.restore();
  }
  shade(); const t = texture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; return t;
}

// The ID card's two pictures, named in content.json. They are ordinary artwork, so the shader gives them the scene's light:
// the same tone curve and shading Blender baked into the original print (cardlight.webp), measured by comparing the two.
export const cardPicture = file => file ? image(`content/${file}`).catch(() => { console.warn(`ID card: content/${file} could not be loaded, showing the built-in print instead`); return null; }) : Promise.resolve(null);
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

// Clear window over the print: a soft highlight that slides as the card turns.
export function addSheen(mesh) {
  mesh.material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 n,w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: 'varying vec3 n,w;void main(){vec3 v=normalize(cameraPosition-w);vec3 m=normalize(n);if(dot(m,v)<0.)m=-m;vec3 r=reflect(-v,m);float a=pow(max(dot(r,normalize(vec3(-.72,.5,.62))),0.),26.);float b=pow(1.-max(dot(m,v),0.),4.);gl_FragColor=vec4(vec3(1.,.95,.88)*(a*.5+b*.35),1.);}',
  });
  mesh.renderOrder = 3;
}
