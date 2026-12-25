// The phone on the desk plays and pauses music. Its screen is a picture (assets/phone.webp) with the button, the bar and the clock drawn over it.
// With no song in content.json (music > file) it plays a short quiet loop made for this site (music/focus-mix.js), so there is nobody to ask for the rights. It is fetched on the first play.
import * as THREE from 'three';

const LONG = 232, FROM = 134; // 3:52, and 2:14: what the phone shows in the Blender file
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export async function musicPlayer(file, changed) {
  const pic = new Image(); pic.src = 'shared/5/phone.webp'; await Promise.all([pic.decode(), document.fonts.load('500 18px Poppins').catch(() => {})]);
  const c = document.createElement('canvas'); c.width = pic.naturalWidth; c.height = pic.naturalHeight; const x = c.getContext('2d'), k = c.width / 1080;
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  let on = false, sound = null, since = 0, played = 0;

  const now = () => sound?.time ? sound.time() : played + (on ? (performance.now() - since) / 1000 : 0);
  const length = () => sound?.length?.() || LONG;
  const spot = () => file && sound ? now() : file ? 0 : (FROM + now()) % LONG;
  const play = (X, Y, r) => { x.beginPath(); x.moveTo(X - r * .72, Y - r); x.lineTo(X + r, Y); x.lineTo(X - r * .72, Y + r); x.closePath(); x.lineJoin = 'round'; x.lineWidth = r * .3; x.stroke(); x.fill(); };
  const bar = (X, Y, w, h, r, fill) => { x.fillStyle = fill; x.beginPath(); x.roundRect(X, Y, w, h, r); x.fill(); };
  function draw() {
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.save(); x.beginPath(); x.roundRect(0, 0, c.width, c.height, 72 * k); x.clip(); x.drawImage(pic, 0, 0); x.scale(k, k);
    x.fillStyle = TONE.back; x.fillRect(60, 1572, 960, 440);
    bar(92, 1588, 896, 16, 8, TONE.track); bar(92, 1588, Math.max(16, 896 * spot() / length()), 16, 8, TONE.light);
    x.font = '500 34px Poppins, sans-serif'; x.fillStyle = TONE.soft; x.textBaseline = 'alphabetic'; x.fillText(clock(spot()), 92, 1670); x.textAlign = 'right'; x.fillText(clock(length()), 988, 1670); x.textAlign = 'left';
    x.fillStyle = TONE.light; for (const [a, b] of [[264, 196], [336, 268], [744, 812], [816, 884]]) { x.beginPath(); x.moveTo(a, 1828); x.lineTo(b, 1874); x.lineTo(a, 1920); x.fill(); }
    x.beginPath(); x.arc(540, 1874, 104, 0, 7); x.fill(); x.fillStyle = x.strokeStyle = TONE.dark;
    if (on) { bar(504, 1830, 24, 88, 6, TONE.dark); bar(552, 1830, 24, 88, 6, TONE.dark); } else play(540, 1874, 40);
    if (!on) { // in the shot of the ribbons the lower half of the phone is out of the picture, so the cover asks to be played as well
      x.fillStyle = 'rgba(24,12,10,.5)'; x.beginPath(); x.arc(540, 768, 150, 0, 7); x.fill(); x.fillStyle = x.strokeStyle = '#fff3e4'; play(536, 768, 58);
    }
    x.fillStyle = '#050505'; x.beginPath(); x.arc(540, 74, 30, 0, 7); x.fill(); x.restore(); map.needsUpdate = true;
  }
  let timer = 0;
  async function toggle(want = !on) {
    if (want === on) return; if (!on) { since = performance.now(); } else played = file ? 0 : now(); on = want;
    clearInterval(timer); if (on) timer = setInterval(() => { draw(); changed(on); }, 1000);
    draw(); changed(on);
    try { sound ||= file ? song(file) : loop(); await (on ? sound.play() : sound.pause()); if (!on) sound.pause(); }
    catch (e) { console.warn('music:', e.message); if (on) { on = false; clearInterval(timer); draw(); changed(false); } }
  }
  draw(); return { map, toggle, get on() { return on; }, get sound() { return sound; } };
}
const TONE = { back: '#020202', track: '#414141', light: '#c5c4c0', soft: '#8b8883', dark: '#210d09' }; // as they come out of the Blender file's colour settings

function song(file) {
  const a = new Audio(`content/${file}`); a.loop = true; a.volume = .8;
  return { play: () => a.play(), pause: () => a.pause(), time: () => a.currentTime, length: () => a.duration || 0 };
}

const LOOP = [1, 1 + 2288432 / 44100]; // the file has a second of itself before and after the loop, which hides the seam
function loop() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)(), out = ctx.createGain(), meter = ctx.createAnalyser(); out.gain.value = 0; out.connect(meter).connect(ctx.destination);
  let off = 0, made = null;
  const load = async () => { const r = await fetch('shared/5/focus-mix.m4a'); if (!r.ok) throw new Error(`the song could not be loaded (${r.status})`); const src = ctx.createBufferSource(); src.buffer = await ctx.decodeAudioData(await r.arrayBuffer()); src.loop = true; [src.loopStart, src.loopEnd] = LOOP; src.connect(out); src.start(0, LOOP[0]); };
  const fade = (to, s) => { const t = ctx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(to, t + s); };
  return {
    meter, async play() { clearTimeout(off); const awake = ctx.resume(); await (made ||= load().catch(e => { made = null; throw e; })); await awake; fade(.6, .4); },
    pause() { fade(0, .25); clearTimeout(off); off = setTimeout(() => ctx.suspend(), 320); },
  };
}
