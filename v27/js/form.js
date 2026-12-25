// The card in the last section: three fields, sent to the address in content.js (see form/README.md).
import { person, form, formOn } from './content.js';
const $ = q => document.querySelector(q), el = (tag, set = {}, ...kids) => { const e = Object.assign(document.createElement(tag), set); e.append(...kids); return e; };

if (formOn) {
  const fields = form.fields.map(f => {
    const box = el(f.long ? 'textarea' : 'input', { id: `f-${f.key}`, name: f.key, placeholder: f.example, required: true, maxLength: f.long ? 2000 : 200 }); if (f.long) box.rows = 3; if (f.autocomplete) box.autocomplete = f.autocomplete;
    const wrong = el('p', { className: 'wrong', id: `e-${f.key}`, hidden: true }); box.setAttribute('aria-describedby', wrong.id);
    const check = () => { const v = box.value.trim(), bad = !v ? f.missing : f.key === 'contact' && !reachable(v) ? f.invalid : ''; wrong.textContent = bad; wrong.hidden = !bad; box.setAttribute('aria-invalid', !!bad); return !bad; };
    box.addEventListener('input', () => { if (!wrong.hidden) check(); }); // a message goes away as soon as it is put right
    return { box, check, row: el('div', { className: 'field' }, el('label', { htmlFor: box.id, textContent: f.label }), box, wrong) };
  });
  const reachable = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || (/^[+\d\s().-]+$/.test(v) && v.replace(/\D/g, '').length >= 7);
  const trap = el('input', { name: 'website', tabIndex: -1, autocomplete: 'off', className: 'trap' }); trap.setAttribute('aria-hidden', 'true'); // people never see it, so anything in it came from a robot
  const send = el('button', { className: 'btn btn-ink', type: 'submit', textContent: form.send }), status = el('p', { className: 'status-line' }); status.setAttribute('role', 'status');
  const card = el('form', { className: 'fcard', noValidate: true }, ...fields.map(f => f.row), trap, el('div', { className: 'send-row' }, send, status)); card.setAttribute('aria-label', form.name);
  const row = $('.s-end .row'), reach = $('#reach'); row.before(card); $('.s-end').classList.add('has-form');
  reach.textContent = 'Message me on LinkedIn'; reach.className = 'btn btn-line'; reach.href = person.linkedin; reach.target = '_blank'; reach.rel = 'noopener'; reach.setAttribute('aria-label', 'Message me on LinkedIn, opens in a new tab'); // always LinkedIn, even when person.email is filled in

  let busy = false;
  card.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return; const wrong = fields.filter(f => !f.check()); status.textContent = ''; if (wrong.length) { wrong[0].box.focus({ preventScroll: true }); return dispatchEvent(new Event('resize')); }
    busy = true; send.setAttribute('aria-disabled', 'true'); send.textContent = form.sending; const name = fields[0].box.value.trim();
    try {
      if (!form.sendTo) throw new Error('No address to send to yet: fill in form.sendTo in content.js');
      const r = await fetch(form.sendTo, { method: 'POST', body: new URLSearchParams(new FormData(card)), signal: AbortSignal.timeout(20000) }), said = await r.json(); if (!said.ok) throw new Error(said.error || 'not saved');
      const thanks = el('div', { className: 'fcard thanks', tabIndex: -1 }, el('p', { className: 'who', textContent: form.thanks.replace('{name}', name.split(/\s+/)[0]) }), el('p', { textContent: form.next })); thanks.setAttribute('role', 'status');
      card.replaceWith(thanks); thanks.focus({ preventScroll: true });
    } catch (err) { console.warn('form:', err.message); status.textContent = form.failed; } // what was typed stays in the fields
    busy = false; send.removeAttribute('aria-disabled'); send.textContent = form.send; dispatchEvent(new Event('resize'));
  });
}
