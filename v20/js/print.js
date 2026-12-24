import * as THREE from 'three';

// Everything printed on the 3D objects that the site draws itself, so it always matches content.js.
const ACC = '#d9541a', INK = '#1b1a12', SOFT = '#4b4a42';
const fonts = () => Promise.all(['400 60px "Instrument Serif"', 'italic 400 60px "Instrument Serif"', '400 40px Inter', '600 40px Inter', '500 60px "Clash Display"', '400 40px "Nanum Brush Script"'].map(f => document.fonts.load(f))).catch(() => {});
const sheet = (W, H) => { const c = Object.assign(document.createElement('canvas'), { width: W, height: H }); return [c, c.getContext('2d')]; };
const texture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t; };
const lerp = (a, b, t) => Math.round(a + (b - a) * Math.min(1, Math.max(0, t)));
function wrap(x, text, left, top, width, lh) { let line = '', y = top; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > width && line) { x.fillText(line, left, y); line = w; y += lh; } else line = t; } x.fillText(line, left, y); return y + lh; }

// spine: which side the notebook's fold is on
function paper(W, H, spine) {
  const [c, x] = sheet(W, H); x.fillStyle = '#e2d9cd'; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(60,50,35,.2)'; const s = W / 26; for (let i = s / 2; i < W; i += s) for (let j = s / 2; j < H; j += s) { x.beginPath(); x.arc(i, j, 2.4, 0, 7); x.fill(); }
  const g = x.createLinearGradient(spine === 'left' ? 0 : W, 0, spine === 'left' ? W : 0, 0); g.addColorStop(0, 'rgba(50,30,10,.42)'); g.addColorStop(.07, 'rgba(50,30,10,.13)'); g.addColorStop(.28, 'rgba(50,30,10,0)'); g.addColorStop(1, 'rgba(255,250,240,.1)');
  return [c, x, () => { x.fillStyle = g; x.fillRect(0, 0, W, H); }];
}
export async function aboutPage(nb) {
  await fonts(); const W = 1400, H = 2012, [c, x, shade] = paper(W, H, 'left'), L = 150, R = W - 110 - L;
  x.fillStyle = ACC; x.font = 'italic 400 168px "Instrument Serif"'; x.letterSpacing = '-5px'; x.fillText(nb.title, L - 4, 262); x.letterSpacing = '0px';
  x.fillStyle = INK; x.font = '400 52px Inter'; x.letterSpacing = '-1px'; let y = wrap(x, nb.intro, L, 372, R, 70) + 52;
  for (const [head, rows] of nb.parts) {
    x.fillStyle = ACC; x.font = 'italic 400 54px "Instrument Serif"'; x.letterSpacing = '0px'; x.fillText(head, L, y); y += 64;
    for (const [a, b] of rows) { x.fillStyle = INK; x.font = '600 45px Inter'; x.letterSpacing = '-.5px'; y = wrap(x, a, L, y, R, 54); if (b) { x.fillStyle = SOFT; x.font = '400 38px Inter'; y = wrap(x, b, L, y - 2, R, 48) + 4; } y += 12; }
    y += 34;
  }
  shade(); return texture(c);
}
export async function namePage(person) {
  await fonts(); const W = 1400, H = 2012, [c, x, shade] = paper(W, H, 'right');
  x.fillStyle = ACC; x.font = '400 156px "Instrument Serif"'; x.letterSpacing = '-3px'; x.fillText(person.name, 180, 1330);
  x.fillStyle = INK; x.font = '400 66px Inter'; x.letterSpacing = '-1px'; x.fillText(person.role, 186, 1430); x.fillStyle = SOFT; x.font = '400 46px Inter'; x.fillText(person.based, 186, 1502);
  shade(); const t = texture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; return t; // seen from the back of the sheet
}

export async function cardBack(person, aspect) {
  await fonts(); const H = 1400, W = Math.round(H * aspect), [c, x] = sheet(W, H);
  x.fillStyle = '#cbc4b5'; x.fillRect(0, 0, W, H);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, px = 26; // the pixel smear from the front print
  for (let i = 0; i < W / px; i++) for (let j = 0; j < 22; j++) { const d = j / 22 + Math.sin(i * .33) * .12; if (rnd() > d * 1.5 + .12) { x.fillStyle = `rgba(${lerp(176, 96, d)},${lerp(74, 34, d)},${lerp(32, 14, d)},${1 - d * .75})`; x.fillRect(i * px, j * px, px + 1, px + 1); } }
  const L = 66, fit = (text, font, size) => { do x.font = font.replace('#', size--); while (x.measureText(text).width > W - 2 * L && size > 18); };
  x.save(); x.translate(L, 806); x.rotate(-.07); x.fillStyle = '#a83c0c'; x.font = '400 62px "Nanum Brush Script"'; x.letterSpacing = '3px'; x.fillText('THANKS FOR BEING HERE :)', 0, 0); x.restore(); x.letterSpacing = '0px';
  x.fillStyle = INK; x.font = '400 158px "Instrument Serif"'; x.letterSpacing = '-3px'; x.fillText("Let's connect", L - 4, 960); x.letterSpacing = '0px';
  const big = person.email || person.linkedin.replace(/^.*linkedin\.com\//, '').replace(/\/$/, ''); x.fillStyle = '#b8430d'; fit(big, '500 #px "Clash Display"', 84); x.fillText(big, L, 1068);
  x.fillStyle = INK; x.font = '600 42px Inter'; x.fillText(person.name, L, H - 134); x.font = '400 40px Inter'; x.fillText(`${person.role}. ${person.based}`, L, H - 78);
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
