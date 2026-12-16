/* ==========================================================================
   SITE CONTENT
   Edit this file to update projects, skills and certifications.
   index.html renders everything below automatically.
   ========================================================================== */

export const links = {
  email: 'bstybueno24@gmail.com',
  github: 'https://github.com/yyytsaB',
  linkedin: 'https://www.linkedin.com/in/sebastian-miguel-bueno-89b9b7433/',
  facebook: 'https://www.facebook.com/basteh.24',
  instagram: 'https://www.instagram.com/bstybueno/',
  // Drop your résumé at public/assets/resume.pdf and the download button turns on by itself.
  resume: '/assets/resume.pdf',
};

/* --------------------------------------------------------------------------
   PROJECTS
   featured: true -> large card in the "Selected work" stack (needs images)
   every project  -> row in the "All projects" index
   date           -> 'YYYY-MM' when the project started; the index sorts by it
   role           -> 'Solo' or a short team note
   links          -> any of: live, source. Leave one out to hide its button.
   note           -> optional small line shown when there are no public links
   caseStudy      -> optional path to a case-study page (work/<id>/index.html,
                     also listed in vite.config.js); adds a "Case study" button
   images         -> first one is the cover; 16:9 works best
   -------------------------------------------------------------------------- */
export const projects = [
  {
    id: 'ares',
    featured: true,
    title: 'Project A.R.E.S.',
    date: '2026-11',
    type: 'Web app',
    role: 'NASA Space Apps, team of 6',
    caseStudy: '/work/ares/',
    tagline: 'A workout coach for astronauts on long missions, built for NASA Space Apps 2026.',
    description:
      'The webcam tracks your body with MediaPipe, counts reps, flags form faults and replays the bad ones on a skeleton. Everything runs in the browser and keeps working offline, and a flight-surgeon view exports progress as JSON or CSV.',
    stack: ['React', 'TypeScript', 'Vite', 'MediaPipe', 'Vitest', 'Playwright'],
    links: {
      live: 'https://project-ares-nasa.vercel.app/',
      source: 'https://github.com/yyytsaB/PROJECT-A.R.E.S.-',
    },
    images: [
      { src: '/assets/ares-dashboard.webp', alt: 'Project A.R.E.S. mission dashboard with strength retention score' },
      { src: '/assets/ares-arena.webp', alt: 'Project A.R.E.S. workout arena tracking a squat with a pose skeleton' },
      { src: '/assets/ares-journey.webp', alt: 'Project A.R.E.S. expedition journey across a Mars route' },
    ],
  },
  {
    id: 'barangay-chaos',
    featured: true,
    title: 'Barangay Chaos',
    date: '2026-10',
    type: 'Multiplayer game',
    role: 'LEVEL UP 3.0, team of 3',
    tagline: 'A co-op party game about keeping the barangay running, for 2 to 5 players over LAN.',
    description:
      'Everyone plays a barangay role, from Captain to Tanod, and works through fiesta, Christmas and community-project tasks to hit a team goal each day, over three, five or seven days by difficulty. Shared and duo tasks need teamwork, greedy side jobs pay you and quietly cost the team unless someone stops them, and sudden events (a flood, a heat wave, a power outage, an earthquake drill) shake up the day for everyone. Players join with a LAN lobby code and have 30 seconds to rejoin if they drop. Built in Godot for the LEVEL UP 3.0 game dev competition. A separate experimental build, the Living Plaza, turns the task board into a walkable 2.5D plaza where players see each other move and emote in sync over ENet.',
    stack: ['Godot 4', 'GDScript', 'ENet multiplayer', 'Pixel art'],
    links: {},
    note: 'Source code is private.',
    images: [
      { src: '/assets/barangay-plaza.webp', alt: 'Barangay Chaos plaza with task stations, score bar and day timer' },
      { src: '/assets/barangay-coop.webp', alt: 'Barangay Chaos Living Plaza experiment with several players walking the plaza and a co-op emote bubble' },
      { src: '/assets/barangay-task.webp', alt: 'Barangay Chaos mix-cement task mini-game' },
      { src: '/assets/barangay-cards.webp', alt: 'Barangay Chaos task card list with the team goal reached' },
    ],
  },
  {
    id: 'mangamatch',
    featured: true,
    title: 'MangaMatch',
    date: '2026-07',
    type: 'Web app',
    role: 'Solo',
    caseStudy: '/work/mangamatch/',
    tagline: 'A manga tracker that recommends what to read next.',
    description:
      'Search real AniList data, shelve what you read with chapter progress and notes, and sort it with your own colour-coded categories. Gemini ranks five picks at a time, each a real AniList title with a reason it fits, and your own ratings steer it toward or away from titles. A “something different” mode digs up highly rated hidden gems. No account needed, and the whole library exports to JSON.',
    stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Prisma', 'Turso', 'AniList API', 'Gemini API'],
    links: { live: 'https://mangamatch.vercel.app/', source: 'https://github.com/yyytsaB/MangaMatch' },
    images: [
      { src: '/assets/mangamatch-home.webp', alt: 'MangaMatch home page' },
      { src: '/assets/mangamatch-detail.webp', alt: 'MangaMatch title detail page' },
      { src: '/assets/mangamatch-recommend.webp', alt: 'MangaMatch recommendations page' },
    ],
  },
  {
    id: 'datrack',
    featured: true,
    title: 'DATRACK',
    date: '2026-08',
    type: 'Android app, v1.4.0 in Dec 2026',
    role: 'Solo',
    caseStudy: '/work/datrack/',
    tagline: 'Tells you whether your prepaid mobile data will last until the promo expires, or how early it runs out.',
    description:
      'Pick a Smart, Globe, DITO, TM or GOMO preset and DATRACK measures your mobile data on the phone itself to forecast the runway: data to spare at expiry, or how early it runs out, with a plain note on how far to trust the estimate. Version 1.4 brings a radial dial, light and dark themes and three home-screen widgets, and a later UX pass puts reload and balance-update shortcuts on Home. No account, no backend and no SMS access.',
    stack: ['Kotlin', 'Jetpack Compose', 'Room', 'WorkManager', 'Glance', 'DataStore'],
    links: { source: 'https://github.com/yyytsaB/DATRACK' },
    images: [
      { src: '/assets/datrack-home.webp', alt: 'DATRACK home screen in light and dark themes, one forecast running out early and one lasting until expiry, beside the 7-day usage history' },
      { src: '/assets/datrack-widgets.webp', alt: 'DATRACK widget gallery in dark and light themes with the 4×1 strip, 2×1 mini and 4×2 card, beside the usage alert settings' },
      { src: '/assets/datrack-setup.webp', alt: 'DATRACK first-run usage access steps, the Add Promo sheet with carrier presets, and a saved promo' },
    ],
  },
  {
    id: 'pinoycraft',
    featured: true,
    title: 'Pinoy Craft & Collection',
    date: '2026-06',
    type: 'Storefront',
    role: 'Solo, for a family business',
    tagline: 'An online shop for handwoven Filipino bags.',
    description:
      'A storefront for a family-run handicraft business: home, shop, about and contact pages with a woven-pattern visual style, a filterable catalogue and a cart that remembers your picks between visits.',
    stack: ['HTML', 'CSS', 'JavaScript', 'Netlify'],
    links: { live: 'https://pinoycraftandcollection.netlify.app/' },
    images: [
      { src: '/assets/pinoy-hero.webp', alt: 'Pinoy Craft & Collection home page' },
      { src: '/assets/pinoy-shop.webp', alt: 'Pinoy Craft & Collection shop grid' },
      { src: '/assets/pinoy-about.webp', alt: 'Pinoy Craft & Collection about page' },
    ],
  },

  /* ---- Index only ---- */
  {
    id: 'monkeysign',
    title: 'MonkeySign',
    date: '2026-11',
    type: 'Web app, class project',
    role: 'Lead developer, team of 2',
    tagline: 'Learn Filipino Sign Language with your webcam checking your hand shapes, then take on boss fights and a fingerspelling speedrun.',
    stack: ['React', 'TypeScript', 'MediaPipe', 'Vitest', 'Playwright'],
    links: { live: 'https://monkeysign-fsl.vercel.app/', source: 'https://github.com/yyytsaB/MonkeySign' },
    images: [],
  },
  {
    id: 'lola-gateway',
    title: 'Lola Gateway',
    date: '2026-11',
    type: 'Android + PWA',
    role: 'Team of 3, I built the web chat',
    tagline: 'Lets grandparents on keypad phones join the family group chat over plain SMS.',
    stack: ['React', 'TypeScript', 'Firebase', 'Kotlin'],
    links: { source: 'https://github.com/manalogadiel/lola-gateway' },
    images: [],
  },
  {
    id: 'bibot',
    title: 'Bibot',
    date: '2026-10',
    type: 'Web app, 24-hour build',
    role: 'Team of 4',
    tagline: 'A study app that asks why you picked a wrong answer, then maps the misconception.',
    stack: ['React', 'TypeScript', 'Express', 'Ollama', 'React Flow'],
    links: { source: 'https://github.com/yyytsaB/Bibot' },
    images: [],
  },
  {
    id: 'honsoc',
    title: 'HonSoc website',
    date: '2026-09',
    type: 'Website',
    role: 'Solo',
    tagline: 'The web portal for the CAS Honor Society: officers, recognition lists and requests.',
    stack: ['Astro', 'React', 'TypeScript', 'Tailwind CSS'],
    links: { source: 'https://github.com/yyytsaB/HonSoc-Website' },
    images: [],
  },
  {
    id: 'certificates',
    title: 'Bulk certificate generator',
    date: '2026-08',
    type: 'CLI tool',
    role: 'Solo',
    tagline: 'Stamps hundreds of names from a CSV or Excel sheet onto certificate templates, shrinking long names to fit and saving each as PDF and PNG.',
    stack: ['Python', 'Pillow', 'pandas', 'openpyxl'],
    links: { source: 'https://github.com/yyytsaB/bulk-certificate-generator' },
    images: [],
  },
  {
    id: 'mealprep',
    title: 'Dorm Meal Prep',
    date: '2026-08',
    type: 'Mobile app prototype',
    role: 'Solo',
    tagline: 'Suggests meals from the ingredients and equipment a student actually has.',
    stack: ['Flutter', 'Dart'],
    links: {},
    images: [],
  },
  {
    id: 'kory',
    title: 'KORY',
    date: '2026-04',
    type: 'Desktop app',
    role: 'Team of 3',
    tagline: 'A Gmail assistant for teachers that sorts the inbox and drafts replies with Gemini.',
    stack: ['C#', '.NET 8', 'WinForms', 'Gmail API', 'Gemini API'],
    links: { source: 'https://github.com/manalogadiel/kory-email-assistant' },
    images: [{ src: '/assets/kory-dashboard.webp', alt: 'KORY inbox dashboard' }],
  },
  {
    id: 'portfolio',
    title: 'This portfolio',
    date: '2026-08',
    type: 'Website',
    role: 'Solo',
    tagline: 'Vanilla JavaScript, GSAP scroll work, a WebGL dither background and a dithered map of every project and its stack.',
    stack: ['JavaScript', 'GSAP', 'Three.js', 'Vite'],
    links: { source: 'https://github.com/yyytsaB/Portfolio' },
    images: [],
  },
];

/* --------------------------------------------------------------------------
   SKILLS
   level: 'daily'     -> used across most projects
          'working'   -> shipped at least one real project with it
          'exploring' -> learning or tinkering
   note: where you've used it (shows on hover/tap)
   -------------------------------------------------------------------------- */
export const skillGroups = [
  {
    id: 'lang',
    title: 'Languages',
    skills: [
      { name: 'TypeScript', level: 'daily', note: 'A.R.E.S., MonkeySign, MangaMatch, Bibot, Lola Gateway' },
      { name: 'JavaScript', level: 'daily', note: 'Pinoy Craft and this site' },
      { name: 'HTML & CSS', level: 'daily', note: 'Every web project' },
      { name: 'GDScript', level: 'working', note: 'Barangay Chaos' },
      { name: 'Kotlin', level: 'working', note: 'DATRACK' },
      { name: 'C#', level: 'working', note: 'KORY' },
      { name: 'Python', level: 'working', note: 'Bulk certificate generator, data coursework' },
      { name: 'SQL', level: 'working', note: 'MangaMatch (SQLite / Turso), coursework' },
      { name: 'Java', level: 'exploring', note: 'Data structures coursework' },
      { name: 'Dart', level: 'exploring', note: 'Dorm Meal Prep' },
    ],
  },
  {
    id: 'web',
    title: 'Web',
    skills: [
      { name: 'React', level: 'daily', note: 'A.R.E.S., MonkeySign, Bibot, Lola Gateway' },
      { name: 'Vite', level: 'daily', note: 'Most of my React projects' },
      { name: 'Next.js', level: 'working', note: 'MangaMatch (App Router)' },
      { name: 'Astro', level: 'working', note: 'HonSoc website' },
      { name: 'Tailwind CSS', level: 'working', note: 'MangaMatch, HonSoc website' },
      { name: 'GSAP', level: 'working', note: 'This site' },
      { name: 'Three.js', level: 'exploring', note: 'The dither background here' },
    ],
  },
  {
    id: 'ai',
    title: 'AI & vision',
    skills: [
      { name: 'MediaPipe', level: 'working', note: 'Pose tracking in A.R.E.S., hand tracking in MonkeySign' },
      { name: 'Gemini API', level: 'working', note: 'MangaMatch, KORY' },
      { name: 'Ollama', level: 'exploring', note: 'Local Qwen model in Bibot' },
      { name: 'SAP Analytics Cloud', level: 'exploring', note: 'ASEAN Data Science Explorers' },
    ],
  },
  {
    id: 'back',
    title: 'Backend & data',
    skills: [
      { name: 'Node.js', level: 'working', note: 'Bibot API, MangaMatch' },
      { name: 'Express', level: 'working', note: 'Bibot' },
      { name: 'Prisma', level: 'working', note: 'MangaMatch' },
      { name: 'Firebase', level: 'working', note: 'Lola Gateway (Firestore and rules)' },
      { name: 'Zod', level: 'working', note: 'Bibot, HonSoc website' },
      { name: '.NET 8', level: 'working', note: 'KORY' },
    ],
  },
  {
    id: 'mobile',
    title: 'Games & mobile',
    skills: [
      { name: 'Godot 4', level: 'working', note: 'Barangay Chaos' },
      { name: 'Jetpack Compose', level: 'working', note: 'DATRACK, including its Glance home-screen widgets' },
      { name: 'Room', level: 'working', note: 'DATRACK' },
      { name: 'Flutter', level: 'exploring', note: 'Dorm Meal Prep' },
    ],
  },
  {
    id: 'tools',
    title: 'Tools & testing',
    skills: [
      { name: 'Git & GitHub', level: 'daily', note: 'Every project' },
      { name: 'Vitest', level: 'daily', note: 'A.R.E.S., MonkeySign, MangaMatch, HonSoc website' },
      { name: 'Claude Code & Codex', level: 'daily', note: 'Spec-first work with AI coding agents' },
      { name: 'Playwright', level: 'working', note: 'End-to-end tests in A.R.E.S., MonkeySign, MangaMatch' },
      { name: 'Vercel & Netlify', level: 'working', note: 'A.R.E.S., MonkeySign, MangaMatch, Pinoy Craft' },
      { name: 'Arduino', level: 'exploring', note: 'Hardware tinkering' },
      { name: 'Raspberry Pi', level: 'exploring', note: 'Linux and local hosting' },
    ],
  },
];

/* --------------------------------------------------------------------------
   CERTIFICATIONS
   -------------------------------------------------------------------------- */
export const certifications = [
  {
    id: 'adse-2026',
    title: 'ASEAN Data Science Explorers Enablement Session',
    issuer: 'SAP & ASEAN Foundation',
    year: 2026,
    description:
      'Hands-on enablement in SAP Analytics Cloud for predictive analytics, and in SAP Build Apps for putting that data into working apps.',
    tags: ['SAP Analytics Cloud', 'SAP Build Apps', 'Data science'],
    image: '/assets/cert-asean-sap-2026.png',
    pdf: '/assets/cert-asean-sap-2026.pdf',
  },
];
