// Reads content/content.json, where all the words, links and card pictures are edited.
const file = new URL('../content/content.json', import.meta.url);
async function read() {
  try { const r = await fetch(file); if (!r.ok) throw new Error(`content.json could not be loaded (${r.status})`); return JSON.parse(await r.text()); }
  catch (e) { // a missing comma would otherwise leave the loading screen up for good
    const load = document.querySelector('#load'), mine = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if (load) { load.textContent = mine ? `There is a mistake in content.json: ${e.message}` : 'The bag did not open this time. The work is here:'; document.querySelector('.plain').hidden = false; document.querySelector('.line').hidden = true; }
    throw e;
  }
}
export const { person, frontPage, work, about, contact, end, music = {}, playground = {} } = await read();
export const projects = work.projects, diary = about.diary;
// the words beside the scene, by section
export const story = { card: frontPage, work, about, contact, end };

// The card in the last section. sendTo is the web app address from the Google Sheet (steps in form/README.md).
// While it is empty the card stays off the public site.
export const form = {
  sendTo: 'https://script.google.com/macros/s/AKfycbxhHCnpQGtpk4LGq0FgHaEkJDlzebZ9LdRytlMDTmpXX1gLJ7R3PB5GPQXY0kxE0yhy/exec',
  name: 'Tell me what you are working on',
  fields: [ // label above the box, made-up example inside it
    { key: 'name', label: 'Your name', example: 'Aarav Mehta', autocomplete: 'name', missing: 'Add your name.' },
    { key: 'contact', label: 'Contact information', example: 'aarav@example.com', missing: 'Add an email or phone number, so I can reply.', invalid: 'Check this. It should be an email or a phone number.' },
    { key: 'problem', label: 'The problem you are trying to solve', example: 'People drop off halfway through sign-up.', long: true, missing: 'Add a line about the problem.' },
  ],
  send: 'Send', sending: 'Sending...',
  thanks: 'Got it, {name}', next: "I'll read this and get back to you.",
  failed: "That didn't send. Check your connection and try again.",
};

export const formOn = !!form.sendTo || /^(localhost|127\.0\.0\.1)$/.test(location.hostname); // with no address yet, the card only shows on this computer
