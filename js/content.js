// Everything you are likely to edit lives here.
// Leave a value empty ('') and the site leaves that item out.

export const person = {
  name: 'Jatin Chelani',
  role: 'Product Designer',
  based: 'Based in India',
  openTo: ['Open to Product Design roles', 'Freelance', 'Collaborations'],
  email: '',      // e.g. 'you@example.com'
  linkedin: 'https://www.linkedin.com/in/jatin-design/',
  resume: 'https://drive.google.com/file/d/1yN523V5-toIk3Xglz1hgXJz9W5EWfp3w/view',
};

// Order matches the ribbons on the bag, left to right, and the numbering on the old portfolio.
// points: the first is the main one, the second is smaller. url: a page in this folder or a full link.
export const projects = [
  { name: 'Krixon', status: 'In progress', head: 'Designing how business leaders question their own data',
    points: ['Ask natural-language questions, get structured answers'],
    body: 'Krixon, formerly Infigro, is a conversational business intelligence platform. A business user asks a question in plain language and gets back a structured report they can revisit, share and act on.\n\nI design how those reports work: how the answers are ranked, how someone drills into one, and how they ask a follow-up without losing the original report.',
    tags: ['Product Design', 'Conversational BI'], url: '', nda: 'Conversational BI for B2B teams', soon: 'Currently under NDA' },
  { name: 'Pet No Fret Website', status: 'Shipped', head: 'Earning attention in a skeptical category',
    points: ['1.5k+ weekly visitors, bounce rate 10 pts below market average', '600+ unique visitors/week · ~3 min avg. session vs ~1 min typical'],
    body: '', tags: ['UX/UI Design', 'Website Design', 'UX Research'], url: 'work/pet-no-fret-website.html', soon: '' },
  { name: 'Pet No Fret App', status: 'Handed off', head: 'Cutting vendor onboarding time by ~50%',
    points: ['~10 min → under 5 min, without removing a single compliance field', '3 blocking gates collapsed into 1 · based on flow/field count'],
    body: '', tags: ['Product Design', 'Mobile App', 'Onboarding'], url: 'work/pet-no-fret-app.html', soon: '' },
  { name: 'Eazeplace', status: 'Shipped', head: 'A trust-first hiring platform that produced 120+ job offers',
    points: ['1,000+ signups · 62% resume-completion rate', '4.2★ average user feedback'],
    body: '', tags: ['UX/UI Design', 'Website Design', 'UX Research'], url: '', soon: '' },
];

// The words beside the scene. The site tells one story: we are going on an adventure, so let's get to know each other first.
export const story = {
  card: { title: "Before the adventure, let's get to know each other",
    text: "I'm a product designer based in India. I design how business teams work with complex products.",
    now: 'Currently building an AI native conversational BI platform at Krixon. Previously at Pet No Fret and Eazeplace.' },
  work: { title: 'Where my work has taken me', text: 'Each ribbon is a project. Pull one to open it.' },
  about: { title: 'Now, the personal side', text: 'Coffee, lifting, running and a few games. The rest is in my diary.' },
  contact: { title: "Let's have a little coffee chat" },
  end: { title: "That's the baggage I carry with me", text: "If you'd like to go on a project, or a trip, you can always reach out to me." },
};

// The diary. Left page: four photos. Right page: blanks filled in by hand, then experience.
export const diary = {
  photos: [ // file in assets/, handwritten caption
    ['me-gym', 'lifting'], ['me-hills', 'up in the hills'], ['me-scarf', 'scarf weather'], ['me-night', 'a night out'],
  ],
  title: 'A bit about me',
  blanks: [ // printed words, handwritten answer, doodle
    ['I love', 'coffee', 'cup'], ['I love', 'lifting', 'weights'], ['I like', 'running', 'shoe'], ['I like', 'playing games', 'pad'], ['I studied at', 'IIT Roorkee', 'cap'],
  ],
  jobsTitle: 'Experience so far',
  jobs: [
    { at: 'Krixon', role: 'Product design', when: 'Current' },
    { at: 'Pet No Fret', role: 'UI/UX Intern', when: 'Jul 25 - Feb 26' },
    { at: 'Eazeplace', role: 'Product Designer', when: 'Oct 24 - Mar 25' },
  ],
};
// The same diary as plain text, for screen readers and phones.
export const diaryText = [
  diary.blanks.map(([a, b]) => `${a} ${b}.`).join(' '),
  `${diary.jobsTitle}: ` + diary.jobs.map(j => `${j.at}, ${j.role}, ${j.when}`).join('. ') + '.',
].join('\n');
