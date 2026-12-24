// Case study pages: reading progress, the current heading, and contact details from content.js.
import { person, projects } from './content.js';
const $ = q => document.querySelector(q), el = (tag, text, href) => { const e = document.createElement(tag); e.textContent = text; if (href) { e.href = href; if (!href.startsWith('mailto')) { e.target = '_blank'; e.rel = 'noopener'; } } return e; };
const links = [...document.querySelectorAll('.side li a')], heads = links.map(a => $(a.getAttribute('href')));
function read() {
  const max = document.documentElement.scrollHeight - innerHeight; $('.progress').style.setProperty('--p', max > 0 ? scrollY / max : 0);
  let i = heads.findLastIndex(h => h.getBoundingClientRect().top < innerHeight * .4); links.forEach((a, j) => j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}
addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); read();
$('.mail').append(person.email ? el('a', person.email, `mailto:${person.email}`) : el('a', person.linkedin.replace(/^.*linkedin\.com\//, '').replace(/\/$/, ''), person.linkedin));
$('.open-to').append(...person.openTo.map(t => el('li', t)));
$('.base span:last-child').append(...[['LinkedIn', person.linkedin], ['Resume', person.resume]].filter(l => l[1]).map(l => el('a', ...l)));
const n = document.querySelector('.next'), i = +n.dataset.next, p = projects[i];
n.href = p.url ? p.url.replace(/^work\//, '') : `../#project-${i + 1}`; n.querySelector('.num').textContent = `0${i + 1}`; n.querySelector('b').textContent = p.name; n.querySelector('.status').textContent = p.status;
