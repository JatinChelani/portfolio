import * as THREE from 'three';

// Back of the ID card, drawn at runtime so it always matches content.js.
export async function cardBackTexture(person, aspect) {
  await Promise.all([document.fonts.load('400 120px "Archivo Black"'), document.fonts.load('400 40px Poppins'), document.fonts.load('500 40px Poppins')]).catch(() => {});
  const H = 1400, W = Math.round(H * aspect), c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
  x.fillStyle = '#cbc4b5'; x.fillRect(0, 0, W, H);
  // same pixel texture idea as the front print, in the ribbon orange
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, px = 26;
  for (let i = 0; i < W / px; i++) for (let j = 0; j < 22; j++) { const d = j / 22 + Math.sin(i * .33) * .12; if (rnd() > d * 1.5 + .12) { x.fillStyle = `rgba(${lerp(176, 96, d)},${lerp(74, 34, d)},${lerp(32, 14, d)},${1 - d * .75})`; x.fillRect(i * px, j * px, px + 1, px + 1); } }
  x.fillStyle = '#12100f'; x.textBaseline = 'alphabetic';
  x.save(); x.translate(W - 58, H - 62); x.rotate(-Math.PI / 2); x.font = '400 168px "Archivo Black"'; x.fillText('SAY HI', 0, 0); x.restore();
  x.font = '400 92px Poppins'; const [first, ...rest] = person.name.split(' '); x.fillText(first, 62, 800); x.fillText(rest.join(' '), 62, 898);
  x.font = '400 42px Poppins'; x.fillText(person.role, 62, 972);
  const lines = [person.email || 'Email: not added yet', person.linkedin ? person.linkedin.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : 'LinkedIn: not added yet'];
  lines.forEach((l, i) => { let z = 38; do { x.font = `500 ${z--}px Poppins`; } while (x.measureText(l).width > W - 320 && z > 16); x.fillText(l, 62, H - 124 + i * 58); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const lerp = (a, b, t) => Math.round(a + (b - a) * Math.min(1, Math.max(0, t)));

// Clear window over the print: a soft highlight that slides as the card turns.
export function addSheen(mesh) {
  mesh.material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 n,w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: 'varying vec3 n,w;void main(){vec3 v=normalize(cameraPosition-w);vec3 m=normalize(n);if(dot(m,v)<0.)m=-m;vec3 r=reflect(-v,m);float a=pow(max(dot(r,normalize(vec3(-.72,.5,.62))),0.),26.);float b=pow(1.-max(dot(m,v),0.),4.);gl_FragColor=vec4(vec3(1.,.95,.88)*(a*.5+b*.35),1.);}',
  });
  mesh.renderOrder = 3;
}
