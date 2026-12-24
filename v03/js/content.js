// Everything you are likely to edit lives here.
// Leave a value empty ('') and the site shows a neutral placeholder, never a broken link.

export const person = {
  name: 'Jatin Chelani',
  role: 'Product designer',
  line: 'I design B2B and AI tools.',
  email: '',      // e.g. 'you@example.com'
  linkedin: 'https://www.linkedin.com/in/jatin-design/',
  resume: 'https://drive.google.com/file/d/1yN523V5-toIk3Xglz1hgXJz9W5EWfp3w/view',
};

// Order matches the ribbons on the bag, left to right.
// ASSUMED: names and one-liners for 01 to 03 come from the About me page in the notebook.
// Check that these are the four projects you want, and fill in 04.
export const projects = [
  // A blank line in body starts a new paragraph.
  { name: 'Krixon', line: 'Product design, AI-powered B2B analytics', body: `Krixon, formerly Infigro, is a conversational business intelligence platform. A business user asks a question in plain language and gets back a structured report they can revisit, share and act on.

I design how those reports work: how the answers are ranked, how someone drills into one, and how they ask a follow-up without losing the original report.`, url: '' },
  { name: 'Eazeplace', line: 'B2B hiring platform, designed from 0 to 1', body: '', url: '' },
  { name: 'Pet No Fret', line: 'Two-sided pet care marketplace', body: '', url: '' },
  { name: 'Project 04', line: 'To be added', body: '', url: '' },
];

// Text version of the notebook spread, for screen readers and search engines.
export const about = `Hi, I'm Jatin. I'm a product designer working on B2B and AI tools.
Now: Krixon (formerly Infigro), product design, AI-powered B2B analytics.
Before: Eazeplace, B2B hiring platform, designed from 0 to 1. Pet No Fret, two-sided pet care marketplace.
Studied: IIT Roorkee, B.Tech Civil Engineering, 2022 to 2026.
Off duty: lifting, coffee, comics, travel.`;
