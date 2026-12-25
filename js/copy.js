// Fills in the words. It loads before the 3D code, so there is something to read while the scene arrives.
import { person, contact, story, diary } from './content.js';
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const el = (tag, text = '', cls = '') => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const newTab = (a, says) => { a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', `${says}, opens in a new tab`); };

for (const k in story) for (const e of $$(`.s-${k} [data-t]`)) { const text = story[k][e.dataset.t] || ''; e.textContent = text; e.closest('p,a,h1,h2').hidden = !text; } // an empty value leaves its line out

$('.vcard .who').textContent = person.name; $('.vcard .does').textContent = person.role; $('.vcard .from').textContent = person.based;
$('.open-to').append(...person.openTo.map(t => el('li', t)));
const shown = person.email || person.linkedin.replace(/^.*linkedin\.com/, 'linkedin.com').replace(/\/$/, '');
$('.mail').textContent = shown;
for (const a of [$('.mail'), $('#reach')]) { a.href = person.email ? `mailto:${person.email}` : person.linkedin; if (!person.email) newTab(a, a.id === 'reach' ? 'Reach out on LinkedIn' : shown); }
if (person.resume) $$('[data-resume]').forEach(a => { a.href = person.resume; a.hidden = false; newTab(a, 'Resume'); });

// The business card as a picture. Its words stay for screen readers, and the links move below it, because a picture cannot be clicked word by word.
// Without a picture, or if it cannot be loaded, the card drawn in HTML stays.
if (contact.card) {
  const card = $('.vcard'), pic = new Image(); pic.alt = '';
  pic.onload = () => { card.classList.add('pic'); card.prepend(pic); const links = $('.foot-line'); card.after(links); $('.from', links).remove(); card.append(el('p', person.based, 'from')); dispatchEvent(new Event('resize')); };
  pic.onerror = () => console.warn(`Visiting card: content/${contact.card} could not be loaded, showing the built-in card instead`);
  pic.src = `content/${contact.card}`;
}

// The diary again as real text: read out by screen readers, and shown on phones, where the drawn page is too small to read.
const by = {}; for (const [ask, answer] of diary.blanks) (by[ask] ||= []).push(answer);
const jobs = el('ul'); jobs.append(...diary.jobs.map(j => { const li = el('li'), what = el('span'); what.append(el('b', j.at), el('small', j.role)); li.append(what, el('small', j.when, 'when')); return li; }));
$('#about-text').append(el('p', Object.entries(by).map(([ask, a]) => `${ask} ${a.join(' and ')}.`).join(' ')), el('h3', diary.jobsTitle), jobs);

// First visit: show the introduction straight away. A link to another part waits behind the full loading screen.
const first = () => document.body.classList.toggle('first', /^(#card)?$/.test(location.hash)); first(); addEventListener('hashchange', first);
$('.s-card').classList.add('on');
